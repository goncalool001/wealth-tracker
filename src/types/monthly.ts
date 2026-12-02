import type { CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

/**
 * A month of personal finances. The document id is the month (YYYY-MM),
 * making writes idempotent per month.
 *
 * The user provides only `income` and `endCash`; everything else — start-of-month
 * cash (chained from the prior month), invested/sold (from that month's
 * transactions), savings, expenses and the rates — is derived (see
 * `services/derive/monthlyEngine`). `saved`/`expenses`/`invested`/`salary` are no
 * longer stored.
 */
export interface MonthlyEntry extends BaseDoc {
  /** Month as YYYY-MM (also the document id). */
  month: string;
  /** Total income received this month (what Planning reads as "salary"). */
  income: number;
  /** Recorded end-of-month cash. Prefilled from Accounts Total Cash for the open month. */
  endCash: number;
  currency: CurrencyCode;
  notes?: string;
  /** Optional income breakdown (label → amount) that sums to `income`. */
  incomeBreakdown?: Record<string, number>;
  /**
   * Editable start-of-month cash, used only for the earliest recorded month
   * (later months chain from the previous month's `endCash`). When absent the
   * earliest month seeds from the current Accounts Total Cash.
   */
  startCash?: number;
  /**
   * When true, `endCash` is taken live from the cash accounts' recorded
   * balances on the month's last day (or today, for the current month), so
   * updating a balance updates the month. The stored `endCash` is the fallback.
   */
  endCashFromAccounts?: boolean;
  /** Set by migration when `endCash` couldn't be reconstructed; the UI prompts for it. */
  needsEndBalance?: boolean;
}
