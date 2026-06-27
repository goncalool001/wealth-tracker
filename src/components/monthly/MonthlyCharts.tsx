import { useTranslation } from 'react-i18next';
import { ChartCard } from '@/components/charts/ChartCard';
import { SavingsRateChart } from '@/components/charts/SavingsRateChart';
import { IncomeExpenseChart } from '@/components/charts/IncomeExpenseChart';
import { NetDeployedChart } from '@/components/charts/NetDeployedChart';
import type { MonthlyComputed } from '@/services/derive';

interface MonthlyChartsProps {
  rows: MonthlyComputed[];
}

export function MonthlyCharts({ rows }: MonthlyChartsProps) {
  const { t } = useTranslation();
  const hasDeployment = rows.some((r) => r.investedEur > 0 || r.soldEur > 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t('monthly.charts.savingsRate')}>
          <SavingsRateChart rows={rows} />
        </ChartCard>
        <ChartCard title={t('monthly.charts.incomeExpense')}>
          <IncomeExpenseChart rows={rows} />
        </ChartCard>
      </div>
      {hasDeployment && (
        <ChartCard title={t('monthly.charts.netDeployed')}>
          <NetDeployedChart rows={rows} />
        </ChartCard>
      )}
    </div>
  );
}
