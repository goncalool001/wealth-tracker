import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { marketDataService } from '@/services/marketData';
import { queryKeys } from '@/constants/queryKeys';
import type { AssetType } from '@/constants/finance';
import type { PriceQuote } from '@/types/market';

export interface SymbolRef {
  symbol: string;
  assetType: AssetType;
}

const ONE_HOUR = 3_600_000;

export interface UsePricesResult {
  prices: Map<string, PriceQuote>;
  isLoading: boolean;
}

/**
 * Fetches current prices for the given symbols, cached per symbol and refreshed
 * on load + hourly while the app stays open. Cash symbols are ignored.
 */
export function usePrices(refs: SymbolRef[]): UsePricesResult {
  const unique = useMemo(() => {
    const map = new Map<string, SymbolRef>();
    for (const ref of refs) {
      if (ref.assetType === 'cash') continue;
      map.set(ref.symbol.toUpperCase(), { ...ref, symbol: ref.symbol.toUpperCase() });
    }
    return [...map.values()];
  }, [refs]);

  const results = useQueries({
    queries: unique.map((ref) => ({
      queryKey: queryKeys.price(ref.symbol),
      queryFn: () => marketDataService.getPrice(ref.symbol, ref.assetType),
      staleTime: ONE_HOUR,
      refetchInterval: ONE_HOUR,
      gcTime: 2 * ONE_HOUR,
    })),
  });

  return useMemo(() => {
    const prices = new Map<string, PriceQuote>();
    results.forEach((result, index) => {
      if (result.data) prices.set(unique[index].symbol, result.data);
    });
    return { prices, isLoading: results.some((r) => r.isLoading) };
  }, [results, unique]);
}
