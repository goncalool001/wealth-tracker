import { useMemo, useState } from 'react';
import { Plus, Wallet, PieChart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CashInvestedSummary } from '@/components/accounts/CashInvestedSummary';
import { CashHistory } from '@/components/accounts/CashHistory';
import { AccountCard } from '@/components/accounts/AccountCard';
import { LoanDetails } from '@/components/accounts/LoanDetails';
import { BalanceUpdate } from '@/components/accounts/BalanceUpdate';
import { cashRecordDates, totalCashOn } from '@/services/calc/cashBalances';
import { addDays, todayIso } from '@/utils/date';
import { AccountForm } from '@/components/forms/AccountForm';
import {
  useAccounts,
  useCreateAccount,
  useUpdateAccount,
  useDeleteAccount,
} from '@/hooks/useAccounts';
import { useAccountSnapshots } from '@/hooks/useAccountSnapshots';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useFormatters } from '@/hooks/useFormatters';
import { ROUTES } from '@/constants/routes';
import { toast } from '@/store/toastStore';
import type { Account } from '@/types/account';
import type { CreateInput } from '@/types/common';
import {
  CASH_ACCOUNT_TYPES,
  INVESTED_ACCOUNT_TYPES,
  LIABILITY_ACCOUNT_TYPES,
} from '@/constants/finance';

export function AccountsPage() {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { data, isLoading, isError, refetch } = useAccounts();
  const { data: snapData } = useAccountSnapshots();
  const { finance } = useDerivedFinance();
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);
  const [loanId, setLoanId] = useState<string | null>(null);
  const [balanceId, setBalanceId] = useState<string | null>(null);

  const balances = finance.accountBalances;
  const accounts = useMemo(
    () =>
      [...(data ?? [])].sort(
        (a, b) => (balances.byAccountId[b.id] ?? 0) - (balances.byAccountId[a.id] ?? 0),
      ),
    [data, balances],
  );
  const totals = finance.accountTotals;
  const loanById = useMemo(
    () => new Map(finance.loans.map((row) => [row.account.id, row])),
    [finance.loans],
  );
  const openLoan = loanId ? loanById.get(loanId) : undefined;
  const balanceAccount = balanceId ? accounts.find((a) => a.id === balanceId) : undefined;
  const accountSnapshots = useMemo(() => snapData ?? [], [snapData]);
  // Total cash per day from the recorded balances; stored snapshots until there are any.
  const cashSeries = useMemo(() => {
    const dates = cashRecordDates(data ?? []);
    if (dates.length === 0) return accountSnapshots;
    const today = todayIso();
    const points: { date: string; totalCash: number }[] = [];
    for (let d = dates[0]; d <= today; d = addDays(d, 1)) {
      points.push({ date: d, totalCash: totalCashOn(data ?? [], d) });
    }
    return points;
  }, [data, accountSnapshots]);

  const groups = [
    {
      key: 'cash',
      label: t('accounts.groups.cash'),
      total: totals.totalCashEur,
      items: accounts.filter((a) => CASH_ACCOUNT_TYPES.includes(a.type)),
    },
    {
      key: 'investments',
      label: t('accounts.groups.investments'),
      total: totals.totalInvestedEur,
      items: accounts.filter((a) => INVESTED_ACCOUNT_TYPES.includes(a.type)),
    },
    {
      key: 'loans',
      label: t('accounts.groups.loans'),
      total: -totals.totalDebtEur,
      items: accounts.filter((a) => LIABILITY_ACCOUNT_TYPES.includes(a.type)),
    },
  ].filter((g) => g.items.length > 0 || (g.key === 'investments' && balances.unassignedEur > 0.01));
  const submitting = createAccount.isPending || updateAccount.isPending;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (account: Account) => {
    setEditing(account);
    setFormOpen(true);
  };
  const closeForm = () => setFormOpen(false);

  const handleSubmit = async (input: CreateInput<Account>) => {
    try {
      if (editing) {
        await updateAccount.mutateAsync({ id: editing.id, patch: input });
        toast.success(t('accounts.updated'));
      } else {
        await createAccount.mutateAsync(input);
        toast.success(t('accounts.created'));
      }
      closeForm();
    } catch {
      toast.error(t('accounts.saveError'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteAccount.mutateAsync(deleting.id);
      toast.success(t('accounts.deleted'));
      setDeleting(null);
    } catch {
      toast.error(t('accounts.deleteError'));
    }
  };

  const addButton = (
    <Button onClick={openCreate}>
      <Plus className="h-4 w-4" />
      {t('accounts.add')}
    </Button>
  );

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      );
    }

    if (isError) {
      return <ErrorState onRetry={() => void refetch()} />;
    }

    if (accounts.length === 0) {
      return (
        <EmptyState
          icon={Wallet}
          title={t('accounts.empty')}
          description={t('accounts.emptyBody')}
          action={addButton}
        />
      );
    }

    return (
      <div className="space-y-6">
        <CashInvestedSummary totals={totals} snapshots={accountSnapshots} />

        {/* The accounts themselves come before their history, grouped by what they are. */}
        {groups.map((group) => (
          <section key={group.key}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-medium text-content-muted">{group.label}</h2>
              <p className="text-sm font-medium tabular-nums text-content-muted">
                {group.total < 0 ? `−${fmt.currency(-group.total)}` : fmt.currency(group.total)}
              </p>
            </div>
            <Card className="divide-y divide-border overflow-hidden">
              {group.items.map((account) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  balanceEur={balances.byAccountId[account.id] ?? 0}
                  holdings={balances.holdingsByAccountId[account.id]}
                  loan={loanById.get(account.id)}
                  onOpenLoan={(a) => setLoanId(a.id)}
                  onUpdateBalance={(a) => setBalanceId(a.id)}
                  onEdit={openEdit}
                  onDelete={setDeleting}
                />
              ))}
              {group.key === 'investments' && balances.unassignedEur > 0.01 && (
                <Link
                  to={ROUTES.portfolio}
                  className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-surface-2/60"
                >
                  <PieChart className="h-4 w-4 shrink-0 text-content-subtle" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-content">{t('accounts.unassigned')}</p>
                    <p className="text-xs text-content-subtle">{t('accounts.unassignedHint')}</p>
                  </div>
                  <p className="font-semibold text-content">{fmt.currency(balances.unassignedEur)}</p>
                </Link>
              )}
            </Card>
          </section>
        ))}

        <CashHistory snapshots={cashSeries} />
      </div>
    );
  };

  return (
    <div className="animate-slide-up">
      <PageHeader
        title={t('pages.accounts.title')}
        actions={accounts.length > 0 ? addButton : undefined}
      />

      {renderBody()}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? t('accounts.edit') : t('accounts.new')}
      >
        <AccountForm
          key={editing?.id ?? 'new'}
          initial={editing ?? undefined}
          submitting={submitting}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      </Modal>

      <Modal
        open={balanceAccount !== undefined}
        onClose={() => setBalanceId(null)}
        title={t('accounts.balance.title', { name: balanceAccount?.name ?? '' })}
      >
        {balanceAccount && (
          <BalanceUpdate account={balanceAccount} onDone={() => setBalanceId(null)} />
        )}
      </Modal>

      <Modal
        open={openLoan !== undefined}
        onClose={() => setLoanId(null)}
        title={openLoan?.account.name ?? ''}
        size="lg"
      >
        {openLoan && <LoanDetails row={openLoan} />}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title={t('accounts.deleteTitle')}
        message={t('accounts.deleteMessage', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleteAccount.isPending}
      />
    </div>
  );
}
