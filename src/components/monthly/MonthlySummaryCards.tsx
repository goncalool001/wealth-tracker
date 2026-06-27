import { PiggyBank, Coins, LineChart, Wallet, Receipt, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatCard } from '@/components/common/StatCard';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed, MonthlyAverages } from '@/services/derive';

interface MonthlySummaryCardsProps {
  latest: MonthlyComputed;
  averages: MonthlyAverages;
}

export function MonthlySummaryCards({ latest, averages }: MonthlySummaryCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  const pct = (v: number | null) => (v === null ? '—' : fmt.percent(v));
  const cur = (v: number | null) => (v === null ? '—' : fmt.currency(v));
  const avgPct = (v: number | null) =>
    v === null ? undefined : t('monthly.avgOf', { value: fmt.percent(v) });
  const avgCur = (v: number | null) =>
    v === null ? undefined : t('monthly.avgOf', { value: fmt.currency(v) });

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-content-muted">
        {t('monthly.summaryTitle', { month: fmt.month(latest.month) })}
      </p>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard
          label={t('monthly.totalRate')}
          value={pct(latest.savingsRate)}
          icon={PiggyBank}
          accent="bg-emerald-500/15 text-emerald-500"
          hint={avgPct(averages.savingsRate)}
        />
        <StatCard
          label={t('monthly.savedRate')}
          value={pct(latest.savedRate)}
          icon={Coins}
          accent="bg-teal-500/15 text-teal-500"
          hint={avgPct(averages.savedRate)}
        />
        <StatCard
          label={t('monthly.investedRate')}
          value={pct(latest.investedRate)}
          icon={LineChart}
          accent="bg-violet-500/15 text-violet-500"
          hint={avgPct(averages.investedRate)}
        />
        <StatCard
          label={t('monthly.savings')}
          value={cur(latest.savingsEur)}
          icon={Wallet}
          accent="bg-primary/15 text-primary"
          valueClassName={
            latest.savingsEur !== null && latest.savingsEur < 0 ? 'text-negative' : 'text-positive'
          }
          hint={avgCur(averages.savingsEur)}
        />
        <StatCard
          label={t('monthly.expenses')}
          value={cur(latest.expensesEur)}
          icon={Receipt}
          accent="bg-rose-500/15 text-rose-500"
          hint={avgCur(averages.expensesEur)}
        />
        <StatCard
          label={t('monthly.invested')}
          value={fmt.currency(latest.investedEur)}
          icon={TrendingUp}
          accent="bg-blue-500/15 text-blue-500"
          hint={avgCur(averages.investedEur)}
        />
      </div>
    </div>
  );
}
