import { Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { deriveMonthlyRates } from '@/services/calc/monthly';
import { cn } from '@/utils/cn';
import type { MonthlyEntry } from '@/types/monthly';

interface MonthlyListProps {
  entries: MonthlyEntry[];
  onEdit: (entry: MonthlyEntry) => void;
  onDelete: (entry: MonthlyEntry) => void;
}

export function MonthlyList({ entries, onEdit, onDelete }: MonthlyListProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const sorted = [...entries].sort((a, b) => b.month.localeCompare(a.month));

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('monthly.history')}</h3>
      </div>
      <ul>
        {sorted.map((entry) => {
          const rates = deriveMonthlyRates(entry);
          return (
            <li
              key={entry.id}
              className="group flex items-center gap-4 border-b border-border/60 px-5 py-3 last:border-0"
            >
              <div className="w-20 shrink-0 font-semibold text-content">
                {fmt.month(entry.month)}
              </div>

              <div className="hidden flex-1 gap-6 text-sm text-content-muted md:flex">
                <span>
                  {t('monthly.income')}:{' '}
                  <span className="font-medium text-content">
                    {fmt.currency(entry.salary, entry.currency)}
                  </span>
                </span>
                <span>
                  {t('monthly.expenses')}:{' '}
                  <span className="font-medium text-content">
                    {fmt.currency(entry.expenses, entry.currency)}
                  </span>
                </span>
              </div>

              <div className="flex-1 text-right md:flex-none">
                <div
                  className={cn(
                    'text-sm font-semibold tabular-nums',
                    rates.surplus >= 0 ? 'text-positive' : 'text-negative',
                  )}
                >
                  {fmt.currency(rates.surplus, entry.currency)}
                </div>
                <div className="text-xs text-content-muted">{fmt.percent(rates.savingsRate)}</div>
              </div>

              <div className="flex items-center gap-1 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onEdit(entry)}
                  aria-label={t('common.edit')}
                  className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-surface-2 hover:text-content"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry)}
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
