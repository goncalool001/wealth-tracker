import { describe, expect, it } from 'vitest';
import { nearestByDate, pctChange } from '@/utils/trend';

describe('nearestByDate', () => {
  const rows = [
    { date: '2026-05-01', v: 1 },
    { date: '2026-06-05', v: 2 },
    { date: '2026-07-01', v: 3 },
  ];

  it('returns the row closest to the target date', () => {
    expect(nearestByDate(rows, '2026-06-01')?.v).toBe(2);
    expect(nearestByDate(rows, '2026-07-04')?.v).toBe(3);
    expect(nearestByDate(rows, '2026-01-01')?.v).toBe(1);
  });

  it('returns null for an empty list', () => {
    expect(nearestByDate([], '2026-06-01')).toBeNull();
  });

  it('picks the earlier row on a tie', () => {
    const tied = [
      { date: '2026-06-01', v: 'a' },
      { date: '2026-06-03', v: 'b' },
    ];
    // 2026-06-02 is one day from each — the earlier-seen row wins.
    expect(nearestByDate(tied, '2026-06-02')?.v).toBe('a');
  });
});

describe('pctChange', () => {
  it('computes signed percentage change', () => {
    expect(pctChange(110, 100)).toBeCloseTo(10);
    expect(pctChange(90, 100)).toBeCloseTo(-10);
    expect(pctChange(100, 100)).toBeCloseTo(0);
  });

  it('uses the magnitude of a negative baseline', () => {
    // From -100 to -50 is a +50% move (loss shrank by half).
    expect(pctChange(-50, -100)).toBeCloseTo(50);
  });

  it('returns null when a percentage change is undefined', () => {
    expect(pctChange(50, 0)).toBeNull();
    expect(pctChange(Number.NaN, 100)).toBeNull();
    expect(pctChange(100, Number.POSITIVE_INFINITY)).toBeNull();
  });
});
