import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { TrendBadge } from '@/components/common/TrendBadge';
import { CashInvestedDonut } from '@/components/charts/CashInvestedDonut';
import { useCompositionColors } from '@/hooks/useCompositionColors';
import { useFormatters } from '@/hooks/useFormatters';
import { addDays, daysBetweenIso, todayIso } from '@/utils/date';
import { nearestByDate, pctChange } from '@/utils/trend';
import type { AccountTotals } from '@/services/calc/accountTotals';
import type { AccountSnapshot } from '@/types/snapshot';

interface CashInvestedSummaryProps {
  totals: AccountTotals;
  snapshots: AccountSnapshot[];
}

const TREND_DAYS = 30;
const clampPct = (n: number): number => Math.max(0, Math.min(100, n));

/**
 * Headline composition card for the Accounts page: a cash-vs-invested donut
 * (net worth in the centre) beside cash / invested KPI rows, each with its
 * share of net worth and a trend arrow measured from stored snapshots.
 *
 * The trend targets the 30-day-old point but stored history can be sparse, so
 * the baseline is the snapshot NEAREST that mark and the badge is labelled with
 * its ACTUAL age — never a "30 days" claim that doesn't match the measurement.
 * Computed inline (not memoised) so `today` can never go stale across midnight.
 */
export function CashInvestedSummary({ totals, snapshots }: CashInvestedSummaryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const colors = useCompositionColors();

  const net = totals.totalEur;
  const assets = totals.totalCashEur + totals.totalInvestedEur;
  const hasDebt = totals.totalDebtEur > 0.005;
  const hasData = assets > 0;
  // With debt, net worth is smaller than the assets, so shares are of assets.
  const shareKey = hasDebt ? 'accounts.shareOfAssets' : 'accounts.shareOfNetWorth';

  const today = todayIso();
  // Sort ascending so nearestByDate's earlier-date tie-break is deterministic
  // regardless of the backend's list ordering.
  const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const nearest = nearestByDate(sorted, addDays(today, -TREND_DAYS));
  // Only trend against a genuinely older baseline, and only when there is a
  // positive net worth to compare (a zeroed-out account has no meaningful trend).
  const baseline = hasData && nearest && nearest.date < today ? nearest : null;
  const trendLabel = baseline
    ? t('accounts.vsDays', { count: daysBetweenIso(baseline.date, today) })
    : '';

  const rows = [
    {
      key: 'cash',
      color: colors.cash,
      label: t('accounts.totalCash'),
      value: totals.totalCashEur,
      share: assets > 0 ? clampPct((totals.totalCashEur / assets) * 100) : 0,
      trend: baseline ? pctChange(totals.totalCashEur, baseline.totalCash) : null,
    },
    {
      key: 'invested',
      color: colors.invested,
      label: t('accounts.totalInvested'),
      value: totals.totalInvestedEur,
      share: assets > 0 ? clampPct((totals.totalInvestedEur / assets) * 100) : 0,
      trend: baseline ? pctChange(totals.totalInvestedEur, baseline.totalInvested) : null,
    },
  ];

  return (
    <Card className="p-5">
      <h3 className="mb-4 text-sm font-semibold text-content-muted">{t('accounts.composition')}</h3>
      <div className="grid items-center gap-6 sm:grid-cols-2">
        {hasData ? (
          <CashInvestedDonut
            totalCash={totals.totalCashEur}
            totalInvested={totals.totalInvestedEur}
            netWorth={net}
          />
        ) : (
          <div className="grid place-items-center py-12 text-center">
            <p className="text-sm text-content-muted">{t('common.empty')}</p>
          </div>
        )}

        <div className="space-y-5">
          {rows.map((row) => (
            <div key={row.key}>
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: row.color }}
                  aria-hidden
                />
                <span className="text-sm text-content-muted">{row.label}</span>
                {hasData && (
                  <span className="ml-auto text-xs font-medium text-content-subtle tabular-nums">
                    {t(shareKey, { pct: fmt.percent(row.share) })}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pl-[18px]">
                <span className="text-xl font-semibold tracking-tight text-content">
                  {fmt.currency(row.value)}
                </span>
                {row.trend !== null && <TrendBadge pct={row.trend} label={trendLabel} />}
              </div>
            </div>
          ))}
          {hasDebt && (
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-content-subtle" aria-hidden />
                <span className="text-sm text-content-muted">{t('accounts.totalDebt')}</span>
              </div>
              <div className="mt-1 pl-[18px]">
                <span className="text-xl font-semibold tracking-tight text-content">
                  −{fmt.currency(totals.totalDebtEur)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
