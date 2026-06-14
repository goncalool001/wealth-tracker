import type { MarketDataService } from '@/services/marketData/MarketDataService';
import { mockMarketDataProvider } from '@/services/marketData/mockProvider';
import { proxyMarketDataProvider } from '@/services/marketData/proxyProvider';

const useProxy = import.meta.env.VITE_USE_MARKET_PROXY === 'true';

/**
 * The active market-data provider: the /api proxy when explicitly enabled,
 * otherwise the deterministic mock (so the app works with zero keys).
 */
export const marketDataService: MarketDataService = useProxy
  ? proxyMarketDataProvider
  : mockMarketDataProvider;

export type { MarketDataService };
