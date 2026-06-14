import { LayoutDashboard } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';

export function DashboardPage() {
  const { t } = useTranslation();
  return (
    <div className="animate-slide-up">
      <PageHeader title={t('pages.dashboard.title')} subtitle={t('pages.dashboard.subtitle')} />
      <EmptyState
        icon={LayoutDashboard}
        title={t('common.comingSoon')}
        description={t('placeholder.body')}
      />
    </div>
  );
}
