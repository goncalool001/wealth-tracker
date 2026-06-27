import { fromEur } from '@/utils/fx';
import type { Goal } from '@/types/goal';
import type { DerivedAccountBalances } from '@/services/derive/deriveAccountBalances';

/**
 * The current amount funding a goal, in the goal's own currency. When the goal
 * links one or more accounts, it is the sum of their (EUR) balances converted
 * back to the goal currency — so investment-linked goals track the portfolio
 * automatically. With no linked accounts it falls back to the manual amount.
 */
export function deriveGoalCurrent(goal: Goal, balances: DerivedAccountBalances): number {
  // Tolerate goals that pre-date the linked-accounts model (migration runs on
  // app open, but the derive layer must never crash on un-migrated data).
  const linkedIds = goal.linkedAccountIds ?? [];
  if (linkedIds.length === 0) return goal.manualCurrentAmount ?? 0;
  const eur = linkedIds.reduce((sum, id) => sum + (balances.byAccountId[id] ?? 0), 0);
  return fromEur(eur, goal.currency);
}
