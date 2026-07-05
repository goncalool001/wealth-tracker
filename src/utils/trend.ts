import { daysBetweenIso } from '@/utils/date';

/**
 * The row whose `date` is closest to `targetIso` (any direction). Returns null
 * for an empty list. On a tie the earlier-seen row wins, so pass an ascending
 * list to prefer the earlier date.
 */
export function nearestByDate<T extends { date: string }>(
  rows: readonly T[],
  targetIso: string,
): T | null {
  let best: T | null = null;
  let bestDist = Infinity;
  for (const row of rows) {
    const dist = Math.abs(daysBetweenIso(row.date, targetIso));
    if (dist < bestDist) {
      bestDist = dist;
      best = row;
    }
  }
  return best;
}

/**
 * Signed percentage change from `baseline` to `current` (e.g. `5.2` means +5.2%).
 * Null when there is no usable baseline — a zero or non-finite starting value,
 * for which a percentage change is undefined.
 */
export function pctChange(current: number, baseline: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(baseline) || baseline === 0) return null;
  return ((current - baseline) / Math.abs(baseline)) * 100;
}
