import { addDays, addMonths } from '@/utils/date';

/** The standard finance chart ranges. */
export const CHART_RANGES = ['1d', '1w', '1m', '3m', '6m', 'ytd', '1y', 'all'] as const;
export type ChartRange = (typeof CHART_RANGES)[number];

/** First day of a range ending `today`, or null for all time. */
export function rangeStart(range: ChartRange, today: string): string | null {
  switch (range) {
    // Against yesterday's close: the day's move so far.
    case '1d':
      return addDays(today, -1);
    case '1w':
      return addDays(today, -7);
    case '1m':
      return addMonths(today, -1);
    case '3m':
      return addMonths(today, -3);
    case '6m':
      return addMonths(today, -6);
    case 'ytd':
      return `${today.slice(0, 4)}-01-01`;
    case '1y':
      return addMonths(today, -12);
    case 'all':
      return null;
  }
}

/** Points on or after the range's first day (all of them for all time). */
export function pointsInRange<T extends { date: string }>(
  points: readonly T[],
  range: ChartRange,
  today: string,
): T[] {
  const start = rangeStart(range, today);
  return start === null ? [...points] : points.filter((p) => p.date >= start);
}

/**
 * The point a period's change is measured from: the last one on or before
 * the range's first day, else the first point (history starts inside the range).
 */
export function rangeBaseline<T extends { date: string }>(
  points: readonly T[],
  range: ChartRange,
  today: string,
): T | null {
  if (points.length === 0) return null;
  const start = rangeStart(range, today);
  if (start === null) return points[0];
  let baseline: T | null = null;
  for (const p of points) {
    if (p.date > start) break;
    baseline = p;
  }
  return baseline ?? points[0];
}
