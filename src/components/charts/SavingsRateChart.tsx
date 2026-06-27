import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed } from '@/services/derive';

interface SavingsRateChartProps {
  rows: MonthlyComputed[];
  height?: number;
}

export function SavingsRateChart({ rows, height = 280 }: SavingsRateChartProps) {
  const theme = useChartTheme();
  const fmt = useFormatters();

  const option: EChartsOption = {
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
      data: rows.map((r) => fmt.month(r.month)),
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
        data: rows.map((r) => (r.savingsRate === null ? null : Math.round(r.savingsRate * 10) / 10)),
        barWidth: '52%',
        itemStyle: { color: theme.palette[0], borderRadius: [6, 6, 0, 0] },
        label: {
          show: true,
          position: 'top',
          color: theme.text,
          fontSize: 11,
          fontWeight: 'bold',
          formatter: (p) => (typeof p.value === 'number' ? `${p.value}%` : ''),
        },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
