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
export const ACCOUNT_TYPES = ['bank', 'savings', 'broker', 'crypto', 'cash', 'loan'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

/** Account types whose balances count as investable/invested rather than cash. */
export const INVESTED_ACCOUNT_TYPES: readonly AccountType[] = ['broker', 'crypto'];

/** Account types that are money owed: they subtract from net worth and are never cash. */
export const LIABILITY_ACCOUNT_TYPES: readonly AccountType[] = ['loan'];

/** Account types whose balance is cash (everything that is neither invested nor owed). */
export const CASH_ACCOUNT_TYPES: readonly AccountType[] = ['bank', 'savings', 'cash'];

/** Stamp duty on loan interest in Portugal (Imposto do Selo), the default for new loans. */
export const DEFAULT_INTEREST_TAX_PCT = 4;

/** Investable asset classes tracked in the portfolio. */
export const ASSET_TYPES = ['stock', 'etf', 'crypto', 'cash'] as const;
export type AssetType = (typeof ASSET_TYPES)[number];

/** Buy / sell direction for a transaction. */
export const TRANSACTION_SIDES = ['buy', 'sell'] as const;
export type TransactionSide = (typeof TRANSACTION_SIDES)[number];

/** Goal lifecycle status, derived from progress + target date. */
/** `no_forecast`: has a deadline but no pace to judge it by yet (no contributions). */
export const GOAL_STATUSES = ['on_track', 'behind', 'achieved', 'no_target', 'no_forecast'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];
