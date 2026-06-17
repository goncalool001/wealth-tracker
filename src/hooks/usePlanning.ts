import { useMemo } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { computeFire } from '@/services/calc/fire';
import { solveProjection } from '@/services/calc/solver';
import { validateSchedule } from '@/services/calc/projection';
import type {
  FireInput,
  FireResult,
  ProjectionInput,
  ScheduleIssue,
  SolveResult,
} from '@/services/calc/planning';
import type { FireInputsUi, InvestmentInputsUi } from '@/store/planningStore';

/** Live, debounced FIRE computation + schedule validation. */
export function useFirePlan(fire: FireInputsUi): { result: FireResult; issues: ScheduleIssue[] } {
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
    // FIRE has no fixed horizon, so only range/overlap/gap are validated.
    return { result: computeFire(input), issues: validateSchedule(debounced.schedule, 0) };
  }, [debounced]);
}

/** Live, debounced Investment projection/solve + schedule validation. */
export function useInvestmentPlan(investment: InvestmentInputsUi): {
  result: SolveResult;
  issues: ScheduleIssue[];
} {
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
    return {
      result: solveProjection(debounced.solveFor, debounced.targetEnd, base),
      issues: validateSchedule(debounced.schedule, Math.round(debounced.years)),
    };
  }, [debounced]);
}
