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
  /** Money put in that day (buys incl. fees) minus money taken out (sells), EUR. */
  netFlow: number;
}

/**
 * Profit or loss over a period: the change in value less the money put in or
 * taken out meanwhile (a deposit isn't a gain, a sale isn't a loss). The % is
 * the simple Dietz return: P/L over the starting value plus half the net flow.
 * `start` null = from before the first trade.
 */
export function periodPl(
  points: readonly PortfolioHistoryPoint[],
  start: string | null,
): { pl: number; pct: number | null } | null {
  if (points.length === 0) return null;
  const end = points[points.length - 1];
  let baseValue = 0;
  let flows = 0;
  for (const p of points) {
    if (start !== null && p.date <= start) baseValue = p.marketValue;
    else flows += p.netFlow;
  }
  const pl = end.marketValue - baseValue - flows;
  const denominator = baseValue + flows / 2;
  return { pl, pct: denominator > 0 ? (pl / denominator) * 100 : null };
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
    let netFlow = 0;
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
        const cost = toEur(tx.quantity * tx.price + (tx.fees ?? 0), tx.currency);
        state.quantity += tx.quantity;
        state.buyQty += tx.quantity;
        state.buyCostEur += cost;
        netFlow += cost;
      } else {
        state.quantity -= tx.quantity;
        netFlow -= toEur(tx.quantity * tx.price - (tx.fees ?? 0), tx.currency);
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
    out.push({ date: day, marketValue, totalCost, netFlow });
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

/**
 * One holding's P/L over a period, rebuilt from its own trades and closes the
 * same way as the whole portfolio's. Today's value is the live one, so it
 * matches the holdings shown. `start` null = all of its history.
 */
export function holdingPeriodPl(
  transactions: readonly Transaction[],
  symbol: string,
  histories: ReadonlyMap<string, PriceHistory>,
  today: string,
  start: string | null,
  liveValueEur: number,
): { pl: number; pct: number | null } | null {
  const points = holdingHistory(transactions, symbol, histories, today, liveValueEur);
  return points.length > 0 ? periodPl(points, start) : null;
}

/**
 * One holding's value and cost for every day since its first trade, rebuilt
 * like the whole portfolio's; today's point takes its live value (and cost).
 */
export function holdingHistory(
  transactions: readonly Transaction[],
  symbol: string,
  histories: ReadonlyMap<string, PriceHistory>,
  today: string,
  liveValueEur: number,
  liveCostEur?: number,
): PortfolioHistoryPoint[] {
  const own = transactions.filter((tx) => tx.symbol.toUpperCase() === symbol.toUpperCase());
  const points = reconstructPortfolioHistory(own, histories, today);
  const last = points[points.length - 1];
  if (last?.date === today) {
    points[points.length - 1] = {
      ...last,
      marketValue: liveValueEur,
      totalCost: liveCostEur ?? last.totalCost,
    };
  }
  return points;
}
