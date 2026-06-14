/** Base currency for all aggregate calculations. */
export const BASE_CURRENCY = 'EUR' as const;

/** Currencies the UI offers. Conversion to EUR happens in the fx util. */
export const SUPPORTED_CURRENCIES = [
  'EUR',
  'USD',
  'GBP',
  'CHF',
  'JPY',
  'CAD',
  'AUD',
  'BRL',
] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

/** Account categories. */
export const ACCOUNT_TYPES = ['bank', 'savings', 'broker', 'crypto', 'cash'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** Account types whose balances count as investable/invested rather than cash. */
export const INVESTED_ACCOUNT_TYPES: readonly AccountType[] = ['broker', 'crypto'];

/** Investable asset classes tracked in the portfolio. */
export const ASSET_TYPES = ['stock', 'etf', 'crypto', 'cash'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

/** Buy / sell direction for a transaction. */
export const TRANSACTION_SIDES = ['buy', 'sell'] as const;
export type TransactionSide = (typeof TRANSACTION_SIDES)[number];

/** Goal lifecycle status, derived from progress + target date. */
export const GOAL_STATUSES = ['on_track', 'behind', 'achieved', 'no_target'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];
