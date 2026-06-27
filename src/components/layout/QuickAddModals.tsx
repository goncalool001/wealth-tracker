import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/common/Modal';
import { AccountForm } from '@/components/forms/AccountForm';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { GoalForm } from '@/components/forms/GoalForm';
import { MonthlyForm } from '@/components/forms/MonthlyForm';
import { useUiStore } from '@/store/uiStore';
import { useAccounts, useCreateAccount } from '@/hooks/useAccounts';
import { useCreateTransaction } from '@/hooks/useTransactions';
import { useHoldingAccountMap } from '@/hooks/useHoldingAccountMap';
import { useCreateGoal } from '@/hooks/useGoals';
import { useUpsertMonthly } from '@/hooks/useMonthly';
import { toast } from '@/store/toastStore';
import type { CreateInput } from '@/types/common';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';

export function QuickAddModals() {
  const { t } = useTranslation();
  const action = useUiStore((s) => s.quickAction);
  const setAction = useUiStore((s) => s.setQuickAction);
  const close = () => setAction(null);

  const createAccount = useCreateAccount();
  const createTransaction = useCreateTransaction();
  const { data: accounts } = useAccounts();
  const holdingMap = useHoldingAccountMap();
  const createGoal = useCreateGoal();
  const upsertMonthly = useUpsertMonthly();

  const handleAccount = async (data: CreateInput<Account>) => {
    try {
      await createAccount.mutateAsync(data);
      toast.success(t('accounts.created'));
      close();
    } catch {
      toast.error(t('accounts.saveError'));
    }
  };

  const handleTransaction = async (data: CreateInput<Transaction>, accountId: string | null) => {
    try {
      await createTransaction.mutateAsync(data);
      if ((accounts ?? []).length > 0) holdingMap.setMapping(data.symbol, accountId);
      toast.success(t('portfolio.created'));
      close();
    } catch {
      toast.error(t('portfolio.saveError'));
    }
  };

  const handleGoal = async (data: CreateInput<Goal>) => {
    try {
      await createGoal.mutateAsync(data);
      toast.success(t('goals.created'));
      close();
    } catch {
      toast.error(t('goals.saveError'));
    }
  };

  const handleMonthly = async (id: string, data: CreateInput<MonthlyEntry>) => {
    try {
      await upsertMonthly.mutateAsync({ id, data });
      toast.success(t('monthly.created'));
      close();
    } catch {
      toast.error(t('monthly.saveError'));
    }
  };

  return (
    <>
      <Modal open={action === 'account'} onClose={close} title={t('accounts.new')}>
        <AccountForm submitting={createAccount.isPending} onSubmit={handleAccount} onCancel={close} />
      </Modal>
      <Modal open={action === 'transaction'} onClose={close} title={t('portfolio.new')}>
        <TransactionForm
          submitting={createTransaction.isPending}
          accounts={accounts ?? []}
          onSubmit={handleTransaction}
          onCancel={close}
        />
      </Modal>
      <Modal open={action === 'goal'} onClose={close} title={t('goals.new')}>
        <GoalForm submitting={createGoal.isPending} onSubmit={handleGoal} onCancel={close} />
      </Modal>
      <Modal open={action === 'monthly'} onClose={close} title={t('monthly.new')}>
        <MonthlyForm submitting={upsertMonthly.isPending} onSubmit={handleMonthly} onCancel={close} />
      </Modal>
    </>
  );
}
