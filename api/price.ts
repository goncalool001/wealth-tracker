import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAsset } from './_market.js';

/** GET /api/price?symbol=AAPL&type=stock → { symbol, price, currency, changePercent } */
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  const symbol = typeof req.query.symbol === 'string' ? req.query.symbol : '';
  const type = typeof req.query.type === 'string' ? req.query.type : '';

  if (!symbol) {
    res.status(400).json({ error: 'symbol is required' });
    return;
  }

  try {
    const asset = await resolveAsset(symbol, type, false);
    if (!asset) {
      res.status(404).json({ error: 'not found' });
      return;
    }
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    const { name: _name, ...quote } = asset;
    res.status(200).json(quote);
  } catch {
    res.status(502).json({ error: 'upstream error' });
  }
}
