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

  const expensesName = t('monthly.expenses');
  const savingsName = t('monthly.savings');

  const option: EChartsOption = {
    grid: { left: 8, right: 12, top: 30, bottom: 8, containLabel: true },
    legend: { top: 0, icon: 'circle', textStyle: { color: theme.textMuted }, data: [expensesName, savingsName] },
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
        name: expensesName,
        type: 'bar',
        stack: 'income',
        data: rows.map((r) => (r.expensesEur === null ? null : Math.round(r.expensesEur))),
        itemStyle: { color: theme.ramp[4], borderRadius: 0 },
        label: {
          show: true,
          position: 'inside',
          color: theme.text,
          fontSize: 11,
          formatter: (p) => {
            const v = typeof p.value === 'number' ? p.value : 0;
            return v > 0 ? fmt.currencyCompact(v) : '';
          },
        },
      },
      {
        name: savingsName,
        type: 'bar',
        stack: 'income',
        data: rows.map((r) => (r.savingsEur === null ? null : Math.round(r.savingsEur))),
        itemStyle: { color: theme.palette[0], borderRadius: [4, 4, 0, 0] },
        label: {
          show: true,
          position: 'inside',
          // Reads at 4.5:1+ on the data hue in each theme.
          color: theme.dark ? '#0a0a0a' : '#ffffff',
          fontSize: 11,
          formatter: (p) => {
            const v = typeof p.value === 'number' ? p.value : 0;
            return v > 0 ? fmt.currencyCompact(v) : '';
          },
        },
      },
      {
        // Zero-height series at the top of the stack: carries the income total label.
        name: '__total',
        type: 'bar',
        stack: 'income',
        data: rows.map(() => 0),
        itemStyle: { color: 'transparent' },
        tooltip: { show: false },
        silent: true,
        label: {
          show: true,
          position: 'top',
          color: theme.text,
          fontSize: 11,
          fontWeight: 'bold',
          formatter: (p) => {
            const row = rows[p.dataIndex];
            // No total for months still awaiting their end balance.
            return row && row.savingsEur !== null
              ? fmt.currencyCompact(Math.round(row.incomeEur))
              : '';
          },
        },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
