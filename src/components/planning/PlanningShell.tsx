import { useState, type ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';

interface PlanningShellProps {
  inputs: ReactNode;
  results: ReactNode;
}

/**
 * The input rail + results split. The rail is sticky on desktop and collapses
 * behind an "Adjust inputs" toggle on mobile so results come first.
 */
export function PlanningShell({ inputs, results }: PlanningShellProps) {
  const { t } = useTranslation();
  const [inputsOpen, setInputsOpen] = useState(false);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-20 lg:self-start">
        <button
          type="button"
          onClick={() => setInputsOpen((v) => !v)}
          aria-expanded={inputsOpen}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-content transition hover:bg-surface-2 lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {t('planning.adjustInputs')}
        </button>
        <div className={cn(!inputsOpen && 'hidden lg:block')}>{inputs}</div>
      </div>
      <div className="min-w-0 space-y-4">{results}</div>
    </div>
  );
}
