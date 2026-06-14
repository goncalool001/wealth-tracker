import type { AccountType, CurrencyCode } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

export interface Account extends BaseDoc {
  name: string;
  type: AccountType;
  /** Current balance in the account's own currency. */
  balance: number;
  currency: CurrencyCode;
  notes?: string;
}
