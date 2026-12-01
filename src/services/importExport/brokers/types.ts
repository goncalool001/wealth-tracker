import type { AssetType, CurrencyCode, TransactionSide } from '@/constants/finance';

export type BrokerId = 'xtb' | 'trade_republic';

/** One buy or sell read from a broker export, before its symbol is settled. */
export interface BrokerTrade {
  /** Broker-prefixed id ("xtb:…", "tr:…"), stored so a re-import skips it. */
  externalId: string;
  /** Trade date as YYYY-MM-DD. */
  date: string;
  /**
   * The key that groups trades of one instrument in this file: the broker's
   * ticker for XTB, the ISIN for Trade Republic.
   */
  instrumentKey: string;
  /** Symbol suggested for the app (Yahoo-style), or '' when it must be chosen. */
  symbol: string;
  name: string;
  isin?: string;
  assetType: Exclude<AssetType, 'cash'>;
  side: TransactionSide;
  quantity: number;
  /** Unit price in `currency`. */
  price: number;
  currency: CurrencyCode;
  fees?: number;
}

/** Quantity the broker itself reports as held, to check the import against. */
export interface ReportedHolding {
  instrumentKey: string;
  quantity: number;
}

export interface BrokerParseResult {
  broker: BrokerId;
  /** Broker account number, when the file states it. */
  accountNumber?: string;
  trades: BrokerTrade[];
  /** Rows that are not trades (deposits, card payments, dividends…), counted by their type. */
  skipped: Record<string, number>;
  /** Open quantities the broker reports (XTB "Open Positions"); absent for Trade Republic. */
  reportedHoldings?: ReportedHolding[];
  /** Open-position value the broker reports, in the account currency. */
  reportedValue?: number;
}
