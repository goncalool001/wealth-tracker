import { useMemo } from 'react';
import { Wallet, PieChart, Coins, PiggyBank, Target, TrendingUp, LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { StatCard } from '@/components/common/StatCard';
import { ChartCard } from '@/components/charts/ChartCard';
import { TrendChart } from '@/components/charts/TrendChart';
import { SavingsRateChart } from '@/components/charts/SavingsRateChart';
import { useNetWorth } from '@/hooks/useNetWorth';
import { useGoals } from '@/hooks/useGoals';
import { useMonthly } from '@/hooks/useMonthly';
import { useSnapshots } from '@/hooks/useSnapshots';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useFormatters } from '@/hooks/useFormatters';
import { deriveMonthlyRates } from '@/services/calc/monthly';
import { toEur } from '@/utils/fx';

export function DashboardPage() {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { netWorth, portfolioSummary, isLoading: nwLoading } = useNetWorth();
  const { data: goalsData, isLoading: goalsLoading } = useGoals();
  const { data: monthlyData } = useMonthly();
  const { data: snapshotsData } = useSnapshots();
  const { finance } = useDerivedFinance();

  const goals = useMemo(() => goalsData ?? [], [goalsData]);
  const months = useMemo(() => monthlyData ?? [], [monthlyData]);
  const snapshots = useMemo(
    () => [...(snapshotsData ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    [snapshotsData],
  );

  const latestMonth = useMemo(
    () =>
      months.length > 0
        ? [...months].sort((a, b) => b.month.localeCompare(a.month))[0]
        : null,
    [months],
  );
  const latestRates = latestMonth ? deriveMonthlyRates(latestMonth) : null;

  const goalProgress = useMemo(() => {
    const rows = finance.goals;
    const target = rows.reduce((s, r) => s + toEur(r.goal.targetAmount, r.goal.currency), 0);
    const current = rows.reduce((s, r) => s + toEur(r.current, r.goal.currency), 0);
    return target > 0 ? Math.min(100, (current / target) * 100) : 0;
  }, [finance]);

  const loading = nwLoading || goalsLoading;
  const isEmpty =
    !loading &&
    netWorth.netWorthEur === 0 &&
    goals.length === 0 &&
    months.length === 0;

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

  const monthlyContribution = latestMonth ? latestMonth.saved + latestMonth.invested : 0;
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
          value={latestRates ? fmt.percent(latestRates.savingsRate) : '—'}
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
          value={fmt.currency(monthlyContribution, latestMonth?.currency ?? 'EUR')}
          icon={TrendingUp}
          accent="bg-blue-500/15 text-blue-500"
          hint={latestMonth ? fmt.month(latestMonth.month) : undefined}
          loading={loading}
        />
      </div>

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
          {months.length > 0 ? (
            <SavingsRateChart entries={months} />
          ) : (
            <p className="py-16 text-center text-sm text-content-muted">{t('common.empty')}</p>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
