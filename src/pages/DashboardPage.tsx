import { useMemo } from 'react';
import { Wallet, PieChart, Coins, PiggyBank, Target, TrendingUp, LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { StatCard } from '@/components/common/StatCard';
import { ChartCard } from '@/components/charts/ChartCard';
import { TrendChart } from '@/components/charts/TrendChart';
import { SavingsRateChart } from '@/components/charts/SavingsRateChart';
import { DashboardAverages } from '@/components/dashboard/DashboardAverages';
import { useSnapshots } from '@/hooks/useSnapshots';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useFormatters } from '@/hooks/useFormatters';

export function DashboardPage() {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { finance, isLoading: loading } = useDerivedFinance();
  const { data: snapshotsData } = useSnapshots();

  const netWorth = finance.netWorth;
  const portfolioSummary = finance.portfolio.summary;
  const goals = finance.goals;
  const monthlyRows = finance.monthly.rows;
  const latestMonth = finance.monthly.latest;
  const snapshots = useMemo(
    () => [...(snapshotsData ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    [snapshotsData],
  );

  const goalProgress = finance.goalProgressPct;

  const isEmpty =
    !loading && netWorth.netWorthEur === 0 && goals.length === 0 && monthlyRows.length === 0;

  if (isEmpty) {
    return (
      <div className="animate-slide-up">
        <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />
        <EmptyState
          icon={LayoutDashboard}
          title={t('dashboard.empty')}
          description={t('dashboard.emptyBody')}
        />
      </div>
    );
  }

  const monthlyContribution = latestMonth?.savingsEur ?? 0;
  const hasHistory = snapshots.length >= 2;

  return (
    <div className="animate-slide-up space-y-6">
      <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label={t('dashboard.netWorth')}
          value={fmt.currency(netWorth.netWorthEur)}
          icon={Wallet}
          accent="bg-primary/15 text-primary"
          loading={loading}
        />
        <StatCard
          label={t('dashboard.portfolioValue')}
          value={fmt.currency(portfolioSummary.totalValueEur)}
          icon={PieChart}
          accent="bg-violet-500/15 text-violet-500"
          loading={loading}
        />
        <StatCard
          label={t('dashboard.cash')}
          value={fmt.currency(netWorth.cashEur)}
          icon={Coins}
          accent="bg-teal-500/15 text-teal-500"
          loading={loading}
        />
        <StatCard
          label={t('dashboard.savingsRate')}
          value={
            latestMonth && latestMonth.savingsRate !== null
              ? fmt.percent(latestMonth.savingsRate)
              : '—'
          }
          icon={PiggyBank}
          accent="bg-emerald-500/15 text-emerald-500"
          hint={latestMonth ? fmt.month(latestMonth.month) : undefined}
          loading={loading}
        />
        <StatCard
          label={t('dashboard.goalProgress')}
          value={fmt.percent(goalProgress)}
          icon={Target}
          accent="bg-amber-500/15 text-amber-500"
          hint={goals.length > 0 ? t('dashboard.ofGoals', { count: goals.length }) : undefined}
          loading={loading}
        />
        <StatCard
          label={t('dashboard.contribution')}
          value={fmt.currency(monthlyContribution)}
          icon={TrendingUp}
          accent="bg-blue-500/15 text-blue-500"
          hint={latestMonth ? fmt.month(latestMonth.month) : undefined}
          loading={loading}
        />
      </div>

      {monthlyRows.length > 0 && <DashboardAverages rows={monthlyRows} />}

      <ChartCard title={t('dashboard.netWorthHistory')}>
        {hasHistory ? (
          <TrendChart
            points={snapshots.map((s) => ({ date: s.date, value: s.netWorthEur }))}
            area
            colorIndex={0}
            height={300}
          />
        ) : (
          <p className="py-16 text-center text-sm text-content-muted">{t('dashboard.noHistory')}</p>
        )}
      </ChartCard>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title={t('dashboard.portfolioGrowth')}>
          {hasHistory ? (
            <TrendChart
              points={snapshots.map((s) => ({ date: s.date, value: s.portfolioValueEur }))}
              colorIndex={2}
            />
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
