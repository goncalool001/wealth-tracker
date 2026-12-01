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
import { addDays, daysBetweenIso, todayIso } from '@/utils/date';
import { nearestByDate, pctChange } from '@/utils/trend';

const CHANGE_DAYS = 30;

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

  // Live net worth against the history point nearest the 30-day mark, labelled
  // with that point's real age (history can be sparse).
  const today = todayIso();
  const baseline = nearestByDate(netWorthPoints, addDays(today, -CHANGE_DAYS));
  const change: NetWorthChange | null =
    baseline && baseline.date < today
      ? {
          amount: netWorth.netWorthEur - baseline.value,
          pct: pctChange(netWorth.netWorthEur, baseline.value),
          days: daysBetweenIso(baseline.date, today),
        }
      : null;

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
        points={netWorthPoints}
        cashAssumedBefore={history.cashAssumedBefore}
        loading={loading}
        rows={[
          {
            label: t('dashboard.portfolioValue'),
            value: fmt.currency(portfolioSummary.totalValueEur),
            to: ROUTES.portfolio,
          },
          { label: t('dashboard.cash'), value: fmt.currency(netWorth.cashEur), to: ROUTES.accounts },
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
        <ChartCard title={t('dashboard.portfolioGrowth')}>
          {hasHistory ? (
            <TrendChart points={portfolioPoints} colorIndex={2} />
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
