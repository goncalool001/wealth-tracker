import { describe, expect, it } from 'vitest';
import { runProjection, validateSchedule } from '@/services/calc/projection';
import type { ContributionPhase } from '@/services/calc/planning';

const phase = (over: Partial<ContributionPhase>): ContributionPhase => ({
  fromYear: 1,
  toYear: 99,
  mode: 'amount',
  value: 0,
  frequency: 'monthly',
  timing: 'end',
  ...over,
});

describe('runProjection', () => {
  it('compounds with no contributions (1000 @ 12% for 1y → 1120)', () => {
    const r = runProjection({ startingAmount: 1000, annualReturn: 0.12, years: 1, schedule: [] });
    expect(r.endBalanceNominal).toBeCloseTo(1120, 6);
    expect(r.totalContributions).toBe(0);
    expect(r.totalGrowthNominal).toBeCloseTo(120, 6);
    // Yearly snapshots: now + end of year 1.
    expect(r.series).toHaveLength(2);
    expect(r.series[0].balanceNominal).toBe(1000);
  });

  it('sums monthly contributions with no growth (0% + €100/mo × 12 → 1200)', () => {
    const r = runProjection({
      startingAmount: 0,
      annualReturn: 0,
      years: 1,
      schedule: [phase({ value: 100, frequency: 'monthly', timing: 'end' })],
    });
    expect(r.endBalanceNominal).toBeCloseTo(1200, 6);
    expect(r.totalContributions).toBeCloseTo(1200, 6);
    expect(r.totalGrowthNominal).toBeCloseTo(0, 6);
  });

  it('reports real (inflation-adjusted) figures (1000, 10% inflation, 1y → 909.09 real)', () => {
    const r = runProjection({
      startingAmount: 1000,
      annualReturn: 0,
      years: 1,
      schedule: [],
      annualInflation: 0.1,
    });
    expect(r.endBalanceNominal).toBeCloseTo(1000, 6);
    expect(r.endBalanceReal).toBeCloseTo(1000 / 1.1, 4);
  });

  it('records the crossover month when a target is set', () => {
    const r = runProjection({
      startingAmount: 100,
      annualReturn: 0,
      years: 2,
      schedule: [phase({ value: 100, frequency: 'monthly', timing: 'end' })],
      crossoverTarget: 1000,
    });
    // 100 start + 100/mo, 0% → reaches 1000 at month 9 (100 + 9×100).
    expect(r.crossoverMonth).toBe(9);
  });
});

describe('validateSchedule', () => {
  it('accepts a contiguous schedule covering the horizon', () => {
    expect(
      validateSchedule([phase({ fromYear: 1, toYear: 3 }), phase({ fromYear: 4, toYear: 10 })], 10),
    ).toEqual([]);
  });

  it('flags gaps, overlaps, bad ranges and short coverage', () => {
    expect(
      validateSchedule([phase({ fromYear: 1, toYear: 3 }), phase({ fromYear: 5, toYear: 10 })], 10),
    ).toContainEqual({ code: 'gap', phaseIndex: 1 });
    expect(
      validateSchedule([phase({ fromYear: 1, toYear: 5 }), phase({ fromYear: 4, toYear: 10 })], 10),
    ).toContainEqual({ code: 'overlap', phaseIndex: 1 });
    expect(validateSchedule([phase({ fromYear: 5, toYear: 3 })], 10)).toContainEqual({
      code: 'range',
      phaseIndex: 0,
    });
    expect(validateSchedule([phase({ fromYear: 1, toYear: 3 })], 10)).toContainEqual({
      code: 'coverage',
      phaseIndex: 0,
    });
  });
});
