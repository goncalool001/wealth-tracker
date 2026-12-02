import type { CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

/**
 * What a goal is for. `save` and `invest` grow toward a target (optionally at
 * an expected return); `payoff` clears a loan, and its forecast comes from the
 * loan's own schedule.
 */
export type GoalKind = 'save' | 'invest' | 'payoff';

export interface Goal extends BaseDoc {
  name: string;
  /** Absent on goals created before goal types existed: treated as `save`. */
  kind?: GoalKind;
  /**
   * Save/invest goals: expected yearly return in percent (savings interest, or
   * what you expect from investments), compounded on the balance. Absent = 0.
   */
  annualReturnPct?: number;
  /** Payoff goals: the loan account being repaid. `targetAmount` is what was owed when the goal was set. */
  loanAccountId?: string;
  targetAmount: number;
  currency: CurrencyCode;
  /** Optional target date as YYYY-MM-DD. */
  targetDate?: string;
  notes?: string;
  /**
   * Accounts whose balances fund this goal. When non-empty, the goal's current
   * amount is derived from the sum of their balances — so a goal linked to a
   * broker/crypto account tracks the portfolio automatically. Empty = use
   * `manualCurrentAmount`.
   */
  linkedAccountIds: string[];
  /** Manual fallback current amount (goal currency), used only when no accounts are linked. */
  manualCurrentAmount: number;
}
