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
