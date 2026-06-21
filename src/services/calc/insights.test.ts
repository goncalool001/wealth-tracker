import { describe, expect, it } from 'vitest';
import { runProjection } from '@/services/calc/projection';
import { computeFire } from '@/services/calc/fire';
import { deriveInvestmentInsights, deriveFireInsights } from '@/services/calc/insights';
import type { FireInput, ProjectionInput } from '@/services/calc/planning';

const monthlyPhase = (value: number, toYear: number) =>
  ({ fromYear: 1, toYear, mode: 'amount', value, frequency: 'monthly', timing: 'end' }) as const;

describe('deriveInvestmentInsights', () => {
  const input: ProjectionInput = {
    startingAmount: 10_000,
    annualReturn: 0.07,
    years: 30,
    schedule: [monthlyPhase(500, 30)],
  };
  const insights = deriveInvestmentInsights(input, runProjection(input));

  it('always reports the growth split', () => {
    const g = insights.find((i) => i.key === 'growthSplit');
    expect(g).toBeDefined();
    expect(g!.params.growthPct).toBeGreaterThan(0);
    expect(g!.params.growthPct).toBeLessThanOrEqual(100);
  });

  it('reports a positive contribution impact for +€100/mo', () => {
    const c = insights.find((i) => i.key === 'contribInvest');
    expect(c).toBeDefined();
    expect(c!.params.delta).toBeGreaterThan(0);
  });
});

describe('deriveFireInsights', () => {
  const input: FireInput = {
    currentInvested: 100_000,
    annualExpenses: 40_000,
    swr: 0.04,
    realReturn: 0.05,
    currentAge: 30,
    targetFiAge: 60,
    schedule: [monthlyPhase(1_000, 40)],
  };
  const insights = deriveFireInsights(input, computeFire(input));

  it('reports progress and a coast status', () => {
    expect(insights.find((i) => i.key === 'progress')).toBeDefined();
    expect(
      insights.some((i) => i.key === 'coastReached' || i.key === 'coastPending'),
    ).toBe(true);
  });

  it('reports that extra saving brings FI sooner', () => {
    const c = insights.find((i) => i.key === 'contribFire');
    expect(c).toBeDefined();
    expect(c!.params.months).toBeGreaterThan(0);
  });
});
