import { useMemo } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { runProjection } from '@/services/calc/projection';
import { computeFire } from '@/services/calc/fire';
import {
  scenariosForTab,
  scenarioProjectionInput,
  scenarioFireInput,
  type ScenarioKey,
} from '@/services/calc/scenarios';
import type { FireInput, ProjectionInput } from '@/services/calc/planning';
import type { FireInputsUi, InvestmentInputsUi } from '@/store/planningStore';

/** A projected line: yearly balances aligned to the base categories. */
export interface BaseOutcome {
  points: number[];
  endValue: number;
  /** Years to financial independence (FIRE tab only). */
  yearsToFi: number | null;
}

export interface ScenarioOutcome extends BaseOutcome {
  key: ScenarioKey;
}

export interface ScenariosResult {
  categories: number[];
  base: BaseOutcome;
  scenarios: ScenarioOutcome[];
}

const EMPTY: ScenariosResult = {
  categories: [],
  base: { points: [], endValue: 0, yearsToFi: null },
  scenarios: [],
};

/** Investment scenarios — extra balance lines (nominal) for the active keys. */
export function useInvestmentScenarios(
  investment: InvestmentInputsUi,
  active: ScenarioKey[],
): ScenariosResult {
  const debounced = useDebouncedValue(investment);
  const activeKey = active.join(',');
  return useMemo(() => {
    if (active.length === 0) return EMPTY;
    const base: ProjectionInput = {
      startingAmount: debounced.startingAmount,
      annualReturn: debounced.returnPct / 100,
      years: debounced.years,
      schedule: debounced.schedule,
      annualInflation: debounced.inflationPct / 100,
      monthlySalary: debounced.monthlySalary,
      annualSalaryGrowth: debounced.salaryGrowthPct / 100,
    };
    const baseRes = runProjection(base);
    const defs = scenariosForTab('investment').filter((d) => active.includes(d.key));
    const scenarios: ScenarioOutcome[] = defs.map((d) => {
      const res = runProjection(scenarioProjectionInput(base, d));
      return {
        key: d.key,
        points: res.series.map((p) => p.balanceNominal),
        endValue: res.endBalanceNominal,
        yearsToFi: null,
      };
    });
    return {
      categories: baseRes.series.map((p) => Math.round(p.year)),
      base: {
        points: baseRes.series.map((p) => p.balanceNominal),
        endValue: baseRes.endBalanceNominal,
        yearsToFi: null,
      },
      scenarios,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, activeKey]);
}

/** FIRE scenarios — extra real-balance lines + years-to-FI for the active keys. */
export function useFireScenarios(fire: FireInputsUi, active: ScenarioKey[]): ScenariosResult {
  const debounced = useDebouncedValue(fire);
  const activeKey = active.join(',');
  return useMemo(() => {
    if (active.length === 0) return EMPTY;
    const base: FireInput = {
      currentInvested: debounced.currentInvested,
      annualExpenses: debounced.annualExpenses,
      swr: debounced.swrPct / 100,
      realReturn: debounced.realReturnPct / 100,
      currentAge: debounced.currentAge,
      targetFiAge: debounced.targetFiAge,
      schedule: debounced.schedule,
      monthlySalary: debounced.monthlySalary,
    };
    const baseRes = computeFire(base);
    const defs = scenariosForTab('fire').filter((d) => active.includes(d.key));
    const scenarios: ScenarioOutcome[] = defs.map((d) => {
      const res = computeFire(scenarioFireInput(base, d));
      return {
        key: d.key,
        points: res.projection.series.map((p) => p.balanceReal),
        endValue: res.projection.endBalanceReal,
        yearsToFi: res.yearsToFi,
      };
    });
    return {
      categories: baseRes.projection.series.map((p) => Math.round(p.year)),
      base: {
        points: baseRes.projection.series.map((p) => p.balanceReal),
        endValue: baseRes.projection.endBalanceReal,
        yearsToFi: baseRes.yearsToFi,
      },
      scenarios,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, activeKey]);
}
