import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { TrendBadge } from '@/components/common/TrendBadge';
import { useCompositionColors } from '@/hooks/useCompositionColors';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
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

interface Part {
  key: string;
  label: string;
  value: number;
  /** Share of the assets (%). */
  share: number;
  trend: number | null;
  /** Swatch: the colour of its bar segment. */
  swatch: string;
  /** Debt is better when it falls. */
  goodWhenDown?: boolean;
}

/**
 * The Accounts page's balance sheet: net worth first, then what makes it as
 * two bars on one scale (the assets, split into cash and invested, over what
 * is owed), then each part's figure, share and change in a strip that runs
 * the card's full width.
 *
 * The change targets the 30-day-old snapshot, but stored history can be
 * sparse, so the baseline is the snapshot nearest that mark and the label
 * gives its actual age.
 */
export function CashInvestedSummary({ totals, snapshots }: CashInvestedSummaryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const colors = useCompositionColors();

  const assets = totals.totalCashEur + totals.totalInvestedEur;
  const debt = totals.totalDebtEur;
  const hasDebt = debt > 0.005;
  const hasData = assets > 0;
  const shareOf = (v: number) => (assets > 0 ? clampPct((v / assets) * 100) : 0);

  const today = todayIso();
  const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date));
  const nearest = nearestByDate(sorted, addDays(today, -TREND_DAYS));
  const baseline = hasData && nearest && nearest.date < today ? nearest : null;
  const trendLabel = baseline ? t('accounts.vsDays', { count: daysBetweenIso(baseline.date, today) }) : '';

  const parts: Part[] = [
    {
      key: 'cash',
      label: t('dashboard.cash'),
      value: totals.totalCashEur,
      share: shareOf(totals.totalCashEur),
      trend: baseline ? pctChange(totals.totalCashEur, baseline.totalCash) : null,
      swatch: colors.cash,
    },
    {
      key: 'invested',
      label: t('dashboard.investments'),
      value: totals.totalInvestedEur,
      share: shareOf(totals.totalInvestedEur),
      trend: baseline ? pctChange(totals.totalInvestedEur, baseline.totalInvested) : null,
      swatch: colors.invested,
    },
    ...(hasDebt
      ? [
          {
            key: 'debt',
            label: t('accounts.totalDebt'),
            value: -debt,
            share: shareOf(debt),
            trend:
              baseline && baseline.totalDebt !== undefined ? pctChange(debt, baseline.totalDebt) : null,
            swatch: 'rgb(var(--c-negative) / 0.6)',
            goodWhenDown: true,
          },
        ]
      : []),
  ];

  return (
    <Card className="overflow-hidden">
      <div className="p-5">
        <h2 className="text-sm text-content-muted">{t('dashboard.netWorth')}</h2>
        <p className="mt-1 text-[32px] font-semibold leading-10 tracking-tight tabular-nums text-content">
          {fmt.currency(totals.totalEur)}
        </p>
        {hasDebt && (
          <p className="mt-1 text-sm text-content-muted">
            {t('accounts.assetsLessDebt', { assets: fmt.currency(assets), debt: fmt.currency(debt) })}
          </p>
        )}

        {hasData ? (
          // Both bars on one scale, the assets' full width: what's left of the
          // assets bar past the end of the debt bar is the net worth.
          <div className="mt-5 space-y-2" aria-hidden>
            <div className="flex items-center gap-3">
              <span className="w-16 shrink-0 text-xs text-content-subtle">{t('accounts.assets')}</span>
              <div className="flex h-2.5 flex-1 gap-0.5">
                {parts
                  .filter((p) => p.key !== 'debt' && p.share > 0)
                  .map((p) => (
                    <div
                      key={p.key}
                      className="h-full rounded-sm first:rounded-l-full last:rounded-r-full"
                      style={{ width: `${p.share}%`, backgroundColor: p.swatch }}
                    />
                  ))}
              </div>
            </div>
            {hasDebt && (
              <div className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-xs text-content-subtle">{t('accounts.totalDebt')}</span>
                <div className="h-2.5 flex-1">
                  <div
                    className="h-full rounded-full bg-negative/60"
                    style={{ width: `${shareOf(debt)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-content-muted">{t('common.empty')}</p>
        )}
      </div>

      {hasData && (
        <dl
          className={cn(
            'grid divide-y divide-border border-t border-border sm:divide-x sm:divide-y-0',
            parts.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
          )}
        >
          {parts.map((p) => (
            <div key={p.key} className="px-5 py-4">
              <dt className="flex items-center gap-2 text-sm text-content-muted">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: p.swatch }} aria-hidden />
                {p.label}
                <span className="ml-auto text-xs tabular-nums text-content-subtle">
                  {t('accounts.shareOfAssets', { pct: fmt.percent(p.share) })}
                </span>
              </dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums text-content">
                {p.value < 0 ? `−${fmt.currency(-p.value)}` : fmt.currency(p.value)}
              </dd>
              {p.trend !== null && (
                <dd className="mt-0.5">
                  <TrendBadge pct={p.trend} label={trendLabel} goodWhenDown={p.goodWhenDown} />
                </dd>
              )}
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}
