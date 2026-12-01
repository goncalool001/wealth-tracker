import { Skeleton } from '@/components/common/Skeleton';
import { CountUp } from '@/components/common/CountUp';
import { cn } from '@/utils/cn';

export interface Kpi {
  label: string;
  value: string;
  /** One grey line under the value: a comparison, a period, a scope. */
  hint?: string;
  /** Full value shown on hover (e.g. the exact figure when `value` is compact). */
  valueTitle?: string;
  /** Tailwind classes on the value (e.g. a change signal colour). */
  valueClassName?: string;
  /** When set with `format`, the value animates (count-up) toward this number. */
  countTo?: number;
  format?: (n: number) => string;
  /** 0–100; renders a thin progress bar under the value. */
  progress?: number;
  /** The screen's answer figure: set larger than its siblings. */
  lead?: boolean;
}

interface KpiStripProps {
  items: Kpi[];
  loading?: boolean;
  className?: string;
}

// Static class names so Tailwind keeps them: one column per KPI from `sm` up.
// Six across leaves a lead figure too narrow, so that strip gives it two of seven.
const COLS: Record<number, string> = {
  1: 'sm:grid-cols-1',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-4',
  5: 'sm:grid-cols-5',
  6: 'sm:grid-cols-3 xl:grid-cols-7',
};

/**
 * Headline figures as one container split by 1px hairlines (the 1px grid gap
 * shows the border colour through), not a tile per number. Two columns on a
 * phone: a lead figure takes the whole first row, and an odd last cell takes
 * the full width so no half-row is left empty.
 */
export function KpiStrip({ items, loading, className }: KpiStripProps) {
  const hasLead = items[0]?.lead === true;
  const rest = items.length - (hasLead ? 1 : 0);
  const lastIsOdd = rest % 2 === 1;
  return (
    <div
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border',
        COLS[items.length] ?? 'sm:grid-cols-4',
        className,
      )}
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className={cn(
            'min-w-0 bg-surface px-5 py-4',
            hasLead && i === 0 && 'col-span-2 sm:col-span-1',
            hasLead && i === 0 && items.length === 6 && 'xl:col-span-2',
            lastIsOdd && i === items.length - 1 && !(hasLead && i === 0) && 'col-span-2 sm:col-span-1',
          )}
        >
          <p className="truncate text-sm text-content-muted">{item.label}</p>
          {loading ? (
            <Skeleton className={cn('mt-2', item.lead ? 'h-9 w-40' : 'h-7 w-28')} />
          ) : (
            <p
              title={item.valueTitle ?? item.value}
              className={cn(
                'mt-1 truncate font-semibold tracking-tight text-content',
                item.lead ? 'text-[30px] leading-9' : 'text-2xl',
                item.valueClassName,
              )}
            >
              {item.countTo !== undefined && item.format ? (
                <CountUp value={item.countTo} format={item.format} />
              ) : (
                item.value
              )}
            </p>
          )}
          {item.progress !== undefined && !loading && (
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-content transition-[width] duration-500"
                style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
              />
            </div>
          )}
          {item.hint && !loading && (
            <p className="mt-1 truncate text-xs text-content-subtle">{item.hint}</p>
          )}
        </div>
      ))}
    </div>
  );
}
