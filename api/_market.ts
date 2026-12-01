// Shared market-data helpers for the serverless proxy. Files prefixed with `_`
// are not exposed as routes. These functions hold the upstream API keys (server
// env vars) so keys never reach the browser. Crypto → CoinGecko; stocks/ETFs →
// Finnhub, falling back to Yahoo's keyless chart endpoint for anything Finnhub
// can't price (its free tier is US-only, so e.g. VWCE.DE or ASML.AS).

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
  // Without the profile call, assume USD: the free tier only quotes US listings.
  let currency = 'USD';
  if (withName) {
    const profileRes = await fetch(
      `https://finnhub.io/api/v1/stock/profile2?symbol=${encodeURIComponent(symbol)}&token=${key}`,
    );
    if (profileRes.ok) {
      const profile = (await profileRes.json()) as {
        name?: string;
        currency?: string;
      };
      if (profile.name) name = profile.name;
      if (profile.currency) currency = profile.currency;
    }
  }

  return { symbol: symbol.toUpperCase(), name, price: quote.c, currency, changePercent: quote.dp ?? 0 };
}

interface YahooChartMeta {
  regularMarketPrice?: unknown;
  chartPreviousClose?: unknown;
  previousClose?: unknown;
  currency?: unknown;
  longName?: unknown;
  shortName?: unknown;
}

/** A quote from Yahoo's v8 chart response, or null when it has no usable price. */
export function quoteFromYahooChart(json: unknown, symbol: string): MarketAsset | null {
  const meta = (json as { chart?: { result?: { meta?: YahooChartMeta }[] | null } } | null)?.chart
    ?.result?.[0]?.meta;
  const price = meta?.regularMarketPrice;
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) return null;

  const prev = [meta?.chartPreviousClose, meta?.previousClose].find(
    (v): v is number => typeof v === 'number' && v > 0,
  );
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  return {
    symbol: symbol.toUpperCase(),
    name: str(meta?.longName) ?? str(meta?.shortName) ?? symbol.toUpperCase(),
    price,
    currency: str(meta?.currency)?.toUpperCase() ?? 'USD',
    changePercent: prev ? ((price - prev) / prev) * 100 : 0,
  };
}

async function fetchYahoo(symbol: string): Promise<MarketAsset | null> {
  const res = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      },
    },
  );
  if (!res.ok) return null;
  return quoteFromYahooChart(await res.json(), symbol);
}

/** Resolves a quote (and optionally the name) routing by asset type. */
export async function resolveAsset(
  symbol: string,
  type: string,
  withName: boolean,
): Promise<MarketAsset | null> {
  if (type === 'crypto') return fetchCrypto(symbol);
  const primary = await fetchStock(symbol, withName).catch(() => null);
  return primary ?? fetchYahoo(symbol);
}

export interface IsinMatch {
  symbol: string;
  name: string;
}

// Listings preferred for a euro investor, in order; anything else comes after.
const PREFERRED_SUFFIXES = ['.DE', '.AS', '.PA', '.MI', '.L', ''];

/** Picks the best listing from a Yahoo search response for an ISIN. */
export function pickIsinMatch(json: unknown): IsinMatch | null {
  const quotes = (json as { quotes?: unknown[] } | null)?.quotes;
  if (!Array.isArray(quotes)) return null;
  const candidates = quotes
    .map(
      (q) =>
        q as {
          symbol?: unknown;
          longname?: unknown;
          shortname?: unknown;
          quoteType?: unknown;
        },
    )
    // Yahoo also lists placeholder rows named after the ISIN itself ("IE00….SG").
    .filter(
      (q) =>
        typeof q.symbol === 'string' &&
        q.symbol &&
        q.quoteType !== 'OPTION' &&
        !/^[A-Z]{2}[A-Z0-9]{9}\d/.test(q.symbol),
    )
    .map((q) => {
      const symbol = String(q.symbol).toUpperCase();
      const dot = symbol.lastIndexOf('.');
      const suffix = dot > 0 ? symbol.slice(dot) : '';
      const rank = PREFERRED_SUFFIXES.indexOf(suffix);
      const name = [q.longname, q.shortname].find((n) => typeof n === 'string' && n.trim());
      return {
        symbol,
        name: typeof name === 'string' ? name.trim() : symbol,
        rank: rank === -1 ? 99 : rank,
      };
    });
  if (candidates.length === 0) return null;
  // Stable: Yahoo's own relevance order breaks ties.
  const best = candidates.reduce((a, b) => (b.rank < a.rank ? b : a));
  return { symbol: best.symbol, name: best.name };
}

/** Finds the ticker for an ISIN via Yahoo's search. */
export async function lookupIsin(isin: string): Promise<IsinMatch | null> {
  const res = await fetch(
    `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(isin)}&quotesCount=10&newsCount=0`,
    {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      },
    },
  );
  if (!res.ok) return null;
  return pickIsinMatch(await res.json());
}
