import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { hexAlpha } from '@/utils/color';
import type { ProjectionResult } from '@/services/calc/planning';

/** A milestone pin placed at (year, balance). */
export interface AreaMilestone {
  x: number;
  y: number;
  label: string;
}

interface InvestmentAreaChartProps {
  projection: ProjectionResult;
  height?: number;
  milestones?: AreaMilestone[];
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

export function InvestmentAreaChart({
  projection,
  height = 360,
  milestones = [],
}: InvestmentAreaChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const years = projection.series.map((p) => Math.round(p.year));
  const gradient = (color: string) => ({
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: hexAlpha(color, 0.55) },
      { offset: 1, color: hexAlpha(color, 0.12) },
    ],
  });

  const layer = (name: string, pick: (i: number) => number, colorIndex: number, top = false) => {
    const color = theme.palette[colorIndex];
    return {
      name,
      type: 'line' as const,
      stack: 'total',
      smooth: true,
      showSymbol: false,
      areaStyle: { color: gradient(color) },
      lineStyle: { width: 1.5, color },
      emphasis: { focus: 'series' as const },
      itemStyle: { color },
      data: projection.series.map((_, i) => round2(pick(i))),
      ...(top
        ? {
            markLine: {
              silent: true,
              symbol: 'none',
              lineStyle: { color: theme.textMuted, type: 'dashed' as const },
              data: [
                {
                  yAxis: round2(projection.endBalanceNominal),
                  label: {
                    formatter: fmt.currencyCompact(projection.endBalanceNominal),
                    position: 'insideEndTop' as const,
                    color: theme.text,
                  },
                },
              ],
            },
            markPoint: {
              silent: true,
              symbol: 'pin',
              symbolSize: 36,
              data: milestones.map((m) => ({
                name: m.label,
                coord: [m.x, round2(m.y)] as [number, number],
                value: m.label,
                label: { color: '#ffffff', fontSize: 10, fontWeight: 'bold' as const },
                itemStyle: { color: theme.palette[3] },
              })),
            },
          }
        : {}),
    };
  };

  const option: EChartsOption = {
    animationDuration: 700,
    animationEasing: 'cubicOut',
    grid: { left: 4, right: 12, top: 36, bottom: 4, containLabel: true },
    legend: { top: 0, icon: 'circle', textStyle: { color: theme.textMuted } },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const header = `${t('planning.chart.year')} ${arr[0]?.name ?? ''}`;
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
      data: years,
      boundaryGap: false,
      axisLabel: { color: theme.textMuted, formatter: (v: string) => `${v}y` },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: theme.textMuted, formatter: (v: number) => fmt.currencyCompact(v) },
      splitLine: { lineStyle: { color: theme.splitLine } },
    },
    series: [
      layer(t('planning.series.principal'), (i) => projection.series[i].startingPrincipal, 4),
      layer(t('planning.series.contributions'), (i) => projection.series[i].contributionsCumulative, 0),
      layer(t('planning.series.growth'), (i) => Math.max(0, projection.series[i].growthCumulative), 1, true),
    ],
  };

  return <Chart option={option} height={height} />;
}
