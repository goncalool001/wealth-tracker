import type { MonthlyEntry } from '@/types/monthly';

/** Entries sorted chronologically by month (ascending). */
export function sortByMonth(entries: MonthlyEntry[]): MonthlyEntry[] {
  return [...entries].sort((a, b) => a.month.localeCompare(b.month));
}
