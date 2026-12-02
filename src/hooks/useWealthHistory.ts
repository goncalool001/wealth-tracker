import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { marketDataService } from '@/services/marketData';
import { queryKeys } from '@/constants/queryKeys';
import { useTransactions } from '@/hooks/useTransactions';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useSnapshots } from '@/hooks/useSnapshots';
import { useAccountSnapshots } from '@/hooks/useAccountSnapshots';
import { useMonthly } from '@/hooks/useMonthly';
import {
  cashOnDate,
  holdingHistory,
  holdingPeriodPl,
  periodPl,
  reconstructPortfolioHistory,
  type PortfolioHistoryPoint,
  type PriceHistory,
} from '@/services/calc/history';
import {
  intradayValue,
  startOfLocalDay,
  type IntradayHistory,
  type IntradayPoint,
} from '@/services/calc/intraday';
import type { Position } from '@/services/calc/portfolio';
import { pointsInRange, rangeStart } from '@/utils/chartRange';
import { useUiStore } from '@/store/uiStore';
import { toEur } from '@/utils/fx';
import { balanceOn } from '@/services/calc/loan';
import { cashRecordDates, totalCashOn } from '@/services/calc/cashBalances';
import { useAccounts } from '@/hooks/useAccounts';
import { todayIso } from '@/utils/date';
import type { AssetType } from '@/constants/finance';

const SIX_HOURS = 6 * 3_600_000;

export interface PortfolioHistoryResult {
  points: PortfolioHistoryPoint[];
  /** Daily closes per symbol, for rebuilding a single holding's history. */
  histories: ReadonlyMap<string, PriceHistory>;
  isLoading: boolean;
}

/**
 * The portfolio's value and cost for every day since the first trade, rebuilt
 * from the transactions and each holding's daily closes (so imported history
 * shows up immediately). Today's point is the live figure from the Portfolio.
 */
export function usePortfolioHistory(): PortfolioHistoryResult {
  const { data: transactions } = useTransactions();
  const { finance, isLoading: financeLoading } = useDerivedFinance();
  const getHistory = marketDataService.getHistory;

  // One history request per symbol, from its first trade.
  const symbols = useMemo(() => {
    const first = new Map<string, { symbol: string; assetType: AssetType; from: string }>();
    for (const tx of transactions ?? []) {
      if (tx.assetType === 'cash') continue;
      const symbol = tx.symbol.toUpperCase();
      const seen = first.get(symbol);
      if (!seen || tx.date < seen.from) first.set(symbol, { symbol, assetType: tx.assetType, from: tx.date });
    }
    return [...first.values()];
  }, [transactions]);

  const results = useQueries({
    queries: symbols.map((s) => ({
      queryKey: queryKeys.history(s.symbol, s.from),
      queryFn: () => (getHistory ? getHistory(s.symbol, s.assetType, s.from) : null),
      enabled: Boolean(getHistory),
      staleTime: SIX_HOURS,
      gcTime: 4 * SIX_HOURS,
      retry: 1,
    })),
  });
  // useQueries returns a new array every render; key the memo on the data instead.
  const stamp = results.map((r) => r.dataUpdatedAt).join(',');
  const historyLoading = results.some((r) => r.isLoading);

  const histories = useMemo(() => {
    const map = new Map<string, PriceHistory>();
    results.forEach((r, i) => {
      if (r.data) map.set(symbols[i].symbol, r.data);
    });
    return map;
    // `results` is read through `stamp`, which changes whenever any history does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, symbols]);

  const points = useMemo(() => {
    const today = todayIso();
    const rows = reconstructPortfolioHistory(transactions ?? [], histories, today);
    const last = rows[rows.length - 1];
    if (last?.date === today && !financeLoading) {
      const { totalValueEur, totalCostEur } = finance.portfolio.summary;
      rows[rows.length - 1] = {
        ...rows[rows.length - 1],
        marketValue: totalValueEur,
        totalCost: totalCostEur,
      };
    }
    return rows;
  }, [histories, transactions, finance, financeLoading]);

  return { points, histories, isLoading: historyLoading || financeLoading };
}

export interface NetWorthPoint {
  date: string;
  netWorth: number;
  portfolio: number;
  cash: number;
  /** Owed on loans that day (EUR, positive). */
  debt: number;
}

export interface NetWorthHistoryResult {
  points: NetWorthPoint[];
  /** Days before this date use the first recorded cash balance; null when none were assumed. */
  cashAssumedBefore: string | null;
  isLoading: boolean;
}

const monthEnd = (yearMonth: string): string => {
  const [y, m] = yearMonth.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
};

/**
 * Net worth for every day since the first trade: the rebuilt portfolio value
 * plus cash as recorded on that day (daily snapshots, end-of-month cash from
 * Monthly Finance, today's live balances). Without any trades it falls back to
 * the stored daily snapshots.
 */
export function useNetWorthHistory(): NetWorthHistoryResult {
  const portfolio = usePortfolioHistory();
  const { finance } = useDerivedFinance();
  const { data: snapshots } = useSnapshots();
  const { data: accountSnapshots } = useAccountSnapshots();
  const { data: monthly } = useMonthly();
  const { data: accounts } = useAccounts();

  return useMemo(() => {
    const today = todayIso();
    const records = [
      ...(snapshots ?? []).map((s) => ({ date: s.date, cash: s.cashEur })),
      ...(accountSnapshots ?? []).map((s) => ({ date: s.date, cash: s.totalCash })),
      ...(monthly ?? []).map((m) => ({ date: monthEnd(m.month), cash: toEur(m.endCash, m.currency) })),
      // Recorded account balances are the most direct record of cash on a day.
      ...cashRecordDates(accounts ?? []).map((date) => ({ date, cash: totalCashOn(accounts ?? [], date) })),
      { date: today, cash: finance.netWorth.cashEur },
    ].filter((r) => r.date <= today && Number.isFinite(r.cash));
    const cash = cashOnDate(records);
    // Each loan's balance on a day comes from its schedule (before the stated
    // date, the stated balance).
    const loans = finance.loans.map((row) => ({
      row,
      steps: [...row.summary.history, ...row.summary.schedule],
    }));
    const debtOn = (date: string) =>
      loans.reduce(
        (sum, { row, steps }) => sum + toEur(balanceOn(row.start, steps, date), row.account.currency),
        0,
      );

    // No trades (or no cash ever recorded): show the stored daily snapshots.
    if (portfolio.points.length === 0 || !cash) {
      const stored = [...(snapshots ?? [])]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((s) => ({
          date: s.date,
          netWorth: s.netWorthEur,
          portfolio: s.portfolioValueEur,
          cash: s.cashEur,
          debt: 0,
        }));
      return { points: stored, cashAssumedBefore: null, isLoading: portfolio.isLoading };
    }

    const points = portfolio.points.map((p) => {
      const c = p.date === today ? finance.netWorth.cashEur : cash(p.date);
      const d = p.date === today ? finance.netWorth.debtEur : debtOn(p.date);
      return { date: p.date, portfolio: p.marketValue, cash: c, debt: d, netWorth: p.marketValue + c - d };
    });
    const firstRecord = records.reduce((min, r) => (r.date < min ? r.date : min), today);
    return {
      points,
      cashAssumedBefore: firstRecord > points[0].date ? firstRecord : null,
      isLoading: portfolio.isLoading,
    };
  }, [portfolio.points, portfolio.isLoading, finance, snapshots, accountSnapshots, monthly, accounts]);
}

const FIVE_MINUTES = 5 * 60_000;

/**
 * Today's prices every five minutes for each holding, fetched only while the
 * 1D range is chosen, refreshed every five minutes.
 */
export function useIntradayHistories(enabled: boolean): ReadonlyMap<string, IntradayHistory> {
  const { finance } = useDerivedFinance();
  const getIntraday = marketDataService.getIntraday;
  const held = finance.portfolio.positions.filter((p) => p.assetType !== 'cash' && p.quantity > 0);
  const results = useQueries({
    queries: held.map((p) => ({
      queryKey: queryKeys.intraday(p.symbol.toUpperCase()),
      queryFn: () => (getIntraday ? getIntraday(p.symbol, p.assetType) : null),
      enabled: enabled && Boolean(getIntraday),
      staleTime: FIVE_MINUTES,
      refetchInterval: enabled ? FIVE_MINUTES : (false as const),
      retry: 1,
    })),
  });
  const stamp = results.map((r) => r.dataUpdatedAt).join(',');
  const symbols = held.map((p) => p.symbol.toUpperCase()).join(',');
  return useMemo(() => {
    const map = new Map<string, IntradayHistory>();
    results.forEach((r) => {
      if (r.data) map.set(r.data.symbol.toUpperCase(), r.data);
    });
    return map;
    // `results` is read through `stamp`, which changes whenever any series does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, symbols]);
}

/**
 * The holdings' value through today, or [] before anything has traded today.
 * It starts when the largest holding first trades (crypto alone moving
 * overnight would otherwise fill the first hours with a flat line); before
 * then, when nothing larger trades today, from midnight.
 */
export function intradayLine(
  positions: readonly Position[],
  histories: ReadonlyMap<string, IntradayHistory>,
  today: string,
): IntradayPoint[] {
  const held = positions.filter((p) => p.assetType !== 'cash');
  const holdings = held.map((p) => ({
    symbol: p.symbol,
    quantity: p.quantity,
    liveValueEur: p.marketValueEur,
  }));
  const midnight = startOfLocalDay(today);
  const largest = [...held].sort((a, b) => b.marketValueEur - a.marketValueEur)[0];
  const opens = histories
    .get(largest?.symbol.toUpperCase() ?? '')
    ?.points.find(([t]) => t >= midnight)?.[0];
  return intradayValue(holdings, histories, toEur, opens ?? midnight);
}

export type RangePl = { pl: number; pct: number | null } | null;

/**
 * Each holding's P/L over the chosen range, by symbol: rebuilt from its own
 * trades and closes like the whole portfolio's (all time: its own total P/L).
 */
export function useHoldingRangePl(): Record<string, RangePl> {
  const history = usePortfolioHistory();
  const { data: transactions } = useTransactions();
  const { finance } = useDerivedFinance();
  const range = useUiStore((s) => s.chartRange);
  const { positions } = finance.portfolio;

  return useMemo(() => {
    const today = todayIso();
    const out: Record<string, RangePl> = {};
    for (const p of positions) {
      out[p.symbol] =
        range === 'all'
          ? { pl: p.plEur, pct: p.plPct }
          : holdingPeriodPl(
              transactions ?? [],
              p.symbol,
              history.histories,
              today,
              rangeStart(range, today),
              p.marketValueEur,
            );
    }
    return out;
  }, [positions, transactions, history.histories, range]);
}

export interface PortfolioLine {
  /** The points within the chosen range (through the day for 1D, once trading has begun). */
  points: PortfolioHistoryPoint[];
  /** The holding the line focuses on, or null for the whole portfolio. */
  focus: Position | null;
  /** Value now (EUR). */
  valueEur: number;
  /** P/L over the chosen range (all time: the total P/L), or null when unknown. */
  pl: { pl: number; pct: number | null } | null;
  isLoading: boolean;
}

/**
 * What the portfolio line charts show for the chosen range: the whole
 * portfolio, or the one holding picked (clicking it anywhere), with its value
 * and its P/L over the range.
 */
export function usePortfolioLine(): PortfolioLine {
  const history = usePortfolioHistory();
  const { data: transactions } = useTransactions();
  const { finance } = useDerivedFinance();
  const range = useUiStore((s) => s.chartRange);
  const focusedSymbol = useUiStore((s) => s.focusedHolding);
  const intraday = useIntradayHistories(range === '1d');
  const { positions, summary } = finance.portfolio;

  return useMemo(() => {
    const today = todayIso();
    const focus = positions.find((p) => p.symbol === focusedSymbol) ?? null;
    const daily = focus
      ? holdingHistory(
          transactions ?? [],
          focus.symbol,
          history.histories,
          today,
          focus.marketValueEur,
          focus.costBasisEur,
        )
      : history.points;
    const valueEur = focus ? focus.marketValueEur : summary.totalValueEur;
    const pl =
      range === 'all'
        ? focus
          ? { pl: focus.plEur, pct: focus.plPct }
          : { pl: summary.totalPlEur, pct: summary.totalPlPct }
        : daily.length > 0
          ? periodPl(daily, rangeStart(range, today))
          : null;

    let points = pointsInRange(daily, range, today);
    if (range === '1d') {
      const cost = focus ? focus.costBasisEur : summary.totalCostEur;
      const line = intradayLine(focus ? [focus] : positions, intraday, today);
      if (line.length >= 2) {
        points = line.map((p) => ({ date: p.date, marketValue: p.value, totalCost: cost, netFlow: 0 }));
      }
    }
    return { points, focus, valueEur, pl, isLoading: history.isLoading };
  }, [history, transactions, positions, summary, range, focusedSymbol, intraday]);
}
