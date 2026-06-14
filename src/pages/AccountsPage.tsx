import { Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';

export function AccountsPage() {
  const { t } = useTranslation();
  return (
    <div className="animate-slide-up">
      <PageHeader title={t('pages.accounts.title')} subtitle={t('pages.accounts.subtitle')} />
      <EmptyState
        icon={Wallet}
        title={t('common.comingSoon')}
        description={t('placeholder.body')}
      />
    </div>
  );
}
