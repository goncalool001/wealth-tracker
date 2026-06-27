import { toEur } from '@/utils/fx';
import { sortByMonth } from '@/services/calc/monthly';
import type { MonthlyEntry } from '@/types/monthly';
import type { Transaction } from '@/types/transaction';

/** Per-month Buy/Sell totals in EUR, keyed by YYYY-MM. */
export type MonthlyTxTotals = Record<string, { buysEur: number; sellsEur: number }>;

/** A month's fully-derived figures (all EUR). */
export interface MonthlyComputed {
  entry: MonthlyEntry;
  month: string;
  incomeEur: number;
  startCashEur: number;
  endCashEur: number;
  /** Σ Buy transactions this month — the displayed "Invested" headline. */
  investedEur: number;
  /** Σ Sell transactions this month. */
  soldEur: number;
  /** Buys − Sells, the cash actually deployed into investments. */
  netDeployedEur: number;
  /** endCash − startCash (null when the end balance is unknown). */
  deltaCashEur: number | null;
  /** netDeployed + ΔCash (null when the end balance is unknown). */
  savingsEur: number | null;
  /** income − savings (null when the end balance is unknown). */
  expensesEur: number | null;
  /** savings / income as a 0–100 percentage, or null (income 0 or end balance unknown). */
  savingsRate: number | null;
  /** investedDisplayed / income as a 0–100 percentage, or null when income is 0. */
  investmentRate: number | null;
  needsEndBalance: boolean;
  isFirst: boolean;
}

const monthOf = (date: string): string => date.slice(0, 7);

/** Aggregates Buy/Sell transaction value (EUR) per calendar month. */
export function deriveMonthlyTxTotals(transactions: Transaction[]): MonthlyTxTotals {
  const totals: MonthlyTxTotals = {};
  for (const tx of transactions) {
    const month = monthOf(tx.date);
    const bucket = (totals[month] ??= { buysEur: 0, sellsEur: 0 });
    const valueEur = toEur(tx.quantity * tx.price + (tx.fees ?? 0), tx.currency);
    if (tx.side === 'buy') bucket.buysEur += valueEur;
    else bucket.sellsEur += valueEur;
  }
  return totals;
}

/**
 * Derives every month's figures, chaining start-of-month cash from the previous
 * month's recorded close. The earliest month seeds its start cash from its
 * `startCash` override, else from the current Accounts Total Cash.
 *
 * savings = netDeployed (Buys − Sells) + ΔCash. Using *net* deployed avoids
 * double-counting: a Sell returns cash that already raises endCash, so gross
 * Buys would inflate the savings rate.
 */
export function deriveMonthlyEngine(
  entries: MonthlyEntry[],
  txTotals: MonthlyTxTotals,
  accountsTotalCashEur: number,
): MonthlyComputed[] {
  const sorted = sortByMonth(entries);
  const rows: MonthlyComputed[] = [];
  let prevEndCashEur: number | null = null;

  sorted.forEach((entry, index) => {
    const isFirst = index === 0;
    const incomeEur = toEur(entry.income, entry.currency);
    const endCashEur = toEur(entry.endCash, entry.currency);
    const startCashEur = isFirst
      ? entry.startCash != null
        ? toEur(entry.startCash, entry.currency)
        : accountsTotalCashEur
      : (prevEndCashEur ?? 0);

    const tx = txTotals[entry.month] ?? { buysEur: 0, sellsEur: 0 };
    const investedEur = tx.buysEur;
    const soldEur = tx.sellsEur;
    const netDeployedEur = investedEur - soldEur;

    const needsEndBalance = entry.needsEndBalance === true;
    const deltaCashEur = needsEndBalance ? null : endCashEur - startCashEur;
    const savingsEur = deltaCashEur === null ? null : netDeployedEur + deltaCashEur;
    const expensesEur = savingsEur === null ? null : incomeEur - savingsEur;
    const savingsRate =
      savingsEur === null || incomeEur <= 0 ? null : (savingsEur / incomeEur) * 100;
    const investmentRate = incomeEur <= 0 ? null : (investedEur / incomeEur) * 100;

    rows.push({
      entry,
      month: entry.month,
      incomeEur,
      startCashEur,
      endCashEur,
      investedEur,
      soldEur,
      netDeployedEur,
      deltaCashEur,
      savingsEur,
      expensesEur,
      savingsRate,
      investmentRate,
      needsEndBalance,
      isFirst,
    });

    // Chain from the recorded close even when flagged, so later months stay anchored.
    prevEndCashEur = endCashEur;
  });

  return rows;
}

/** Trailing average of monthly net savings (EUR), over months with a known savings figure. */
export function averageMonthlySavings(rows: MonthlyComputed[]): number {
  const known = rows.filter((r) => r.savingsEur !== null);
  if (known.length === 0) return 0;
  const total = known.reduce((sum, r) => sum + (r.savingsEur ?? 0), 0);
  return total / known.length;
}
