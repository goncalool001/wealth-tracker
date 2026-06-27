import type { CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

export interface Goal extends BaseDoc {
  name: string;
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
