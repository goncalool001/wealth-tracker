import { Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';

export function GoalsPage() {
  const { t } = useTranslation();
  return (
    <div className="animate-slide-up">
      <PageHeader title={t('pages.goals.title')} subtitle={t('pages.goals.subtitle')} />
      <EmptyState
        icon={Target}
        title={t('common.comingSoon')}
        description={t('placeholder.body')}
      />
    </div>
  );
}
