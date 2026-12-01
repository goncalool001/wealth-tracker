import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { hexAlpha } from '@/utils/color';

export interface ProjectionLine {
  name: string;
  /** Resolved hex colour. */
  color: string;
  points: number[];
  dashed?: boolean;
  /** Render a soft gradient area under the line. */
  area?: boolean;
  /** Label drawn at the line's end (e.g. the final value). */
  endLabel?: string;
}

export interface ReferenceLine {
  axis: 'x' | 'y';
  value: number;
  label: string;
  color?: string;
}

export interface MilestoneMarker {
  x: number;
  y: number;
  label: string;
  color?: string;
}

interface ProjectionChartProps {
  /** X-axis category values (years). */
  categories: Array<number | string>;
  lines: ProjectionLine[];
  references?: ReferenceLine[];
  milestones?: MilestoneMarker[];
  height?: number | string;
  showLegend?: boolean;
  /** Format an x-axis tick (default `${v}y`). */
  xFormatter?: (v: number | string) => string;
  /** Tooltip header for an x value (default `Year {v}`). */
  tooltipTitle?: (v: number | string) => string;
}

/**
 * Configurable line projection chart: one or more lines (gradient area, dashed
 * scenarios), dashed reference lines, milestone pins, themed tooltip + axes.
 * Used by the FIRE projection and scenario overlays.
 */
export function ProjectionChart({
  categories,
  lines,
  references = [],
  milestones = [],
  height = 360,
  showLegend = false,
  xFormatter,
  tooltipTitle,
}: ProjectionChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const markLineData = references.map((r) => ({
    ...(r.axis === 'y' ? { yAxis: r.value } : { xAxis: r.value }),
    label: {
      formatter: r.label,
      color: theme.textMuted,
      // y reference (horizontal) labels sit on the left so they never clip or
      // collide with the end-of-line value label; x (vertical) labels at the top.
      position: (r.axis === 'y' ? 'insideStartTop' : 'end') as 'insideStartTop' | 'end',
    },
    lineStyle: { color: r.color ?? theme.textMuted, type: 'dashed' as const },
  }));

  const markPointData = milestones.map((m) => ({
    name: m.label,
    coord: [m.x, m.y] as [number, number],
    label: { formatter: m.label, color: theme.text, fontSize: 11, position: 'top' as const, distance: 6 },
    itemStyle: { color: m.color ?? theme.palette[3] },
    symbol: 'circle',
    symbolSize: 8,
  }));

  const series = lines.map((line, i) => ({
    name: line.name,
    type: 'line' as const,
    smooth: false,
    showSymbol: false,
    data: line.points.map((v) => Math.round(v * 100) / 100),
    lineStyle: {
      color: line.color,
      width: line.area ? 3 : 2,
      type: line.dashed ? ('dashed' as const) : ('solid' as const),
    },
    itemStyle: { color: line.color },
    ...(line.endLabel
      ? {
          endLabel: {
            show: true,
            formatter: line.endLabel,
            color: theme.text,
            fontWeight: 'bold' as const,
          },
        }
      : {}),
    ...(line.area
      ? {
          areaStyle: {
            color: {
              type: 'linear' as const,
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: hexAlpha(line.color, 0.28) },
                { offset: 1, color: hexAlpha(line.color, 0) },
              ],
            },
          },
        }
      : {}),
    ...(i === 0
      ? {
          markLine: { silent: true, symbol: 'none', data: markLineData },
          markPoint: { silent: true, data: markPointData },
        }
      : {}),
  }));

  const option: EChartsOption = {
    animationDuration: 700,
    animationEasing: 'cubicOut',
    grid: { left: 4, right: 56, top: showLegend ? 32 : 16, bottom: 4, containLabel: true },
    legend: showLegend ? { top: 0, icon: 'circle', textStyle: { color: theme.textMuted } } : undefined,
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const x = arr[0]?.name ?? '';
        const header = tooltipTitle ? tooltipTitle(x) : `${t('planning.chart.year')} ${x}`;
        const rows = arr
          .map((d) => {
            const v = typeof d.value === 'number' ? d.value : 0;
            const name = lines.length > 1 ? `${d.marker ?? ''} ${d.seriesName}: ` : '';
            return `${name}<b>${fmt.currency(v)}</b>`;
          })
          .join('<br/>');
        return `${header}<br/>${rows}`;
      },
    },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: false,
      axisLabel: {
        color: theme.textMuted,
        formatter: (v: string) => (xFormatter ? xFormatter(v) : `${v}y`),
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
    series,
  };

  return <Chart option={option} height={height} />;
}
