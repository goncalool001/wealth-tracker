import { useTranslation } from 'react-i18next';
import { useUiStore, type ChartRangeDays } from '@/store/uiStore';
import { cn } from '@/utils/cn';

const RANGES: ChartRangeDays[] = [30, 90, 180, 365, 'all'];

/** Shared 30/90/180/365-day pill toggle for the history charts (Zustand UI state). */
export function ChartRangeToggle() {
  const { t } = useTranslation();
  const rangeDays = useUiStore((s) => s.chartRangeDays);
  const setRangeDays = useUiStore((s) => s.setChartRangeDays);

  return (
    <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5" role="group">
      {RANGES.map((days) => (
        <button
          key={days}
          type="button"
          aria-pressed={rangeDays === days}
          onClick={() => setRangeDays(days)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium transition',
            rangeDays === days
              ? 'bg-surface text-content shadow-sm'
              : 'text-content-muted hover:text-content',
          )}
        >
          {t(`charts.ranges.${days}`)}
        </button>
      ))}
    </div>
  );
}
