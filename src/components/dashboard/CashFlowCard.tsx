import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { DashboardWindowToggle } from '@/components/dashboard/DashboardWindowToggle';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { useUiStore } from '@/store/uiStore';
import { deriveMonthlyAverages, type MonthlyComputed } from '@/services/derive/monthlyEngine';
import { cn } from '@/utils/cn';
import { formatSigned } from '@/utils/format';

/** One month's flows known without a Monthly entry: from trades and loan schedules (EUR). */
export interface TradeMonth {
  month: string;
  investedEur: number;
  debtRepaidEur: number;
}

interface CashFlowCardProps {
  rows: MonthlyComputed[];
  /** This month first, then the previous months, newest first. */
  tradeMonths: TradeMonth[];
}

interface Bar {
  key: string;
  label: string;
  value: number;
  /** Small text above the bar. */
  caption: string;
  highlight?: boolean;
}

/** A row of month bars, tallest = full height. Negative values sit at the baseline. */
function MonthBars({ bars, title }: { bars: Bar[]; title: string }) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div>
      <p className="mb-2 text-xs text-content-subtle">{title}</p>
      <div className="flex h-32 items-end gap-2" aria-hidden>
        {bars.map((b) => (
          <div key={b.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] tabular-nums text-content-subtle">{b.caption}</span>
            <div
              className={cn('w-full max-w-10 rounded-t', b.highlight ? 'bg-data' : 'bg-data/40')}
              style={{ height: `${Math.max(2, (Math.max(0, b.value) / max) * 72)}%` }}
            />
            <span className="text-[11px] text-content-subtle">{b.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Where the money goes, at a glance: the month's headline figure, where its
 * income went in one bar, and the last six months beneath. Without Monthly
 * entries it leads with what trades and loans already say.
 */
export function CashFlowCard({ rows, tradeMonths }: CashFlowCardProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const window = useUiStore((s) => s.dashboardWindow);
  const money = (v: number) => fmt.currency(v, 'EUR', { maximumFractionDigits: 0 });

  if (rows.length === 0) {
    const [current, ...previous] = tradeMonths;
    const lastComplete = previous[0];
    const complete = previous.slice(0, 3);
    const avgInvested =
      complete.length > 0 ? complete.reduce((s, m) => s + m.investedEur, 0) / complete.length : 0;
    // Early in a month there may be nothing yet: lead with the last full month then.
    const lead = current && current.investedEur > 0 ? current : (lastComplete ?? current);
    const repaid = tradeMonths.some((m) => m.debtRepaidEur > 0);
    return (
      <Card className="flex flex-col p-5">
        <h2 className="mb-4 font-semibold text-content">{t('dashboard.cashFlowTitle')}</h2>
        {lead && (
          <div className="mb-5">
            <p className="text-[28px] font-semibold leading-9 tracking-tight text-content">
              {money(lead.investedEur)}
            </p>
            <p className="text-sm text-content-muted">
              {t('dashboard.investedIn', { month: fmt.monthYear(`${lead.month}-01`) })}
              <span className="text-content-subtle">
                {' · '}
                {t('dashboard.avgShort', { value: money(avgInvested), window: t('dashboard.windows.3') })}
              </span>
            </p>
            {repaid && (
              <p className="mt-1 text-sm text-content-muted">
                {t('dashboard.repaidIn', { amount: money(lead.debtRepaidEur) })}
              </p>
            )}
          </div>
        )}
        <MonthBars
          title={t('dashboard.investedPerMonth')}
          bars={[...tradeMonths].reverse().map((m) => ({
            key: m.month,
            label: fmt.month(m.month),
            value: m.investedEur,
            caption: m.investedEur > 0 ? money(m.investedEur) : '',
            highlight: m.month === lead?.month,
          }))}
        />
        <Link
          to={ROUTES.monthly}
          className="mt-auto inline-flex items-center gap-0.5 pt-4 text-xs text-content-muted transition hover:text-content"
        >
          {t('dashboard.cashFlowEmpty')}
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </Link>
      </Card>
    );
  }

  const latest = rows[rows.length - 1];
  const windowRows = window === 'all' ? rows : rows.slice(-window);
  const avg = deriveMonthlyAverages(windowRows);

  // Where the month's income went. Cash drawn down (negative) can't be drawn as
  // a share, so only positive parts make the bar; the legend keeps real figures.
  const parts = [
    { key: 'spent', label: t('dashboard.spending'), value: latest.expensesEur ?? 0, className: 'bg-content-subtle/35' },
    { key: 'invested', label: t('dashboard.invested'), value: latest.netDeployedEur, className: 'bg-data' },
    { key: 'cash', label: t('dashboard.keptAsCash'), value: latest.deltaCashEur ?? 0, className: 'bg-data/45' },
    { key: 'repaid', label: t('dashboard.repaid'), value: latest.debtRepaidEur, className: 'bg-content/70' },
  ].filter((p) => p.key !== 'repaid' || p.value !== 0);
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);

  const savings = latest.savingsEur;
  const rate = latest.savingsRate;
  const diff = rate !== null && avg.savingsRate !== null ? rate - avg.savingsRate : null;

  return (
    <Card className="flex flex-col p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-content">{t('dashboard.cashFlowTitle')}</h2>
        <DashboardWindowToggle />
      </div>

      <div className="mb-4">
        <p
          className={cn(
            'text-[28px] font-semibold leading-9 tracking-tight',
            savings !== null && savings < 0 ? 'text-negative' : 'text-content',
          )}
        >
          {savings === null ? '—' : formatSigned(savings, (v) => money(v))}
          {rate !== null && (
            <span className="ml-2 text-base font-medium text-content-muted">{fmt.percent(rate, 0)}</span>
          )}
        </p>
        <p className="text-sm text-content-muted">
          {t('dashboard.keptIn', {
            month: fmt.monthYear(`${latest.month}-01`),
            income: money(latest.incomeEur),
          })}
          {diff !== null && (
            <span className={cn('ml-1', diff >= 0 ? 'text-positive' : 'text-negative')}>
              {' · '}
              {t('dashboard.vsAverage', {
                diff: formatSigned(diff, (v) => `${fmt.number(v, 0)} pp`),
                window: t(`dashboard.windows.${window}`),
              })}
            </span>
          )}
        </p>
      </div>

      {total > 0 && (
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

      <MonthBars
        title={t('dashboard.savingsRatePerMonth')}
        bars={rows.slice(-6).map((r) => ({
          key: r.month,
          label: fmt.month(r.month),
          value: r.savingsRate ?? 0,
          caption: r.savingsRate === null ? '' : fmt.percent(r.savingsRate, 0),
          highlight: r.month === latest.month,
        }))}
      />
    </Card>
  );
}
