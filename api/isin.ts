import type { VercelRequest, VercelResponse } from '@vercel/node';
import { lookupIsin } from './_market.js';

/** GET /api/isin?isin=IE00BK5BQT80 → { symbol, name } */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const isin = typeof req.query.isin === 'string' ? req.query.isin.trim().toUpperCase() : '';
  if (!/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin)) {
    res.status(400).json({ error: 'a valid isin is required' });
    return;
  }
  try {
    const match = await lookupIsin(isin);
    if (!match) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(match);
  } catch {
    res.status(502).json({ error: 'upstream error' });
  }
}
