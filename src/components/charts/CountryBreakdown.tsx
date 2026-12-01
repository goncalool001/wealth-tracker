import { useEffect, useMemo, useState } from 'react';
import { Map as MapIcon, BarChart3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Chart } from '@/components/charts/Chart';
import { loadWorldMap, WORLD_MAP } from '@/components/charts/worldMap';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useUiStore } from '@/store/uiStore';
import { canonicalCountry, countryCentroid, countryFlag } from '@/constants/countries';
import { mixHex } from '@/utils/color';
import { cn } from '@/utils/cn';
import type { WeightedItem } from '@/types/assetMetadata';
import type { Contributor } from '@/services/derive/aggregateExposure';

interface CountryBreakdownProps {
  countries: WeightedItem[];
  contributors: Map<string, Contributor[]>;
  height?: number;
}

/** Crypto carries no country; its metadata uses this placeholder. */
const NO_COUNTRY = '—';

const topHoldings = (contributors: Map<string, Contributor[]>, name: string): string =>
  (contributors.get(name) ?? [])
    .slice(0, 3)
    .map((c) => `${c.symbol} ${c.weight.toFixed(1)}%`)
    .join(' · ');

/**
 * Width of an element, kept current as it resizes. A callback ref, so it also
 * picks up an element that mounts later (switching from Chart to Map).
 */
function useWidth(): [(el: HTMLDivElement | null) => void, number] {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, width];
}

// Natural Earth without Antarctica is about twice as wide as it is tall.
const MAP_ASPECT = 2;

/** Shapes are loaded once per session; null until then, 'failed' if they can't be. */
function useWorldShapes(enabled: boolean): ReadonlySet<string> | null | 'failed' {
  const [shapes, setShapes] = useState<ReadonlySet<string> | null | 'failed'>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadWorldMap().then(
      (names) => alive && setShapes(names),
      () => alive && setShapes('failed'),
    );
    return () => {
      alive = false;
    };
  }, [enabled]);
  return shapes;
}

export function CountryBreakdown({ countries, contributors, height = 320 }: CountryBreakdownProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const view = useUiStore((s) => s.geoView);
  const setView = useUiStore((s) => s.setGeoView);
  const shapes = useWorldShapes(view === 'map' && countries.length > 0);
  const [boxRef, boxWidth] = useWidth();
  // The map keeps its proportions: height follows the card's width (capped), so
  // a wide desktop card no longer stretches the countries sideways.
  const mapHeight = boxWidth > 0 ? Math.round(Math.min(480, Math.max(160, boxWidth / MAP_ASPECT))) : height;

  const rawMax = countries.length > 0 ? Math.max(...countries.map((c) => c.weight)) : 1;
  const maxWeight = rawMax > 0 ? rawMax : 1; // guard against all-zero → NaN colours

  // Map colours: countries with no exposure are neutral land; exposure blends
  // from the card surface to the data hue. The curve lifts small weights so a
  // 2% country is still visibly tinted next to a 60% one.
  const land = theme.dark ? '#262626' : '#e8e8e8';
  const surface = theme.dark ? '#111111' : '#ffffff';
  const hue = theme.palette[0];
  const shade = (weight: number) => mixHex(surface, hue, 0.22 + 0.78 * (weight / maxWeight) ** 0.6);

  // Countries with a shape are filled; tiny ones with only a centroid get a dot;
  // anything unplaceable rolls into "Other".
  const { filled, dots, otherWeight, noCountryWeight } = useMemo(() => {
    const filledRows: WeightedItem[] = [];
    const dotRows: { name: string; value: [number, number, number] }[] = [];
    let other = 0;
    let none = 0;
    if (shapes && shapes !== 'failed') {
      for (const c of countries) {
        if (c.name === NO_COUNTRY) {
          none += c.weight;
          continue;
        }
        const name = canonicalCountry(c.name);
        const centroid = countryCentroid(name);
        if (shapes.has(name)) filledRows.push({ name, weight: c.weight });
        else if (centroid) dotRows.push({ name, value: [centroid[0], centroid[1], c.weight] });
        else other += c.weight;
      }
    }
    return { filled: filledRows, dots: dotRows, otherWeight: other, noCountryWeight: none };
  }, [countries, shapes]);

  const mapOption: EChartsOption = useMemo(() => {
    const tooltipFor = (name: string, value: number) => {
      const top = topHoldings(contributors, name);
      return `${countryFlag(name)} <b>${name}</b>: ${value.toFixed(1)}%${top ? `<br/><span style="opacity:.7">${top}</span>` : ''}`;
    };
    return {
      tooltip: {
        trigger: 'item',
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.text },
        formatter: (p) => {
          const params = Array.isArray(p) ? p[0] : p;
          const raw = Array.isArray(params.value) ? params.value[2] : params.value;
          const value = Number(raw);
          // Countries without exposure have no value: no tooltip for them.
          return Number.isFinite(value) ? tooltipFor(String(params.name), value) : '';
        },
      },
      geo: {
        map: WORLD_MAP,
        roam: false,
        // Clicking must not "select" a country (ECharts' default is yellow with a red label).
        selectedMode: false,
        select: { disabled: true },
        // Height fixed by top/bottom and width left free, so ECharts keeps the aspect.
        top: 4,
        bottom: 4,
        left: 'center',
        itemStyle: { areaColor: land, borderColor: surface, borderWidth: 0.6 },
        // No hover recolouring (ECharts' default paints the country white or
        // yellow); the tooltip already says which country is under the cursor.
        emphasis: { disabled: true },
        // With a shared geo, per-country styling lives here, not on the series.
        regions: filled.map((c) => {
          const color = shade(c.weight);
          return {
            name: c.name,
            itemStyle: { areaColor: color },
          };
        }),
      },
      series: [
        {
          type: 'map',
          map: WORLD_MAP,
          geoIndex: 0,
          selectedMode: false,
          select: { disabled: true },
          emphasis: { disabled: true },
          data: filled.map((c) => ({ name: c.name, value: c.weight })),
        },
        {
          type: 'scatter',
          coordinateSystem: 'geo',
          data: dots.map((d) => ({
            name: d.name,
            value: d.value,
            itemStyle: { color: shade(d.value[2]) },
          })),
          symbolSize: 7,
          itemStyle: { borderColor: surface, borderWidth: 1 },
          emphasis: { scale: 1.4 },
        },
      ],
    };
    // shade depends on surface/hue/maxWeight, all derived from theme + countries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filled, dots, contributors, theme, maxWeight]);

  const barOption: EChartsOption = useMemo(() => {
    const rows = [...countries].reverse();
    return {
      // Extra left room: ECharts under-measures flag glyphs and clipped the first letter.
      grid: { left: 24, right: 48, top: 8, bottom: 8, containLabel: true },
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
          if (name === NO_COUNTRY) {
            const weight = typeof arr[0].value === 'number' ? arr[0].value : 0;
            return `${t('breakdown.noCountry')}: <b>${weight.toFixed(1)}%</b>`;
          }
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
          formatter: (name: string) =>
            name === NO_COUNTRY ? t('breakdown.noCountry') : `${countryFlag(name)} ${name}`,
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
  }, [countries, contributors, theme, t]);

  return (
    <div>
      <div className="mb-2 flex items-center justify-end">
        <div
          className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5"
          role="group"
        >
          <button
            type="button"
            aria-pressed={view === 'map'}
            onClick={() => setView('map')}
            className={cn(
              'flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition',
              view === 'map' ? 'bg-surface text-content' : 'text-content-muted hover:text-content',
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
              view === 'chart'
                ? 'bg-surface text-content'
                : 'text-content-muted hover:text-content',
            )}
          >
            <BarChart3 className="h-3.5 w-3.5" /> {t('breakdown.chart')}
          </button>
        </div>
      </div>

      {countries.length === 0 ? (
        <p className="py-12 text-center text-sm text-content-muted">{t('common.empty')}</p>
      ) : view === 'map' && shapes !== 'failed' ? (
        <>
          <div ref={boxRef}>
            {shapes ? (
              <Chart option={mapOption} height={mapHeight} />
            ) : (
              <div className="animate-pulse rounded-lg bg-surface-2" style={{ height: mapHeight }} />
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-content-subtle">
            <div className="flex items-center gap-2">
              <span className="tabular-nums">0%</span>
              <span
                aria-hidden
                className="h-1.5 w-24 rounded-full"
                style={{ background: `linear-gradient(to right, ${shade(0)}, ${hue})` }}
              />
              <span className="tabular-nums">{maxWeight.toFixed(0)}%</span>
            </div>
            <span>
              {[
                noCountryWeight >= 0.05 &&
                  `${t('breakdown.noCountry')}: ${noCountryWeight.toFixed(1)}%`,
                otherWeight >= 0.05 && t('breakdown.other', { weight: otherWeight.toFixed(1) }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
        </>
      ) : (
        <Chart option={barOption} height={height} />
      )}
    </div>
  );
}
