import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { toEur } from '@/utils/fx';
import type { Account } from '@/types/account';

export interface AccountTotals {
  totalCashEur: number;
  totalInvestedEur: number;
  totalEur: number;
}

/**
 * Aggregates accounts into cash vs invested totals, all converted to EUR.
 * Broker and crypto accounts count as invested; everything else as cash.
 */
export function deriveAccountTotals(accounts: Account[]): AccountTotals {
  let totalCashEur = 0;
  let totalInvestedEur = 0;

  for (const account of accounts) {
    const eur = toEur(account.balance, account.currency);
    if (INVESTED_ACCOUNT_TYPES.includes(account.type)) {
      totalInvestedEur += eur;
    } else {
      totalCashEur += eur;
    }
  }

  return {
    totalCashEur,
    totalInvestedEur,
    totalEur: totalCashEur + totalInvestedEur,
  };
}
