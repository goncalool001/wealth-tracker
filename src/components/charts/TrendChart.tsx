import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';

export interface TrendPoint {
  /** YYYY-MM-DD */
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

/** Append a 0–1 alpha to a #rrggbb hex colour. */
function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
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
        return `${fmt.date(String(d.name))}<br/><b>${fmt.currency(v)}</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: points.map((p) => p.date),
      boundaryGap: false,
      axisLabel: {
        color: theme.textMuted,
        // Thin daily labels down to ~7 evenly spaced months.
        interval: Math.max(0, Math.floor(points.length / 7)),
        formatter: (v: string) => fmt.month(String(v).slice(0, 7)),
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
        smooth: true,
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
                  { offset: 0, color: withAlpha(color, 0.35) },
                  { offset: 1, color: withAlpha(color, 0.02) },
                ],
              },
            }
          : undefined,
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
