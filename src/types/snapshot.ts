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
