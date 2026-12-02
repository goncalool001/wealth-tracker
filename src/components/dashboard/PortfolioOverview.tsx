import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';
import { TrendChart, type TrendPoint } from '@/components/charts/TrendChart';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import type { Position } from '@/services/calc/portfolio';
import { hasDistinctName, instrumentName } from '@/utils/instrument';
import { formatSigned } from '@/utils/format';
import { cn } from '@/utils/cn';
import { useUiStore } from '@/store/uiStore';

const TOP = 5;

interface PortfolioOverviewProps {
  points: TrendPoint[];
  positions: Position[];
  /** Portfolio value today (EUR). */
  valueEur: number;
  /** P/L over the chosen range (all time = total P/L), or null when unknown. */
  pl: { pl: number; pct: number | null } | null;
  /** Each holding's P/L over the same range, by symbol. */
  holdingPl: Record<string, { pl: number; pct: number | null } | null>;
}

/** What you own: its value over the chosen range beside the largest holdings. */
export function PortfolioOverview({ points, positions, valueEur, pl, holdingPl }: PortfolioOverviewProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const range = useUiStore((s) => s.chartRange);
  const tone = !pl || Math.abs(pl.pl) < 0.005 ? 'text-content-muted' : pl.pl > 0 ? 'text-positive' : 'text-negative';
  const top = [...positions].sort((a, b) => b.marketValueEur - a.marketValueEur).slice(0, TOP);
  const rest = positions.length - top.length;

  return (
    <Card className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-content">{t('dashboard.portfolioTitle')}</h2>
        <ChartRangeToggle />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="min-w-0 lg:col-span-3">
          {/* The value and what it made over the range, above the line that shows it. */}
          <p className="text-2xl font-semibold tracking-tight text-content">{fmt.currency(valueEur)}</p>
          {pl && (
            <p className="mb-2 text-sm">
              <span className={cn('font-medium', tone)}>
                {formatSigned(pl.pl, (v) => fmt.currency(v))}
                {pl.pct !== null && ` (${formatSigned(pl.pct, (v) => fmt.percent(v))})`}
              </span>{' '}
              <span className="text-content-subtle">
                {t('dashboard.plFor', { period: t(`charts.period.${range}`) })}
              </span>
            </p>
          )}
          {points.length >= 2 ? (
            <TrendChart points={points} colorIndex={0} height={240} />
          ) : (
            <p className="py-16 text-center text-sm text-content-muted">{t('dashboard.noHistory')}</p>
          )}
        </div>

        <div className="lg:col-span-2">
          <p className="mb-3 text-xs text-content-subtle">{t('dashboard.largestHoldings')}</p>
          <ul className="space-y-3">
            {top.map((p) => (
              <li key={p.symbol}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-content" title={p.name}>
                    {instrumentName(p.name, p.symbol)}
                    {hasDistinctName(p.name, p.symbol) && (
                      <span className="ml-1.5 text-xs font-normal text-content-subtle">{p.symbol}</span>
                    )}
                  </span>
                  <span className="shrink-0 tabular-nums text-content">
                    {fmt.currency(p.marketValueEur, 'EUR', { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full bg-content-subtle/60" style={{ width: `${p.allocationPct}%` }} />
                  </div>
                  <span className="w-9 shrink-0 text-right text-xs tabular-nums text-content-subtle">
                    {fmt.percent(p.allocationPct, 0)}
                  </span>
                  {(() => {
                    // The holding's P/L over the same range as the card's headline.
                    const h = holdingPl[p.symbol];
                    if (!h) return null;
                    return (
                      <span
                        className={cn(
                          'w-28 shrink-0 text-right text-xs font-medium tabular-nums',
                          Math.abs(h.pl) < 0.5 ? 'text-content-muted' : h.pl > 0 ? 'text-positive' : 'text-negative',
                        )}
                      >
                        {formatSigned(h.pl, (v) => fmt.currency(v, 'EUR', { maximumFractionDigits: 0 }))}
                        {h.pct !== null && ` (${formatSigned(h.pct, (v) => fmt.percent(v, 1))})`}
                      </span>
                    );
                  })()}
                </div>
              </li>
            ))}
          </ul>
          <Link
            to={ROUTES.portfolio}
            className="mt-4 inline-flex items-center gap-0.5 text-xs font-medium text-content-muted transition hover:text-content"
          >
            {rest > 0 ? t('dashboard.moreHoldings', { count: rest }) : t('dashboard.viewPortfolio')}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </Card>
  );
}
