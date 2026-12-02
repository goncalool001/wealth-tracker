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
import type { GoalPace } from '@/services/derive/goalPace';
import type { LoanRow } from '@/services/derive/types';
import type { Goal } from '@/types/goal';

const STATUS_CLASS: Record<GoalStatus, string> = {
  on_track: 'bg-positive/15 text-positive',
  achieved: 'bg-positive/15 text-positive',
  behind: 'bg-warning/15 text-warning',
  no_target: 'bg-surface-2 text-content-muted',
  no_forecast: 'bg-surface-2 text-content-muted',
};

interface GoalCardProps {
  goal: Goal;
  /** Derived current amount in the goal's currency. */
  current: number;
  derived: GoalDerived;
  /** The monthly pace behind the forecast, or null when there is none yet. */
  pace?: GoalPace | null;
  /** True when the goal is funded by at least one investment account. */
  linksInvestment?: boolean;
  /** Payoff goals: the loan being repaid. */
  loan?: LoanRow | null;
  /** True when a funding account is also linked to another goal. */
  sharesAccounts?: boolean;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}

export function GoalCard({
  goal,
  current,
  derived,
  pace,
  linksInvestment,
  loan,
  sharesAccounts,
  onEdit,
  onDelete,
}: GoalCardProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const isPayoff = goal.kind === 'payoff';
  const linked = !isPayoff && (goal.linkedAccountIds ?? []).length > 0;
  const returnPct = !isPayoff ? (goal.annualReturnPct ?? 0) : 0;
  const perMonth = (amountEur: number) =>
    fmt.currency(amountEur, 'EUR', { maximumFractionDigits: 0 });
  // An informal loan has no schedule to be behind on, so always say what clears it in time.
  const informal = isPayoff && !!loan && !loan.summary.scheduled;
  const behindBy =
    (derived.status === 'behind' || (informal && derived.status === 'no_forecast')) &&
    derived.requiredMonthly !== null &&
    goal.targetDate
      ? { amount: fmt.currency(derived.requiredMonthly, goal.currency), date: fmt.date(goal.targetDate) }
      : null;
  const needs = !behindBy
    ? null
    : isPayoff && loan?.summary.scheduled
      ? t('goals.payoffNeeds', {
          ...behindBy,
          current: fmt.currency(loan.summary.settled.instalment, loan.account.currency),
        })
      : t('goals.needs', {
          ...behindBy,
          amount: fmt.currency(derived.requiredMonthly ?? 0, goal.currency, { maximumFractionDigits: 0 }),
        });
  const rateText = returnPct > 0 ? fmt.percent(returnPct, 2) : null;
  const contributionText = pace
    ? pace.basis === 'accounts'
      ? t('goals.pace', {
          count: pace.months,
          amount: perMonth(pace.monthlyEur),
          accounts: pace.accountNames.join(', '),
        })
      : t('goals.paceMonthly', { amount: perMonth(pace.monthlyEur) })
    : null;
  const paceText =
    derived.status === 'achieved'
      ? null
      : isPayoff
        ? loan && !loan.summary.scheduled
          ? t('goals.payoffPaceInformal')
          : loan
          ? t('goals.payoffPace', {
              instalment: fmt.currency(loan.summary.settled.instalment, loan.account.currency),
              rate: fmt.percent(loan.start.terms.ratePct, 3),
            })
          : t('goals.loanMissing')
        : contributionText && rateText
          ? `${contributionText}, ${t('goals.withReturn', { rate: rateText })}`
          : (contributionText ?? (rateText ? t('goals.growthOnly', { rate: rateText }) : null));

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
            <dt className="text-content-muted">{isPayoff ? t('goals.repaid') : t('goals.saved')}</dt>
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
            <dt className="text-content-muted">{isPayoff ? t('goals.toRepay') : t('goals.target')}</dt>
            <dd className="font-semibold text-content">
              {fmt.currency(goal.targetAmount, goal.currency)}
            </dd>
          </div>
          {derived.remaining > 0 && (
            <div className="text-content-muted">
              {isPayoff
                ? t('goals.stillOwed', { amount: fmt.currency(derived.remaining, goal.currency) })
                : t('goals.remaining', { amount: fmt.currency(derived.remaining, goal.currency) })}
            </div>
          )}
        </dl>
      </div>

      <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-content-muted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {derived.status === 'achieved' ? (
            <span className="inline-flex items-center gap-1.5 text-positive">
              <Trophy className="h-3.5 w-3.5" />
              {t('goalStatus.achieved')}
            </span>
          ) : derived.estimatedDate ? (
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5" />
              {isPayoff ? t('goals.payoffForecast') : t('goals.forecast')}:{' '}
              {fmt.monthYear(derived.estimatedDate)}
            </span>
          ) : (
            !isPayoff && (
              <span>
                {linksInvestment ? t('goals.forecastAfterFirstMonth') : t('goals.forecastNone')}
              </span>
            )
          )}
          {needs ? (
            <span className="font-medium text-warning">{needs}</span>
          ) : (
            goal.targetDate && <span>{t('goals.byDate', { date: fmt.date(goal.targetDate) })}</span>
          )}
          {sharesAccounts && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              {t('goals.sharedAccounts')}
            </span>
          )}
        </div>
        {paceText && <p className="text-content-subtle">{paceText}</p>}
      </div>
    </Card>
  );
}
