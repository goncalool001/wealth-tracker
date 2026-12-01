import { SUPPORTED_CURRENCIES, type CurrencyCode } from '@/constants/finance';
import { knownIsinForSymbol, xtbTickerToSymbol } from './symbols';
import type { BrokerParseResult, BrokerTrade, ReportedHolding } from './types';

type Cell = string | number | boolean | null | undefined;
export type SheetRows = Cell[][];

const text = (c: Cell): string => (c === null || c === undefined ? '' : String(c).trim());

/** Finds the header row that contains every wanted column; returns its index and a name→column map. */
function findHeader(
  rows: SheetRows,
  wanted: readonly string[],
): { index: number; col: Record<string, number> } | null {
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const cells = (rows[i] ?? []).map(text);
    if (wanted.every((w) => cells.includes(w))) {
      return { index: i, col: Object.fromEntries(cells.map((c, j) => [c, j])) };
    }
  }
  return null;
}

/** An Excel serial (UTC, as XTB writes it) or a date string → YYYY-MM-DD. */
export function xtbDate(c: Cell): string | null {
  if (typeof c === 'number' && Number.isFinite(c) && c > 20000) {
    return new Date(Math.round((c - 25569) * 86_400_000)).toISOString().slice(0, 10);
  }
  const s = text(c);
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const eu = /^(\d{2})[./](\d{2})[./](\d{4})/.exec(s);
  if (eu) return `${eu[3]}-${eu[2]}-${eu[1]}`;
  return null;
}

const num = (c: Cell): number => {
  if (typeof c === 'number') return c;
  const n = Number(text(c).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

/**
 * "OPEN BUY VWCE.DE 0.2534/1.2534 @ 165.84" → buy 0.2534 at 165.84.
 * "CLOSE BUY 0.0448/0.2232 @ 105.5450" → sell 0.0448 (closing a long).
 * The ticker is sometimes missing; the part after "/" is the whole order.
 */
export function parseXtbComment(
  comment: string,
): { side: 'buy' | 'sell'; quantity: number; price: number } | null {
  const m =
    /\b(OPEN|CLOSE)\s+(BUY|SELL)\b(?:\s+[A-Z0-9._-]+(?=\s+[\d.]))?\s+([\d.]+)(?:\/[\d.]+)?\s*@\s*([\d.]+)/i.exec(
      comment,
    );
  if (!m) return null;
  const quantity = Number(m[3]);
  const price = Number(m[4]);
  if (!(quantity > 0) || !(price > 0)) return null;
  const opening = m[1].toUpperCase() === 'OPEN';
  const long = m[2].toUpperCase() === 'BUY';
  // Opening a long or closing a short adds units; the reverse removes them.
  return { side: opening === long ? 'buy' : 'sell', quantity, price };
}

const assetTypeFor = (category: string): BrokerTrade['assetType'] => {
  if (/etf/i.test(category)) return 'etf';
  if (/crypto|crt/i.test(category)) return 'crypto';
  return 'stock';
};

const asCurrency = (value: string): CurrencyCode | null =>
  (SUPPORTED_CURRENCIES as readonly string[]).includes(value) ? (value as CurrencyCode) : null;

/** XTB names exports "EUR_12345678_2006-01-01_2026-12-01.xlsx": the account currency comes first. */
export function xtbCurrencyFromFilename(filename: string): CurrencyCode | null {
  const m = /^([A-Z]{3})_\d+/.exec(filename.split(/[\\/]/).pop() ?? '');
  return m ? asCurrency(m[1]) : null;
}

function readOpenPositions(rows: SheetRows | undefined): {
  holdings: ReportedHolding[];
  value?: number;
  currency?: CurrencyCode;
} {
  if (!rows) return { holdings: [] };
  let value: number | undefined;
  let currency: CurrencyCode | undefined;
  const summary = findHeader(rows, ['Product', 'Metric', 'Amount', 'Currency']);
  if (summary) {
    for (let i = summary.index + 1; i < rows.length; i++) {
      const r = rows[i] ?? [];
      if (text(r[summary.col.Metric]) === 'Open position value') {
        value = (value ?? 0) + (num(r[summary.col.Amount]) || 0);
        currency ??= asCurrency(text(r[summary.col.Currency])) ?? undefined;
      }
    }
  }

  const header = findHeader(rows, ['Ticker', 'Type', 'Volume']);
  const byKey = new Map<string, number>();
  if (header) {
    for (let i = header.index + 1; i < rows.length; i++) {
      const r = rows[i] ?? [];
      const ticker = text(r[header.col.Ticker]).toUpperCase();
      const type = text(r[header.col.Type]).toUpperCase();
      const volume = num(r[header.col.Volume]);
      // Only the per-lot rows (BUY); the instrument summary rows above them repeat the totals.
      if (!ticker || type !== 'BUY' || !Number.isFinite(volume)) continue;
      byKey.set(ticker, (byKey.get(ticker) ?? 0) + volume);
    }
  }
  return {
    holdings: [...byKey].map(([instrumentKey, quantity]) => ({
      instrumentKey,
      quantity: Math.round(quantity * 1e6) / 1e6,
    })),
    value,
    currency,
  };
}

/**
 * Reads an XTB account statement (the .xlsx from "Account history"): trades
 * come from "Cash Operations", and "Open Positions" gives the quantities XTB
 * reports as held, to check the import against.
 */
export function parseXtbWorkbook(
  sheets: Record<string, SheetRows>,
  filename = '',
): BrokerParseResult {
  const cashName = Object.keys(sheets).find((n) => /cash operations/i.test(n));
  const cash = cashName ? sheets[cashName] : undefined;
  const header = cash ? findHeader(cash, ['Type', 'Ticker', 'Time', 'Amount', 'Comment']) : null;
  if (!cash || !header) throw new Error('not-xtb');

  const openName = Object.keys(sheets).find((n) => /open positions/i.test(n));
  const open = readOpenPositions(openName ? sheets[openName] : undefined);
  const currency = xtbCurrencyFromFilename(filename) ?? open.currency ?? 'EUR';
  const accountNumber = text(cash[0]?.[1]) || undefined;

  const { col } = header;
  const trades: BrokerTrade[] = [];
  const skipped: Record<string, number> = {};

  for (let i = header.index + 1; i < cash.length; i++) {
    const r = cash[i] ?? [];
    const type = text(r[col.Type]);
    if (!type || /^total$/i.test(type)) continue;
    const ticker = text(r[col.Ticker]).toUpperCase();
    const parsed = ticker ? parseXtbComment(text(r[col.Comment])) : null;
    const date = xtbDate(r[col.Time]);
    const amount = Math.abs(num(r[col.Amount]));
    if (!parsed || !date || !Number.isFinite(amount)) {
      skipped[type] = (skipped[type] ?? 0) + 1;
      continue;
    }

    // The comment's price is in the instrument's currency. When qty × price
    // matches the cash amount, that currency is the account's; otherwise XTB
    // converted it, so use the effective price in the account currency.
    const gross = parsed.quantity * parsed.price;
    const sameCurrency = Math.abs(gross - amount) <= Math.max(0.02, amount * 0.01);
    const price = sameCurrency || amount === 0 ? parsed.price : amount / parsed.quantity;

    const symbol = xtbTickerToSymbol(ticker);
    const isin = knownIsinForSymbol(symbol);
    const id = text(r[col.ID]);
    trades.push({
      externalId: `xtb:${id || `${ticker}-${date}-${i}`}`,
      date,
      instrumentKey: ticker,
      symbol,
      name: text(r[col.Instrument]) || ticker,
      ...(isin ? { isin } : {}),
      assetType: assetTypeFor(text(r[col.Category])),
      side: parsed.side,
      quantity: parsed.quantity,
      price,
      currency,
    });
  }

  return {
    broker: 'xtb',
    accountNumber,
    trades,
    skipped,
    reportedHoldings: open.holdings,
    reportedValue: open.value,
  };
}
