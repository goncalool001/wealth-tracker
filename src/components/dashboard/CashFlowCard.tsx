import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { DashboardWindowToggle } from '@/components/dashboard/DashboardWindowToggle';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import type { MonthlyComputed } from '@/services/derive/monthlyEngine';
import { cn } from '@/utils/cn';

/** One month's flows known without a Monthly entry: from trades and loan schedules (EUR). */
export interface TradeMonth {
  month: string;
  investedEur: number;
  debtRepaidEur: number;
}

interface CashFlowCardProps {
  rows: MonthlyComputed[];
  /** Every month from the first trade to this one, newest first. */
  tradeMonths: TradeMonth[];
  /** There are loans: debt repaid is offered and shown even at 0. */
  hasLoans: boolean;
}

type Metric = 'invested' | 'repaid' | 'saved';

interface MonthValue {
  month: string;
  value: number;
}

const BARS = 6;

/**
 * Where the money goes, at a glance. A switch picks what to look at —
 * invested, debt repaid, or saved (needs Monthly entries) — and drives the
 * headline (the latest month with its average) and the bars of the last six
 * months. Saved also splits that month's income in one bar.
 */
export function CashFlowCard({ rows, tradeMonths, hasLoans }: CashFlowCardProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const window = useUiStore((s) => s.dashboardWindow);
  const money = (v: number) => fmt.currency(v, 'EUR', { maximumFractionDigits: 0 });

  const hasSaved = rows.length > 0;
  const metrics: Metric[] = ['invested', ...(hasLoans ? (['repaid'] as const) : []), ...(hasSaved ? (['saved'] as const) : [])];
  // Until the user picks, the default follows the data (it may still be loading).
  const [chosen, setChosen] = useState<Metric | null>(null);
  const fallback: Metric = hasSaved ? 'saved' : 'invested';
  const metric: Metric = chosen && metrics.includes(chosen) ? chosen : fallback;

  // Months for the chosen metric, oldest first.
  const series: MonthValue[] =
    metric === 'saved'
      ? rows.map((r) => ({ month: r.month, value: r.savingsEur ?? 0 }))
      : [...tradeMonths]
          .reverse()
          .map((m) => ({ month: m.month, value: metric === 'invested' ? m.investedEur : m.debtRepaidEur }));

  // The headline month: the latest; for trades, last month when this one has
  // nothing yet (early in the month).
  const last = series[series.length - 1];
  const lead =
    metric !== 'saved' && last && last.value <= 0 && series.length > 1 ? series[series.length - 2] : last;
  // Average over the window's complete months (the current month is still filling).
  const complete = metric === 'saved' ? series : series.slice(0, -1);
  const windowed = window === 'all' ? complete : complete.slice(-window);
  const average = windowed.length > 0 ? windowed.reduce((s, m) => s + m.value, 0) / windowed.length : null;

  const latestRow = rows[rows.length - 1];
  const bars = series.slice(-BARS);
  const max = Math.max(1, ...bars.map((b) => b.value));

  const label: Record<Metric, string> = {
    invested: t('dashboard.invested'),
    repaid: t('dashboard.repaid'),
    saved: t('dashboard.saved'),
  };

  // Saved: where the month's income went, in one bar. Debt repaid always shows
  // once there are loans.
  const parts = latestRow
    ? [
        { key: 'spent', label: t('dashboard.spending'), value: latestRow.expensesEur ?? 0, className: 'bg-content-subtle/35' },
        { key: 'invested', label: t('dashboard.invested'), value: latestRow.netDeployedEur, className: 'bg-data' },
        { key: 'cash', label: t('dashboard.keptAsCash'), value: latestRow.deltaCashEur ?? 0, className: 'bg-data/45' },
        { key: 'repaid', label: t('dashboard.repaid'), value: latestRow.debtRepaidEur, className: 'bg-content/70' },
      ].filter((p) => p.key !== 'repaid' || hasLoans || p.value > 0)
    : [];
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);

  return (
    <Card className="flex flex-col p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-content">{t('dashboard.cashFlowTitle')}</h2>
        <DashboardWindowToggle />
      </div>

      {metrics.length > 1 && (
        <SegmentedControl
          options={metrics.map((m) => ({ value: m, label: label[m] }))}
          value={metric}
          onChange={setChosen}
          ariaLabel={t('dashboard.cashFlowTitle')}
          className="mb-4 self-start"
        />
      )}

      {lead && (
        <div className="mb-4">
          <p className="text-[28px] font-semibold leading-9 tracking-tight text-content">{money(lead.value)}</p>
          <p className="text-sm text-content-muted">
            {t('dashboard.metricIn', { metric: label[metric], month: fmt.monthYear(`${lead.month}-01`) })}
            {metric === 'saved' && latestRow?.savingsRate != null && (
              <> · {t('dashboard.ofIncome', { pct: fmt.percent(latestRow.savingsRate, 0) })}</>
            )}
          </p>
          {average !== null && (
            <p className="text-xs text-content-subtle">
              {t('dashboard.avgPerMonth', {
                value: money(average),
                window: t(`dashboard.windows.${window}`),
              })}
            </p>
          )}
        </div>
      )}

      {metric === 'saved' && total > 0 && (
        <div className="mb-5">
          <div className="flex h-3 overflow-hidden rounded-full bg-surface-2">
            {parts.map((p) => (
              <div
                key={p.key}
                className={p.className}
                style={{ width: `${(Math.max(0, p.value) / total) * 100}%` }}
                title={`${p.label}: ${money(p.value)}`}
              />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs">
            {parts.map((p) => (
              <li key={p.key} className="flex items-center gap-1.5 text-content-muted">
                <span className={cn('h-2 w-2 shrink-0 rounded-full', p.className)} aria-hidden />
                {p.label}
                <b className="font-medium tabular-nums text-content">{money(p.value)}</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex h-32 items-end gap-2" aria-hidden>
        {bars.map((b) => (
          <div key={b.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] tabular-nums text-content-subtle">{b.value > 0 ? money(b.value) : ''}</span>
            <div
              className={cn('w-full max-w-10 rounded-t', b.month === lead?.month ? 'bg-data' : 'bg-data/40')}
              style={{ height: `${Math.max(2, (Math.max(0, b.value) / max) * 72)}%` }}
            />
            <span className="text-[11px] text-content-subtle">{fmt.month(b.month)}</span>
          </div>
        ))}
      </div>

      {!hasSaved && (
        <Link
          to={ROUTES.monthly}
          className="mt-auto inline-flex items-center gap-0.5 pt-4 text-xs text-content-muted transition hover:text-content"
        >
          {t('dashboard.cashFlowEmpty')}
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </Link>
      )}
    </Card>
  );
}
