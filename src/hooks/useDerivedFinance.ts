import { useMemo } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { useTransactions } from '@/hooks/useTransactions';
import { useGoals } from '@/hooks/useGoals';
import { useMonthly } from '@/hooks/useMonthly';
import { useHoldingAccountMap } from '@/hooks/useHoldingAccountMap';
import { usePrices, type SymbolRef } from '@/hooks/usePrices';
import { deriveFinance, type DerivedFinance } from '@/services/derive';

export interface UseDerivedFinance {
  finance: DerivedFinance;
  isLoading: boolean;
  pricesLoading: boolean;
  isError: boolean;
}

/**
 * Single hook exposing the derived-finance bundle to the UI. Wires the raw
 * collection hooks + live prices into the pure `deriveFinance` orchestrator,
 * memoised so the whole app reads from one reactive computation rather than
 * recomputing the same figures in each page.
 */
export function useDerivedFinance(): UseDerivedFinance {
  const accounts = useAccounts();
  const transactions = useTransactions();
  const goals = useGoals();
  const monthly = useMonthly();
  const holdingMap = useHoldingAccountMap();

  const txns = useMemo(() => transactions.data ?? [], [transactions.data]);
  const refs = useMemo<SymbolRef[]>(
    () => txns.map((t) => ({ symbol: t.symbol, assetType: t.assetType })),
    [txns],
  );
  const { prices, isLoading: pricesLoading } = usePrices(refs);

  const finance = useMemo(
    () =>
      deriveFinance({
        accounts: accounts.data ?? [],
        transactions: txns,
        prices,
        goals: goals.data ?? [],
        monthly: monthly.data ?? [],
        holdingAccountMap: holdingMap.map,
      }),
    [accounts.data, txns, prices, goals.data, monthly.data, holdingMap.map],
  );

  return {
    finance,
    isLoading:
      accounts.isLoading ||
      transactions.isLoading ||
      goals.isLoading ||
      monthly.isLoading ||
      holdingMap.isLoading,
    pricesLoading,
    isError: accounts.isError || transactions.isError || goals.isError || monthly.isError,
  };
}
