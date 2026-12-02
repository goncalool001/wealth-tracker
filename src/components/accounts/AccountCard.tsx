import { Pencil, Trash2, PieChart, ListOrdered, CalendarPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ACCOUNT_TYPE_ICON } from '@/constants/accountMeta';
import { CASH_ACCOUNT_TYPES, INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { toEur } from '@/utils/fx';
import type { Account } from '@/types/account';
import type { AccountHolding } from '@/services/derive';
import type { LoanRow } from '@/services/derive/types';

interface AccountCardProps {
  account: Account;
  /** Derived EUR balance: rolled-up portfolio value for investment accounts, converted balance otherwise. */
  balanceEur: number;
  /** Holdings rolling up into an investment account, for the tooltip. */
  holdings?: AccountHolding[];
  /** The loan's schedule, for loan accounts. */
  loan?: LoanRow;
  onOpenLoan?: (account: Account) => void;
  /** Cash accounts: record today's (or a past) balance. */
  onUpdateBalance?: (account: Account) => void;
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
}

export function AccountCard({
  account,
  balanceEur,
  holdings,
  loan,
  onOpenLoan,
  onUpdateBalance,
  onEdit,
  onDelete,
}: AccountCardProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const Icon = ACCOUNT_TYPE_ICON[account.type];
  const isInvestment = INVESTED_ACCOUNT_TYPES.includes(account.type);
  const isLoan = account.type === 'loan';
  const showEur = !isInvestment && account.currency !== 'EUR';
  const terms = account.loan;

  const holdingsTooltip =
    isInvestment && holdings && holdings.length > 0
      ? holdings.map((h) => `${h.symbol} · ${fmt.currency(h.marketValueEur)}`).join('\n')
      : undefined;

  return (
    <div className="group flex items-center gap-4 px-5 py-3.5 transition hover:bg-surface-2/60">
      <Icon className="h-4 w-4 shrink-0 text-content-subtle" aria-hidden />

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-content">{account.name}</p>
        <p className="truncate text-xs text-content-subtle">
          {t(`accountTypes.${account.type}`)}
          {isLoan && terms && (
            <>
              {' · '}
              {terms.instalment > 0
                ? t('accounts.loan.summaryLine', {
                    rate: fmt.percent(terms.ratePct, 3),
                    instalment: fmt.currency(loan?.summary.instalment ?? terms.instalment, account.currency),
                  })
                : t('accounts.loan.summaryLineNoSchedule', { rate: fmt.percent(terms.ratePct, 3) })}
            </>
          )}
        </p>
      </div>

      <div className="flex items-center gap-1 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(account)}
          aria-label={t('common.edit')}
          className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-surface-2 hover:text-content"
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(account)}
          aria-label={t('common.delete')}
          className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-negative/10 hover:text-negative"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="min-w-[7.5rem] text-right">
        {isLoan ? (
          <>
            <p className="font-semibold text-content">
              −{fmt.currency(loan?.summary.balance ?? account.balance, account.currency)}
            </p>
            {loan && onOpenLoan && (
              <button
                type="button"
                onClick={() => onOpenLoan(account)}
                className="mt-0.5 inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-content-muted transition hover:text-content"
              >
                <ListOrdered className="h-3 w-3" aria-hidden />
                {t('accounts.loan.details')}
              </button>
            )}
          </>
        ) : isInvestment ? (
          <>
            <p className="font-semibold text-content">{fmt.currency(balanceEur)}</p>
            <Link
              to={ROUTES.portfolio}
              title={holdingsTooltip ?? t('accounts.viewHoldings')}
              aria-label={t('accounts.viewHoldings')}
              className="mt-0.5 inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-content-muted transition hover:text-content"
            >
              <PieChart className="h-3 w-3" aria-hidden />
              {t('accounts.fromPortfolio')}
            </Link>
          </>
        ) : (
          <>
            <p className="font-semibold text-content">
              {fmt.currency(account.balance, account.currency)}
            </p>
            {showEur && (
              <p className="text-xs text-content-muted">
                ≈ {fmt.currency(toEur(account.balance, account.currency))}
              </p>
            )}
            {onUpdateBalance && CASH_ACCOUNT_TYPES.includes(account.type) && (
              <button
                type="button"
                onClick={() => onUpdateBalance(account)}
                className="mt-0.5 inline-flex items-center gap-1 rounded bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium text-content-muted transition hover:text-content"
              >
                <CalendarPlus className="h-3 w-3" aria-hidden />
                {t('accounts.balance.update')}
              </button>
            )}
          </>
        )}
      </div>

    </div>
  );
}
