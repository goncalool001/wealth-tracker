import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { sortByMonth } from '@/services/calc/monthly';
import type { MonthlyEntry } from '@/types/monthly';

interface IncomeExpenseChartProps {
  entries: MonthlyEntry[];
  height?: number;
}

export function IncomeExpenseChart({ entries, height = 280 }: IncomeExpenseChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();
  const sorted = sortByMonth(entries);

  const option: EChartsOption = {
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
      data: sorted.map((e) => fmt.month(e.month)),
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

  return <Chart option={option} height={height} />;
}
