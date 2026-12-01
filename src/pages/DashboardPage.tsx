import { useMemo } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { KpiStrip } from '@/components/common/KpiStrip';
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

      <KpiStrip
        loading={loading}
        items={[
          { label: t('dashboard.netWorth'), value: fmt.currency(netWorth.netWorthEur), lead: true },
          { label: t('dashboard.portfolioValue'), value: fmt.currency(portfolioSummary.totalValueEur) },
          { label: t('dashboard.cash'), value: fmt.currency(netWorth.cashEur) },
          {
            label: t('dashboard.savingsRate'),
            value:
              latestMonth && latestMonth.savingsRate !== null
                ? fmt.percent(latestMonth.savingsRate)
                : '—',
            hint: latestMonth ? fmt.month(latestMonth.month) : undefined,
          },
          {
            label: t('dashboard.goalProgress'),
            value: fmt.percent(goalProgress),
            hint: goals.length > 0 ? t('dashboard.ofGoals', { count: goals.length }) : undefined,
          },
          {
            label: t('dashboard.contribution'),
            value: fmt.currency(monthlyContribution),
            hint: latestMonth ? fmt.month(latestMonth.month) : undefined,
          },
        ]}
      />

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
