import { useTranslation } from 'react-i18next';
import { ChartCard } from '@/components/charts/ChartCard';
import { SavingsRateChart } from '@/components/charts/SavingsRateChart';
import { IncomeExpenseChart } from '@/components/charts/IncomeExpenseChart';
import type { MonthlyEntry } from '@/types/monthly';

interface MonthlyChartsProps {
  entries: MonthlyEntry[];
}

export function MonthlyCharts({ entries }: MonthlyChartsProps) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard title={t('monthly.charts.savingsRate')}>
        <SavingsRateChart entries={entries} />
      </ChartCard>
      <ChartCard title={t('monthly.charts.incomeExpense')}>
        <IncomeExpenseChart entries={entries} />
      </ChartCard>
    </div>
  );
}
