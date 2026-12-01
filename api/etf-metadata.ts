import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchHtml, parseJustEtfTable, rateLimit, sortByWeight } from './_scrape.js';

/**
 * GET /api/etf-metadata?isin=IE00B3RBWM25
 * Reads a UCITS ETF's country + sector breakdown from its JustETF profile page:
 * the top entries plus an "Other" row (the full list sits behind a session-bound
 * "load more"). ISIN-based (JustETF has no ticker lookup). 30-day cache upstream
 * (composition changes slowly). Never 500 — returns empty + warning on failure so
 * the client can prompt for a manual override.
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const isin = typeof req.query.isin === 'string' ? req.query.isin.trim().toUpperCase() : '';
  const base = {
    symbol: isin,
    assetType: 'etf' as const,
    industries: [] as never[],
    source: 'justetf' as const,
    fetchedAt: new Date().toISOString(),
  };

  if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin)) {
    res.status(400).json({ ...base, countries: [], sectors: [], warning: 'invalid ISIN' });
    return;
  }

  try {
    await rateLimit('justetf', 1000);
    const html = await fetchHtml(
      `https://www.justetf.com/en/etf-profile.html?isin=${encodeURIComponent(isin)}#holdings`,
    );
    const countries = sortByWeight(parseJustEtfTable(html, 'countries'));
    const sectors = sortByWeight(parseJustEtfTable(html, 'sectors'));

    if (countries.length === 0 && sectors.length === 0) {
      res
        .status(200)
        .json({ ...base, countries: [], sectors: [], warning: 'no breakdown parsed' });
      return;
    }

    res.setHeader('Cache-Control', 's-maxage=2592000, stale-while-revalidate=86400');
    res.status(200).json({ ...base, countries, sectors });
  } catch (error) {
    res.status(200).json({ ...base, countries: [], sectors: [], warning: String(error) });
  }
}
