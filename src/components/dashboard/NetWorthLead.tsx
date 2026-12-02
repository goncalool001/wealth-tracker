import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { Skeleton } from '@/components/common/Skeleton';
import { TrendChart } from '@/components/charts/TrendChart';
import { useFormatters } from '@/hooks/useFormatters';
import { formatSigned } from '@/utils/format';
import { cn } from '@/utils/cn';
import { ForceUpdateButton } from '@/components/common/ForceUpdateButton';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';
import { useUiStore } from '@/store/uiStore';

export interface LeadRow {
  label: string;
  value: string;
  hint?: string;
  to: string;
}

/** Net worth's change over the chosen chart range. */
export interface NetWorthChange {
  amount: number;
  pct: number | null;
}

interface NetWorthLeadProps {
  netWorthEur: number;
  change: NetWorthChange | null;
  /** Net worth per day, oldest first. */
  points: { date: string; value: number }[];
  /** When set, days before this date use the first recorded cash balance. */
  cashAssumedBefore?: string | null;
  rows: LeadRow[];
  loading?: boolean;
}

/**
 * The Dashboard's answer: net worth at the largest size on the screen, its
 * change against a stored snapshot (the baseline's real age in words), its
 * history in the one data hue, and beside it the parts that make it up — each
 * a link to the screen that explains it.
 */
export function NetWorthLead({
  netWorthEur,
  change,
  points,
  cashAssumedBefore,
  rows,
  loading,
}: NetWorthLeadProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const hasHistory = points.length >= 2;
  const range = useUiStore((s) => s.chartRange);
  const tone =
    change === null || Math.abs(change.amount) < 0.005
      ? 'text-content-muted'
      : change.amount > 0
        ? 'text-positive'
        : 'text-negative';

  return (
    <Card className="grid overflow-hidden lg:grid-cols-3">
      <div className="min-w-0 p-5 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-sm text-content-muted">{t('dashboard.netWorth')}</h2>
          <div className="flex items-center gap-2">
            <ForceUpdateButton />
            <ChartRangeToggle />
          </div>
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-10 w-56" />
        ) : (
          <p className="mt-1 text-[32px] font-semibold leading-10 tracking-tight text-content">
            {fmt.currency(netWorthEur)}
          </p>
        )}
        {change && !loading && (
          <p className="mt-1 text-sm">
            <span className={cn('font-medium', tone)}>
              {formatSigned(change.amount, (v) => fmt.currency(v))}
              {change.pct !== null && ` (${formatSigned(change.pct, (v) => fmt.percent(v))})`}
            </span>{' '}
            <span className="text-content-subtle">{t(`charts.period.${range}`)}</span>
          </p>
        )}
        <div className="mt-4">
          {hasHistory ? (
            <>
              <TrendChart points={points} area colorIndex={0} height={220} />
              {cashAssumedBefore && (
                <p className="mt-1 text-xs text-content-subtle">
                  {t('dashboard.cashAssumed', { date: fmt.date(cashAssumedBefore) })}
                </p>
              )}
            </>
          ) : (
            <p className="py-12 text-center text-sm text-content-muted">{t('dashboard.noHistory')}</p>
          )}
        </div>
      </div>

      <ul className="flex flex-col border-t border-border lg:border-l lg:border-t-0">
        {rows.map((row) => (
          <li key={row.label} className="flex flex-1 border-b border-border last:border-b-0">
            <Link
              to={row.to}
              className="group flex w-full items-center gap-3 px-5 py-4 transition hover:bg-surface-2/60 focus-visible:bg-surface-2 focus-visible:outline-none"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-content-muted">{row.label}</p>
                {row.hint && <p className="truncate text-xs text-content-subtle">{row.hint}</p>}
              </div>
              {loading ? (
                <Skeleton className="h-6 w-24" />
              ) : (
                <p className="shrink-0 text-lg font-semibold tracking-tight text-content">{row.value}</p>
              )}
              <ChevronRight
                className="h-4 w-4 shrink-0 text-content-subtle transition group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
