import { useMemo } from 'react';
import { useNetWorth } from '@/hooks/useNetWorth';
import { useMonthly } from '@/hooks/useMonthly';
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
 * Derives sensible prefill values for the calculators from the app's net worth
 * and the latest Monthly Finance entry; falls back to labelled defaults when
 * there's no data (demo / empty).
 */
export function usePlanningDefaults(): UsePlanningDefaults {
  const { netWorth, portfolioSummary, isLoading: nwLoading } = useNetWorth();
  const { data: monthlyData, isLoading: monthlyLoading } = useMonthly();

  return useMemo(() => {
    const months = monthlyData ?? [];
    const latest =
      months.length > 0 ? [...months].sort((a, b) => b.month.localeCompare(a.month))[0] : null;
    const invested =
      portfolioSummary.totalValueEur > 0 ? portfolioSummary.totalValueEur : netWorth.netWorthEur;
    const hasData = invested > 0 || latest !== null;

    const defaults: PlanningDefaults = hasData
      ? {
          currentInvested: invested > 0 ? Math.round(invested) : FALLBACK.currentInvested,
          monthlySalary: latest ? Math.round(latest.salary) : FALLBACK.monthlySalary,
          monthlyExpenses: latest ? Math.round(latest.expenses) : FALLBACK.monthlyExpenses,
          annualSavings: latest
            ? Math.round((latest.saved + latest.invested) * 12)
            : FALLBACK.annualSavings,
        }
      : FALLBACK;

    return { defaults, hasData, isLoading: nwLoading || monthlyLoading };
  }, [monthlyData, netWorth, portfolioSummary, nwLoading, monthlyLoading]);
}
