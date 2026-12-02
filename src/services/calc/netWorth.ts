/**
 * Net worth = cash + investments − debt, all in EUR. Computed by the derivation layer
 * (`services/derive/deriveFinance`); investments always equal the portfolio
 * market value, so the same holdings are never counted twice.
 */
export interface NetWorth {
  cashEur: number;
  investmentsEur: number;
  /** Σ owed on loan accounts (a positive number). */
  debtEur: number;
  netWorthEur: number;
}
