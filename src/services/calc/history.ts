import { toEur } from '@/utils/fx';
import { addDays } from '@/utils/date';
import type { Transaction } from '@/types/transaction';

/** Daily closes for one symbol: [YYYY-MM-DD, close] ascending, in `currency`. */
export interface PriceHistory {
  symbol: string;
  currency: string;
  points: [string, number][];
}

export interface PortfolioHistoryPoint {
  date: string;
  /** Σ quantity × close (EUR). */
  marketValue: number;
  /** Σ cost basis (EUR), average-cost like the live Portfolio. */
  totalCost: number;
}

interface SymbolState {
  quantity: number;
  buyQty: number;
  buyCostEur: number;
  /** Last trade price in EUR, the fallback when no close is known. */
  lastTradeEur: number;
  history?: PriceHistory;
  /** Index of the next unread history point. */
  cursor: number;
  /** Latest close on or before the current day (EUR). */
  closeEur?: number;
}

const EPS = 1e-9;

/**
 * Rebuilds the portfolio's value for every day from the first trade up to
 * `until` (inclusive), from the trades and each symbol's daily closes. A day
 * without a close (weekend, holiday) carries the previous one; a symbol with no
 * history at all is valued at its last trade price. Cost basis follows the same
 * average-cost rule as the live Portfolio, so the last point matches it.
 */
export function reconstructPortfolioHistory(
  transactions: readonly Transaction[],
  histories: ReadonlyMap<string, PriceHistory>,
  until: string,
): PortfolioHistoryPoint[] {
  const trades = transactions
    .filter((tx) => tx.assetType !== 'cash' && tx.date <= until)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (trades.length === 0) return [];

  const states = new Map<string, SymbolState>();
  const out: PortfolioHistoryPoint[] = [];
  let next = 0;

  for (let day = trades[0].date; day <= until; day = addDays(day, 1)) {
    for (; next < trades.length && trades[next].date === day; next++) {
      const tx = trades[next];
      const key = tx.symbol.toUpperCase();
      const state = states.get(key) ?? {
        quantity: 0,
        buyQty: 0,
        buyCostEur: 0,
        lastTradeEur: 0,
        history: histories.get(key),
        cursor: 0,
      };
      const priceEur = toEur(tx.price, tx.currency);
      if (tx.side === 'buy') {
        state.quantity += tx.quantity;
        state.buyQty += tx.quantity;
        state.buyCostEur += toEur(tx.quantity * tx.price + (tx.fees ?? 0), tx.currency);
      } else {
        state.quantity -= tx.quantity;
      }
      state.lastTradeEur = priceEur;
      states.set(key, state);
    }

    let marketValue = 0;
    let totalCost = 0;
    for (const state of states.values()) {
      const points = state.history?.points;
      if (points) {
        while (state.cursor < points.length && points[state.cursor][0] <= day) {
          state.closeEur = toEur(points[state.cursor][1], state.history?.currency ?? 'EUR');
          state.cursor += 1;
        }
      }
      if (state.quantity <= EPS) continue;
      const price = state.closeEur ?? state.lastTradeEur;
      marketValue += state.quantity * price;
      totalCost += state.buyQty > 0 ? (state.buyCostEur / state.buyQty) * state.quantity : 0;
    }
    out.push({ date: day, marketValue, totalCost });
  }
  return out;
}

/**
 * Cash on each day from the balances the app has recorded (snapshots, monthly
 * end-of-month cash). A day takes the latest record on or before it; days before
 * the first record take the first record. Returns null when nothing is recorded.
 */
export function cashOnDate(
  records: readonly { date: string; cash: number }[],
): ((date: string) => number) | null {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length === 0) return null;
  return (date: string) => {
    let value = sorted[0].cash;
    for (const r of sorted) {
      if (r.date > date) break;
      value = r.cash;
    }
    return value;
  };
}
