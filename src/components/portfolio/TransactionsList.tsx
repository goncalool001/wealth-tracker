import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { RowActions } from '@/components/common/RowActions';
import { useFormatters } from '@/hooks/useFormatters';
import { hasDistinctName, instrumentName } from '@/utils/instrument';
import { cn } from '@/utils/cn';
import type { Transaction } from '@/types/transaction';

interface TransactionsListProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
}

/** Rows shown before "Show all": the latest trades are the ones looked at. */
const PREVIEW = 10;

/** Every trade, newest first: the latest ten, the rest one tap away. */
export function TransactionsList({ transactions, onEdit, onDelete }: TransactionsListProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const [showAll, setShowAll] = useState(false);
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date));
  const shown = showAll ? sorted : sorted.slice(0, PREVIEW);

  return (
    <Card className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 border-b border-border px-5 py-4">
        <h2 className="font-semibold text-content">{t('portfolio.transactionsTitle')}</h2>
        <p className="text-xs text-content-subtle">
          {t('portfolio.transactionsCount', { count: transactions.length })}
        </p>
      </div>
      <ul>
        {shown.map((tx) => {
          const isBuy = tx.side === 'buy';
          const side = isBuy ? 'bg-positive/15 text-positive' : 'bg-negative/15 text-negative';
          const name = instrumentName(tx.name, tx.symbol);
          return (
            <li
              key={tx.id}
              className="group flex items-center gap-3 border-b border-border/60 px-5 py-3 last:border-0 sm:gap-4"
            >
              <span className={cn('hidden rounded-md px-2 py-0.5 text-xs font-semibold sm:inline', side)}>
                {t(`portfolio.sides.${tx.side}`)}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-content">
                  {name}
                  <span className="ml-2 text-xs font-normal text-content-subtle">
                    {hasDistinctName(tx.name, tx.symbol) && <span className="mr-2">{tx.symbol}</span>}
                    <span className="hidden sm:inline">{t(`assetTypes.${tx.assetType}`)}</span>
                  </span>
                </p>
                <p className="truncate text-xs text-content-muted">
                  {/* On a phone the side moves into the detail line, leaving the name its width. */}
                  <span className={cn('mr-1.5 font-semibold sm:hidden', isBuy ? 'text-positive' : 'text-negative')}>
                    {t(`portfolio.sides.${tx.side}`)}
                  </span>
                  {fmt.date(tx.date)}, {fmt.number(tx.quantity, 4)} @ {fmt.currency(tx.price, tx.currency)}
                </p>
              </div>

              <div className="shrink-0 text-right text-sm font-medium tabular-nums text-content">
                {fmt.currency(tx.quantity * tx.price, tx.currency)}
              </div>

              <RowActions onEdit={() => onEdit(tx)} onDelete={() => onDelete(tx)} label={name} />
            </li>
          );
        })}
      </ul>
      {sorted.length > PREVIEW && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="w-full border-t border-border px-5 py-3 text-sm font-medium text-content-muted transition hover:bg-surface-2/60 hover:text-content"
        >
          {showAll ? t('portfolio.showFewer') : t('portfolio.showAll', { count: sorted.length })}
        </button>
      )}
    </Card>
  );
}
