import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchHtml, parseWeightedRows, rateLimit, sliceSection, sortDesc } from './_scrape.js';

/**
 * GET /api/etf-metadata?isin=IE00B3RBWM25
 * Scrapes the JustETF profile page for a UCITS ETF's full country + sector
 * breakdown by weight. ISIN-based (JustETF has no ticker lookup). 30-day cache
 * upstream (composition changes slowly). Never 500 — returns empty + warning on
 * failure so the client can prompt for a manual override.
 *
 * Scaffold note: the row regex in _scrape.ts is best-effort; verify against the
 * live JustETF markup when you enable this on a deployment.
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
    const countries = sortDesc(parseWeightedRows(sliceSection(html, 'Countries')));
    const sectors = sortDesc(parseWeightedRows(sliceSection(html, 'Sectors')));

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
