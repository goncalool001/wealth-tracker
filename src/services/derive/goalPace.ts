import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { toEur } from '@/utils/fx';
import { resolveHoldingAccountId } from '@/services/derive/deriveAccountBalances';
import type { Account } from '@/types/account';
import type { Goal } from '@/types/goal';
import type { Transaction } from '@/types/transaction';

/** How many complete months the pace looks back over. */
export const PACE_MONTHS = 6;

export interface GoalPace {
  /** Typical net amount going toward the goal per month (EUR). */
  monthlyEur: number;
  /**
   * Where it comes from: the trades in the goal's linked investment accounts,
   * or (no investment accounts linked) the average monthly savings from
   * Monthly Finance.
   */
  basis: 'accounts' | 'monthly';
  /** Complete months the figure is based on (accounts basis). */
  months: number;
  /** Names of the linked investment accounts it was measured on. */
  accountNames: string[];
}

const monthKey = (iso: string) => iso.slice(0, 7);

function previousMonths(current: string, count: number): string[] {
  const [y, m] = current.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (count - i), 1));
    return d.toISOString().slice(0, 7);
  });
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * The monthly pace toward a goal. For a goal funded by investment accounts it
 * is the median net amount put into those accounts (buys − sells) per month
 * over the last PACE_MONTHS complete months — a month with nothing counts as
 * zero, and a one-off large deposit doesn't skew the median. Market growth is
 * left out, so the forecast is conservative. Without linked investment
 * accounts it falls back to the average monthly savings. Null when neither
 * gives a positive figure.
 */
export function deriveGoalPace(
  goal: Goal,
  transactions: readonly Transaction[],
  accounts: readonly Account[],
  holdingAccountMap: Record<string, string>,
  avgMonthlySavingsEur: number,
  today: string,
): GoalPace | null {
  const linked = new Set(goal.linkedAccountIds ?? []);
  const investment = accounts.filter(
    (a) => linked.has(a.id) && INVESTED_ACCOUNT_TYPES.includes(a.type),
  );

  if (investment.length === 0) {
    return avgMonthlySavingsEur > 0
      ? { monthlyEur: avgMonthlySavingsEur, basis: 'monthly', months: 0, accountNames: [] }
      : null;
  }

  const ids = new Set(investment.map((a) => a.id));
  const accountList = [...accounts];
  const byMonth = new Map<string, number>();
  let firstMonth: string | null = null;
  for (const tx of transactions) {
    if (tx.assetType === 'cash') continue;
    const accountId =
      tx.accountId &&
      accountList.some((a) => a.id === tx.accountId && INVESTED_ACCOUNT_TYPES.includes(a.type))
        ? tx.accountId
        : resolveHoldingAccountId(tx.symbol, tx.assetType, accountList, holdingAccountMap);
    if (!accountId || !ids.has(accountId)) continue;
    const gross = toEur(tx.quantity * tx.price, tx.currency);
    const amount = tx.side === 'buy' ? gross + toEur(tx.fees ?? 0, tx.currency) : -gross;
    const month = monthKey(tx.date);
    byMonth.set(month, (byMonth.get(month) ?? 0) + amount);
    if (!firstMonth || month < firstMonth) firstMonth = month;
  }
  if (!firstMonth) return null;

  // Complete months only (the current one is still filling), and none before
  // the first trade, so a new account isn't diluted by empty months.
  const window = previousMonths(monthKey(today), PACE_MONTHS).filter(
    (m) => m >= (firstMonth as string),
  );
  if (window.length === 0) return null;
  const monthlyEur = median(window.map((m) => byMonth.get(m) ?? 0));
  if (!(monthlyEur > 0)) return null;
  return {
    monthlyEur,
    basis: 'accounts',
    months: window.length,
    accountNames: investment.map((a) => a.name),
  };
}
