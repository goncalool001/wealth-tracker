import { useMemo } from 'react';
import { LineChart as LineChartIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Card } from '@/components/common/Card';
import { Chart } from '@/components/charts/Chart';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';
import { ForceUpdateButton } from '@/components/common/ForceUpdateButton';
import { Skeleton } from '@/components/common/Skeleton';
import { AllHoldingsButton } from '@/components/portfolio/AllHoldingsButton';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import type { PortfolioLine } from '@/hooks/useWealthHistory';
import type { PortfolioSummary } from '@/services/calc/portfolio';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/utils/cn';
import { hexAlpha } from '@/utils/color';
import { isIntraday, lineAxisLabels, pointLabel } from '@/utils/dateAxis';
import { formatSigned } from '@/utils/format';
import { hasDistinctName, instrumentName } from '@/utils/instrument';

export const PORTFOLIO_LINE_ID = 'portfolio-line';

interface PortfolioHistoryProps {
  /** The line for the chosen range: the whole portfolio or one holding (see usePortfolioLine). */
  line: PortfolioLine;
  summary: PortfolioSummary;
}

const plTone = (pl: number) =>
  Math.abs(pl) < 0.005 ? 'text-content-muted' : pl > 0 ? 'text-positive' : 'text-negative';

/**
 * The Portfolio's answer: what it is worth, what it made over the chosen
 * range, and the line that shows it, against what was put in. Picking a
 * holding anywhere on the page puts that holding here instead.
 */
export function PortfolioHistory({ line, summary }: PortfolioHistoryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const theme = useChartTheme();
  const range = useUiStore((s) => s.chartRange);
  const { points: rows, focus, pl, isLoading: loading } = line;
  // The cost of what's held and its all-time P/L, for the holding picked or for everything.
  const cost = focus ? focus.costBasisEur : summary.totalCostEur;
  const allTime = focus
    ? { pl: focus.plEur, pct: focus.plPct }
    : { pl: summary.totalPlEur, pct: summary.totalPlPct };

  const option: EChartsOption = useMemo(() => {
    const dates = rows.map((r) => r.date);
    // Through one day the cost doesn't move, and drawing it would flatten the
    // day's line against an axis stretched down to it.
    const showCost = !isIntraday(dates);
    return {
      grid: { left: 8, right: 16, top: showCost ? 28 : 12, bottom: 8, containLabel: true },
      legend: showCost
        ? {
            top: 0,
            right: 0,
            icon: 'circle',
            itemWidth: 8,
            itemHeight: 8,
            textStyle: { color: theme.textMuted, fontSize: 12 },
          }
        : undefined,
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'line', lineStyle: { color: theme.axisLine } },
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.text },
        formatter: (params) => {
          const arr = Array.isArray(params) ? params : [params];
          const date = arr.length > 0 ? pointLabel(String(arr[0].name), fmt.date) : '';
          const lines = arr
            .map((p) => {
              const v = typeof p.value === 'number' ? p.value : 0;
              return `${p.marker ?? ''} ${p.seriesName}: <b>${fmt.currency(v)}</b>`;
            })
            .join('<br/>');
          return `${date}<br/>${lines}`;
        },
      },
      xAxis: {
        type: 'category',
        data: dates,
        boundaryGap: false,
        axisLabel: { color: theme.textMuted, ...lineAxisLabels(dates, fmt) },
        axisLine: { lineStyle: { color: theme.axisLine } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: theme.textMuted, formatter: (v: number) => fmt.currencyCompact(v) },
        splitLine: { lineStyle: { color: theme.splitLine } },
        scale: true,
      },
      series: [
        ...(showCost
          ? [
              {
                name: t('charts.series.totalCost'),
                type: 'line' as const,
                data: rows.map((r) => Math.round(r.totalCost)),
                showSymbol: false,
                lineStyle: { color: theme.textMuted, width: 1.5, type: 'dashed' as const },
                itemStyle: { color: theme.textMuted },
              },
            ]
          : []),
        {
          name: t('charts.series.marketValue'),
          type: 'line' as const,
          data: rows.map((r) => Math.round(r.marketValue * 100) / 100),
          showSymbol: false,
          smooth: false,
          lineStyle: { color: theme.palette[0], width: 2 },
          itemStyle: { color: theme.palette[0] },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: hexAlpha(theme.palette[0], 0.15) },
                { offset: 1, color: hexAlpha(theme.palette[0], 0) },
              ],
            },
          },
        },
      ],
    };
  }, [rows, theme, fmt, t]);

  return (
    <Card className="scroll-mt-20 p-5" id={PORTFOLIO_LINE_ID}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex min-w-0 items-baseline gap-1.5 text-sm text-content-muted">
            <span className={cn('truncate', focus && 'font-medium text-content')}>
              {focus ? instrumentName(focus.name, focus.symbol) : t('portfolio.totalValue')}
            </span>
            {focus && hasDistinctName(focus.name, focus.symbol) && (
              <span className="shrink-0 text-xs text-content-subtle">{focus.symbol}</span>
            )}
          </h2>
          <p className="mt-1 text-[32px] font-semibold leading-10 tracking-tight text-content tabular-nums">
            {fmt.currency(line.valueEur)}
          </p>
          {pl && (
            <p className="mt-1 text-sm">
              <span className={cn('font-medium tabular-nums', plTone(pl.pl))}>
                {formatSigned(pl.pl, (v) => fmt.currency(v))}
                {pl.pct !== null && ` (${formatSigned(pl.pct, (v) => fmt.percent(v))})`}
              </span>{' '}
              <span className="text-content-subtle">{t(`charts.period.${range}`)}</span>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {focus && <AllHoldingsButton />}
          <ForceUpdateButton />
          <ChartRangeToggle />
        </div>
      </div>

      {/* What was put in, and what it has made since: the context for the range's figure. */}
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-content-subtle">{t('portfolio.invested')}</dt>
          <dd className="tabular-nums text-content">{fmt.currency(cost)}</dd>
        </div>
        {range !== 'all' && (
          <div>
            <dt className="text-xs text-content-subtle">{t('portfolio.totalPl')}</dt>
            <dd className={cn('tabular-nums', plTone(allTime.pl))}>
              {formatSigned(allTime.pl, (v) => fmt.currency(v))}
              {` (${formatSigned(allTime.pct, (v) => fmt.percent(v))})`}
            </dd>
          </div>
        )}
      </dl>

      {loading && rows.length < 2 ? (
        <Skeleton className="mt-4 h-[240px] rounded-xl" />
      ) : rows.length < 2 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <LineChartIcon className="h-8 w-8 text-content-subtle" aria-hidden />
          <p className="max-w-md text-sm text-content-muted">{t('charts.empty')}</p>
        </div>
      ) : (
        <div className="mt-2">
          <Chart option={option} height={240} />
        </div>
      )}
    </Card>
  );
}
