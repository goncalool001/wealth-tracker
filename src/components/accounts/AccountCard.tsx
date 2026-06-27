import { Pencil, Trash2, PieChart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ACCOUNT_TYPE_META } from '@/constants/accountMeta';
import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { toEur } from '@/utils/fx';
import type { Account } from '@/types/account';
import type { AccountHolding } from '@/services/derive';

interface AccountCardProps {
  account: Account;
  /** Derived EUR balance: rolled-up portfolio value for investment accounts, converted balance otherwise. */
  balanceEur: number;
  /** Holdings rolling up into an investment account, for the tooltip. */
  holdings?: AccountHolding[];
  onEdit: (account: Account) => void;
  onDelete: (account: Account) => void;
}

export function AccountCard({ account, balanceEur, holdings, onEdit, onDelete }: AccountCardProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { icon: Icon, accent } = ACCOUNT_TYPE_META[account.type];
  const isInvestment = INVESTED_ACCOUNT_TYPES.includes(account.type);
  const showEur = !isInvestment && account.currency !== 'EUR';

  const holdingsTooltip =
    isInvestment && holdings && holdings.length > 0
      ? holdings.map((h) => `${h.symbol} · ${fmt.currency(h.marketValueEur)}`).join('\n')
      : undefined;

  return (
    <div className="group flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition hover:border-content-subtle/40">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${accent}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-content">{account.name}</p>
        <p className="text-xs text-content-muted">{t(`accountTypes.${account.type}`)}</p>
      </div>

      <div className="text-right">
        {isInvestment ? (
          <>
            <p className="font-semibold text-content">{fmt.currency(balanceEur)}</p>
            <Link
              to={ROUTES.portfolio}
              title={holdingsTooltip ?? t('accounts.viewHoldings')}
              aria-label={t('accounts.viewHoldings')}
              className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-500 transition hover:bg-violet-500/20"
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
          </>
        )}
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
    </div>
  );
}
