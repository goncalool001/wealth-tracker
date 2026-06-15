import type { MonthlyEntry } from '@/types/monthly';

export interface MonthlyRates {
  /** salary − expenses. */
  surplus: number;
  /** saved / salary, as a 0–100 percentage. */
  savingsRate: number;
  /** invested / salary, as a 0–100 percentage. */
  investmentRate: number;
}

export function deriveMonthlyRates(
  entry: Pick<MonthlyEntry, 'salary' | 'expenses' | 'saved' | 'invested'>,
): MonthlyRates {
  const surplus = entry.salary - entry.expenses;
  const savingsRate = entry.salary > 0 ? (entry.saved / entry.salary) * 100 : 0;
  const investmentRate = entry.salary > 0 ? (entry.invested / entry.salary) * 100 : 0;
  return { surplus, savingsRate, investmentRate };
}

/** Average amount put aside per month (saved + invested) across entries. */
export function averageMonthlyContribution(entries: MonthlyEntry[]): number {
  if (entries.length === 0) return 0;
  const total = entries.reduce((sum, e) => sum + e.saved + e.invested, 0);
  return total / entries.length;
}

/** Entries sorted chronologically by month (ascending). */
export function sortByMonth(entries: MonthlyEntry[]): MonthlyEntry[] {
  return [...entries].sort((a, b) => a.month.localeCompare(b.month));
}
