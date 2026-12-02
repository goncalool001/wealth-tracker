import type { BaseDoc } from '@/types/common';

/**
 * A point-in-time capture of the user's wealth, written once per day on app open.
 * The document id is the date (YYYY-MM-DD), making the write idempotent.
 * All monetary values are already converted to the base currency (EUR).
 */
export interface DailySnapshot extends BaseDoc {
  /** Date as YYYY-MM-DD (also the document id). */
  date: string;
  netWorthEur: number;
  portfolioValueEur: number;
  cashEur: number;
  /** Per-goal progress percentage (0–100), keyed by goal id. */
  goalProgress: Record<string, number>;
}

/**
 * Daily portfolio value point at `users/{uid}/portfolioSnapshots/{YYYY-MM-DD}`.
 * Written on app open and by the daily Vercel cron. Doc id is the date.
 */
export interface PortfolioSnapshot extends BaseDoc {
  date: string;
  /** Σ market value across holdings (EUR). */
  marketValue: number;
  /** Σ cost basis across holdings (EUR). */
  totalCost: number;
  /** marketValue − totalCost (EUR). */
  pl: number;
  currency: string;
}

/**
 * Daily cash/net-worth point at `users/{uid}/accountSnapshots/{YYYY-MM-DD}`.
 * Powers the Accounts cash chart (and a future Dashboard net-worth chart).
 */
export interface AccountSnapshot extends BaseDoc {
  date: string;
  totalCash: number;
  totalInvested: number;
  /** Σ owed on loans (EUR, positive). Absent on snapshots written before loans existed. */
  totalDebt?: number;
  netWorth: number;
  currency: string;
}
