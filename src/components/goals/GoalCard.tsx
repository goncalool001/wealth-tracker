import { CalendarClock, Link2, Pencil, Trash2, Trophy, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { GoalGauge } from '@/components/goals/GoalGauge';
import { ROUTES } from '@/constants/routes';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { GoalStatus } from '@/constants/finance';
import type { GoalDerived } from '@/services/calc/goals';
import type { Goal } from '@/types/goal';

const STATUS_CLASS: Record<GoalStatus, string> = {
  on_track: 'bg-positive/15 text-positive',
  achieved: 'bg-positive/15 text-positive',
  behind: 'bg-warning/15 text-warning',
  no_target: 'bg-surface-2 text-content-muted',
};

interface GoalCardProps {
  goal: Goal;
  /** Derived current amount in the goal's currency. */
  current: number;
  derived: GoalDerived;
  /** True when a funding account is also linked to another goal. */
  sharesAccounts?: boolean;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}

export function GoalCard({ goal, current, derived, sharesAccounts, onEdit, onDelete }: GoalCardProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const linked = (goal.linkedAccountIds ?? []).length > 0;

  return (
    <Card className="group flex flex-col p-5">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-content">{goal.name}</h3>
          <span
            className={cn(
              'mt-1 inline-block rounded-md px-2 py-0.5 text-xs font-semibold',
              STATUS_CLASS[derived.status],
            )}
          >
            {t(`goalStatus.${derived.status}`)}
          </span>
        </div>
        <div className="flex shrink-0 gap-1 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(goal)}
            aria-label={t('common.edit')}
            className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-surface-2 hover:text-content"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(goal)}
            aria-label={t('common.delete')}
            className="grid h-9 w-9 place-items-center rounded-lg text-content-muted transition hover:bg-negative/10 hover:text-negative"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="w-28 shrink-0">
          <GoalGauge progressPct={derived.progressPct} status={derived.status} />
        </div>
        <dl className="flex-1 space-y-1.5 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-content-muted">{t('goals.saved')}</dt>
            <dd className="text-right">
              <span className="font-semibold text-content">
                {fmt.currency(current, goal.currency)}
              </span>
              {linked && (
                <Link
                  to={ROUTES.accounts}
                  title={t('goals.viewAccounts')}
                  className="mt-0.5 flex items-center justify-end gap-1 text-xs text-primary transition hover:underline"
                >
                  <Link2 className="h-3 w-3" aria-hidden />
                  {t('goals.fromLinked')}
                </Link>
              )}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-content-muted">{t('goals.target')}</dt>
            <dd className="font-semibold text-content">
              {fmt.currency(goal.targetAmount, goal.currency)}
            </dd>
          </div>
          {derived.remaining > 0 && (
            <div className="text-content-muted">
              {t('goals.remaining', { amount: fmt.currency(derived.remaining, goal.currency) })}
            </div>
          )}
        </dl>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-xs text-content-muted">
        {derived.status === 'achieved' ? (
          <span className="inline-flex items-center gap-1.5 text-positive">
            <Trophy className="h-3.5 w-3.5" />
            {t('goalStatus.achieved')}
          </span>
        ) : derived.estimatedDate ? (
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5" />
            {t('goals.forecast')}: {fmt.date(derived.estimatedDate)}
          </span>
        ) : (
          <span>{t('goals.forecastNone')}</span>
        )}
        {goal.targetDate && <span>{t('goals.byDate', { date: fmt.date(goal.targetDate) })}</span>}
        {sharesAccounts && (
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            {t('goals.sharedAccounts')}
          </span>
        )}
      </div>
    </Card>
  );
}
