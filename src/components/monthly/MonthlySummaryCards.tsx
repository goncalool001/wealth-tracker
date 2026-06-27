import { PiggyBank, TrendingUp, Wallet, LineChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatCard } from '@/components/common/StatCard';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed } from '@/services/derive';

interface MonthlySummaryCardsProps {
  latest: MonthlyComputed;
}

export function MonthlySummaryCards({ latest }: MonthlySummaryCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const hint = fmt.month(latest.month);
  const dash = '—';

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard
        label={t('monthly.savingsRate')}
        value={latest.savingsRate === null ? dash : fmt.percent(latest.savingsRate)}
        icon={PiggyBank}
        accent="bg-emerald-500/15 text-emerald-500"
        hint={hint}
      />
      <StatCard
        label={t('monthly.savings')}
        value={latest.savingsEur === null ? dash : fmt.currency(latest.savingsEur)}
        icon={Wallet}
        accent="bg-primary/15 text-primary"
        valueClassName={
          latest.savingsEur !== null && latest.savingsEur < 0 ? 'text-negative' : 'text-positive'
        }
        hint={hint}
      />
      <StatCard
        label={t('monthly.expenses')}
        value={latest.expensesEur === null ? dash : fmt.currency(latest.expensesEur)}
        icon={TrendingUp}
        accent="bg-rose-500/15 text-rose-500"
        hint={hint}
      />
      <StatCard
        label={t('monthly.invested')}
        value={fmt.currency(latest.investedEur)}
        icon={LineChart}
        accent="bg-violet-500/15 text-violet-500"
        hint={hint}
      />
    </div>
  );
}
