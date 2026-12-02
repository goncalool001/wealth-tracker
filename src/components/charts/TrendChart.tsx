import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { hexAlpha } from '@/utils/color';
import { lineAxisLabels, pointLabel } from '@/utils/dateAxis';

export interface TrendPoint {
  /** YYYY-MM-DD, or YYYY-MM-DDTHH:mm for a 1D line. */
  date: string;
  value: number;
}

interface TrendChartProps {
  points: TrendPoint[];
  area?: boolean;
  /** Index into the chart palette. */
  colorIndex?: number;
  height?: number;
}

export function TrendChart({ points, area = false, colorIndex = 0, height = 280 }: TrendChartProps) {
  const theme = useChartTheme();
  const fmt = useFormatters();
  const color = theme.palette[colorIndex];

  const option: EChartsOption = {
    grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const d = arr[0];
        const v = typeof d.value === 'number' ? d.value : 0;
        return `${pointLabel(String(d.name), fmt.date)}<br/><b>${fmt.currency(v)}</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: points.map((p) => p.date),
      boundaryGap: false,
      axisLabel: {
        color: theme.textMuted,
        ...lineAxisLabels(points.map((p) => p.date), fmt),
      },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLabel: { color: theme.textMuted, formatter: (v: number) => fmt.currencyCompact(v) },
      splitLine: { lineStyle: { color: theme.splitLine } },
    },
    series: [
      {
        type: 'line',
        data: points.map((p) => Math.round(p.value * 100) / 100),
        smooth: false,
        showSymbol: false,
        lineStyle: { color, width: 2.5 },
        itemStyle: { color },
        areaStyle: area
          ? {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: hexAlpha(color, 0.35) },
                  { offset: 1, color: hexAlpha(color, 0.02) },
                ],
              },
            }
          : undefined,
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
