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
  /**
   * Investment account this trade was made in. When set, the trade's quantity
   * rolls into that account (so one fund held at two brokers splits between
   * them); when absent, the holding→account map / class default decides.
   */
  accountId?: string;
  /** Broker's own id for the trade (e.g. "xtb:1543252994"), so re-imports skip it. */
  externalId?: string;
}
