import type { AssetType } from '@/constants/finance';
import type { MarketDataService } from '@/services/marketData/MarketDataService';
import type { AssetData, PriceQuote } from '@/types/market';
import type { PriceHistory } from '@/services/calc/history';
import type { IntradayHistory } from '@/services/calc/intraday';

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function query(symbol: string, assetType?: AssetType): string {
  const params = new URLSearchParams({ symbol });
  if (assetType) params.set('type', assetType);
  return params.toString();
}

/** Reads market data from our own /api Vercel functions (which hold the keys). */
export const proxyMarketDataProvider: MarketDataService = {
  getPrice: (symbol, assetType) =>
    fetchJson<PriceQuote>(`/api/price?${query(symbol, assetType)}`),
  getAssetData: (symbol, assetType) =>
    fetchJson<AssetData>(`/api/asset?${query(symbol, assetType)}`),
  lookupIsin: (isin) =>
    fetchJson<{ symbol: string; name: string }>(`/api/isin?isin=${encodeURIComponent(isin)}`),
  getHistory: (symbol, assetType, from) =>
    fetchJson<PriceHistory>(`/api/history?${query(symbol, assetType)}&from=${encodeURIComponent(from)}`),
  getIntraday: (symbol, assetType) =>
    fetchJson<IntradayHistory>(`/api/history?${query(symbol, assetType)}&interval=intraday`),
};
