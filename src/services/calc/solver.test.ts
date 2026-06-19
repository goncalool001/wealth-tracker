import { describe, expect, it } from 'vitest';
import { solveProjection } from '@/services/calc/solver';
import type { ContributionPhase, ProjectionInput } from '@/services/calc/planning';

const uniformPhase = (value: number): ContributionPhase => ({
  fromYear: 1,
  toYear: 99,
  mode: 'amount',
  value,
  frequency: 'monthly',
  timing: 'end',
});

describe('solveProjection', () => {
  it('solves for the return rate (1000 → 1120 in 1y ⇒ 12%)', () => {
    const base: ProjectionInput = { startingAmount: 1000, annualReturn: 0, years: 1, schedule: [] };
    const result = solveProjection('returnRate', 1120, base);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBeCloseTo(0.12, 4);
  });

  it('solves for the monthly contribution (0 → 1200 in 1y at 0% ⇒ €100/mo)', () => {
    const base: ProjectionInput = {
      startingAmount: 0,
      annualReturn: 0,
      years: 1,
      schedule: [uniformPhase(0)],
    };
    const result = solveProjection('contribution', 1200, base);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBeCloseTo(100, 3);
  });

  it('solves for the investment length (1000 @ 12% → 1254.4 ⇒ ~2y)', () => {
    const base: ProjectionInput = { startingAmount: 1000, annualReturn: 0.12, years: 1, schedule: [] };
    const result = solveProjection('years', 1000 * 1.12 ** 2, base);
    expect(result.ok).toBe(true);
    // Length is inherently month-granular (the engine steps monthly).
    if (result.ok) expect(result.value).toBeCloseTo(2, 1);
  });

  it('returns the forward result when solving for the end amount', () => {
    const base: ProjectionInput = { startingAmount: 1000, annualReturn: 0.12, years: 1, schedule: [] };
    const result = solveProjection('endAmount', 0, base);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBeCloseTo(1120, 6);
  });

  it('clamps to the closest achievable value when the target is out of range', () => {
    const base: ProjectionInput = { startingAmount: 1000, annualReturn: 0, years: 1, schedule: [] };
    // Min achievable end (return -95%) is 50; 40 is unreachable → clamp to the bound.
    const result = solveProjection('returnRate', 40, base);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.clamped).toBe(true);
      expect(result.value).toBeCloseTo(-0.95, 2);
    }
  });

  it('refuses to solve contribution for a multi-phase schedule', () => {
    const base: ProjectionInput = {
      startingAmount: 0,
      annualReturn: 0,
      years: 2,
      schedule: [
        { fromYear: 1, toYear: 1, mode: 'amount', value: 100, frequency: 'monthly', timing: 'end' },
        { fromYear: 2, toYear: 2, mode: 'amount', value: 200, frequency: 'monthly', timing: 'end' },
      ],
    };
    expect(solveProjection('contribution', 5000, base)).toEqual({ ok: false, reason: 'unsupported' });
  });
});
