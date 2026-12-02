import type { CreateInput } from '@/types/common';
import type { Transaction } from '@/types/transaction';
import { parseTradeRepublicCsv, isTradeRepublicCsv } from './tradeRepublic';
import { parseXtbWorkbook, type SheetRows } from './xtb';
import type { BrokerParseResult, BrokerTrade } from './types';

export type { BrokerId, BrokerParseResult, BrokerTrade } from './types';

/** Reads an XTB .xlsx or a Trade Republic .csv; throws 'unknown-format' for anything else. */
export async function readBrokerFile(file: File): Promise<BrokerParseResult> {
  if (/\.csv$/i.test(file.name) || file.type === 'text/csv') {
    const text = await file.text();
    if (isTradeRepublicCsv(text)) return parseTradeRepublicCsv(text);
    throw new Error('unknown-format');
  }
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const sheets: Record<string, SheetRows> = {};
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (sheet)
      sheets[name] = XLSX.utils.sheet_to_json<SheetRows[number]>(sheet, {
        header: 1,
        raw: true,
        defval: '',
      });
  }
  try {
    return parseXtbWorkbook(sheets, file.name);
  } catch {
    throw new Error('unknown-format');
  }
}

/** One instrument in the file, with the symbol/ISIN the user can still adjust. */
export interface InstrumentRow {
  instrumentKey: string;
  name: string;
  assetType: BrokerTrade['assetType'];
  symbol: string;
  isin?: string;
  trades: number;
  /** Net quantity from this file's buys minus sells. */
  quantity: number;
  /** What the broker reports as still held, when it says. */
  reportedQuantity?: number;
}

const round = (n: number, dp = 6) => Math.round(n * 10 ** dp) / 10 ** dp;

/**
 * Groups trades by instrument. A symbol or ISIN already used in the user's
 * transactions wins over the built-in suggestion, so both brokers land on the
 * same holding.
 */
export function summariseInstruments(
  result: BrokerParseResult,
  existing: Pick<Transaction, 'symbol' | 'isin'>[],
): InstrumentRow[] {
  const symbolByIsin = new Map<string, string>();
  const isinBySymbol = new Map<string, string>();
  for (const tx of existing) {
    if (!tx.isin) continue;
    symbolByIsin.set(tx.isin.toUpperCase(), tx.symbol.toUpperCase());
    isinBySymbol.set(tx.symbol.toUpperCase(), tx.isin.toUpperCase());
  }
  const reported = new Map(result.reportedHoldings?.map((h) => [h.instrumentKey, h.quantity]));

  const rows = new Map<string, InstrumentRow>();
  for (const t of result.trades) {
    const row = rows.get(t.instrumentKey) ?? {
      instrumentKey: t.instrumentKey,
      name: t.name,
      assetType: t.assetType,
      symbol: (t.isin && symbolByIsin.get(t.isin)) || t.symbol,
      isin: t.isin ?? isinBySymbol.get(t.symbol),
      trades: 0,
      quantity: 0,
      ...(result.reportedHoldings ? { reportedQuantity: reported.get(t.instrumentKey) ?? 0 } : {}),
    };
    row.trades += 1;
    row.quantity = round(row.quantity + (t.side === 'buy' ? t.quantity : -t.quantity));
    rows.set(t.instrumentKey, row);
  }
  return [...rows.values()].sort((a, b) => b.trades - a.trades);
}

/** Existing transaction fields used to recognise a trade that is already recorded. */
export type ExistingTrade = Pick<
  Transaction,
  'symbol' | 'isin' | 'date' | 'side' | 'quantity' | 'price' | 'currency' | 'externalId'
>;

const QTY_TOLERANCE = 1e-6;
const PRICE_TOLERANCE = 0.01; // 1%: brokers round prices differently

/** Whether an existing transaction records the same trade (instrument, day, side, quantity, price). */
function sameTrade(
  existing: ExistingTrade,
  trade: { symbol: string; isin?: string; date: string; side: string; quantity: number; price: number },
): boolean {
  const sameInstrument =
    existing.symbol.toUpperCase() === trade.symbol ||
    (!!existing.isin && !!trade.isin && existing.isin.toUpperCase() === trade.isin);
  return (
    sameInstrument &&
    existing.date === trade.date &&
    existing.side === trade.side &&
    Math.abs(existing.quantity - trade.quantity) <= Math.max(QTY_TOLERANCE, trade.quantity * 1e-4) &&
    Math.abs(existing.price - trade.price) <= trade.price * PRICE_TOLERANCE
  );
}

export interface ImportPlan {
  transactions: CreateInput<Transaction>[];
  /** Trades this broker id was already imported with. */
  alreadyImported: number;
  /** Trades matching an existing transaction by instrument, day, side, quantity and price. */
  alreadyRecorded: number;
}

/**
 * Trades → transactions for one account, leaving out any that already exist:
 * first by the broker's own trade id, then by matching an existing
 * transaction on instrument, day, side, quantity and price (a trade entered by
 * hand, or imported from another export). Each existing transaction can match
 * only one trade, so two identical buys on one day stay two.
 */
export function toTransactions(
  result: BrokerParseResult,
  instruments: InstrumentRow[],
  accountId: string,
  existing: readonly ExistingTrade[],
): ImportPlan {
  const byKey = new Map(instruments.map((i) => [i.instrumentKey, i]));
  const importedIds = new Set(existing.flatMap((tx) => (tx.externalId ? [tx.externalId] : [])));
  // Candidates for a content match: anything not already claimed by an id match.
  const unmatched = existing.filter((tx) => !tx.externalId || !result.trades.some((t) => t.externalId === tx.externalId));
  const used = new Set<number>();
  const transactions: CreateInput<Transaction>[] = [];
  let alreadyImported = 0;
  let alreadyRecorded = 0;
  for (const t of result.trades) {
    if (importedIds.has(t.externalId)) {
      alreadyImported += 1;
      continue;
    }
    const inst = byKey.get(t.instrumentKey);
    const symbol = (inst?.symbol || t.symbol).trim().toUpperCase();
    if (!symbol) continue;
    const isin = (inst?.isin ?? t.isin)?.trim().toUpperCase();
    const match = unmatched.findIndex(
      (tx, i) => !used.has(i) && sameTrade(tx, { symbol, isin, date: t.date, side: t.side, quantity: t.quantity, price: t.price }),
    );
    if (match !== -1) {
      used.add(match);
      alreadyRecorded += 1;
      continue;
    }
    transactions.push({
      symbol,
      name: t.name,
      assetType: t.assetType,
      side: t.side,
      quantity: t.quantity,
      price: t.price,
      currency: t.currency,
      date: t.date,
      ...(t.fees ? { fees: t.fees } : {}),
      ...(isin ? { isin } : {}),
      accountId,
      externalId: t.externalId,
    });
  }
  return { transactions, alreadyImported, alreadyRecorded };
}
