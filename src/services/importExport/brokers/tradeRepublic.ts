import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/constants/finance';
import { csvRecords } from './csv';
import { isIsin, knownSymbolForIsin } from './symbols';
import type { BrokerParseResult, BrokerTrade } from './types';

const TR_COLUMNS = ['datetime', 'date', 'category', 'type', 'symbol', 'shares', 'price', 'amount'];

/** True when the CSV header is Trade Republic's transaction export. */
export function isTradeRepublicCsv(text: string): boolean {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? '';
  const header = firstLine.split(',').map((h) => h.replace(/"/g, '').trim());
  return TR_COLUMNS.every((c) => header.includes(c));
}

const assetTypeFor = (assetClass: string): BrokerTrade['assetType'] => {
  const c = assetClass.toUpperCase();
  if (c === 'CRYPTO') return 'crypto';
  if (c === 'STOCK' || c === 'SHARE' || c === 'EQUITY') return 'stock';
  // FUND covers ETFs at Trade Republic; ETC/ETN/BOND price like funds.
  return c ? 'etf' : 'stock';
};

const humanType = (category: string, type: string): string =>
  (type || category || 'other')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/^\w/, (ch) => ch.toUpperCase());

/**
 * Reads Trade Republic's transaction CSV. Only TRADING rows (BUY/SELL) become
 * trades; card payments, transfers, interest and saveback credits are cash
 * movements and are counted as skipped. Saveback is invested by a later BUY
 * row of the same amount, so it is not lost.
 */
export function parseTradeRepublicCsv(text: string): BrokerParseResult {
  if (!isTradeRepublicCsv(text)) throw new Error('not-trade-republic');
  const trades: BrokerTrade[] = [];
  const skipped: Record<string, number> = {};

  csvRecords(text).forEach((r, i) => {
    const category = (r.category ?? '').toUpperCase();
    const type = (r.type ?? '').toUpperCase();
    const side = type === 'BUY' ? 'buy' : type === 'SELL' ? 'sell' : null;
    const quantity = Math.abs(Number(r.shares));
    const amount = Math.abs(Number(r.amount));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.date ?? '')
      ? r.date
      : (r.datetime ?? '').slice(0, 10);
    const key = (r.symbol ?? '').toUpperCase();

    if (
      category !== 'TRADING' ||
      !side ||
      !(quantity > 0) ||
      !key ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      const label = humanType(category, type);
      skipped[label] = (skipped[label] ?? 0) + 1;
      return;
    }

    const listed = Number(r.price);
    const price = listed > 0 ? listed : amount / quantity;
    const currency = (SUPPORTED_CURRENCIES as readonly string[]).includes(r.currency ?? '')
      ? (r.currency as CurrencyCode)
      : 'EUR';
    const fee = Math.abs(Number(r.fee));
    const isin = isIsin(key) ? key : undefined;

    trades.push({
      externalId: `tr:${r.transaction_id || `${key}-${r.datetime}-${i}`}`,
      date,
      instrumentKey: key,
      symbol: (isin ? knownSymbolForIsin(isin) : key) ?? '',
      name: r.name || key,
      ...(isin && !isin.startsWith('XF') ? { isin } : {}),
      assetType: assetTypeFor(r.asset_class ?? ''),
      side,
      quantity,
      price,
      currency,
      ...(fee > 0 ? { fees: fee } : {}),
    });
  });

  return { broker: 'trade_republic', trades, skipped };
}
