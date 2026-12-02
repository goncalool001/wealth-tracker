import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { GoalRow } from '@/services/derive/types';

const MAX_GOALS = 5;

/** Every goal on one line: how far along it is and when it lands. */
export function GoalsOverview({ goals }: { goals: GoalRow[] }) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const shown = goals.slice(0, MAX_GOALS);

  return (
    <Card className="flex flex-col p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-content">{t('dashboard.goalsTitle')}</h2>
        <Link
          to={ROUTES.goals}
          className="inline-flex items-center gap-0.5 text-xs font-medium text-content-muted transition hover:text-content"
        >
          {t('dashboard.viewAll')}
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-content-muted">{t('dashboard.noGoals')}</p>
      ) : (
        <ul className="space-y-4">
          {shown.map(({ goal, derived }) => {
            const behind = derived.status === 'behind';
            const achieved = derived.status === 'achieved';
            // When it lands, or what state it's in when that isn't known.
            const when = achieved
              ? t('goalStatus.achieved')
              : derived.estimatedDate
                ? fmt.monthYear(derived.estimatedDate)
                : t(`goalStatus.${derived.status}`);
            return (
              <li key={goal.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-medium text-content">{goal.name}</span>
                  <span className="shrink-0 tabular-nums text-content-muted">
                    {fmt.percent(derived.progressPct, 0)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={cn('h-full rounded-full', achieved ? 'bg-positive' : 'bg-data')}
                    style={{ width: `${Math.max(2, derived.progressPct)}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between gap-3 text-xs">
                  <span className="text-content-subtle">
                    {achieved
                      ? ''
                      : t('dashboard.toGo', {
                          amount: fmt.currency(derived.remaining, goal.currency, { maximumFractionDigits: 0 }),
                        })}
                  </span>
                  <span className={cn(behind ? 'font-medium text-warning' : 'text-content-subtle')}>
                    {behind && derived.estimatedDate ? `${t('goalStatus.behind')} · ${when}` : when}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
