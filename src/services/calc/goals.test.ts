import { describe, expect, it } from 'vitest';
import { deriveGoal } from '@/services/calc/goals';
import { deriveMonthlyRates } from '@/services/calc/monthly';
import { addMonths, todayIso } from '@/utils/date';
import type { Goal } from '@/types/goal';

const goal = (over: Partial<Goal>): Goal => ({
  id: 'g',
  name: 'Goal',
  targetAmount: 10000,
  currency: 'EUR',
  linkedAccountIds: [],
  manualCurrentAmount: 0,
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

describe('deriveGoal', () => {
  it('forecasts completion from the average monthly contribution', () => {
    const d = deriveGoal(goal({ targetAmount: 10000 }), 4000, 1000);
    expect(d.progressPct).toBeCloseTo(40);
    expect(d.remaining).toBe(6000);
    expect(d.monthsToComplete).toBe(6); // ceil(6000 / 1000)
    expect(d.estimatedDate).toBe(addMonths(todayIso(), 6));
    expect(d.status).toBe('no_target');
  });

  it('marks a goal achieved when funded', () => {
    const d = deriveGoal(goal({}), 10000, 500);
    expect(d.status).toBe('achieved');
    expect(d.progressPct).toBe(100);
    expect(d.remaining).toBe(0);
  });

  it('flags behind vs on track against a target date', () => {
    const soon = addMonths(todayIso(), 2);
    const far = addMonths(todayIso(), 24);
    expect(deriveGoal(goal({ targetDate: soon }), 4000, 1000).status).toBe('behind');
    expect(deriveGoal(goal({ targetDate: far }), 4000, 1000).status).toBe('on_track');
  });
});

describe('deriveMonthlyRates', () => {
  it('computes surplus and rates from salary', () => {
    const r = deriveMonthlyRates({ salary: 3000, expenses: 2000, saved: 800, invested: 200 });
    expect(r.surplus).toBe(1000);
    expect(r.savingsRate).toBeCloseTo(26.6667);
    expect(r.investmentRate).toBeCloseTo(6.6667);
  });
});
