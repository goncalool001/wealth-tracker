import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/store/uiStore';
import { CHART_RANGES } from '@/utils/chartRange';
import { cn } from '@/utils/cn';

/** The shared 1W · 1M · 3M · 6M · YTD · 1Y · All toggle for every history chart. */
export function ChartRangeToggle() {
  const { t } = useTranslation();
  const range = useUiStore((s) => s.chartRange);
  const setRange = useUiStore((s) => s.setChartRange);

  return (
    <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5" role="group">
      {CHART_RANGES.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={range === value}
          onClick={() => setRange(value)}
          className={cn(
            'rounded-md px-2 py-1 text-xs font-medium transition sm:px-2.5',
            range === value ? 'bg-surface text-content' : 'text-content-muted hover:text-content',
          )}
        >
          {t(`charts.ranges.${value}`)}
        </button>
      ))}
    </div>
  );
}
