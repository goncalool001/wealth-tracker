import { useMemo } from 'react';
import { useTransactions } from '@/hooks/useTransactions';
import { usePrices, type SymbolRef } from '@/hooks/usePrices';
import { derivePortfolio, type DerivedPortfolio } from '@/services/calc/portfolio';
import type { Transaction } from '@/types/transaction';

export interface UsePortfolio {
  portfolio: DerivedPortfolio;
  transactions: Transaction[];
  isLoading: boolean;
  isError: boolean;
  pricesLoading: boolean;
  refetch: () => void;
}

const EMPTY: DerivedPortfolio = {
  positions: [],
  summary: {
    totalValueEur: 0,
    totalCostEur: 0,
    totalPlEur: 0,
    totalPlPct: 0,
    allocationByType: { stock: 0, etf: 0, crypto: 0, cash: 0 },
  },
};

/** Derives the full portfolio (positions + summary) from transactions and live prices. */
export function usePortfolio(): UsePortfolio {
  const { data, isLoading, isError, refetch } = useTransactions();
  const transactions = useMemo(() => data ?? [], [data]);

  const refs = useMemo<SymbolRef[]>(
    () => transactions.map((t) => ({ symbol: t.symbol, assetType: t.assetType })),
    [transactions],
  );
  const { prices, isLoading: pricesLoading } = usePrices(refs);

  const portfolio = useMemo(
    () => (transactions.length === 0 ? EMPTY : derivePortfolio(transactions, prices)),
    [transactions, prices],
  );

  return {
    portfolio,
    transactions,
    isLoading,
    isError,
    pricesLoading,
    refetch: () => void refetch(),
  };
}
