import { describe, expect, it } from 'vitest';
import { dailyAxisLabels } from '@/utils/dateAxis';
import { addDays } from '@/utils/date';

const fmt = { locale: 'en-GB', month: (ym: string) => ym };
const days = (start: string, n: number) => Array.from({ length: n }, (_, i) => addDays(start, i));

describe('dailyAxisLabels', () => {
  it('labels only month boundaries over a long range, so no label repeats', () => {
    const dates = days('2026-09-03', 90);
    const axis = dailyAxisLabels(dates, fmt);
    const shown = dates.filter((_, i) => axis.interval(i)).map(axis.formatter);
    // 3 Sep + 89 days = 1 Dec: that boundary is the final point, on the plot's
    // edge, so it is left unlabelled rather than clipped.
    expect(shown).toEqual(['2026-10', '2026-11']);
    expect(new Set(shown).size).toBe(shown.length);
  });

  it('labels about six evenly spaced days over a short range', () => {
    const dates = days('2026-11-01', 30);
    const axis = dailyAxisLabels(dates, fmt);
    const shown = dates.filter((_, i) => axis.interval(i));
    expect(shown.length).toBeGreaterThanOrEqual(5);
    expect(shown.length).toBeLessThanOrEqual(7);
    expect(axis.formatter('2026-11-15')).toBe('15 Nov');
  });

  it('thins month labels over a multi-year range, aligned to the calendar', () => {
    const dates = days('2024-01-10', 1056); // to late 2026
    const axis = dailyAxisLabels(dates, fmt);
    const shown = dates.filter((_, i) => axis.interval(i)).map(axis.formatter);
    expect(shown.length).toBeLessThanOrEqual(8);
    expect(shown.length).toBeGreaterThanOrEqual(4);
    // Every 6 months: January and July only.
    expect(shown.every((m) => m.endsWith('-01') || m.endsWith('-07'))).toBe(true);
  });
});
