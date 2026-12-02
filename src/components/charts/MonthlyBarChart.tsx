import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed } from '@/services/derive';

interface MonthlyBarChartProps {
  rows: MonthlyComputed[];
  /** The month's figure (EUR). */
  value: (row: MonthlyComputed) => number;
  color: string;
  height?: number;
}

/** One figure per month as labelled bars (net invested, debt repaid…). */
export function MonthlyBarChart({ rows, value, color, height = 240 }: MonthlyBarChartProps) {
  const theme = useChartTheme();
  const fmt = useFormatters();
  // Whole euros under 1,000 (a €33 instalment reads better than "€0.03k").
  const label = (v: number) =>
    Math.abs(v) < 1000 ? fmt.currency(v, 'EUR', { maximumFractionDigits: 0 }) : fmt.currencyCompact(v);

  const option: EChartsOption = {
    grid: { left: 8, right: 12, top: 20, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const d = arr[0];
        const v = typeof d.value === 'number' ? d.value : 0;
        return `${d.name}<br/><b>${fmt.currency(v)}</b>`;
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
        type: 'bar',
        data: rows.map((r) => Math.round(value(r) * 100) / 100),
        barWidth: '52%',
        itemStyle: { color, borderRadius: [6, 6, 0, 0] },
        label: {
          show: true,
          position: 'top',
          color: theme.text,
          fontSize: 11,
          formatter: (p) => {
            const v = typeof p.value === 'number' ? p.value : 0;
            return v === 0 ? '' : label(v);
          },
        },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
