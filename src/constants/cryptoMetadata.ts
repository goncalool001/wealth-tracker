import type { AssetMetadata } from '@/types/assetMetadata';

/** Crypto has no meaningful country/sector — everything maps to "Cryptocurrency". */
const CRYPTO_SYMBOLS = new Set([
  'BTC',
  'ETH',
  'SOL',
  'BNB',
  'USDC',
  'USDT',
  'XRP',
  'ADA',
  'DOGE',
  'DOT',
  'MATIC',
  'AVAX',
  'LTC',
  'LINK',
  'WBTC',
  'DAI',
]);

export function isHardcodedCrypto(symbol: string): boolean {
  return CRYPTO_SYMBOLS.has(symbol.toUpperCase());
}

/** Hardcoded metadata for a known crypto symbol (no scraping needed). */
export function hardcodedCryptoMetadata(symbol: string): AssetMetadata {
  return {
    symbol: symbol.toUpperCase(),
    assetType: 'crypto',
    countries: [{ name: '—', weight: 100 }],
    sectors: [{ name: 'Cryptocurrency', weight: 100 }],
    industries: [{ name: 'Cryptocurrency', weight: 100 }],
    fetchedAt: new Date(0).toISOString(),
    source: 'hardcoded',
  };
}
