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
import type { PortfolioSnapshot } from '@/types/snapshot';

interface PortfolioHistoryProps {
  snapshots: PortfolioSnapshot[];
}

export function PortfolioHistory({ snapshots }: PortfolioHistoryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const theme = useChartTheme();
  const rangeDays = useUiStore((s) => s.chartRangeDays);
  const [open, setOpen] = useState(true);

  const rows = useMemo(() => {
    const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
    if (rangeDays === 'all') return sorted;
    const cutoff = addDays(todayIso(), -rangeDays);
    return sorted.filter((s) => s.date >= cutoff);
  }, [snapshots, rangeDays]);

  const option: EChartsOption = useMemo(() => {
    const dates = rows.map((r) => r.date);
    const positive = theme.palette[1];
    const negative = theme.palette[5];
    return {
      grid: { left: 8, right: 8, top: 24, bottom: 8, containLabel: true },
      legend: { top: 0, icon: 'roundRect', textStyle: { color: theme.textMuted } },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross', label: { backgroundColor: theme.tooltipBorder } },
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
        axisLabel: { color: theme.textMuted, formatter: (v: string) => fmt.month(v.slice(0, 7)) },
        axisLine: { lineStyle: { color: theme.axisLine } },
        axisTick: { show: false },
      },
      yAxis: [
        {
          type: 'value',
          axisLabel: { color: theme.textMuted, formatter: (v: number) => fmt.currencyCompact(v) },
          splitLine: { lineStyle: { color: theme.splitLine } },
          scale: true,
        },
        {
          type: 'value',
          name: t('charts.series.pl'),
          nameTextStyle: { color: theme.textMuted, align: 'right' },
          position: 'right',
          axisLabel: { color: theme.textMuted, formatter: (v: number) => fmt.currencyCompact(v) },
          splitLine: { show: false },
          scale: true,
        },
      ],
      series: [
        {
          name: t('charts.series.pl'),
          type: 'bar',
          yAxisIndex: 1,
          data: rows.map((r) => Math.round(r.pl)),
          barWidth: '40%',
          itemStyle: {
            color: (p) => ((typeof p.value === 'number' ? p.value : 0) >= 0 ? positive : negative),
            opacity: 0.45,
          },
        },
        {
          name: t('charts.series.totalCost'),
          type: 'line',
          yAxisIndex: 0,
          data: rows.map((r) => Math.round(r.totalCost)),
          showSymbol: false,
          lineStyle: { color: theme.textMuted, width: 1.5, type: 'dashed' },
          itemStyle: { color: theme.textMuted },
        },
        {
          name: t('charts.series.marketValue'),
          type: 'line',
          yAxisIndex: 0,
          data: rows.map((r) => Math.round(r.marketValue)),
          showSymbol: false,
          smooth: false,
          lineStyle: { color: theme.palette[0], width: 2.5 },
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
        {open && <ChartRangeToggle />}
      </div>

      {open &&
        (rows.length < 2 ? (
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
