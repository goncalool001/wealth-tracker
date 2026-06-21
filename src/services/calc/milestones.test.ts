import { describe, expect, it } from 'vitest';
import { runProjection } from '@/services/calc/projection';
import { deriveMilestones, visibleMilestones } from '@/services/calc/milestones';
import type { ProjectionInput } from '@/services/calc/planning';

const base: ProjectionInput = {
  startingAmount: 10_000,
  annualReturn: 0.07,
  years: 30,
  // €1,500/mo over 30y at 7% comfortably crosses €1M (≈ €1.8M end).
  schedule: [{ fromYear: 1, toYear: 30, mode: 'amount', value: 1_500, frequency: 'monthly', timing: 'end' }],
};

describe('deriveMilestones', () => {
  const { series } = runProjection(base);

  it('reaches thresholds in order and leaves the unreachable one null', () => {
    const m = deriveMilestones(series, [100_000, 1_000_000, 50_000_000]);
    expect(m[0].reachedYear).not.toBeNull();
    expect(m[1].reachedYear).not.toBeNull();
    expect(m[2].reachedYear).toBeNull(); // never reaches €50M
    // €100k is reached before €1M
    expect(m[0].reachedYear!).toBeLessThan(m[1].reachedYear!);
    // within the 30-year horizon
    expect(m[1].reachedYear!).toBeGreaterThan(0);
    expect(m[1].reachedYear!).toBeLessThanOrEqual(30);
  });

  it('flags an immediately-reached threshold at year 0', () => {
    const m = deriveMilestones(series, [10_000]);
    expect(m[0].reachedYear).toBe(0);
  });

  it('visibleMilestones keeps reached ones plus the next goal', () => {
    const m = deriveMilestones(series, [100_000, 250_000, 500_000, 1_000_000, 50_000_000]);
    const vis = visibleMilestones(m);
    // last reached is €1M (index 3), so it keeps through index 4 (the €50M goal)
    expect(vis).toHaveLength(5);
    const m2 = deriveMilestones(series, [100_000, 50_000_000, 60_000_000]);
    // last reached is €100k (index 0) → keep index 0 and 1 only
    expect(visibleMilestones(m2)).toHaveLength(2);
  });
});
