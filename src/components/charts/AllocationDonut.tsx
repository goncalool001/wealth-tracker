import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { ASSET_TYPES, type AssetType } from '@/constants/finance';
import { ASSET_TYPE_PALETTE_INDEX } from '@/constants/assetMeta';

interface AllocationDonutProps {
  allocationByType: Record<AssetType, number>;
}

export function AllocationDonut({ allocationByType }: AllocationDonutProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const fmt = useFormatters();

  const data = ASSET_TYPES.map((type) => ({
    name: t(`assetTypes.${type}`),
    value: Math.round(allocationByType[type] * 100) / 100,
    itemStyle: { color: theme.palette[ASSET_TYPE_PALETTE_INDEX[type]] },
  })).filter((d) => d.value > 0);

  const total = data.reduce((sum, d) => sum + d.value, 0);

  const option: EChartsOption = {
    tooltip: {
      trigger: 'item',
      backgroundColor: theme.tooltipBg,
      borderColor: theme.tooltipBorder,
      textStyle: { color: theme.text },
      formatter: (p) => {
        const d = Array.isArray(p) ? p[0] : p;
        const value = typeof d.value === 'number' ? d.value : 0;
        return `${d.name}<br/><b>${fmt.currency(value)}</b> (${(d.percent ?? 0).toFixed(1)}%)`;
      },
    },
    legend: { bottom: 0, icon: 'circle', textStyle: { color: theme.textMuted } },
    series: [
      {
        type: 'pie',
        radius: ['58%', '82%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: false,
        itemStyle: { borderColor: theme.tooltipBg, borderWidth: 2, borderRadius: 6 },
        label: { show: false },
        labelLine: { show: false },
        data,
      },
    ],
    graphic: {
      type: 'text',
      left: 'center',
      top: '39%',
      style: {
        text: fmt.currencyCompact(total),
        fill: theme.text,
        fontSize: 22,
        fontWeight: 700,
      },
    },
  };

  return <Chart option={option} height={300} />;
}
