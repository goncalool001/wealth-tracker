import { useTranslation } from 'react-i18next';
import { KpiStrip } from '@/components/common/KpiStrip';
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
    <KpiStrip
      loading={loading}
      items={[
        { label: t('portfolio.totalValue'), value: fmt.currency(summary.totalValueEur), lead: true },
        { label: t('portfolio.invested'), value: fmt.currency(summary.totalCostEur) },
        {
          label: t('portfolio.totalPl'),
          value: formatSigned(summary.totalPlEur, (v) => fmt.currency(v)),
          hint: formatSigned(summary.totalPlPct, (v) => fmt.percent(v)),
          valueClassName: positive ? 'text-positive' : 'text-negative',
        },
      ]}
    />
  );
}
