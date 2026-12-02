import type { Account } from '@/types/account';
import type { GoalPace } from '@/services/derive/goalPace';
import type { LoanStart, LoanSummary } from '@/services/calc/loan';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';
import type { PriceQuote } from '@/types/market';
import type { DerivedPortfolio } from '@/services/calc/portfolio';
import type { AccountTotals } from '@/services/calc/accountTotals';
import type { NetWorth } from '@/services/calc/netWorth';
import type { GoalDerived } from '@/services/calc/goals';
import type { DerivedAccountBalances } from '@/services/derive/deriveAccountBalances';
import type { MonthlyAverages, MonthlyComputed } from '@/services/derive/monthlyEngine';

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

/** Monthly figures derived across all recorded months. */
export interface DerivedMonthly {
  /** Each month fully derived (chained start cash, savings, rates), chronological. */
  rows: MonthlyComputed[];
  /** Most recent month, or null when there are none. */
  latest: MonthlyComputed | null;
  /** All-time averages across recorded months. */
  averages: MonthlyAverages;
  /** Trailing average of monthly net savings (EUR) — feeds goal forecast & planning. */
  avgMonthlySavings: number;
}

/** A goal paired with its derived current amount and progress/forecast. */
export interface GoalRow {
  goal: Goal;
  /** Derived current amount in the goal's currency (linked accounts or manual fallback). */
  current: number;
  /** The monthly pace the forecast uses, or null when there is none yet. */
  pace: GoalPace | null;
  /** Payoff goals: the loan being repaid (null when it was deleted or for other goals). */
  loan: LoanRow | null;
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
  /** Target-weighted aggregate goal progress (0–100), in EUR — the Dashboard headline. */
  goalProgressPct: number;
  /** Every loan account with its schedule as of today. */
  loans: LoanRow[];
}

/** A loan account and its schedule (amounts in the account's currency). */
export interface LoanRow {
  account: Account;
  start: LoanStart;
  summary: LoanSummary;
}
