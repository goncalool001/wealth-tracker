import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Skeleton } from '@/components/common/Skeleton';
import { CountUp } from '@/components/common/CountUp';
import { cn } from '@/utils/cn';

interface StatCardProps {
  label: string;
  value: string;
  icon?: LucideIcon;
  /** Tailwind classes for the icon chip. */
  accent?: string;
  hint?: string;
  /** Full value shown on hover (e.g. the exact figure when `value` is compact). */
  valueTitle?: string;
  /** Tailwind classes applied to the value (e.g. for positive/negative P/L). */
  valueClassName?: string;
  /** When set with `format`, the value animates (count-up) toward this number. */
  countTo?: number;
  format?: (n: number) => string;
  /** 0–100; renders a thin progress bar under the value. */
  progress?: number;
  loading?: boolean;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  accent,
  hint,
  valueTitle,
  valueClassName,
  countTo,
  format,
  progress,
  loading,
}: StatCardProps) {
  return (
    <Card className="min-w-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-content-muted">{label}</p>
        {Icon && (
          <span
            className={cn(
              'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
              accent ?? 'bg-surface-2 text-content-muted',
            )}
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
        )}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-32" />
      ) : (
        <p
          title={valueTitle ?? value}
          className={cn(
            'mt-2 truncate text-2xl font-bold tracking-tight text-content',
            valueClassName,
          )}
        >
          {countTo !== undefined && format ? <CountUp value={countTo} format={format} /> : value}
        </p>
      )}
      {progress !== undefined && !loading && (
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
      {hint && !loading && <p className="mt-1 truncate text-xs text-content-muted">{hint}</p>}
    </Card>
  );
}
