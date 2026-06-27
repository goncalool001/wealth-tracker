import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed } from '@/services/derive';

interface NetDeployedChartProps {
  rows: MonthlyComputed[];
  height?: number;
}

/** Net cash deployed into investments (Buys − Sells) per month. */
export function NetDeployedChart({ rows, height = 240 }: NetDeployedChartProps) {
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
        data: rows.map((r) => Math.round(r.netDeployedEur)),
        barWidth: '52%',
        itemStyle: { color: theme.palette[2], borderRadius: [6, 6, 0, 0] },
        label: {
          show: true,
          position: 'top',
          color: theme.text,
          fontSize: 11,
          formatter: (p) => fmt.currencyCompact(typeof p.value === 'number' ? p.value : 0),
        },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
