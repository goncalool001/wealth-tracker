import { useMemo } from 'react';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import type { PlanningDefaults } from '@/store/planningStore';

const FALLBACK: PlanningDefaults = {
  currentInvested: 10_000,
  monthlySalary: 3_000,
  monthlyExpenses: 2_000,
  annualSavings: 12_000,
};

export interface UsePlanningDefaults {
  defaults: PlanningDefaults;
  /** True when derived from real app data (not the fallback). */
  hasData: boolean;
  isLoading: boolean;
}

/**
 * Derives prefill values for the calculators from the shared derivation layer:
 * current invested + the latest month's income/expenses, and annual savings from
 * the trailing-average net monthly savings. Falls back to labelled defaults when
 * there's no data (demo / empty).
 */
export function usePlanningDefaults(): UsePlanningDefaults {
  const { finance, isLoading } = useDerivedFinance();

  return useMemo(() => {
    const investedEur = finance.accountTotals.totalInvestedEur;
    const invested = investedEur > 0 ? investedEur : finance.netWorth.netWorthEur;
    const latest = finance.monthly.latest;
    const avgSavings = finance.monthly.avgMonthlySavings;
    const hasData = invested > 0 || latest !== null;

    const defaults: PlanningDefaults = hasData
      ? {
          currentInvested: invested > 0 ? Math.round(invested) : FALLBACK.currentInvested,
          monthlySalary: latest ? Math.round(latest.incomeEur) : FALLBACK.monthlySalary,
          monthlyExpenses:
            latest && latest.expensesEur !== null
              ? Math.round(latest.expensesEur)
              : FALLBACK.monthlyExpenses,
          annualSavings: avgSavings > 0 ? Math.round(avgSavings * 12) : FALLBACK.annualSavings,
        }
      : FALLBACK;

    return { defaults, hasData, isLoading };
  }, [finance, isLoading]);
}
