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
  /** Loan capital repaid this month (instalments' capital + partial repayments). */
  debtRepaidEur: number;
  /** endCash − startCash (null when the end balance is unknown). */
  deltaCashEur: number | null;
  /** netDeployed + ΔCash + debt repaid (null when the end balance is unknown). */
  savingsEur: number | null;
  /** income − savings (null when the end balance is unknown). */
  expensesEur: number | null;
  /** Total saved: savings / income as a 0–100 percentage (= savedRate + investedRate). */
  savingsRate: number | null;
  /** Saved to cash: ΔCash / income as a 0–100 percentage, or null. */
  savedRate: number | null;
  /** Invested: netDeployed / income as a 0–100 percentage, or null when income is 0. */
  investedRate: number | null;
  /** Debt repaid: capital repaid / income as a 0–100 percentage, or null when income is 0. */
  repaidRate: number | null;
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
 * savings = netDeployed (Buys − Sells) + ΔCash + loan capital repaid. Using
 * *net* deployed avoids double-counting: a Sell returns cash that already
 * raises endCash, so gross Buys would inflate the savings rate. Capital repaid
 * is saving too — it lowers what you owe by what it took from cash — while the
 * interest and stamp duty stay in expenses.
 */
export function deriveMonthlyEngine(
  entries: MonthlyEntry[],
  txTotals: MonthlyTxTotals,
  accountsTotalCashEur: number,
  debtRepaidByMonth: Record<string, number> = {},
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
    const debtRepaidEur = debtRepaidByMonth[entry.month] ?? 0;

    const needsEndBalance = entry.needsEndBalance === true;
    const deltaCashEur = needsEndBalance ? null : endCashEur - startCashEur;
    const savingsEur = deltaCashEur === null ? null : netDeployedEur + deltaCashEur + debtRepaidEur;
    const expensesEur = savingsEur === null ? null : incomeEur - savingsEur;
    const savingsRate =
      savingsEur === null || incomeEur <= 0 ? null : (savingsEur / incomeEur) * 100;
    const savedRate =
      deltaCashEur === null || incomeEur <= 0 ? null : (deltaCashEur / incomeEur) * 100;
    const investedRate = incomeEur <= 0 ? null : (netDeployedEur / incomeEur) * 100;
    const repaidRate = incomeEur <= 0 ? null : (debtRepaidEur / incomeEur) * 100;

    rows.push({
      entry,
      month: entry.month,
      incomeEur,
      startCashEur,
      endCashEur,
      investedEur,
      soldEur,
      netDeployedEur,
      debtRepaidEur,
      deltaCashEur,
      savingsEur,
      expensesEur,
      savingsRate,
      savedRate,
      investedRate,
      repaidRate,
      needsEndBalance,
      isFirst,
    });

    // Only advance the chain from a real recorded close. A month awaiting its end
    // balance has a placeholder endCash, so carry the last known close forward
    // instead of corrupting the next month's start cash.
    if (!needsEndBalance) prevEndCashEur = endCashEur;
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

/** All-time averages across recorded months. Rates average only over months that have them. */
export interface MonthlyAverages {
  months: number;
  incomeEur: number;
  savingsEur: number;
  expensesEur: number;
  /** Average gross Buys per month (the displayed "Invested"). */
  investedEur: number;
  savingsRate: number | null;
  savedRate: number | null;
  investedRate: number | null;
  repaidRate: number | null;
  /** Average loan capital repaid per month (EUR). */
  debtRepaidEur: number;
}

const mean = (values: number[]): number =>
  values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;

const meanNullable = (values: (number | null)[]): number | null => {
  const known = values.filter((v): v is number => v !== null);
  return known.length === 0 ? null : known.reduce((a, b) => a + b, 0) / known.length;
};

export function deriveMonthlyAverages(rows: MonthlyComputed[]): MonthlyAverages {
  return {
    months: rows.length,
    incomeEur: mean(rows.map((r) => r.incomeEur)),
    savingsEur: mean(rows.filter((r) => r.savingsEur !== null).map((r) => r.savingsEur as number)),
    expensesEur: mean(
      rows.filter((r) => r.expensesEur !== null).map((r) => r.expensesEur as number),
    ),
    investedEur: mean(rows.map((r) => r.investedEur)),
    savingsRate: meanNullable(rows.map((r) => r.savingsRate)),
    savedRate: meanNullable(rows.map((r) => r.savedRate)),
    investedRate: meanNullable(rows.map((r) => r.investedRate)),
    repaidRate: meanNullable(rows.map((r) => r.repaidRate)),
    debtRepaidEur: mean(rows.map((r) => r.debtRepaidEur)),
  };
}
