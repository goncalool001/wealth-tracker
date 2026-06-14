import { TrendingUp, Wallet, PiggyBank } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StatCard } from '@/components/common/StatCard';
import { useFormatters } from '@/hooks/useFormatters';
import { formatSigned } from '@/utils/format';
import type { PortfolioSummary } from '@/services/calc/portfolio';

interface PortfolioSummaryCardsProps {
  summary: PortfolioSummary;
  loading?: boolean;
}

export function PortfolioSummaryCards({ summary, loading }: PortfolioSummaryCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const positive = summary.totalPlEur >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label={t('portfolio.totalValue')}
        value={fmt.currency(summary.totalValueEur)}
        icon={Wallet}
        accent="bg-primary/15 text-primary"
        loading={loading}
      />
      <StatCard
        label={t('portfolio.invested')}
        value={fmt.currency(summary.totalCostEur)}
        icon={PiggyBank}
        accent="bg-blue-500/15 text-blue-500"
        loading={loading}
      />
      <StatCard
        label={t('portfolio.totalPl')}
        value={formatSigned(summary.totalPlEur, (v) => fmt.currency(v))}
        hint={formatSigned(summary.totalPlPct, (v) => fmt.percent(v))}
        icon={TrendingUp}
        accent={positive ? 'bg-positive/15 text-positive' : 'bg-negative/15 text-negative'}
        valueClassName={positive ? 'text-positive' : 'text-negative'}
        loading={loading}
      />
    </div>
  );
}
