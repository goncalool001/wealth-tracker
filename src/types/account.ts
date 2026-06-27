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
}
