import { useMemo } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ChartCard } from '@/components/charts/ChartCard';
import { TrendChart } from '@/components/charts/TrendChart';
import { SavingsRateChart } from '@/components/charts/SavingsRateChart';
import { DashboardAverages } from '@/components/dashboard/DashboardAverages';
import { NetWorthLead, type NetWorthChange } from '@/components/dashboard/NetWorthLead';
import { useNetWorthHistory } from '@/hooks/useWealthHistory';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useFormatters } from '@/hooks/useFormatters';
import { ROUTES } from '@/constants/routes';
import { todayIso } from '@/utils/date';
import { pctChange } from '@/utils/trend';
import { pointsInRange, rangeBaseline } from '@/utils/chartRange';
import { useUiStore } from '@/store/uiStore';
import { ChartRangeToggle } from '@/components/charts/ChartRangeToggle';

export function DashboardPage() {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { finance, isLoading: loading } = useDerivedFinance();
  const history = useNetWorthHistory();

  const netWorth = finance.netWorth;
  const portfolioSummary = finance.portfolio.summary;
  const goals = finance.goals;
  const monthlyRows = finance.monthly.rows;
  const latestMonth = finance.monthly.latest;
  const netWorthPoints = useMemo(
    () => history.points.map((p) => ({ date: p.date, value: p.netWorth })),
    [history.points],
  );
  const portfolioPoints = useMemo(
    () => history.points.map((p) => ({ date: p.date, value: p.portfolio })),
    [history.points],
  );

  // The change over the chosen range: live net worth against the value on the
  // range's first day (or the first day there is history for).
  const range = useUiStore((s) => s.chartRange);
  const today = todayIso();
  const baseline = rangeBaseline(netWorthPoints, range, today);
  const change: NetWorthChange | null =
    baseline && baseline.date < today
      ? {
          amount: netWorth.netWorthEur - baseline.value,
          pct: pctChange(netWorth.netWorthEur, baseline.value),
        }
      : null;
  const netWorthInRange = useMemo(
    () => pointsInRange(netWorthPoints, range, today),
    [netWorthPoints, range, today],
  );
  const portfolioInRange = useMemo(
    () => pointsInRange(portfolioPoints, range, today),
    [portfolioPoints, range, today],
  );

  const isEmpty =
    !loading && netWorth.netWorthEur === 0 && goals.length === 0 && monthlyRows.length === 0;

  if (isEmpty) {
    return (
      <div className="animate-slide-up">
        <PageHeader title={t('pages.dashboard.title')} />
        <EmptyState
          icon={LayoutDashboard}
          title={t('dashboard.empty')}
          description={t('dashboard.emptyBody')}
        />
      </div>
    );
  }

  const hasHistory = portfolioPoints.length >= 2;

  return (
    <div className="animate-slide-up space-y-6">
      <PageHeader title={t('pages.dashboard.title')} />

      <NetWorthLead
        netWorthEur={netWorth.netWorthEur}
        change={change}
        points={netWorthInRange}
        cashAssumedBefore={history.cashAssumedBefore}
        loading={loading}
        rows={[
          {
            label: t('dashboard.portfolioValue'),
            value: fmt.currency(portfolioSummary.totalValueEur),
            to: ROUTES.portfolio,
          },
          { label: t('dashboard.cash'), value: fmt.currency(netWorth.cashEur), to: ROUTES.accounts },
          ...(finance.loans.length > 0
            ? [
                {
                  label: t('dashboard.debt'),
                  value: `−${fmt.currency(netWorth.debtEur)}`,
                  hint: t('dashboard.debtHint', { count: finance.loans.length }),
                  to: ROUTES.accounts,
                },
              ]
            : []),
          {
            label: t('dashboard.goalProgress'),
            value: fmt.percent(finance.goalProgressPct),
            hint: goals.length > 0 ? t('dashboard.ofGoals', { count: goals.length }) : undefined,
            to: ROUTES.goals,
          },
          {
            label: t('dashboard.savingsRate'),
            value:
              latestMonth && latestMonth.savingsRate !== null
                ? fmt.percent(latestMonth.savingsRate)
                : '—',
            hint: latestMonth ? fmt.month(latestMonth.month) : undefined,
            to: ROUTES.monthly,
          },
        ]}
      />

      {monthlyRows.length > 0 && <DashboardAverages rows={monthlyRows} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t('dashboard.portfolioGrowth')} action={<ChartRangeToggle />}>
          {hasHistory ? (
            <TrendChart points={portfolioInRange} colorIndex={2} />
          ) : (
            <p className="py-16 text-center text-sm text-content-muted">
              {t('dashboard.noHistory')}
            </p>
          )}
        </ChartCard>
        <ChartCard title={t('dashboard.savingsTrend')}>
          {monthlyRows.length > 0 ? (
            <SavingsRateChart rows={monthlyRows} />
          ) : (
            <p className="py-16 text-center text-sm text-content-muted">{t('common.empty')}</p>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
