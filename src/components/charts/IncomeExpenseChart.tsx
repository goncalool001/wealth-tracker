import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed } from '@/services/derive';

interface IncomeExpenseChartProps {
  rows: MonthlyComputed[];
  height?: number;
}

/** Stacked expenses + savings per month — the two stack to that month's income. */
export function IncomeExpenseChart({ rows, height = 280 }: IncomeExpenseChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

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
        const rows_ = arr
          .map((d) => {
            const v = typeof d.value === 'number' ? d.value : 0;
            return `${d.marker ?? ''} ${d.seriesName}: <b>${fmt.currency(v)}</b>`;
          })
          .join('<br/>');
        return `${header}<br/>${rows_}`;
      },
    },
    xAxis: {
      type: 'category',
      data: rows.map((r) => fmt.month(r.month)),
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
        name: t('monthly.expenses'),
        type: 'bar',
        stack: 'income',
        data: rows.map((r) => Math.round(r.expensesEur ?? 0)),
        itemStyle: { color: theme.palette[5], borderRadius: [0, 0, 4, 4] },
      },
      {
        name: t('monthly.savings'),
        type: 'bar',
        stack: 'income',
        data: rows.map((r) => Math.round(r.savingsEur ?? 0)),
        itemStyle: { color: theme.palette[1], borderRadius: [4, 4, 0, 0] },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
