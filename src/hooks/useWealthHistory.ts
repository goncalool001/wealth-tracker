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
  reconstructPortfolioHistory,
  type PortfolioHistoryPoint,
  type PriceHistory,
} from '@/services/calc/history';
import { toEur } from '@/utils/fx';
import { todayIso } from '@/utils/date';
import type { AssetType } from '@/constants/finance';

const SIX_HOURS = 6 * 3_600_000;

export interface PortfolioHistoryResult {
  points: PortfolioHistoryPoint[];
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

  const points = useMemo(() => {
    const histories = new Map<string, PriceHistory>();
    results.forEach((r, i) => {
      if (r.data) histories.set(symbols[i].symbol, r.data);
    });
    const today = todayIso();
    const rows = reconstructPortfolioHistory(transactions ?? [], histories, today);
    const last = rows[rows.length - 1];
    if (last?.date === today && !financeLoading) {
      const { totalValueEur, totalCostEur } = finance.portfolio.summary;
      rows[rows.length - 1] = { date: today, marketValue: totalValueEur, totalCost: totalCostEur };
    }
    return rows;
    // `results` is read through `stamp`, which changes whenever any history does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, symbols, transactions, finance, financeLoading]);

  return { points, isLoading: historyLoading || financeLoading };
}

export interface NetWorthPoint {
  date: string;
  netWorth: number;
  portfolio: number;
  cash: number;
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

  return useMemo(() => {
    const today = todayIso();
    const records = [
      ...(snapshots ?? []).map((s) => ({ date: s.date, cash: s.cashEur })),
      ...(accountSnapshots ?? []).map((s) => ({ date: s.date, cash: s.totalCash })),
      ...(monthly ?? []).map((m) => ({ date: monthEnd(m.month), cash: toEur(m.endCash, m.currency) })),
      { date: today, cash: finance.netWorth.cashEur },
    ].filter((r) => r.date <= today && Number.isFinite(r.cash));
    const cash = cashOnDate(records);

    // No trades (or no cash ever recorded): show the stored daily snapshots.
    if (portfolio.points.length === 0 || !cash) {
      const stored = [...(snapshots ?? [])]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((s) => ({ date: s.date, netWorth: s.netWorthEur, portfolio: s.portfolioValueEur, cash: s.cashEur }));
      return { points: stored, cashAssumedBefore: null, isLoading: portfolio.isLoading };
    }

    const points = portfolio.points.map((p) => {
      const c = p.date === today ? finance.netWorth.cashEur : cash(p.date);
      return { date: p.date, portfolio: p.marketValue, cash: c, netWorth: p.marketValue + c };
    });
    const firstRecord = records.reduce((min, r) => (r.date < min ? r.date : min), today);
    return {
      points,
      cashAssumedBefore: firstRecord > points[0].date ? firstRecord : null,
      isLoading: portfolio.isLoading,
    };
  }, [portfolio.points, portfolio.isLoading, finance, snapshots, accountSnapshots, monthly]);
}
