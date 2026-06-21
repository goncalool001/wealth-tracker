import { Check, Flag } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { Milestone } from '@/services/calc/milestones';

interface MilestoneLadderProps {
  milestones: Milestone[];
}

/** Horizontal ladder of wealth milestones: reached (✓ + year) or the next goal. */
export function MilestoneLadder({ milestones }: MilestoneLadderProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  if (milestones.length === 0) return null;

  return (
    <Card className="p-5">
      <h3 className="font-semibold text-content">{t('planning.milestones.title')}</h3>
      <ol className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {milestones.map((m) => {
          const reached = m.reachedYear !== null;
          return (
            <li
              key={m.value}
              className="flex min-w-[92px] flex-1 flex-col items-center gap-2 text-center"
            >
              <span
                className={cn(
                  'grid h-9 w-9 place-items-center rounded-full',
                  reached ? 'bg-positive/15 text-positive' : 'bg-surface-2 text-content-subtle',
                )}
              >
                {reached ? <Check className="h-4 w-4" /> : <Flag className="h-4 w-4" />}
              </span>
              <span className="text-sm font-semibold text-content">
                {fmt.currencyCompact(m.value)}
              </span>
              <span
                className={cn(
                  'text-xs',
                  reached ? 'text-content-muted' : 'text-content-subtle',
                )}
              >
                {reached
                  ? t('planning.milestones.reached', { year: fmt.number(m.reachedYear as number, 1) })
                  : t('planning.milestones.beyond')}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
