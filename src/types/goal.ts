import type { CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

export interface Goal extends BaseDoc {
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: CurrencyCode;
  /** Optional target date as YYYY-MM-DD. */
  targetDate?: string;
  notes?: string;
}
