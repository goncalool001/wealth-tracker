import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/common/PageHeader';
import { Skeleton } from '@/components/common/Skeleton';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { FireCalculator } from '@/components/planning/FireCalculator';
import { InvestmentCalculator } from '@/components/planning/InvestmentCalculator';
import { usePlanningDefaults } from '@/hooks/usePlanningDefaults';
import { usePlanningStore, type PlanTab } from '@/store/planningStore';

export function PlanningPage() {
  const { t } = useTranslation();
  const { defaults, hasData, isLoading } = usePlanningDefaults();
  const activeTab = usePlanningStore((s) => s.activeTab);
  const setActiveTab = usePlanningStore((s) => s.setActiveTab);
  const prefilledFromData = usePlanningStore((s) => s.prefilledFromData);
  const applyDefaults = usePlanningStore((s) => s.applyDefaults);

  // One-time prefill from real app data once it's available.
  useEffect(() => {
    if (!isLoading && hasData && !prefilledFromData) applyDefaults(defaults);
  }, [isLoading, hasData, prefilledFromData, defaults, applyDefaults]);

  const tabs: SegmentOption<PlanTab>[] = [
    { value: 'fire', label: t('planning.tabs.fire') },
    { value: 'investment', label: t('planning.tabs.investment') },
  ];

  return (
    <div className="animate-slide-up">
      <PageHeader
        title={t('pages.planning.title')}
        subtitle={t(`planning.subtitle.${activeTab}`)}
        actions={
          <SegmentedControl
            options={tabs}
            value={activeTab}
            onChange={setActiveTab}
            ariaLabel={t('pages.planning.title')}
          />
        }
      />

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-[460px] rounded-2xl" />
          <Skeleton className="h-[460px] rounded-2xl" />
        </div>
      ) : activeTab === 'fire' ? (
        <FireCalculator defaults={defaults} />
      ) : (
        <InvestmentCalculator defaults={defaults} />
      )}
    </div>
  );
}
