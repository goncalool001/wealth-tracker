import type { AccountTotals } from '@/services/calc/accountTotals';
import type { PortfolioSummary } from '@/services/calc/portfolio';

export interface NetWorth {
  cashEur: number;
  investmentsEur: number;
  netWorthEur: number;
}

/**
 * Net worth = cash + investments, all in EUR. Transaction-based portfolio value
 * takes precedence over invested-account balances when holdings exist, so the
 * same investments are never counted twice.
 */
export function deriveNetWorth(accounts: AccountTotals, portfolio: PortfolioSummary): NetWorth {
  const cashEur = accounts.totalCashEur;
  const investmentsEur =
    portfolio.totalValueEur > 0 ? portfolio.totalValueEur : accounts.totalInvestedEur;
  return { cashEur, investmentsEur, netWorthEur: cashEur + investmentsEur };
}
