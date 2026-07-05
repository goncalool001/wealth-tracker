import { useMemo } from 'react';
import { Map as MapIcon, BarChart3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useUiStore } from '@/store/uiStore';
import { countryCentroid, countryFlag } from '@/constants/countries';
import { hexAlpha } from '@/utils/color';
import { cn } from '@/utils/cn';
import type { WeightedItem } from '@/types/assetMetadata';
import type { Contributor } from '@/services/derive/aggregateExposure';

interface CountryBreakdownProps {
  countries: WeightedItem[];
  contributors: Map<string, Contributor[]>;
  height?: number;
}

const topHoldings = (contributors: Map<string, Contributor[]>, name: string): string =>
  (contributors.get(name) ?? [])
    .slice(0, 3)
    .map((c) => `${c.symbol} ${c.weight.toFixed(1)}%`)
    .join(' · ');

export function CountryBreakdown({ countries, contributors, height = 320 }: CountryBreakdownProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const view = useUiStore((s) => s.geoView);
  const setView = useUiStore((s) => s.setGeoView);

  const rawMax = countries.length > 0 ? Math.max(...countries.map((c) => c.weight)) : 1;
  const maxWeight = rawMax > 0 ? rawMax : 1; // guard against all-zero → NaN sizes/colours

  // Map: bubbles for ≥1% countries with a known centroid; the rest roll into "Other".
  const { bubbles, otherWeight } = useMemo(() => {
    const placed: { name: string; value: [number, number, number] }[] = [];
    let other = 0;
    for (const c of countries) {
      const centroid = countryCentroid(c.name);
      if (c.weight >= 1 && centroid) placed.push({ name: c.name, value: [centroid[0], centroid[1], c.weight] });
      else other += c.weight;
    }
    return { bubbles: placed, otherWeight: other };
  }, [countries]);

  const mapOption: EChartsOption = useMemo(
    () => ({
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.text },
        formatter: (p) => {
          const params = Array.isArray(p) ? p[0] : p;
          const name = String(params.name);
          const value = Array.isArray(params.value) ? Number(params.value[2]) : 0;
          const top = topHoldings(contributors, name);
          return `${countryFlag(name)} <b>${name}</b>: ${value.toFixed(1)}%${top ? `<br/><span style="opacity:.7">${top}</span>` : ''}`;
        },
      },
      grid: { left: 0, right: 0, top: 0, bottom: 0 },
      xAxis: { type: 'value', min: -180, max: 180, show: false },
      yAxis: { type: 'value', min: -60, max: 85, show: false },
      series: [
        {
          type: 'scatter',
          data: bubbles.map((b) => ({
            name: b.name,
            value: b.value,
            itemStyle: { color: hexAlpha(theme.palette[0], 0.4 + 0.6 * (b.value[2] / maxWeight)) },
          })),
          symbolSize: (val) => {
            const w = Array.isArray(val) ? Number(val[2]) : 0;
            return 6 + 34 * (w / maxWeight);
          },
          label: {
            show: true,
            formatter: (p) => countryFlag(String(p.name)),
            fontSize: 12,
          },
        },
      ],
    }),
    [bubbles, contributors, theme, maxWeight],
  );

  const barOption: EChartsOption = useMemo(() => {
    const rows = [...countries].reverse();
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
          if (arr.length === 0) return '';
          const name = String(arr[0].name);
          const v = typeof arr[0].value === 'number' ? arr[0].value : 0;
          const top = topHoldings(contributors, name);
          return `${countryFlag(name)} ${name}: <b>${v.toFixed(1)}%</b>${top ? `<br/><span style="opacity:.7">${top}</span>` : ''}`;
        },
      },
      xAxis: { type: 'value', show: false, max: (v: { max: number }) => v.max * 1.1 },
      yAxis: {
        type: 'category',
        data: rows.map((r) => r.name),
        axisLabel: {
          color: theme.textMuted,
          formatter: (name: string) => `${countryFlag(name)} ${name}`,
        },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: rows.map((r) => Math.round(r.weight * 10) / 10),
          barWidth: '60%',
          itemStyle: { color: theme.palette[4], borderRadius: [0, 4, 4, 0] },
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
  }, [countries, contributors, theme]);

  return (
    <div>
      <div className="mb-2 flex items-center justify-end">
        <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5" role="group">
          <button
            type="button"
            aria-pressed={view === 'map'}
            onClick={() => setView('map')}
            className={cn(
              'flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition',
              view === 'map' ? 'bg-surface text-content shadow-sm' : 'text-content-muted hover:text-content',
            )}
          >
            <MapIcon className="h-3.5 w-3.5" /> {t('breakdown.map')}
          </button>
          <button
            type="button"
            aria-pressed={view === 'chart'}
            onClick={() => setView('chart')}
            className={cn(
              'flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition',
              view === 'chart' ? 'bg-surface text-content shadow-sm' : 'text-content-muted hover:text-content',
            )}
          >
            <BarChart3 className="h-3.5 w-3.5" /> {t('breakdown.chart')}
          </button>
        </div>
      </div>

      {countries.length === 0 ? (
        <p className="py-12 text-center text-sm text-content-muted">{t('common.empty')}</p>
      ) : view === 'map' ? (
        <>
          <Chart option={mapOption} height={height} />
          {otherWeight >= 0.05 && (
            <p className="mt-1 text-center text-xs text-content-subtle">
              {t('breakdown.other', { weight: otherWeight.toFixed(1) })}
            </p>
          )}
        </>
      ) : (
        <Chart option={barOption} height={height} />
      )}
    </div>
  );
}
