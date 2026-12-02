import { useTranslation } from 'react-i18next';
import { useIsPhone } from '@/hooks/useMediaQuery';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { hexAlpha } from '@/utils/color';
import type { MonthlyComputed } from '@/services/derive';

interface IncomeExpenseChartProps {
  rows: MonthlyComputed[];
  /** Show the debt-repaid part even in months where it is 0 (there are loans). */
  showDebt?: boolean;
  height?: number;
}

/**
 * Where each month's income went: spending, cash kept, money invested and
 * loan capital repaid, stacked to the month's income (a month that drew down
 * cash shows that part below the axis).
 */
export function IncomeExpenseChart({ rows, showDebt = false, height = 280 }: IncomeExpenseChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();
  const hasDebt = showDebt || rows.some((r) => r.debtRepaidEur > 0);
  const onData = theme.dark ? '#0a0a0a' : '#ffffff';
  // A phone's bars are too narrow for a figure in each segment: the totals stay.
  const phone = useIsPhone();

  // A segment is labelled only when it is big enough to hold its figure.
  const labelFor = (color: string) => ({
    show: !phone,
    position: 'inside' as const,
    color,
    fontSize: 11,
    formatter: (p: { value: unknown; dataIndex: number }) => {
      const v = typeof p.value === 'number' ? p.value : 0;
      const income = rows[p.dataIndex]?.incomeEur ?? 0;
      return income > 0 && v / income >= 0.12 ? fmt.currencyCompact(v) : '';
    },
  });

  const parts = [
    {
      name: t('monthly.expenses'),
      data: rows.map((r) => (r.expensesEur === null ? null : Math.round(r.expensesEur))),
      color: theme.ramp[4],
      label: theme.text,
    },
    {
      name: t('monthly.keptAsCash'),
      data: rows.map((r) => (r.deltaCashEur === null ? null : Math.round(r.deltaCashEur))),
      color: hexAlpha(theme.palette[0], 0.45),
      label: theme.text,
    },
    {
      name: t('monthly.invested'),
      data: rows.map((r) => Math.round(r.netDeployedEur)),
      color: theme.palette[0],
      label: onData,
    },
    ...(hasDebt
      ? [
          {
            name: t('monthly.debtRepaidSeries'),
            data: rows.map((r) => Math.round(r.debtRepaidEur)),
            color: theme.ramp[1],
            label: theme.dark ? '#0a0a0a' : '#ffffff',
          },
        ]
      : []),
  ];

  const option: EChartsOption = {
    grid: { left: 8, right: 12, top: 30, bottom: 8, containLabel: true },
    legend: {
      top: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: theme.textMuted },
      data: parts.map((p) => p.name),
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = (Array.isArray(p) ? p : [p]).filter((d) => d.seriesName !== '__total');
        const row = rows[arr[0]?.dataIndex ?? 0];
        const header = arr.length > 0 ? String(arr[0].name) : '';
        const lines = arr
          .map((d) => {
            const v = typeof d.value === 'number' ? d.value : 0;
            return `${d.marker ?? ''} ${d.seriesName}: <b>${fmt.currency(v)}</b>`;
          })
          .join('<br/>');
        const income = row ? `${t('monthly.income')}: <b>${fmt.currency(row.incomeEur)}</b><br/>` : '';
        return `${header}<br/>${income}${lines}`;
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
      ...parts.map((p) => ({
        name: p.name,
        type: 'bar' as const,
        stack: 'income',
        data: p.data,
        itemStyle: { color: p.color },
        label: labelFor(p.label),
      })),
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
            return row && row.savingsEur !== null ? fmt.currencyCompact(Math.round(row.incomeEur)) : '';
          },
        },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
