import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useCompositionColors } from '@/hooks/useCompositionColors';
import { useFormatters } from '@/hooks/useFormatters';
import { round2 } from '@/utils/round';

interface CashInvestedDonutProps {
  totalCash: number;
  totalInvested: number;
  /** Shown in the ring centre — usually `totalCash + totalInvested`. */
  netWorth: number;
  height?: number;
}

/** Two-segment donut of cash vs invested, with net worth in the ring centre. */
export function CashInvestedDonut({
  totalCash,
  totalInvested,
  netWorth,
  height = 240,
}: CashInvestedDonutProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const theme = useChartTheme();
  const colors = useCompositionColors();

  const option: EChartsOption = useMemo(() => {
    // ECharts pie drops negative slices, so clamp each component to ≥0 (an
    // overdrawn cash account can be negative while net worth stays positive).
    // The ring then shows a coherent split; the KPI rows keep the true figures.
    const cash = Math.max(0, round2(totalCash));
    const invested = Math.max(0, round2(totalInvested));
    const total = cash + invested;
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
          const share = total > 0 ? (value / total) * 100 : 0;
          return `<b>${name}</b><br/>${fmt.currency(value)} · ${share.toFixed(1)}%`;
        },
      },
      series: [
        {
          type: 'pie',
          radius: ['80%', '87%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: { borderColor: theme.tooltipBg, borderWidth: 3 },
          label: { show: false },
          data: [
            { name: t('accounts.totalCash'), value: cash, itemStyle: { color: colors.cash } },
            {
              name: t('accounts.totalInvested'),
              value: invested,
              itemStyle: { color: colors.invested },
            },
          ],
        },
      ],
    };
  }, [totalCash, totalInvested, theme, colors, fmt, t]);

  return (
    <div className="relative">
      <Chart option={option} height={height} />
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-xs font-medium text-content-muted">{t('accounts.netWorth')}</p>
          <p className="text-xl font-semibold tracking-tight text-content">{fmt.currency(netWorth)}</p>
        </div>
      </div>
    </div>
  );
}
