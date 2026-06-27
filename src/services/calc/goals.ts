import type { GoalStatus } from '@/constants/finance';
import { addMonths, todayIso } from '@/utils/date';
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
}

/**
 * Derives progress, status and a completion forecast for a goal from its current
 * amount (derived from linked accounts or the manual fallback — see
 * `deriveGoalCurrent`). The forecast assumes the user's average monthly
 * contribution is applied to this goal.
 */
export function deriveGoal(
  goal: Goal,
  currentAmount: number,
  avgMonthlyContribution: number,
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
    };
  }

  let estimatedDate: string | null = null;
  let monthsToComplete: number | null = null;
  if (avgMonthlyContribution > 0) {
    monthsToComplete = Math.ceil(remaining / avgMonthlyContribution);
    estimatedDate = addMonths(todayIso(), monthsToComplete);
  }

  let status: GoalStatus;
  let onTrack = true;
  if (!goal.targetDate) {
    status = 'no_target';
  } else if (estimatedDate && estimatedDate <= goal.targetDate) {
    status = 'on_track';
  } else {
    status = 'behind';
    onTrack = false;
  }

  return { progressPct, remaining, status, estimatedDate, monthsToComplete, onTrack };
}
