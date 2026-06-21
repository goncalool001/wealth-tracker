import { Plus, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { scenariosForTab, type ScenarioKey } from '@/services/calc/scenarios';
import { cn } from '@/utils/cn';
import type { PlanTab } from '@/store/planningStore';

interface ScenarioBarProps {
  tab: PlanTab;
  active: ScenarioKey[];
  onToggle: (key: ScenarioKey) => void;
}

/** Toggleable "what-if" chips that overlay extra lines on the projection chart. */
export function ScenarioBar({ tab, active, onToggle }: ScenarioBarProps) {
  const { t } = useTranslation();
  const defs = scenariosForTab(tab);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-medium text-content-muted">
        {t('planning.scenarios.title')}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1.5 text-sm font-medium text-content-muted">
        {t('planning.scenarios.current')}
      </span>
      {defs.map((d) => {
        const on = active.includes(d.key);
        return (
          <button
            key={d.key}
            type="button"
            onClick={() => onToggle(d.key)}
            aria-pressed={on}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition',
              on
                ? 'border-primary bg-primary/15 text-primary'
                : 'border-border bg-surface text-content-muted hover:bg-surface-2',
            )}
          >
            {on ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {t(`planning.scenarios.${d.key}`)}
          </button>
        );
      })}
    </div>
  );
}
