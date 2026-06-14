// Shared market-data helpers for the serverless proxy. Files prefixed with `_`
// are not exposed as routes. These functions hold the upstream API keys (server
// env vars) so keys never reach the browser. Crypto → CoinGecko, stocks → Finnhub.

export interface MarketQuote {
  symbol: string;
  price: number;
  currency: string;
  changePercent: number;
}

export interface MarketAsset extends MarketQuote {
  name: string;
}

const COINGECKO_IDS: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  SOL: 'solana',
  ADA: 'cardano',
  XRP: 'ripple',
  DOGE: 'dogecoin',
  DOT: 'polkadot',
  MATIC: 'matic-network',
};

const titleCase = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

async function fetchCrypto(symbol: string): Promise<MarketAsset | null> {
  const id = COINGECKO_IDS[symbol.toUpperCase()] ?? symbol.toLowerCase();
  const key = process.env.COINGECKO_API_KEY;
  const url =
    `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}` +
    `&vs_currencies=eur&include_24hr_change=true${key ? `&x_cg_demo_api_key=${key}` : ''}`;

  const res = await fetch(url);
  if (!res.ok) return null;
  const json = (await res.json()) as Record<string, { eur?: number; eur_24h_change?: number }>;
  const data = json[id];
  if (!data || typeof data.eur !== 'number') return null;

  return {
    symbol: symbol.toUpperCase(),
    name: titleCase(id),
    price: data.eur,
    currency: 'EUR',
    changePercent: data.eur_24h_change ?? 0,
  };
}

async function fetchStock(symbol: string, withName: boolean): Promise<MarketAsset | null> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return null;

  const quoteRes = await fetch(
    `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${key}`,
  );
  if (!quoteRes.ok) return null;
  const quote = (await quoteRes.json()) as { c?: number; dp?: number };
  if (typeof quote.c !== 'number' || quote.c === 0) return null;

  let name = symbol.toUpperCase();
  let currency = 'USD';
  if (withName) {
    const profileRes = await fetch(
      `https://finnhub.io/api/v1/stock/profile2?symbol=${encodeURIComponent(symbol)}&token=${key}`,
    );
    if (profileRes.ok) {
      const profile = (await profileRes.json()) as { name?: string; currency?: string };
      if (profile.name) name = profile.name;
      if (profile.currency) currency = profile.currency;
    }
  }

  return { symbol: symbol.toUpperCase(), name, price: quote.c, currency, changePercent: quote.dp ?? 0 };
}

/** Resolves a quote (and optionally the name) routing by asset type. */
export async function resolveAsset(
  symbol: string,
  type: string,
  withName: boolean,
): Promise<MarketAsset | null> {
  if (type === 'crypto') return fetchCrypto(symbol);
  return fetchStock(symbol, withName);
}
