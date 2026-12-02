import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, LineChart as LineChartIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Card } from '@/components/common/Card';
import { Chart } from '@/components/charts/Chart';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/utils/cn';
import { hexAlpha } from '@/utils/color';
import { formatSigned } from '@/utils/format';
import { hasDistinctName, instrumentName } from '@/utils/instrument';
import type { PortfolioLine } from '@/hooks/useWealthHistory';
import { AllHoldingsButton } from '@/components/portfolio/AllHoldingsButton';
import { ForceUpdateButton } from '@/components/common/ForceUpdateButton';
import { Skeleton } from '@/components/common/Skeleton';
import { lineAxisLabels, pointLabel } from '@/utils/dateAxis';

export const PORTFOLIO_LINE_ID = 'portfolio-line';

interface PortfolioHistoryProps {
  /** The line for the chosen range: the whole portfolio or one holding (see usePortfolioLine). */
  line: PortfolioLine;
}

export function PortfolioHistory({ line }: PortfolioHistoryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const theme = useChartTheme();
  const range = useUiStore((s) => s.chartRange);
  const [open, setOpen] = useState(true);
  const { points: rows, focus, pl, isLoading: loading } = line;

  // Picking a holding opens the chart to show it.
  useEffect(() => {
    if (focus) setOpen(true);
  }, [focus]);

  const option: EChartsOption = useMemo(() => {
    const dates = rows.map((r) => r.date);
    // Value against cost on one axis: the gap between the lines is the P/L
    // (stated in the KPI above), so it needs no bars or second axis.
    return {
      grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
      legend: {
        top: 0,
        right: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: theme.textMuted, fontSize: 12 },
      },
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
        {
          name: t('charts.series.totalCost'),
          type: 'line',
          data: rows.map((r) => Math.round(r.totalCost)),
          showSymbol: false,
          lineStyle: { color: theme.textMuted, width: 1.5, type: 'dashed' },
          itemStyle: { color: theme.textMuted },
        },
        {
          name: t('charts.series.marketValue'),
          type: 'line',
          data: rows.map((r) => Math.round(r.marketValue)),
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-0 items-center gap-2 font-semibold text-content"
          aria-expanded={open}
        >
          <ChevronDown className={cn('h-4 w-4 shrink-0 transition', open ? '' : '-rotate-90')} />
          <span className="truncate">
            {focus ? instrumentName(focus.name, focus.symbol) : t('charts.portfolioTitle')}
          </span>
          {focus && hasDistinctName(focus.name, focus.symbol) && (
            <span className="text-xs font-normal text-content-subtle">{focus.symbol}</span>
          )}
        </button>
        {open && (
          <div className="flex items-center gap-2">
            <ForceUpdateButton />
            <ChartRangeToggle />
          </div>
        )}
      </div>

      {open && focus && (
        // One holding: its value now and what it made over the range.
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm">
            <span className="text-lg font-semibold tracking-tight text-content">{fmt.currency(line.valueEur)}</span>
            {pl && (
              <span
                className={cn(
                  'ml-2 font-medium',
                  Math.abs(pl.pl) < 0.005 ? 'text-content-muted' : pl.pl > 0 ? 'text-positive' : 'text-negative',
                )}
              >
                {formatSigned(pl.pl, (v) => fmt.currency(v))}
                {pl.pct !== null && ` (${formatSigned(pl.pct, (v) => fmt.percent(v))})`}
              </span>
            )}{' '}
            <span className="text-content-subtle">{t(`charts.period.${range}`)}</span>
          </p>
          <AllHoldingsButton />
        </div>
      )}

      {open &&
        (loading && rows.length < 2 ? (
          <Skeleton className="mt-3 h-[300px] rounded-xl" />
        ) : rows.length < 2 ? (
          <div className="flex flex-col items-center gap-2 py-12 text-center">
            <LineChartIcon className="h-8 w-8 text-content-subtle" aria-hidden />
            <p className="max-w-md text-sm text-content-muted">{t('charts.empty')}</p>
          </div>
        ) : (
          <div className="mt-3">
            <Chart option={option} height={300} />
          </div>
        ))}
    </Card>
  );
}
