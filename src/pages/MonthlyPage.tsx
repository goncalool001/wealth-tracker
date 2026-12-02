import { useState } from 'react';
import { Plus, CalendarRange, CalendarClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { MonthlySummaryCards } from '@/components/monthly/MonthlySummaryCards';
import { MonthlyCharts } from '@/components/monthly/MonthlyCharts';
import { MonthlyList } from '@/components/monthly/MonthlyList';
import { MonthlyForm } from '@/components/forms/MonthlyForm';
import { useMonthly, useUpsertMonthly, useDeleteMonthly } from '@/hooks/useMonthly';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useAccounts } from '@/hooks/useAccounts';
import { CASH_ACCOUNT_TYPES } from '@/constants/finance';
import { monthEnd, totalCashOn } from '@/services/calc/cashBalances';
import { todayIso } from '@/utils/date';
import { toast } from '@/store/toastStore';
import { useFormatters } from '@/hooks/useFormatters';
import type { MonthlyEntry } from '@/types/monthly';
import type { CreateInput } from '@/types/common';

export function MonthlyPage() {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const { isLoading, isError, refetch } = useMonthly();
  const { finance } = useDerivedFinance();
  const upsertMonthly = useUpsertMonthly();
  const deleteMonthly = useDeleteMonthly();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MonthlyEntry | null>(null);
  const [deleting, setDeleting] = useState<MonthlyEntry | null>(null);

  const rows = finance.monthly.rows;
  const latest = finance.monthly.latest;
  const hasLoans = finance.loans.length > 0;
  // Debt repaid comes from each loan's schedule from its stated balance date;
  // say so when the recorded months start earlier.
  const loanStart = finance.loans.reduce<string | null>(
    (min, row) => (min === null || row.start.terms.balanceDate < min ? row.start.terms.balanceDate : min),
    null,
  );
  const firstMonth = rows.length > 0 ? rows[0].month : null;
  const debtTrackedFrom =
    loanStart && firstMonth && `${firstMonth}-31` < loanStart ? loanStart : null;
  const defaultEndCash = finance.accountTotals.totalCashEur;
  const { data: accounts } = useAccounts();
  const hasBalanceHistory = (accounts ?? []).some(
    (a) => CASH_ACCOUNT_TYPES.includes(a.type) && (a.balanceHistory ?? []).length > 0,
  );
  const cashAtMonthEnd = (month: string) => {
    const end = monthEnd(month);
    const today = todayIso();
    return totalCashOn(accounts ?? [], end < today ? end : today);
  };
  const submitting = upsertMonthly.isPending;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (entry: MonthlyEntry) => {
    setEditing(entry);
    setFormOpen(true);
  };
  const closeForm = () => setFormOpen(false);

  const handleSubmit = async (id: string, input: CreateInput<MonthlyEntry>) => {
    try {
      await upsertMonthly.mutateAsync({ id, data: input });
      toast.success(editing ? t('monthly.updated') : t('monthly.created'));
      closeForm();
    } catch {
      toast.error(t('monthly.saveError'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMonthly.mutateAsync(deleting.id);
      toast.success(t('monthly.deleted'));
      setDeleting(null);
    } catch {
      toast.error(t('monthly.deleteError'));
    }
  };

  const addButton = (
    <Button onClick={openCreate}>
      <Plus className="h-4 w-4" />
      {t('monthly.add')}
    </Button>
  );

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[320px] rounded-2xl" />
        </div>
      );
    }
    if (isError) return <ErrorState onRetry={() => void refetch()} />;
    if (rows.length === 0) {
      return (
        <EmptyState
          icon={CalendarRange}
          title={t('monthly.empty')}
          description={t('monthly.emptyBody')}
          action={addButton}
        />
      );
    }
    return (
      <div className="space-y-6">
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-2 px-4 py-3 text-sm text-content-muted">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <p>{t('monthly.fillReminder')}</p>
        </div>
        {latest && (
          <MonthlySummaryCards latest={latest} averages={finance.monthly.averages} hasLoans={hasLoans} />
        )}
        {debtTrackedFrom && (
          <p className="text-xs text-content-subtle">
            {t('monthly.debtTrackedFrom', { date: fmt.date(debtTrackedFrom) })}
          </p>
        )}
        {rows.length > 1 && <MonthlyCharts rows={rows} hasLoans={hasLoans} />}
        <MonthlyList rows={rows} hasLoans={hasLoans} onEdit={openEdit} onDelete={setDeleting} />
      </div>
    );
  };

  return (
    <div className="animate-slide-up">
      <PageHeader
        title={t('pages.monthly.title')}
        actions={rows.length > 0 ? addButton : undefined}
      />

      {renderBody()}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? t('monthly.edit') : t('monthly.new')}
      >
        <MonthlyForm
          key={editing?.id ?? 'new'}
          initial={editing ?? undefined}
          submitting={submitting}
          defaultEndCash={defaultEndCash}
          cashAtMonthEnd={cashAtMonthEnd}
          hasBalanceHistory={hasBalanceHistory}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        title={t('monthly.deleteTitle')}
        message={t('monthly.deleteMessage', { month: deleting ? deleting.month : '' })}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleteMonthly.isPending}
      />
    </div>
  );
}
