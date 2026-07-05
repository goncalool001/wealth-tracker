// Shared helpers for the metadata scrapers (JustETF, Yahoo Finance). No API key.
// These run only on Vercel (or `vercel dev`), never in the browser. Parsing is
// best-effort regex over the page HTML — tune the patterns if a site's markup
// changes. Endpoints must never 500: on any failure they return empty arrays +
// a `warning`, and the client falls back to manual overrides.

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

export const sortDesc = (items: WeightedItem[]): WeightedItem[] =>
  [...items].sort((a, b) => b.weight - a.weight);

/** A window of HTML starting at the first case-insensitive occurrence of `heading`. */
export function sliceSection(html: string, heading: string, windowSize = 8000): string {
  const idx = html.toLowerCase().indexOf(heading.toLowerCase());
  return idx < 0 ? '' : html.slice(idx, idx + windowSize);
}

/**
 * Extracts `(label, percentage)` pairs from table rows within an HTML segment.
 * Keeps the label and percentage close together (same/adjacent cell) to avoid
 * pairing a label with a percentage from an unrelated row.
 */
export function parseWeightedRows(segment: string): WeightedItem[] {
  const items: WeightedItem[] = [];
  const seen = new Set<string>();
  const re = /<td[^>]*>\s*([A-Za-z][^<]{1,40}?)\s*<\/td>[\s\S]{0,80}?([\d]+(?:[.,]\d+)?)\s*%/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(segment)) !== null) {
    const name = match[1].replace(/\s+/g, ' ').trim();
    const weight = parseFloat(match[2].replace(',', '.'));
    if (!name || Number.isNaN(weight) || seen.has(name)) continue;
    seen.add(name);
    items.push({ name, weight });
  }
  return items;
}
