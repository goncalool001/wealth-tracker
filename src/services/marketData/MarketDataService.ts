import type { AssetType } from '@/constants/finance';
import type { AssetData, PriceQuote } from '@/types/market';

/**
 * The only abstraction the app uses to read market data. Implementations live
 * behind it (mock / proxy); nothing else in the app may call an external market
 * API directly. The optional asset type lets the proxy route to the right
 * upstream (crypto → CoinGecko, stocks/ETFs → Finnhub); the mock ignores it.
 */
export interface MarketDataService {
  /** Current price for a symbol, or null if unknown. */
  getPrice(symbol: string, assetType?: AssetType): Promise<PriceQuote | null>;
  /** Full asset metadata for a symbol, or null if unknown. */
  getAssetData(symbol: string, assetType?: AssetType): Promise<AssetData | null>;
  /** The ticker for an ISIN, when the provider can look one up. */
  lookupIsin?(isin: string): Promise<{ symbol: string; name: string } | null>;
}
