import { useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

interface PlanningShellProps {
  /** The input panel card. */
  inputs: ReactNode;
  /** Fills the height left under the inputs so the rail reaches the chart's bottom. */
  railSummary?: ReactNode;
  /** The hero chart (right column). */
  chart: ReactNode;
  /** Full-width content under the shell (advanced extras, insights). */
  below?: ReactNode;
}

/**
 * Input rail + hero chart. On desktop both columns stretch to equal height and the
 * rail summary fills any gap under the inputs. On mobile the rail collapses behind
 * an "Adjust inputs" toggle so the chart (results) comes first.
 */
export function PlanningShell({ inputs, railSummary, chart, below }: PlanningShellProps) {
  const { t } = useTranslation();
  const [inputsOpen, setInputsOpen] = useState(false);

  return (
    <>
      <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => setInputsOpen((v) => !v)}
            aria-expanded={inputsOpen}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-content transition hover:bg-surface-2 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t('planning.adjustInputs')}
          </button>
          <div className={cn('flex flex-1 flex-col gap-5', !inputsOpen && 'hidden lg:flex')}>
            {inputs}
            {railSummary}
          </div>
        </div>
        <div className="min-w-0">{chart}</div>
      </div>
      {below && <div className="mt-6 space-y-6">{below}</div>}
    </>
  );
}
