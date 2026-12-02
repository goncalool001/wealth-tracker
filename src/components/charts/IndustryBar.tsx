import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import type { WeightedItem } from '@/types/assetMetadata';

interface IndustryBarProps {
  industries: WeightedItem[];
  height?: number;
}

/** Top-10 industries by aggregated weight, horizontal bars with % labels. */
export function IndustryBar({ industries, height }: IndustryBarProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();

  const top = useMemo(() => industries.slice(0, 10), [industries]);

  const option: EChartsOption = useMemo(() => {
    // Highest at the top: ECharts category axis renders bottom-up, so reverse.
    const rows = [...top].reverse();
    return {
      grid: { left: 8, right: 48, top: 8, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.text },
        formatter: (p) => {
          const arr = Array.isArray(p) ? p : [p];
          const d = arr[0];
          if (!d) return '';
          const v = typeof d.value === 'number' ? d.value : 0;
          return `${d.name}: <b>${v.toFixed(1)}%</b>`;
        },
      },
      xAxis: { type: 'value', show: false, max: (v: { max: number }) => v.max * 1.1 },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.name),
        axisLabel: { color: theme.textMuted },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: rows.map((r) => Math.round(r.weight * 10) / 10),
          barWidth: 12,
          itemStyle: { color: theme.palette[0], borderRadius: [0, 3, 3, 0] },
          label: {
            show: true,
            position: 'right',
            color: theme.textMuted,
            fontSize: 11,
            formatter: (p) => `${typeof p.value === 'number' ? p.value : 0}%`,
          },
        },
      ],
    };
  }, [top, theme]);

  if (top.length === 0) {
    return <p className="py-12 text-center text-sm text-content-muted">{t('common.empty')}</p>;
  }
  // About 36px a row, so a few industries don't spread into slabs.
  return <Chart option={option} height={height ?? Math.max(120, top.length * 36 + 16)} />;
}
