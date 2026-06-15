import { useMemo, useState } from 'react';
import { Plus, CalendarRange } from 'lucide-react';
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
import { toast } from '@/store/toastStore';
import type { MonthlyEntry } from '@/types/monthly';
import type { CreateInput } from '@/types/common';

export function MonthlyPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useMonthly();
  const upsertMonthly = useUpsertMonthly();
  const deleteMonthly = useDeleteMonthly();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MonthlyEntry | null>(null);
  const [deleting, setDeleting] = useState<MonthlyEntry | null>(null);

  const entries = useMemo(() => data ?? [], [data]);
  const latest = useMemo(
    () =>
      entries.length > 0
        ? [...entries].sort((a, b) => b.month.localeCompare(a.month))[0]
        : null,
    [entries],
  );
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
    if (entries.length === 0) {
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
        {latest && <MonthlySummaryCards latest={latest} />}
        {entries.length > 1 && <MonthlyCharts entries={entries} />}
        <MonthlyList entries={entries} onEdit={openEdit} onDelete={setDeleting} />
      </div>
    );
  };

  return (
    <div className="animate-slide-up">
      <PageHeader
        title={t('pages.monthly.title')}
        subtitle={t('pages.monthly.subtitle')}
        actions={entries.length > 0 ? addButton : undefined}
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
