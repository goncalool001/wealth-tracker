/**
 * Cash vs invested totals (EUR). Computed by the derivation layer
 * (`services/derive/deriveFinance`), where investment balances are rolled up
 * from the portfolio rather than account balances.
 */
export interface AccountTotals {
  totalCashEur: number;
  totalInvestedEur: number;
  /** Σ owed on loan accounts (a positive number). */
  totalDebtEur: number;
  /** cash + invested − debt. */
  totalEur: number;
}
