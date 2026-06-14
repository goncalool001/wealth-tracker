import { CalendarRange } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';

export function MonthlyPage() {
  const { t } = useTranslation();
  return (
    <div className="animate-slide-up">
      <PageHeader title={t('pages.monthly.title')} subtitle={t('pages.monthly.subtitle')} />
      <EmptyState
        icon={CalendarRange}
        title={t('common.comingSoon')}
        description={t('placeholder.body')}
      />
    </div>
  );
}
