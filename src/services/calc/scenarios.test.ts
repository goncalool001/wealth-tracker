import { describe, expect, it } from 'vitest';
import { runProjection } from '@/services/calc/projection';
import { computeFire } from '@/services/calc/fire';
import {
  SCENARIOS,
  scenariosForTab,
  scenarioProjectionInput,
  scenarioFireInput,
} from '@/services/calc/scenarios';
import type { FireInput, ProjectionInput } from '@/services/calc/planning';

const monthlyPhase = (value: number, toYear: number) =>
  ({ fromYear: 1, toYear, mode: 'amount', value, frequency: 'monthly', timing: 'end' }) as const;

const projBase: ProjectionInput = {
  startingAmount: 10_000,
  annualReturn: 0.07,
  years: 30,
  schedule: [monthlyPhase(500, 30)],
};

const fireBase: FireInput = {
  currentInvested: 100_000,
  annualExpenses: 40_000,
  swr: 0.04,
  realReturn: 0.05,
  currentAge: 30,
  targetFiAge: 60,
  schedule: [monthlyPhase(1_000, 40)],
};

const def = (key: string) => SCENARIOS.find((s) => s.key === key)!;

describe('scenarios', () => {
  it('applies the right scenarios per tab', () => {
    expect(scenariosForTab('investment').map((s) => s.key)).toEqual([
      'plus100',
      'plus500',
      'higherReturn',
    ]);
    // lowerExpenses is FIRE-only
    expect(scenariosForTab('fire').map((s) => s.key)).toContain('lowerExpenses');
  });

  it('+€100/mo raises the end balance', () => {
    const baseEnd = runProjection(projBase).endBalanceNominal;
    const scEnd = runProjection(scenarioProjectionInput(projBase, def('plus100'))).endBalanceNominal;
    expect(scEnd).toBeGreaterThan(baseEnd);
  });

  it('+1% return raises the end balance', () => {
    const baseEnd = runProjection(projBase).endBalanceNominal;
    const scEnd = runProjection(
      scenarioProjectionInput(projBase, def('higherReturn')),
    ).endBalanceNominal;
    expect(scEnd).toBeGreaterThan(baseEnd);
    expect(scenarioProjectionInput(projBase, def('higherReturn')).annualReturn).toBeCloseTo(0.08, 6);
  });

  it('−10% expenses lowers the FIRE number and reaches FI sooner', () => {
    const base = computeFire(fireBase);
    const scInput = scenarioFireInput(fireBase, def('lowerExpenses'));
    const sc = computeFire(scInput);
    expect(scInput.annualExpenses).toBeCloseTo(36_000, 6);
    expect(sc.fireNumber).toBeLessThan(base.fireNumber);
    expect(sc.monthsToFi!).toBeLessThan(base.monthsToFi!);
  });

  it('extra saving reaches FI sooner', () => {
    const base = computeFire(fireBase);
    const sc = computeFire(scenarioFireInput(fireBase, def('plus500')));
    expect(sc.monthsToFi!).toBeLessThan(base.monthsToFi!);
  });
});
