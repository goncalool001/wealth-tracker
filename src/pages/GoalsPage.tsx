import { useMemo, useState } from 'react';
import { Plus, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { GoalCard } from '@/components/goals/GoalCard';
import { GoalForm } from '@/components/forms/GoalForm';
import { useGoals, useCreateGoal, useUpdateGoal, useDeleteGoal } from '@/hooks/useGoals';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useAccounts } from '@/hooks/useAccounts';
import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { toast } from '@/store/toastStore';
import type { Goal } from '@/types/goal';
import type { CreateInput } from '@/types/common';
import { cn } from '@/utils/cn';

export function GoalsPage() {
  const { t } = useTranslation();
  const { isLoading, isError, refetch } = useGoals();
  const { finance } = useDerivedFinance();
  const { data: accounts } = useAccounts();
  const investmentIds = useMemo(
    () => new Set((accounts ?? []).filter((a) => INVESTED_ACCOUNT_TYPES.includes(a.type)).map((a) => a.id)),
    [accounts],
  );
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);

  const rows = finance.goals;
  // Count how many goals each account funds, to flag shared funding sources.
  const accountUsage = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of rows) {
      for (const id of row.goal.linkedAccountIds ?? []) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [rows]);
  const submitting = createGoal.isPending || updateGoal.isPending;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (goal: Goal) => {
    setEditing(goal);
    setFormOpen(true);
  };
  const closeForm = () => setFormOpen(false);

  const handleSubmit = async (input: CreateInput<Goal>) => {
    try {
      if (editing) {
        await updateGoal.mutateAsync({ id: editing.id, patch: input });
        toast.success(t('goals.updated'));
      } else {
        await createGoal.mutateAsync(input);
        toast.success(t('goals.created'));
      }
      closeForm();
    } catch {
      toast.error(t('goals.saveError'));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteGoal.mutateAsync(deleting.id);
      toast.success(t('goals.deleted'));
      setDeleting(null);
    } catch {
      toast.error(t('goals.deleteError'));
    }
  };

  const addButton = (
    <Button onClick={openCreate}>
      <Plus className="h-4 w-4" />
      {t('goals.add')}
    </Button>
  );

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      );
    }
    if (isError) return <ErrorState onRetry={() => void refetch()} />;
    if (rows.length === 0) {
      return (
        <EmptyState
          icon={Target}
          title={t('goals.empty')}
          description={t('goals.emptyBody')}
          action={addButton}
        />
      );
    }
    // Columns follow the count so no goal is left alone in a row: 2 or 4 pair
    // up, 3 sit in one row, larger sets use three columns.
    const cols = rows.length === 2 || rows.length === 4 ? 'lg:grid-cols-2' : rows.length >= 3 ? 'lg:grid-cols-3' : '';
    return (
      <div className={cn('grid grid-cols-1 gap-4', cols)}>
        {rows.map((row) => (
          <GoalCard
            key={row.goal.id}
            goal={row.goal}
            current={row.current}
            derived={row.derived}
            pace={row.pace}
            loan={row.loan}
            linksInvestment={(row.goal.linkedAccountIds ?? []).some((id) => investmentIds.has(id))}
            sharesAccounts={(row.goal.linkedAccountIds ?? []).some(
              (id) => (accountUsage.get(id) ?? 0) > 1,
            )}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="animate-slide-up">
      <PageHeader
        title={t('pages.goals.title')}
        actions={rows.length > 0 ? addButton : undefined}
      />

      {renderBody()}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? t('goals.edit') : t('goals.new')}
      >
        <GoalForm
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
        title={t('goals.deleteTitle')}
        message={t('goals.deleteMessage', { name: deleting?.name ?? '' })}
        confirmLabel={t('common.delete')}
        destructive
        loading={deleteGoal.isPending}
      />
    </div>
  );
}
