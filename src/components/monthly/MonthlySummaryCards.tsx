import { useTranslation } from 'react-i18next';
import { KpiStrip } from '@/components/common/KpiStrip';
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
      <KpiStrip
        items={[
          {
            label: t('monthly.totalRate'),
            value: pct(latest.savingsRate),
            hint: avgPct(averages.savingsRate),
            lead: true,
          },
          { label: t('monthly.savedRate'), value: pct(latest.savedRate), hint: avgPct(averages.savedRate) },
          {
            label: t('monthly.investedRate'),
            value: pct(latest.investedRate),
            hint: avgPct(averages.investedRate),
          },
          // Only when loans are being repaid; otherwise it would always read 0%.
          ...((averages.repaidRate ?? 0) > 0.05 || (latest.repaidRate ?? 0) > 0.05
            ? [
                {
                  label: t('monthly.repaidRate'),
                  value: pct(latest.repaidRate),
                  hint: avgPct(averages.repaidRate),
                },
              ]
            : []),
          {
            label: t('monthly.savings'),
            value: cur(latest.savingsEur),
            // Spending less than you earned is the norm; only a shortfall is signalled.
            valueClassName:
              latest.savingsEur !== null && latest.savingsEur < 0 ? 'text-negative' : undefined,
            hint: avgCur(averages.savingsEur),
          },
          { label: t('monthly.expenses'), value: cur(latest.expensesEur), hint: avgCur(averages.expensesEur) },
          {
            label: t('monthly.invested'),
            value: fmt.currency(latest.investedEur),
            hint: avgCur(averages.investedEur),
          },
        ]}
      />
    </div>
  );
}
