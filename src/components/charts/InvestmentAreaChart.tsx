import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { ProjectionResult } from '@/services/calc/planning';

interface InvestmentAreaChartProps {
  projection: ProjectionResult;
  height?: number;
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

export function InvestmentAreaChart({ projection, height = 300 }: InvestmentAreaChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const years = projection.series.map((p) => Math.round(p.year));
  const layer = (name: string, pick: (i: number) => number, colorIndex: number) => ({
    name,
    type: 'line' as const,
    stack: 'total',
    smooth: true,
    showSymbol: false,
    areaStyle: { opacity: 0.85 },
    lineStyle: { width: 1 },
    emphasis: { focus: 'series' as const },
    itemStyle: { color: theme.palette[colorIndex] },
    data: projection.series.map((_, i) => round2(pick(i))),
  });

  const option: EChartsOption = {
    grid: { left: 8, right: 16, top: 30, bottom: 8, containLabel: true },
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
      layer(t('planning.series.growth'), (i) => Math.max(0, projection.series[i].growthCumulative), 1),
    ],
  };

  return <Chart option={option} height={height} />;
}
