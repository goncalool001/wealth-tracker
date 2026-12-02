import { useTranslation } from 'react-i18next';
import { ChartCard } from '@/components/charts/ChartCard';
import { SavingsRateChart } from '@/components/charts/SavingsRateChart';
import { IncomeExpenseChart } from '@/components/charts/IncomeExpenseChart';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { useChartTheme } from '@/hooks/useChartTheme';
import type { MonthlyComputed } from '@/services/derive';

interface MonthlyChartsProps {
  rows: MonthlyComputed[];
  /** There are loans: debt repaid is shown even in months it is 0. */
  hasLoans?: boolean;
}

export function MonthlyCharts({ rows, hasLoans = false }: MonthlyChartsProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const hasDeployment = rows.some((r) => r.investedEur > 0 || r.soldEur > 0);
  const hasDebt = hasLoans || rows.some((r) => r.debtRepaidEur > 0);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard title={t('monthly.charts.savingsRate')}>
        <SavingsRateChart rows={rows} />
      </ChartCard>
      <ChartCard title={t('monthly.charts.incomeExpense')}>
        <IncomeExpenseChart rows={rows} showDebt={hasLoans} />
      </ChartCard>
      {hasDeployment && (
        <ChartCard title={t('monthly.charts.netDeployed')}>
          <MonthlyBarChart rows={rows} value={(r) => r.netDeployedEur} color={theme.palette[2]} />
        </ChartCard>
      )}
      {hasDebt && (
        <ChartCard title={t('monthly.charts.debtRepaid')}>
          <MonthlyBarChart rows={rows} value={(r) => r.debtRepaidEur} color={theme.ramp[1]} />
        </ChartCard>
      )}
    </div>
  );
}
