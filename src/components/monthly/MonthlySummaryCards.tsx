import { useTranslation } from 'react-i18next';
import { KpiStrip } from '@/components/common/KpiStrip';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyComputed, MonthlyAverages } from '@/services/derive';

interface MonthlySummaryCardsProps {
  latest: MonthlyComputed;
  averages: MonthlyAverages;
  /** There are loans: the repaid share is always shown. */
  hasLoans?: boolean;
}

export function MonthlySummaryCards({ latest, averages, hasLoans = false }: MonthlySummaryCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  const showDebt =
    hasLoans || (averages.repaidRate ?? 0) > 0.05 || (latest.repaidRate ?? 0) > 0.05;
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
          // Debt only with loans (or repayments); otherwise it would always read 0.
          ...(showDebt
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
          ...(showDebt
            ? [
                {
                  label: t('monthly.debtRepaidSeries'),
                  value: fmt.currency(latest.debtRepaidEur),
                  hint: avgCur(averages.debtRepaidEur),
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
