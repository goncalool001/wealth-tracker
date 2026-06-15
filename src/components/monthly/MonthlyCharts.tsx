import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { ChartCard } from '@/components/charts/ChartCard';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { deriveMonthlyRates, sortByMonth } from '@/services/calc/monthly';
import type { MonthlyEntry } from '@/types/monthly';

interface MonthlyChartsProps {
  entries: MonthlyEntry[];
}

export function MonthlyCharts({ entries }: MonthlyChartsProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const sorted = sortByMonth(entries);
  const labels = sorted.map((e) => fmt.month(e.month));

  const savingsRateOption: EChartsOption = {
    grid: { left: 8, right: 12, top: 16, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const d = arr[0];
        const v = typeof d.value === 'number' ? d.value : 0;
        return `${d.name}<br/><b>${v}%</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { color: theme.textMuted },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: theme.textMuted, formatter: (v: number) => `${v}%` },
      splitLine: { lineStyle: { color: theme.splitLine } },
    },
    series: [
      {
        type: 'bar',
        data: sorted.map((e) => Math.round(deriveMonthlyRates(e).savingsRate * 10) / 10),
        barWidth: '52%',
        itemStyle: { color: theme.palette[0], borderRadius: [6, 6, 0, 0] },
      },
    ],
  };

  const incomeExpenseOption: EChartsOption = {
    grid: { left: 8, right: 12, top: 30, bottom: 8, containLabel: true },
    legend: { top: 0, icon: 'circle', textStyle: { color: theme.textMuted } },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const header = arr.length > 0 ? String(arr[0].name) : '';
        const rows = arr
          .map((d) => {
            const v = typeof d.value === 'number' ? d.value : 0;
            return `${d.marker ?? ''} ${d.seriesName}: <b>${fmt.currency(v)}</b>`;
          })
          .join('<br/>');
        return `${header}<br/>${rows}`;
      },
    },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { color: theme.textMuted },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: theme.textMuted, formatter: (v: number) => fmt.currencyCompact(v) },
      splitLine: { lineStyle: { color: theme.splitLine } },
    },
    series: [
      {
        name: t('monthly.income'),
        type: 'bar',
        data: sorted.map((e) => e.salary),
        itemStyle: { color: theme.palette[1], borderRadius: [4, 4, 0, 0] },
      },
      {
        name: t('monthly.expenses'),
        type: 'bar',
        data: sorted.map((e) => e.expenses),
        itemStyle: { color: theme.palette[5], borderRadius: [4, 4, 0, 0] },
      },
    ],
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ChartCard title={t('monthly.charts.savingsRate')}>
        <Chart option={savingsRateOption} />
      </ChartCard>
      <ChartCard title={t('monthly.charts.incomeExpense')}>
        <Chart option={incomeExpenseOption} />
      </ChartCard>
    </div>
  );
}
