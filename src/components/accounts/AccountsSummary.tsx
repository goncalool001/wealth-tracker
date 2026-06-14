import { Wallet, LineChart, Coins } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatCard } from '@/components/common/StatCard';
import { useFormatters } from '@/hooks/useFormatters';
import type { AccountTotals } from '@/services/calc/accountTotals';

interface AccountsSummaryProps {
  totals: AccountTotals;
  loading?: boolean;
}

export function AccountsSummary({ totals, loading }: AccountsSummaryProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label={t('accounts.totalCash')}
        value={fmt.currency(totals.totalCashEur)}
        icon={Coins}
        accent="bg-teal-500/15 text-teal-500"
        loading={loading}
      />
      <StatCard
        label={t('accounts.totalInvested')}
        value={fmt.currency(totals.totalInvestedEur)}
        icon={LineChart}
        accent="bg-violet-500/15 text-violet-500"
        loading={loading}
      />
      <StatCard
        label={t('accounts.total')}
        value={fmt.currency(totals.totalEur)}
        icon={Wallet}
        accent="bg-primary/15 text-primary"
        loading={loading}
      />
    </div>
  );
}
