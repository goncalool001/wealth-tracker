import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import type { WeightedItem } from '@/types/assetMetadata';
import type { Contributor } from '@/services/derive/aggregateExposure';

interface SectorDonutProps {
  sectors: WeightedItem[];
  contributors: Map<string, Contributor[]>;
  height?: number;
}

export function SectorDonut({ sectors, contributors, height = 300 }: SectorDonutProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();

  const option: EChartsOption = useMemo(() => {
    const palette = theme.palette;
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.text },
        formatter: (p) => {
          const params = Array.isArray(p) ? p[0] : p;
          const name = String(params.name);
          const value = typeof params.value === 'number' ? params.value : 0;
          const top = (contributors.get(name) ?? [])
            .slice(0, 3)
            .map((c) => `${c.symbol} ${c.weight.toFixed(1)}%`)
            .join(' · ');
          return `<b>${name}</b>: ${value.toFixed(1)}%${top ? `<br/><span style="opacity:.7">${top}</span>` : ''}`;
        },
      },
      legend: {
        type: 'scroll',
        bottom: 0,
        icon: 'circle',
        textStyle: { color: theme.textMuted },
      },
      series: [
        {
          type: 'pie',
          radius: ['45%', '72%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: theme.tooltipBg, borderWidth: 2 },
          label: { show: false },
          data: sectors.map((s, i) => ({
            name: s.name,
            value: s.weight,
            itemStyle: { color: palette[i % palette.length] },
          })),
        },
      ],
    };
  }, [sectors, contributors, theme]);

  if (sectors.length === 0) {
    return <p className="py-12 text-center text-sm text-content-muted">{t('common.empty')}</p>;
  }
  return <Chart option={option} height={height} />;
}
