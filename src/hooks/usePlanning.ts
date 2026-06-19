import { useMemo } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { computeFire } from '@/services/calc/fire';
import { solveProjection } from '@/services/calc/solver';
import type { FireInput, FireResult, ProjectionInput, SolveResult } from '@/services/calc/planning';
import type { FireInputsUi, InvestmentInputsUi } from '@/store/planningStore';

/** Live, debounced FIRE computation. */
export function useFirePlan(fire: FireInputsUi): FireResult {
  const debounced = useDebouncedValue(fire);
  return useMemo(() => {
    const input: FireInput = {
      currentInvested: debounced.currentInvested,
      annualExpenses: debounced.annualExpenses,
      swr: debounced.swrPct / 100,
      realReturn: debounced.realReturnPct / 100,
      currentAge: debounced.currentAge,
      targetFiAge: debounced.targetFiAge,
      schedule: debounced.schedule,
      monthlySalary: debounced.monthlySalary,
    };
    return computeFire(input);
  }, [debounced]);
}

/** Live, debounced Investment projection / solve. */
export function useInvestmentPlan(investment: InvestmentInputsUi): SolveResult {
  const debounced = useDebouncedValue(investment);
  return useMemo(() => {
    const base: ProjectionInput = {
      startingAmount: debounced.startingAmount,
      annualReturn: debounced.returnPct / 100,
      years: debounced.years,
      schedule: debounced.schedule,
      annualInflation: debounced.inflationPct / 100,
      monthlySalary: debounced.monthlySalary,
      annualSalaryGrowth: debounced.salaryGrowthPct / 100,
    };
    return solveProjection(debounced.solveFor, debounced.targetEnd, base);
  }, [debounced]);
}
