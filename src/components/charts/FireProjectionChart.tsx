import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { hexAlpha } from '@/utils/color';
import type { FireResult } from '@/services/calc/planning';

interface FireProjectionChartProps {
  result: FireResult;
  height?: number;
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

export function FireProjectionChart({ result, height = 360 }: FireProjectionChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();
  const color = theme.palette[0];

  const fiYear = result.yearsToFi !== null ? Math.round(result.yearsToFi) : null;
  const capYear = Math.min(50, fiYear !== null ? fiYear + 6 : 50);
  const points = result.projection.series.filter((p) => p.year <= capYear);
  const endValue = points.length > 0 ? points[points.length - 1].balanceReal : 0;

  const markLineData = [
    {
      yAxis: round2(result.fireNumber),
      label: { formatter: `FIRE · ${fmt.currencyCompact(result.fireNumber)}`, color: theme.textMuted },
      lineStyle: { color: theme.palette[1], type: 'dashed' as const },
    },
    ...(fiYear !== null
      ? [
          {
            xAxis: fiYear,
            label: { formatter: t('planning.fire.fi'), color: theme.textMuted },
            lineStyle: { color: theme.textMuted, type: 'dashed' as const },
          },
        ]
      : []),
    {
      yAxis: round2(endValue),
      label: {
        formatter: fmt.currencyCompact(endValue),
        position: 'insideEndTop' as const,
        color: theme.text,
      },
      lineStyle: { color: 'transparent' },
    },
  ];

  const option: EChartsOption = {
    grid: { left: 4, right: 12, top: 24, bottom: 4, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const d = arr[0];
        const v = typeof d.value === 'number' ? d.value : 0;
        return `${t('planning.chart.year')} ${d.name}<br/><b>${fmt.currency(v)}</b>`;
      },
    },
    xAxis: {
      type: 'category',
      data: points.map((p) => Math.round(p.year)),
      boundaryGap: false,
      axisLabel: { color: theme.textMuted, formatter: (v: string) => `${v}y` },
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
        smooth: true,
        showSymbol: false,
        data: points.map((p) => round2(p.balanceReal)),
        lineStyle: { color, width: 3 },
        itemStyle: { color },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: hexAlpha(color, 0.3) },
              { offset: 1, color: hexAlpha(color, 0) },
            ],
          },
        },
        markLine: { silent: true, symbol: 'none', data: markLineData },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
