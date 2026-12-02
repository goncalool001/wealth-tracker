import type { AccountType, CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

export interface Account extends BaseDoc {
  name: string;
  type: AccountType;
  /**
   * Current balance in the account's own currency. For broker/crypto accounts
   * this is no longer user-entered — their balance is derived read-only from the
   * Portfolio (see `services/derive/deriveAccountBalances`) and stored as 0.
   */
  balance: number;
  currency: CurrencyCode;
  notes?: string;
  /**
   * Pre-migration manual balance for an investment account, preserved for one
   * release so nothing is silently lost. Not displayed.
   */
  legacyBalance?: number;
  /**
   * Loan accounts only. `balance` is then the amount owed on `loan.balanceDate`
   * (a positive number); the balance on any other day comes from the schedule
   * (see `services/calc/loan`).
   */
  loan?: LoanTerms;
  /**
   * Cash accounts: balances recorded over time (via "Update balance" or an
   * edit). `balance` is always the latest one; the history lets Monthly
   * Finance and the cash/net-worth charts know the cash on past dates.
   */
  balanceHistory?: BalanceRecord[];
}

export interface BalanceRecord {
  /** YYYY-MM-DD */
  date: string;
  /** Balance on that date, in the account's currency. */
  balance: number;
}

/** What a partial repayment reduces: the monthly instalment, or the number of payments. */
export type PrepaymentMode = 'instalment' | 'term';

/**
 * Something that changed a loan outside its schedule: a partial repayment
 * ("amortização parcial"), or the balance as stated by the bank, which
 * replaces the calculated one from that date.
 */
export interface LoanEvent {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  kind: 'prepayment' | 'balance';
  /** Amount repaid, or the stated balance (account currency). */
  amount: number;
}

export interface LoanTerms {
  /** Annual nominal rate (TAN) in percent, e.g. 8.2. */
  ratePct: number;
  /** Tax charged on each month's interest, in percent (Imposto do Selo: 4). */
  interestTaxPct: number;
  /** Scheduled monthly instalment as of `balanceDate` (account currency). */
  instalment: number;
  /** Day of the month the instalment is charged (1–31; short months use their last day). */
  paymentDay: number;
  prepaymentMode: PrepaymentMode;
  /**
   * What was originally borrowed, when known. A payoff goal measures progress
   * from here, so what has already been repaid counts.
   */
  originalAmount?: number;
  /**
   * When the money was borrowed, when known. Before it the loan owed nothing,
   * so the net worth history doesn't carry today's debt back before it existed.
   */
  startDate?: string;
  /** Date of the stated `balance` (after any instalment charged that day). */
  balanceDate: string;
  events: LoanEvent[];
}
