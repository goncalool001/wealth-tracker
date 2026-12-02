import { useTranslation } from 'react-i18next';
import { KpiStrip } from '@/components/common/KpiStrip';
import { useFormatters } from '@/hooks/useFormatters';
import { formatSigned } from '@/utils/format';
import type { PortfolioSummary } from '@/services/calc/portfolio';

interface PortfolioSummaryCardsProps {
  summary: PortfolioSummary;
  loading?: boolean;
  /** P/L over the chosen range (instead of all-time), with its label. */
  periodPl?: { label: string; pl: number; pct: number | null } | null;
}

export function PortfolioSummaryCards({ summary, loading, periodPl }: PortfolioSummaryCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const pl = periodPl ? periodPl.pl : summary.totalPlEur;
  const pct = periodPl ? periodPl.pct : summary.totalPlPct;
  const positive = pl >= 0;

  return (
    <KpiStrip
      loading={loading}
      items={[
        { label: t('portfolio.totalValue'), value: fmt.currency(summary.totalValueEur), lead: true },
        { label: t('portfolio.invested'), value: fmt.currency(summary.totalCostEur) },
        {
          label: periodPl ? periodPl.label : t('portfolio.totalPl'),
          value: formatSigned(pl, (v) => fmt.currency(v)),
          hint: pct === null ? undefined : formatSigned(pct, (v) => fmt.percent(v)),
          valueClassName: positive ? 'text-positive' : 'text-negative',
        },
      ]}
    />
  );
}
