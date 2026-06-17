import { describe, expect, it } from 'vitest';
import { computeFire } from '@/services/calc/fire';
import type { FireInput } from '@/services/calc/planning';

const base: FireInput = {
  currentInvested: 100_000,
  annualExpenses: 40_000,
  swr: 0.04,
  realReturn: 0.05,
  currentAge: 30,
  targetFiAge: 60,
  schedule: [], // no contributions for the hand-checked example
};

describe('computeFire', () => {
  it('computes FIRE number, progress and a hand-checked time-to-FI', () => {
    const r = computeFire(base);
    expect(r.fireNumber).toBe(1_000_000); // 40k / 4%
    expect(r.progressPct).toBeCloseTo(10, 6); // 100k / 1M
    expect(r.alreadyFi).toBe(false);
    // 100k → 1M at 5% real (monthly compounding): (1.05)^(m/12) ≥ 10 ⇒ m = 567.
    expect(r.monthsToFi).toBe(567);
    expect(r.yearsToFi).toBeCloseTo(47.25, 2);
    expect(r.fiAge).toBeCloseTo(77.25, 2);
  });

  it('computes Coast FIRE for a target age', () => {
    const r = computeFire(base);
    expect(r.coastFireNumber).toBeCloseTo(1_000_000 / 1.05 ** 30, 0);
    expect(r.coastReached).toBe(false); // 100k < ~231k
  });

  it('flags an already-FI portfolio', () => {
    const r = computeFire({ ...base, currentInvested: 1_200_000 });
    expect(r.alreadyFi).toBe(true);
    expect(r.monthsToFi).toBe(0);
    expect(r.yearsToFi).toBe(0);
  });
});
