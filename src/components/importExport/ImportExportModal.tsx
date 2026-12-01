import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/common/Modal';
import { BrokerImportSection } from '@/components/importExport/BrokerImportSection';
import { EntitySection } from '@/components/importExport/EntitySection';
import { useUiStore } from '@/store/uiStore';
import { useAccounts } from '@/hooks/useAccounts';
import { useTransactions } from '@/hooks/useTransactions';
import { useGoals } from '@/hooks/useGoals';
import { useMonthly } from '@/hooks/useMonthly';
import {
  accountsEntityIO,
  transactionsEntityIO,
  goalsEntityIO,
  monthlyEntityIO,
} from '@/services/importExport/entities';

export function ImportExportModal() {
  const { t } = useTranslation();
  const open = useUiStore((s) => s.importExportOpen);
  const setOpen = useUiStore((s) => s.setImportExportOpen);

  const accounts = useAccounts().data ?? [];
  const transactions = useTransactions().data ?? [];
  const goals = useGoals().data ?? [];
  const monthly = useMonthly().data ?? [];

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={t('importExport.title')}
      description={t('importExport.subtitle')}
      size="lg"
    >
      <div className="space-y-3">
        <BrokerImportSection accounts={accounts} transactions={transactions} />
        <p className="pt-3 text-xs font-medium text-content-subtle">
          {t('importExport.spreadsheets')}
        </p>
        <EntitySection io={accountsEntityIO} data={accounts} />
        <EntitySection io={transactionsEntityIO} data={transactions} />
        <EntitySection io={goalsEntityIO} data={goals} />
        <EntitySection io={monthlyEntityIO} data={monthly} />
      </div>
    </Modal>
  );
}
