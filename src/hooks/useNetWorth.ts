import { useMemo } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { usePortfolio } from '@/hooks/usePortfolio';
import { deriveAccountTotals, type AccountTotals } from '@/services/calc/accountTotals';
import { deriveNetWorth, type NetWorth } from '@/services/calc/netWorth';
import type { PortfolioSummary } from '@/services/calc/portfolio';

export interface UseNetWorth {
  netWorth: NetWorth;
  accountTotals: AccountTotals;
  portfolioSummary: PortfolioSummary;
  isLoading: boolean;
}

/** Derived net worth (cash + investments, EUR) from accounts and portfolio. */
export function useNetWorth(): UseNetWorth {
  const { data: accounts, isLoading: accountsLoading } = useAccounts();
  const { portfolio, isLoading: txLoading } = usePortfolio();

  return useMemo(() => {
    const accountTotals = deriveAccountTotals(accounts ?? []);
    return {
      netWorth: deriveNetWorth(accountTotals, portfolio.summary),
      accountTotals,
      portfolioSummary: portfolio.summary,
      isLoading: accountsLoading || txLoading,
    };
  }, [accounts, portfolio, accountsLoading, txLoading]);
}
