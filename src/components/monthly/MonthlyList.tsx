import { Pencil, Trash2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { MonthlyComputed } from '@/services/derive';
import type { MonthlyEntry } from '@/types/monthly';

interface MonthlyListProps {
  rows: MonthlyComputed[];
  /** There are loans: each month shows its debt repaid, even when 0. */
  hasLoans?: boolean;
  onEdit: (entry: MonthlyEntry) => void;
  onDelete: (entry: MonthlyEntry) => void;
}

export function MonthlyList({ rows, hasLoans = false, onEdit, onDelete }: MonthlyListProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  // Engine rows are chronological; show newest first.
  const sorted = [...rows].reverse();

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('monthly.history')}</h3>
      </div>
      <ul>
        {sorted.map((row) => {
          const savings = row.savingsEur;
          const positive = savings !== null && savings >= 0;
          return (
            <li
              key={row.entry.id}
              className="group flex items-center gap-4 border-b border-border/60 px-5 py-3 last:border-0"
            >
              <div className="w-20 shrink-0 font-semibold text-content">{fmt.month(row.month)}</div>

              <div className="hidden flex-1 flex-col gap-0.5 text-sm text-content-muted md:flex">
                <div className="flex gap-6">
                  <span>
                    {t('monthly.income')}:{' '}
                    <span className="font-medium text-content">{fmt.currency(row.incomeEur)}</span>
                  </span>
                  <span>
                    {t('monthly.expenses')}:{' '}
                    <span className="font-medium text-content">
                      {row.expensesEur === null ? '—' : fmt.currency(row.expensesEur)}
                    </span>
                  </span>
                </div>
                {(hasLoans || row.debtRepaidEur > 0) && (
                  <span className="text-xs text-content-subtle">
                    {t('monthly.debtRepaid', { amount: fmt.currency(row.debtRepaidEur) })}
                  </span>
                )}
                {(row.investedEur > 0 || row.soldEur > 0) && (
                  <Link
                    to={ROUTES.portfolio}
                    title={t('monthly.viewTransactions')}
                    className="text-xs text-content-subtle transition hover:text-primary hover:underline"
                  >
                    {row.soldEur > 0
                      ? t('monthly.deployedBreakdown', {
                          invested: fmt.currency(row.investedEur),
                          sold: fmt.currency(row.soldEur),
                          net: fmt.currency(row.netDeployedEur),
                        })
                      : `${t('monthly.invested')} ${fmt.currency(row.investedEur)}`}
                  </Link>
                )}
              </div>

              <div className="flex-1 text-right md:flex-none">
                {row.needsEndBalance ? (
                  <button
                    type="button"
                    onClick={() => onEdit(row.entry)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-warning"
                  >
                    <AlertCircle className="h-4 w-4" />
                    {t('monthly.needsEndBalance')}
                  </button>
                ) : (
                  <>
                    <div
                      className={cn(
                        'text-sm font-semibold tabular-nums',
                        positive ? 'text-positive' : 'text-negative',
                      )}
                    >
                      {savings === null ? '—' : fmt.currency(savings)}
                    </div>
                    <div className="text-xs text-content-muted">
                      {row.savingsRate === null ? '—' : fmt.percent(row.savingsRate)}
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onEdit(row.entry)}
                  aria-label={t('common.edit')}
                  className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-surface-2 hover:text-content"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(row.entry)}
                  aria-label={t('common.delete')}
                  className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-negative/10 hover:text-negative"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
