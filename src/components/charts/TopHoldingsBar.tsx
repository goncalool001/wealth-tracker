import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { ASSET_TYPE_PALETTE_INDEX } from '@/constants/assetMeta';
import type { Position } from '@/services/calc/portfolio';

interface TopHoldingsBarProps {
  positions: Position[];
  limit?: number;
}

export function TopHoldingsBar({ positions, limit = 6 }: TopHoldingsBarProps) {
  const theme = useChartTheme();
  const fmt = useFormatters();

  // Largest first, but ECharts draws the y-axis bottom-up, so reverse for display.
  const top = positions.slice(0, limit).reverse();

  const option: EChartsOption = {
    grid: { left: 8, right: 16, top: 10, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const arr = Array.isArray(p) ? p : [p];
        const d = arr[0];
        const value = typeof d.value === 'number' ? d.value : 0;
        return `${d.name}<br/><b>${fmt.currency(value)}</b>`;
      },
    },
    xAxis: {
      type: 'value',
      axisLabel: {
        color: theme.textMuted,
        formatter: (v: number) => fmt.currencyCompact(v),
      },
      axisLine: { lineStyle: { color: theme.axisLine } },
      splitLine: { lineStyle: { color: theme.splitLine } },
    },
    yAxis: {
      type: 'category',
      data: top.map((p) => p.symbol),
      axisLabel: { color: theme.text, fontWeight: 600 },
      axisLine: { lineStyle: { color: theme.axisLine } },
      axisTick: { show: false },
    },
    series: [
      {
        type: 'bar',
        barWidth: '58%',
        itemStyle: { borderRadius: [0, 6, 6, 0] },
        data: top.map((p) => ({
          value: Math.round(p.marketValueEur * 100) / 100,
          itemStyle: { color: theme.palette[ASSET_TYPE_PALETTE_INDEX[p.assetType]] },
        })),
      },
    ],
  };

  return <Chart option={option} height={300} />;
}
