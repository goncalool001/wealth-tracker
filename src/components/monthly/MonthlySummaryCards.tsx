import { PiggyBank, TrendingUp, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatCard } from '@/components/common/StatCard';
import { useFormatters } from '@/hooks/useFormatters';
import { deriveMonthlyRates } from '@/services/calc/monthly';
import type { MonthlyEntry } from '@/types/monthly';

interface MonthlySummaryCardsProps {
  latest: MonthlyEntry;
}

export function MonthlySummaryCards({ latest }: MonthlySummaryCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const rates = deriveMonthlyRates(latest);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label={t('monthly.savingsRate')}
        value={fmt.percent(rates.savingsRate)}
        icon={PiggyBank}
        accent="bg-emerald-500/15 text-emerald-500"
        hint={fmt.month(latest.month)}
      />
      <StatCard
        label={t('monthly.surplus')}
        value={fmt.currency(rates.surplus, latest.currency)}
        icon={Wallet}
        accent="bg-primary/15 text-primary"
        valueClassName={rates.surplus >= 0 ? 'text-positive' : 'text-negative'}
        hint={fmt.month(latest.month)}
      />
      <StatCard
        label={t('monthly.investmentRate')}
        value={fmt.percent(rates.investmentRate)}
        icon={TrendingUp}
        accent="bg-violet-500/15 text-violet-500"
        hint={fmt.month(latest.month)}
      />
    </div>
  );
}
