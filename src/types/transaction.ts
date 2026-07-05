import type { AssetType, CurrencyCode, TransactionSide } from '@/constants/finance';
import type { BaseDoc } from '@/types/common';

export interface Transaction extends BaseDoc {
  symbol: string;
  name: string;
  assetType: AssetType;
  side: TransactionSide;
  quantity: number;
  /** Unit price in the transaction's currency. */
  price: number;
  currency: CurrencyCode;
  /** Trade date as YYYY-MM-DD. */
  date: string;
  /** Optional dealing fees in the transaction's currency. */
  fees?: number;
  /** Optional ISIN — unlocks the JustETF country/sector breakdown for ETFs. */
  isin?: string;
  notes?: string;
}
