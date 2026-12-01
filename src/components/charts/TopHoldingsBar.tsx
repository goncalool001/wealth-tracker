import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { ASSET_TYPE_RAMP_INDEX } from '@/constants/assetMeta';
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
    // Room on the right for the value labels; they replace the value axis.
    grid: { left: 8, right: 112, top: 6, bottom: 6, containLabel: true },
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
    xAxis: { type: 'value', show: false },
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
        label: {
          show: true,
          position: 'right',
          color: theme.textMuted,
          fontSize: 12,
          formatter: (p) => {
            const holding = top[p.dataIndex];
            const value = fmt.currency(Number(p.value), 'EUR', { maximumFractionDigits: 0 });
            return holding ? `${value} · ${holding.allocationPct.toFixed(0)}%` : value;
          },
        },
        data: top.map((p) => ({
          value: Math.round(p.marketValueEur * 100) / 100,
          itemStyle: { color: theme.ramp[ASSET_TYPE_RAMP_INDEX[p.assetType]] },
        })),
      },
    ],
  };

  return <Chart option={option} height={300} />;
}
