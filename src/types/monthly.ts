import type { CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

/**
 * A month of personal finances. The document id is the month (YYYY-MM),
 * making writes idempotent per month.
 */
export interface MonthlyEntry extends BaseDoc {
  /** Month as YYYY-MM (also the document id). */
  month: string;
  salary: number;
  expenses: number;
  saved: number;
  invested: number;
  currency: CurrencyCode;
  notes?: string;
}
