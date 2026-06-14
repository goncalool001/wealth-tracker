import { PieChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';

export function PortfolioPage() {
  const { t } = useTranslation();
  return (
    <div className="animate-slide-up">
      <PageHeader title={t('pages.portfolio.title')} subtitle={t('pages.portfolio.subtitle')} />
      <EmptyState
        icon={PieChart}
        title={t('common.comingSoon')}
        description={t('placeholder.body')}
      />
    </div>
  );
}
