import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { ASSET_TYPE_RAMP_INDEX } from '@/constants/assetMeta';
import type { Position } from '@/services/calc/portfolio';
import { hasDistinctName, instrumentName } from '@/utils/instrument';

const MAX_NAME = 24;
const shorten = (s: string) => (s.length > MAX_NAME ? `${s.slice(0, MAX_NAME - 1)}…` : s);

interface TopHoldingsBarProps {
  positions: Position[];
  limit?: number;
  /** The holding the line chart focuses on; the other bars fade. */
  selected?: string | null;
  /** Clicking a bar or its name picks that holding (again: all of them). */
  onSelect?: (symbol: string) => void;
}

export function TopHoldingsBar({ positions, limit = 6, selected = null, onSelect }: TopHoldingsBarProps) {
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
        const pos = top[d.dataIndex];
        const title = pos ? instrumentName(pos.name, pos.symbol) : String(d.name);
        const symbol =
          pos && hasDistinctName(pos.name, pos.symbol) ? ` <span style="opacity:.6">${pos.symbol}</span>` : '';
        return `${title}${symbol}<br/><b>${fmt.currency(value)}</b>`;
      },
    },
    xAxis: { type: 'value', show: false },
    yAxis: {
      type: 'category',
      data: top.map((p) => p.symbol),
      triggerEvent: Boolean(onSelect),
      axisLabel: {
        // The instrument's name, with its symbol underneath.
        formatter: (symbol: string) => {
          const p = top.find((x) => x.symbol === symbol);
          if (!p || !hasDistinctName(p.name, p.symbol)) return `{name|${symbol}}`;
          return `{name|${shorten(instrumentName(p.name, p.symbol))}}\n{sym|${symbol}}`;
        },
        rich: {
          name: { color: theme.text, fontWeight: 600, fontSize: 12, lineHeight: 16, align: 'right' },
          sym: { color: theme.textMuted, fontSize: 11, lineHeight: 14, align: 'right' },
        },
      },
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
            return holding ? `${value} (${holding.allocationPct.toFixed(0)}%)` : value;
          },
        },
        cursor: onSelect ? 'pointer' : 'default',
        data: top.map((p) => ({
          value: Math.round(p.marketValueEur * 100) / 100,
          itemStyle: {
            color: theme.ramp[ASSET_TYPE_RAMP_INDEX[p.assetType]],
            opacity: selected && selected !== p.symbol ? 0.35 : 1,
          },
        })),
      },
    ],
  };

  const onEvents = onSelect
    ? {
        click: (params: unknown) => {
          const e = params as { componentType?: string; dataIndex?: number; value?: unknown };
          const symbol =
            e.componentType === 'yAxis' ? String(e.value) : top[e.dataIndex ?? -1]?.symbol;
          if (symbol) onSelect(symbol);
        },
      }
    : undefined;

  return <Chart option={option} height={300} onEvents={onEvents} />;
}
