// Shared helpers for the metadata scrapers (JustETF, Yahoo Finance). No API key.
// These run only on Vercel (or `vercel dev`), never in the browser. Endpoints
// must never 500: on any failure they return empty arrays + a `warning`, and the
// client falls back to manual overrides.

export interface WeightedItem {
  name: string;
  weight: number;
}

const BROWSER_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Accept: 'text/html,application/xhtml+xml',
};

// Best-effort in-instance rate limit (serverless instances are short-lived, and
// Firestore caching means cold fetches are rare). Keyed per endpoint.
const lastCallAt: Record<string, number> = {};

export async function rateLimit(key: string, minMs: number): Promise<void> {
  const now = Date.now();
  const wait = (lastCallAt[key] ?? 0) + minMs - now;
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  lastCallAt[key] = Date.now();
}

export async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: BROWSER_HEADERS });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

/** Heaviest first, with a catch-all "Other" row kept last. */
export const sortByWeight = (items: WeightedItem[]): WeightedItem[] =>
  [...items].sort((a, b) => {
    const aOther = a.name.toLowerCase() === 'other';
    const bOther = b.name.toLowerCase() === 'other';
    if (aOther !== bOther) return aOther ? 1 : -1;
    return b.weight - a.weight;
  });

// Pages are UTF-8, so accented letters arrive as-is; only numeric entities and
// the common escapes HTML serialisers emit need decoding.
const ENTITIES: Record<string, string> ={ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/**
 * Rows of a JustETF holdings table (`countries` or `sectors`), read via the page's
 * stable `data-testid` hooks rather than headings or layout. Each row pairs its own
 * name and percentage, so a value can never drift onto the wrong label. JustETF
 * lists the top entries plus an "Other" row that sums the table to 100%.
 */
export function parseJustEtfTable(html: string, dimension: 'countries' | 'sectors'): WeightedItem[] {
  const rowRe = new RegExp(
    String.raw`<tr[^>]*data-testid="etf-holdings_${dimension}_row"[^>]*>([\s\S]*?)</tr>`,
    'g',
  );
  const items: WeightedItem[] = [];
  for (const [, row] of html.matchAll(rowRe)) {
    const name = /_value_name"[^>]*>([^<]+)</.exec(row)?.[1];
    const pct = /_value_percentage"[^>]*>\s*([\d.,]+)\s*%/.exec(row)?.[1];
    if (!name || !pct) continue;
    const weight = parseFloat(pct.replace(',', '.'));
    const label = decodeEntities(name).replace(/\s+/g, ' ').trim();
    if (label && Number.isFinite(weight)) items.push({ name: label, weight });
  }
  return items;
}

export interface CompanyProfile {
  country?: string;
  sector?: string;
  industry?: string;
}

const nonEmpty = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;

/**
 * The company profile Yahoo embeds in its quote/profile page: a SvelteKit fetch
 * cache `<script type="application/json" data-sveltekit-fetched data-url="…quoteSummary…">`
 * whose JSON has the quoteSummary response as a JSON *string* in `body`. Parsing
 * both layers (instead of regexing escaped quotes) handles any escaping in values.
 */
export function parseYahooProfile(html: string): CompanyProfile | null {
  for (const [, attrs, text] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!attrs.includes('data-sveltekit-fetched')) continue;
    const url = /data-url="([^"]*)"/.exec(attrs)?.[1] ?? '';
    if (!url.includes('quoteSummary') || !url.includes('assetProfile')) continue;
    try {
      const outer = JSON.parse(text) as { body?: unknown };
      if (typeof outer.body !== 'string') continue;
      const inner = JSON.parse(outer.body) as {
        quoteSummary?: { result?: { assetProfile?: Record<string, unknown> }[] };
      };
      const profile = inner.quoteSummary?.result?.[0]?.assetProfile;
      if (!profile) continue;
      return {
        country: nonEmpty(profile.country),
        sector: nonEmpty(profile.sectorDisp) ?? nonEmpty(profile.sector),
        industry: nonEmpty(profile.industryDisp) ?? nonEmpty(profile.industry),
      };
    } catch {
      // Malformed block — keep looking.
    }
  }
  return null;
}
