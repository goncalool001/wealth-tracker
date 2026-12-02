import type { GoalStatus } from '@/constants/finance';
import { addMonths, daysBetweenIso, todayIso } from '@/utils/date';
import type { Goal } from '@/types/goal';

export interface GoalDerived {
  /** Progress clamped to 0–100 for display. */
  progressPct: number;
  remaining: number;
  status: GoalStatus;
  /** Forecast completion date (YYYY-MM-DD), or null when it can't be estimated. */
  estimatedDate: string | null;
  monthsToComplete: number | null;
  onTrack: boolean;
  /**
   * Monthly amount needed to reach the target by its date (goal currency), or
   * null without a future target date.
   */
  requiredMonthly: number | null;
}

const DAYS_PER_MONTH = 365.25 / 12;
const MAX_MONTHS = 1200;

export interface GoalForecastOptions {
  /** Expected yearly return in percent, compounded monthly on the balance. */
  annualReturnPct?: number;
  /**
   * Payoff goals: the loan schedule decides. `payoffDate` is its last payment;
   * `requiredMonthly` the instalment that would clear it by the target date.
   */
  payoff?: { payoffDate: string | null; requiredMonthly: number | null; scheduled?: boolean };
}

/** Monthly rate equivalent to a yearly return in percent. */
export const monthlyRateFor = (annualPct: number): number => (1 + annualPct / 100) ** (1 / 12) - 1;

/** Whole months until `current` growing at `rate` plus `monthly` reaches `target`, or null. */
export function monthsToReach(current: number, target: number, monthly: number, rate: number): number | null {
  let balance = current;
  for (let n = 1; n <= MAX_MONTHS; n++) {
    balance = balance * (1 + rate) + monthly;
    if (balance >= target) return n;
  }
  return null;
}

/** Level monthly contribution reaching `target` from `current` in `months` (fractional) at `rate`. */
export function contributionToReach(current: number, target: number, months: number, rate: number): number {
  if (months <= 0) return Math.max(0, target - current);
  if (rate === 0) return Math.max(0, (target - current) / months);
  const growth = (1 + rate) ** months;
  return Math.max(0, ((target - current * growth) * rate) / (growth - 1));
}

/**
 * Derives progress, status and a completion forecast for a goal from its current
 * amount (derived from linked accounts or the manual fallback — see
 * `deriveGoalCurrent`). The forecast divides what is left by the goal's
 * monthly pace (see `deriveGoalPace`); without a pace, a goal with a deadline
 * is `no_forecast` rather than judged behind.
 */
export function deriveGoal(
  goal: Goal,
  currentAmount: number,
  avgMonthlyContribution: number,
  options: GoalForecastOptions = {},
): GoalDerived {
  const ratio = goal.targetAmount > 0 ? (currentAmount / goal.targetAmount) * 100 : 0;
  const progressPct = Math.min(100, Math.max(0, ratio));
  const remaining = Math.max(0, goal.targetAmount - currentAmount);

  if (currentAmount >= goal.targetAmount && goal.targetAmount > 0) {
    return {
      progressPct: 100,
      remaining: 0,
      status: 'achieved',
      estimatedDate: null,
      monthsToComplete: 0,
      onTrack: true,
      requiredMonthly: null,
    };
  }

  const today = todayIso();
  const daysLeft = goal.targetDate ? daysBetweenIso(today, goal.targetDate) : 0;
  const rate = monthlyRateFor(options.annualReturnPct ?? 0);

  let estimatedDate: string | null = null;
  let monthsToComplete: number | null = null;
  let requiredMonthly: number | null = null;

  if (options.payoff) {
    // A loan's end date is known exactly from its schedule.
    estimatedDate = options.payoff.payoffDate;
    monthsToComplete = estimatedDate
      ? Math.max(0, Math.ceil(daysBetweenIso(today, estimatedDate) / DAYS_PER_MONTH))
      : null;
    requiredMonthly = goal.targetDate && daysLeft > 0 ? options.payoff.requiredMonthly : null;
  } else {
    // Growth needs a positive balance or contributions to act on.
    if (avgMonthlyContribution > 0 || (rate > 0 && currentAmount > 0)) {
      monthsToComplete = monthsToReach(currentAmount, goal.targetAmount, avgMonthlyContribution, rate);
      if (monthsToComplete !== null) estimatedDate = addMonths(today, monthsToComplete);
    }
    requiredMonthly =
      goal.targetDate && daysLeft > 0
        ? contributionToReach(currentAmount, goal.targetAmount, daysLeft / DAYS_PER_MONTH, rate)
        : null;
  }

  let status: GoalStatus;
  let onTrack = true;
  if (!goal.targetDate) {
    status = 'no_target';
  } else if (
    !estimatedDate &&
    goal.targetDate > today &&
    (!options.payoff || options.payoff.scheduled === false)
  ) {
    // No pace to judge by yet. (A loan that never clears is genuinely behind.)
    status = 'no_forecast';
  } else if (estimatedDate && estimatedDate <= goal.targetDate) {
    status = 'on_track';
  } else {
    status = 'behind';
    onTrack = false;
  }

  return { progressPct, remaining, status, estimatedDate, monthsToComplete, onTrack, requiredMonthly };
}
