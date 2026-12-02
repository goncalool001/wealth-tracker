import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useIsPhone } from '@/hooks/useMediaQuery';
import type { WeightedItem } from '@/types/assetMetadata';
import type { Contributor } from '@/services/derive/aggregateExposure';

interface SectorDonutProps {
  sectors: WeightedItem[];
  contributors: Map<string, Contributor[]>;
  height?: number;
}

// A ring reads up to five parts; the long tail (and any source "Other") folds in.
const MAX_PARTS = 5;

export function SectorDonut({ sectors, contributors, height = 300 }: SectorDonutProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  // A phone is too narrow for labels around the pie: they are cut to "Ind…".
  const phone = useIsPhone();

  const parts = useMemo(() => {
    const isOther = (s: WeightedItem) => s.name.toLowerCase() === 'other';
    const named = sectors.filter((s) => !isOther(s)).sort((a, b) => b.weight - a.weight);
    const sourceOther = sectors.filter(isOther).reduce((sum, s) => sum + s.weight, 0);
    if (named.length <= MAX_PARTS && sourceOther < 0.05) return named;
    const head = named.slice(0, MAX_PARTS - 1);
    const rest = named.slice(MAX_PARTS - 1).reduce((sum, s) => sum + s.weight, 0) + sourceOther;
    return [...head, { name: t('breakdown.otherName'), weight: rest }];
  }, [sectors, t]);

  const option: EChartsOption = useMemo(() => {
    const ramp = theme.ramp;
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
            .join(', ');
          return `<b>${name}</b>: ${value.toFixed(1)}%${top ? `<br/><span style="opacity:.7">${top}</span>` : ''}`;
        },
      },
      series: [
        {
          type: 'pie',
          // A full pie: the ring left its middle empty. Each slice is labelled
          // with its name and share, so no legend is needed.
          radius: phone ? '80%' : '62%',
          center: ['50%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: theme.tooltipBg, borderWidth: 2 },
          label: {
            show: !phone,
            // The slice's share of the pie, so the label always matches its size
            // (portfolio weights can sum below 100% when some holdings lack data).
            formatter: (p) => `{name|${p.name}}\n{pct|${Math.round(p.percent ?? 0)}%}`,
            rich: {
              name: { color: theme.textMuted, fontSize: 12, lineHeight: 16 },
              pct: { color: theme.text, fontSize: 13, fontWeight: 500, lineHeight: 18 },
            },
          },
          labelLine: { length: 10, length2: 12, lineStyle: { color: theme.axisLine } },
          data: parts.map((s, i) => ({
            name: s.name,
            value: s.weight,
            itemStyle: { color: ramp[Math.min(i, ramp.length - 1)] },
          })),
        },
      ],
    };
  }, [parts, contributors, theme, phone]);

  if (sectors.length === 0) {
    return <p className="py-12 text-center text-sm text-content-muted">{t('common.empty')}</p>;
  }
  if (!phone) return <Chart option={option} height={height} />;
  const total = parts.reduce((s, p) => s + p.weight, 0);
  return (
    <>
      <Chart option={option} height={220} />
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
        {parts.map((p, i) => (
          <li key={p.name} className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: theme.ramp[Math.min(i, theme.ramp.length - 1)] }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-content-muted">{p.name}</span>
            <span className="tabular-nums text-content">
              {total > 0 ? `${Math.round((p.weight / total) * 100)}%` : ''}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
