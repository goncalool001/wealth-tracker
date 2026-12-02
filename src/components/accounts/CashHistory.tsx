import { useMemo, useState } from 'react';
import { ChevronDown, LineChart as LineChartIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EChartsOption } from 'echarts';
import { Card } from '@/components/common/Card';
import { Chart } from '@/components/charts/Chart';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';
import { useCompositionColors } from '@/hooks/useCompositionColors';
import { useChartTheme } from '@/hooks/useChartTheme';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import { todayIso } from '@/utils/date';
import { pointsInRange } from '@/utils/chartRange';
import { cn } from '@/utils/cn';
import { hexAlpha } from '@/utils/color';
import type { AccountSnapshot } from '@/types/snapshot';
import { dailyAxisLabels } from '@/utils/dateAxis';

interface CashHistoryProps {
  /** Total cash per date: from recorded balances, else stored snapshots. */
  snapshots: Pick<AccountSnapshot, 'date' | 'totalCash'>[];
}

/** Collapsible area-line chart of Total Cash over time (shares the range toggle). */
export function CashHistory({ snapshots }: CashHistoryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const theme = useChartTheme();
  const { cash: cashColor } = useCompositionColors();
  const range = useUiStore((s) => s.chartRange);
  const [open, setOpen] = useState(true);

  const rows = useMemo(() => {
    const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
    return pointsInRange(sorted, range, todayIso());
  }, [snapshots, range]);

  const option: EChartsOption = useMemo(() => {
    const dates = rows.map((r) => r.date);
    return {
      grid: { left: 8, right: 8, top: 16, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'line', label: { backgroundColor: theme.tooltipBorder } },
        backgroundColor: theme.tooltipBg,
        borderColor: theme.tooltipBorder,
        textStyle: { color: theme.text },
        formatter: (params) => {
          const arr = Array.isArray(params) ? params : [params];
          if (arr.length === 0) return '';
          const p = arr[0];
          const date = fmt.date(String(p.name));
          const v = typeof p.value === 'number' ? p.value : 0;
          return `${date}<br/>${p.marker ?? ''} ${p.seriesName}: <b>${fmt.currency(v)}</b>`;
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
          name: t('charts.series.totalCash'),
          type: 'line',
          data: rows.map((r) => Math.round(r.totalCash)),
          showSymbol: false,
          lineStyle: { color: cashColor, width: 2 },
          itemStyle: { color: cashColor },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: hexAlpha(cashColor, 0.18) },
                { offset: 1, color: hexAlpha(cashColor, 0) },
              ],
            },
          },
        },
      ],
    };
  }, [rows, theme, cashColor, fmt, t]);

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
          {t('charts.cashTitle')}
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
            <Chart option={option} height={280} />
          </div>
        ))}
    </Card>
  );
}
