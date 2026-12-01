import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchHtml, parseYahooProfile, rateLimit } from './_scrape.js';

/**
 * GET /api/stock-metadata?symbol=AAPL  (or 7203.T for non-US — Yahoo symbols use
 * an exchange suffix). Reads a company's sector / industry / country from the
 * profile JSON embedded in its Yahoo Finance page, returned as single-item
 * weighted arrays. 7-day cache upstream. Never 500 — returns empty + warning on
 * failure.
 *
 * Exchange suffixes (append to the bare ticker when the holding trades off-US):
 *   .DE Xetra · .L LSE · .PA Euronext Paris · .AS Amsterdam · .MI Milan · .SW SIX
 * Pass the already-suffixed symbol; this endpoint uses it verbatim.
 */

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

    const profile = parseYahooProfile(html);
    const countries = profile?.country ? [{ name: profile.country, weight: 100 }] : [];
    const sectors = profile?.sector ? [{ name: profile.sector, weight: 100 }] : [];
    const industries = profile?.industry ? [{ name: profile.industry, weight: 100 }] : [];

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
