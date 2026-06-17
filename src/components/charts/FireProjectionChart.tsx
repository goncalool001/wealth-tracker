import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { FireResult } from '@/services/calc/planning';

interface FireProjectionChartProps {
  result: FireResult;
  height?: number;
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

export function FireProjectionChart({ result, height = 300 }: FireProjectionChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const fiYear = result.yearsToFi !== null ? Math.round(result.yearsToFi) : null;
  // Show a window a little past FI (or up to 50y when FI isn't reached) for readability.
  const capYear = Math.min(50, fiYear !== null ? fiYear + 6 : 50);
  const points = result.projection.series.filter((p) => p.year <= capYear);

  const markLineData = [
    { yAxis: round2(result.fireNumber), label: { formatter: 'FIRE', color: theme.textMuted } },
    ...(fiYear !== null
      ? [{ xAxis: fiYear, label: { formatter: t('planning.fire.fi'), color: theme.textMuted } }]
      : []),
  ];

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
        lineStyle: { color: theme.palette[0], width: 2.5 },
        itemStyle: { color: theme.palette[0] },
        areaStyle: { opacity: 0.12, color: theme.palette[0] },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: theme.textMuted, type: 'dashed' },
          data: markLineData,
        },
      },
    ],
  };

  return <Chart option={option} height={height} />;
}
