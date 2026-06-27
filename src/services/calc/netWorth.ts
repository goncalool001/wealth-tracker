/**
 * Net worth = cash + investments, all in EUR. Computed by the derivation layer
 * (`services/derive/deriveFinance`); investments always equal the portfolio
 * market value, so the same holdings are never counted twice.
 */
export interface NetWorth {
  cashEur: number;
  investmentsEur: number;
  netWorthEur: number;
}
