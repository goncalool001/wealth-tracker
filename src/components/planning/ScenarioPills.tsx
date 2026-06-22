import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';
import type { ScenarioBand } from '@/store/planningStore';

interface ScenarioPillsProps {
  bands: Record<ScenarioBand, boolean>;
  onToggle: (band: ScenarioBand) => void;
}

/**
 * Chart-header legend chips. "Current" is the main projection; Optimistic
 * (+2pp return) and Pessimistic (−2pp) toggle the dashed bands on the chart.
 */
export function ScenarioPills({ bands, onToggle }: ScenarioPillsProps) {
  const { t } = useTranslation();

  const toggleClass = (on: boolean, tone: 'positive' | 'negative') =>
    on
      ? tone === 'positive'
        ? 'border-positive/40 bg-positive/10 text-positive'
        : 'border-negative/40 bg-negative/10 text-negative'
      : 'border-border bg-surface text-content-muted hover:bg-surface-2';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs font-medium text-content-muted">
        <span className="h-2 w-2 rounded-full bg-primary" />
        {t('planning.scenarios.current')}
      </span>
      <button
        type="button"
        onClick={() => onToggle('optimistic')}
        aria-pressed={bands.optimistic}
        title={t('planning.scenarios.optimisticHint')}
        className={cn(
          'rounded-full border px-2.5 py-1 text-xs font-medium transition',
          toggleClass(bands.optimistic, 'positive'),
        )}
      >
        {t('planning.scenarios.optimistic')}
      </button>
      <button
        type="button"
        onClick={() => onToggle('pessimistic')}
        aria-pressed={bands.pessimistic}
        title={t('planning.scenarios.pessimisticHint')}
        className={cn(
          'rounded-full border px-2.5 py-1 text-xs font-medium transition',
          toggleClass(bands.pessimistic, 'negative'),
        )}
      >
        {t('planning.scenarios.pessimistic')}
      </button>
    </div>
  );
}
