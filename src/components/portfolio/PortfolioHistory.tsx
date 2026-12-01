import { useMemo, useState } from 'react';
import { ChevronDown, LineChart as LineChartIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Card } from '@/components/common/Card';
import { Chart } from '@/components/charts/Chart';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import { addDays, todayIso } from '@/utils/date';
import { cn } from '@/utils/cn';
import { hexAlpha } from '@/utils/color';
import type { PortfolioHistoryPoint } from '@/services/calc/history';
import { ForceUpdateButton } from '@/components/common/ForceUpdateButton';
import { Skeleton } from '@/components/common/Skeleton';
import { dailyAxisLabels } from '@/utils/dateAxis';

interface PortfolioHistoryProps {
  /** One point per day since the first trade (see usePortfolioHistory). */
  points: PortfolioHistoryPoint[];
  loading?: boolean;
}

export function PortfolioHistory({ points, loading }: PortfolioHistoryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const theme = useChartTheme();
  const rangeDays = useUiStore((s) => s.chartRangeDays);
  const [open, setOpen] = useState(true);

  const rows = useMemo(() => {
    if (rangeDays === 'all') return points;
    const cutoff = addDays(todayIso(), -rangeDays);
    return points.filter((s) => s.date >= cutoff);
  }, [points, rangeDays]);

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
          const date = arr.length > 0 ? fmt.date(String(arr[0].name)) : '';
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
        axisLabel: { color: theme.textMuted, ...dailyAxisLabels(dates, fmt) },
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
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 font-semibold text-content"
          aria-expanded={open}
        >
          <ChevronDown className={cn('h-4 w-4 transition', open ? '' : '-rotate-90')} />
          {t('charts.portfolioTitle')}
        </button>
        {open && (
          <div className="flex items-center gap-2">
            <ForceUpdateButton />
            <ChartRangeToggle />
          </div>
        )}
      </div>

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
