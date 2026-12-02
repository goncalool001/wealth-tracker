import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchHistory, fetchIntraday } from './_market.js';

/**
 * GET /api/history?symbol=VWCE.DE&type=etf&from=2025-05-01 → { symbol, currency, points: [[date, close]…] }
 * GET /api/history?symbol=VWCE.DE&type=etf&interval=intraday → { symbol, currency, previousClose, points: [[ms, price]…] }
 */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const symbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim() : '';
  const type = typeof req.query.type === 'string' ? req.query.type : '';
  const from = typeof req.query.from === 'string' ? req.query.from : '';
  if (symbol && req.query.interval === 'intraday') {
    try {
      const intraday = await fetchIntraday(symbol, type);
      if (!intraday) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      // Five-minute bars: a short shared cache keeps the line current.
      res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
      res.status(200).json(intraday);
    } catch {
      res.status(502).json({ error: 'upstream error' });
    }
    return;
  }
  if (!symbol || !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
    res.status(400).json({ error: 'symbol and from (YYYY-MM-DD) are required' });
    return;
  }
  try {
    const history = await fetchHistory(symbol, type, from);
    if (!history) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    // Past closes don't change; refresh a few times a day for the latest one.
    res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json(history);
  } catch {
    res.status(502).json({ error: 'upstream error' });
  }
}
