import { describe, expect, it } from 'vitest';
import { contributionToReach, deriveGoal, monthlyRateFor, monthsToReach } from '@/services/calc/goals';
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

  it('has no forecast, not "behind", when there is no pace yet', () => {
    const d = deriveGoal(goal({ targetDate: addMonths(todayIso(), 3) }), 8800, 0);
    expect(d.status).toBe('no_forecast');
    expect(d.estimatedDate).toBeNull();
    expect(d.onTrack).toBe(true);
  });

  it('says how much per month the target date needs', () => {
    const d = deriveGoal(goal({ targetDate: addMonths(todayIso(), 4) }), 8800, 100);
    expect(d.status).toBe('behind');
    // ~1,200 over ~4 months.
    expect(d.requiredMonthly).toBeGreaterThan(280);
    expect(d.requiredMonthly).toBeLessThan(320);
    expect(deriveGoal(goal({}), 8800, 100).requiredMonthly).toBeNull();
  });

  it('compounds an expected return on top of contributions', () => {
    const r = monthlyRateFor(7);
    expect((1 + r) ** 12).toBeCloseTo(1.07, 10);
    // 10k from 8.8k at 335/month: 4 months either way over so short a span...
    expect(monthsToReach(8822.86, 10000, 334.72, 0)).toBe(4);
    expect(monthsToReach(8822.86, 10000, 334.72, r)).toBe(4);
    // ...but growth matters over years: 0 → 100k at 500/month.
    expect(monthsToReach(0, 100000, 500, 0)).toBe(200);
    expect(monthsToReach(0, 100000, 500, r)).toBeLessThan(140);
    // Needed per month falls when the balance grows on its own.
    expect(contributionToReach(8822.86, 10000, 2.66, r)).toBeLessThan(contributionToReach(8822.86, 10000, 2.66, 0));
  });

  it('forecasts from growth alone when there are no contributions', () => {
    const d = deriveGoal(goal({}), 9000, 0, { annualReturnPct: 5 });
    expect(d.monthsToComplete).toBe(26); // 9000 × 1.05^(26/12) ≥ 10,000
    expect(d.estimatedDate).not.toBeNull();
  });

  it("takes a payoff goal's date from the loan schedule", () => {
    const target = addMonths(todayIso(), 12);
    const late = deriveGoal(goal({ targetDate: target }), 500, 0, {
      payoff: { payoffDate: addMonths(todayIso(), 75), requiredMonthly: 160 },
    });
    expect(late.status).toBe('behind');
    expect(late.requiredMonthly).toBe(160);
    const never = deriveGoal(goal({ targetDate: target }), 0, 0, { payoff: { payoffDate: null, requiredMonthly: null } });
    expect(never.status).toBe('behind');
  });
});
