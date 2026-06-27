import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';
import type { PriceQuote } from '@/types/market';
import type { DerivedPortfolio } from '@/services/calc/portfolio';
import type { AccountTotals } from '@/services/calc/accountTotals';
import type { NetWorth } from '@/services/calc/netWorth';
import type { MonthlyRates } from '@/services/calc/monthly';
import type { GoalDerived } from '@/services/calc/goals';
import type { DerivedAccountBalances } from '@/services/derive/deriveAccountBalances';

/** Raw, user-editable collections the derivation layer consumes. */
export interface DeriveFinanceInput {
  accounts: Account[];
  transactions: Transaction[];
  prices: Map<string, PriceQuote>;
  goals: Goal[];
  monthly: MonthlyEntry[];
  /** Per-symbol holding→account map (uppercase symbol → account id). Defaults to {}. */
  holdingAccountMap?: Record<string, string>;
}

/** A monthly entry paired with its derived rates. */
export interface MonthlyRow {
  entry: MonthlyEntry;
  rates: MonthlyRates;
}

/** Monthly figures derived across all recorded months. */
export interface DerivedMonthly {
  /** Entries sorted chronologically (ascending). */
  entries: MonthlyEntry[];
  /** Each entry with its derived rates, chronological. */
  rows: MonthlyRow[];
  /** Most recent month, or null when there are none. */
  latest: MonthlyRow | null;
  /** Average amount put aside per month, across all entries. */
  avgMonthlyContribution: number;
}

/** A goal paired with its derived current amount and progress/forecast. */
export interface GoalRow {
  goal: Goal;
  /** Derived current amount in the goal's currency (linked accounts or manual fallback). */
  current: number;
  derived: GoalDerived;
}

/**
 * The single derived-finance bundle. Every page reads its numbers from here so
 * the whole app shares one computation instead of recomputing per module.
 */
export interface DerivedFinance {
  portfolio: DerivedPortfolio;
  /** Per-account derived EUR balances (investment balances rolled up from the portfolio). */
  accountBalances: DerivedAccountBalances;
  accountTotals: AccountTotals;
  netWorth: NetWorth;
  monthly: DerivedMonthly;
  goals: GoalRow[];
}
