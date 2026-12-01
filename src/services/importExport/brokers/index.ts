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

/** Trades → transactions for one account, skipping any already imported. */
export function toTransactions(
  result: BrokerParseResult,
  instruments: InstrumentRow[],
  accountId: string,
  importedIds: ReadonlySet<string>,
): { transactions: CreateInput<Transaction>[]; duplicates: number } {
  const byKey = new Map(instruments.map((i) => [i.instrumentKey, i]));
  const transactions: CreateInput<Transaction>[] = [];
  let duplicates = 0;
  for (const t of result.trades) {
    if (importedIds.has(t.externalId)) {
      duplicates += 1;
      continue;
    }
    const inst = byKey.get(t.instrumentKey);
    const symbol = (inst?.symbol || t.symbol).trim().toUpperCase();
    if (!symbol) continue;
    const isin = (inst?.isin ?? t.isin)?.trim().toUpperCase();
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
  return { transactions, duplicates };
}
