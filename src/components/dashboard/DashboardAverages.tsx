import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { DashboardWindowToggle } from '@/components/dashboard/DashboardWindowToggle';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import { deriveMonthlyAverages, type MonthlyComputed } from '@/services/derive';

interface DashboardAveragesProps {
  rows: MonthlyComputed[];
}

const clampPct = (n: number): number => Math.max(0, Math.min(100, n));

/**
 * Two Dashboard cards — average savings rate and average monthly contribution —
 * over a shared 3M/6M/12M/all-time window (Zustand). Averages come from the same
 * monthly engine (`deriveMonthlyAverages`) so they never drift from the Monthly
 * Finance page.
 *
 * Each card averages over ONLY the months that back its headline, not the whole
 * window: the savings-rate card over months with a known rate, the contribution
 * card over months with a known savings figure. This keeps the parts consistent
 * with the total — on the rate subset every month also has a non-null
 * saved/invested rate that sums to the total, so the legend and bar add up to
 * the headline — and lets each "over N months" hint state its real sample size.
 */
export function DashboardAverages({ rows }: DashboardAveragesProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const window = useUiStore((s) => s.dashboardWindow);

  const windowRows = window === 'all' ? rows : rows.slice(-window);
  const rated = windowRows.filter((r) => r.savingsRate !== null);
  const saved = windowRows.filter((r) => r.savingsEur !== null);
  const rate = deriveMonthlyAverages(rated);
  const contrib = deriveMonthlyAverages(saved);

  const pct = (v: number | null): string => (v !== null ? fmt.percent(v) : '—');
  // The latest month beside each average, so the comparison is on the card.
  const latest = rows.length > 0 ? rows[rows.length - 1] : null;
  const latestRate =
    latest && latest.savingsRate !== null ? `${fmt.month(latest.month)} · ${pct(latest.savingsRate)}` : null;
  const latestSaved =
    latest && latest.savingsEur !== null
      ? `${fmt.month(latest.month)} · ${fmt.currency(latest.savingsEur)}`
      : null;

  const savedRate = rate.savedRate ?? 0;
  const investedRate = rate.investedRate ?? 0;
  const repaidRate = rate.repaidRate ?? 0;
  const hasRepaid = repaidRate > 0.05;
  const savedWidth = clampPct(savedRate);
  const investedWidth = Math.max(0, Math.min(100 - savedWidth, investedRate));
  const repaidWidth = Math.max(0, Math.min(100 - savedWidth - investedWidth, repaidRate));
  // A dis-saving average (negative components) can't be drawn as a positive bar,
  // so only render it for a non-negative composition; the legend still shows the
  // real (possibly negative) figures.
  const showBar = rated.length > 0 && savedRate >= 0 && investedRate >= 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-content-muted">{t('dashboard.averagesTitle')}</h2>
        <DashboardWindowToggle />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-content-muted">
              {t('dashboard.avgSavingsRate')}
            </p>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-content">
            {rated.length > 0 ? pct(rate.savingsRate) : '—'}
          </p>

          {rated.length > 0 && (
            <>
              {showBar && (
                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full bg-content" style={{ width: `${savedWidth}%` }} />
                  <div className="h-full bg-content-subtle/50" style={{ width: `${investedWidth}%` }} />
                  {hasRepaid && (
                    <div className="h-full bg-content-subtle/25" style={{ width: `${repaidWidth}%` }} />
                  )}
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-content-muted">
                  <span className="h-2 w-2 rounded-full bg-content" aria-hidden />
                  {t('monthly.savedRate')}
                  <b className="text-content tabular-nums">{pct(rate.savedRate)}</b>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-content-muted">
                  <span className="h-2 w-2 rounded-full bg-content-subtle/50" aria-hidden />
                  {t('monthly.investedRate')}
                  <b className="text-content tabular-nums">{pct(rate.investedRate)}</b>
                </span>
                {hasRepaid && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-content-muted">
                    <span className="h-2 w-2 rounded-full bg-content-subtle/25" aria-hidden />
                    {t('monthly.repaidRate')}
                    <b className="text-content tabular-nums">{pct(rate.repaidRate)}</b>
                  </span>
                )}
              </div>
              <p className="mt-3 text-xs text-content-subtle">
                {t('dashboard.avgOverMonths', { count: rated.length })}
                {latestRate && <span className="ml-2 text-content-muted">{latestRate}</span>}
              </p>
            </>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-content-muted">
              {t('dashboard.avgContribution')}
            </p>
          </div>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-content">
            {saved.length > 0 ? fmt.currency(contrib.savingsEur) : '—'}
          </p>
          {saved.length > 0 && (
            <>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                <div>
                  <p className="text-xs text-content-muted">{t('monthly.income')}</p>
                  <p className="text-sm font-semibold text-content tabular-nums">
                    {fmt.currency(contrib.incomeEur)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-content-muted">{t('monthly.invested')}</p>
                  <p className="text-sm font-semibold text-content tabular-nums">
                    {fmt.currency(contrib.investedEur)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-content-subtle">
                {t('dashboard.avgOverMonths', { count: saved.length })}
                {latestSaved && <span className="ml-2 text-content-muted">{latestSaved}</span>}
              </p>
            </>
          )}
        </Card>
      </div>
    </section>
  );
}
