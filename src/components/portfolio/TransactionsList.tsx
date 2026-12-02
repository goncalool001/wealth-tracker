import { Pencil, Trash2 } from 'lucide-react';
import { hasDistinctName, instrumentName } from '@/utils/instrument';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { Transaction } from '@/types/transaction';

interface TransactionsListProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

export function TransactionsList({ transactions, onEdit, onDelete }: TransactionsListProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('portfolio.transactionsTitle')}</h3>
      </div>
      <ul>
        {sorted.map((tx) => {
          const isBuy = tx.side === 'buy';
          return (
            <li
              key={tx.id}
              className="group flex items-center gap-4 border-b border-border/60 px-5 py-3 last:border-0"
            >
              <span
                className={cn(
                  'rounded-md px-2 py-0.5 text-xs font-semibold',
                  isBuy ? 'bg-positive/15 text-positive' : 'bg-negative/15 text-negative',
                )}
              >
                {t(`portfolio.sides.${tx.side}`)}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-content">
                  {instrumentName(tx.name, tx.symbol)}
                  <span className="ml-2 text-xs font-normal text-content-muted">
                    {hasDistinctName(tx.name, tx.symbol) && <span className="mr-2">{tx.symbol}</span>}
                    {t(`assetTypes.${tx.assetType}`)}
                  </span>
                </p>
                <p className="text-xs text-content-muted">
                  {fmt.date(tx.date)}, {fmt.number(tx.quantity, 4)} @ {fmt.currency(tx.price, tx.currency)}
                </p>
              </div>

              <div className="text-right text-sm font-semibold tabular-nums text-content">
                {fmt.currency(tx.quantity * tx.price, tx.currency)}
              </div>

              <div className="flex items-center gap-1 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                <button
                  type="button"
                  onClick={() => onEdit(tx)}
                  aria-label={t('common.edit')}
                  className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-surface-2 hover:text-content"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(tx)}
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
