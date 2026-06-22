import type { ReactNode } from 'react';
import { Card } from '@/components/common/Card';
import { cn } from '@/utils/cn';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Small muted caption rendered under the chart. */
  footnote?: ReactNode;
  /**
   * Stretch to the column height and let the chart grow to fill — but cap the
   * height so a tall input rail (Advanced + schedule phases) doesn't keep
   * stretching the hero chart.
   */
  fill?: boolean;
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
  footnote,
  fill,
}: ChartCardProps) {
  return (
    <Card className={cn('p-5', fill && 'flex h-full max-h-[520px] flex-col', className)}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-content">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-content-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {fill ? (
        // The chart fills the column via absolute positioning so its own height
        // never feeds back into the flex layout (echarts + percentage height trap).
        <div className="relative min-h-[340px] flex-1">
          <div className="absolute inset-0">{children}</div>
        </div>
      ) : (
        children
      )}
      {footnote && <p className="mt-2 shrink-0 text-xs text-content-subtle">{footnote}</p>}
    </Card>
  );
}
