import type { MarketDataService } from '@/services/marketData/MarketDataService';
import type { AssetData } from '@/types/market';

interface KnownAsset {
  name: string;
  base: number;
  currency: string;
}

/** Realistic anchors for common symbols; everything else is derived from a hash. */
const KNOWN: Record<string, KnownAsset> = {
  AAPL: { name: 'Apple Inc.', base: 212, currency: 'USD' },
  MSFT: { name: 'Microsoft Corp.', base: 440, currency: 'USD' },
  GOOGL: { name: 'Alphabet Inc.', base: 178, currency: 'USD' },
  AMZN: { name: 'Amazon.com Inc.', base: 185, currency: 'USD' },
  NVDA: { name: 'NVIDIA Corp.', base: 125, currency: 'USD' },
  TSLA: { name: 'Tesla Inc.', base: 250, currency: 'USD' },
  META: { name: 'Meta Platforms Inc.', base: 505, currency: 'USD' },
  VWCE: { name: 'Vanguard FTSE All-World', base: 122, currency: 'EUR' },
  VUSA: { name: 'Vanguard S&P 500', base: 95, currency: 'EUR' },
  IWDA: { name: 'iShares Core MSCI World', base: 98, currency: 'EUR' },
  BTC: { name: 'Bitcoin', base: 61000, currency: 'EUR' },
  ETH: { name: 'Ethereum', base: 3100, currency: 'EUR' },
  SOL: { name: 'Solana', base: 145, currency: 'EUR' },
};

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

/** Stable within the hour, wiggling ±~3% so prices feel live but are deterministic. */
function drift(symbol: string): { factor: number; changePercent: number } {
  const hourSeed = Math.floor(Date.now() / 3_600_000);
  const phase = (hash(symbol) % 360) * (Math.PI / 180);
  const wave = Math.sin(hourSeed / 6 + phase);
  return { factor: 1 + wave * 0.03, changePercent: Math.round(wave * 30) / 10 };
}

function quoteFor(symbol: string): AssetData {
  const upper = symbol.toUpperCase();
  const known = KNOWN[upper];
  const base = known?.base ?? 20 + (hash(upper) % 480);
  const { factor, changePercent } = drift(upper);
  return {
    symbol: upper,
    name: known?.name ?? upper,
    price: Math.round(base * factor * 100) / 100,
    currency: known?.currency ?? 'USD',
    changePercent,
  };
}

/** Deterministic fake market data. The app is fully usable with this provider. */
export const mockMarketDataProvider: MarketDataService = {
  async getPrice(symbol) {
    const { name: _name, ...quote } = quoteFor(symbol);
    return quote;
  },
  async getAssetData(symbol) {
    return quoteFor(symbol);
  },
};
