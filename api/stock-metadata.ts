import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchHtml, rateLimit } from './_scrape.js';

/**
 * GET /api/stock-metadata?symbol=AAPL  (or 7203.T for non-US — Yahoo symbols use
 * an exchange suffix). Scrapes the Yahoo Finance profile page for a company's
 * sector / industry / country, returned as single-item weighted arrays. 7-day
 * cache upstream. Never 500 — returns empty + warning on failure.
 *
 * Exchange suffixes (append to the bare ticker when the holding trades off-US):
 *   .DE Xetra · .L LSE · .PA Euronext Paris · .AS Amsterdam · .MI Milan · .SW SIX
 * Pass the already-suffixed symbol; this endpoint uses it verbatim.
 *
 * Scaffold note: Yahoo's markup/embedded JSON shifts often — verify the patterns
 * below when enabling on a deployment.
 */
const firstMatch = (html: string, patterns: RegExp[]): string | null => {
  for (const re of patterns) {
    const m = re.exec(html);
    if (m && m[1]) return m[1].replace(/\s+/g, ' ').trim();
  }
  return null;
};

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim().toUpperCase() : '';
  const base = {
    symbol,
    assetType: 'stock' as const,
    source: 'yahoo' as const,
    fetchedAt: new Date().toISOString(),
  };

  // e.g. AAPL, BRK-B, 7203.T, VOW3.DE — reject anything else before hitting Yahoo.
  if (!/^[A-Z0-9]{1,8}([.-][A-Z0-9]{1,4})?$/.test(symbol)) {
    res
      .status(400)
      .json({ ...base, countries: [], sectors: [], industries: [], warning: 'invalid symbol' });
    return;
  }

  try {
    await rateLimit('yahoo', 500);
    const html = await fetchHtml(`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}/profile/`);

    // Only trust Yahoo's embedded JSON — loose HTML-label fallbacks match unrelated
    // page chrome and return garbage.
    const sector = firstMatch(html, [/"sector(?:Disp)?"\s*:\s*"([^"]+)"/i]);
    const industry = firstMatch(html, [/"industry(?:Disp)?"\s*:\s*"([^"]+)"/i]);
    const country = firstMatch(html, [/"country"\s*:\s*"([^"]+)"/i]);

    const countries = country ? [{ name: country, weight: 100 }] : [];
    const sectors = sector ? [{ name: sector, weight: 100 }] : [];
    const industries = industry ? [{ name: industry, weight: 100 }] : [];

    if (countries.length === 0 && sectors.length === 0 && industries.length === 0) {
      res.status(200).json({ ...base, countries, sectors, industries, warning: 'no profile parsed' });
      return;
    }

    res.setHeader('Cache-Control', 's-maxage=604800, stale-while-revalidate=86400');
    res.status(200).json({ ...base, countries, sectors, industries });
  } catch (error) {
    res
      .status(200)
      .json({ ...base, countries: [], sectors: [], industries: [], warning: String(error) });
  }
}
