import { describe, expect, it } from 'vitest';
import { parseCsv } from './csv';
import { xtbTickerToSymbol } from './symbols';
import { parseXtbComment, parseXtbWorkbook, xtbCurrencyFromFilename, xtbDate } from './xtb';
import { isTradeRepublicCsv, parseTradeRepublicCsv } from './tradeRepublic';
import { summariseInstruments, toTransactions } from './index';

describe('parseCsv', () => {
  it('reads quoted fields with commas, doubled quotes and CRLF', () => {
    expect(parseCsv('"a","b,c"\r\n"say ""hi""",2\r\n')).toEqual([
      ['a', 'b,c'],
      ['say "hi"', '2'],
    ]);
  });
});

describe('XTB', () => {
  it('maps XTB exchange suffixes to Yahoo symbols', () => {
    expect(xtbTickerToSymbol('MEUD.FR')).toBe('MEUD.PA');
    expect(xtbTickerToSymbol('VWCE.DE')).toBe('VWCE.DE');
    expect(xtbTickerToSymbol('AAPL.US')).toBe('AAPL');
    expect(xtbTickerToSymbol('VOD.UK')).toBe('VOD.L');
  });

  it('reads quantity, price and direction from the comment', () => {
    expect(parseXtbComment('OPEN BUY VWCE.DE 0.2534/1.2534 @ 165.84')).toEqual({
      side: 'buy',
      quantity: 0.2534,
      price: 165.84,
    });
    expect(parseXtbComment('OPEN BUY 0.1481 @ 71.730')).toEqual({
      side: 'buy',
      quantity: 0.1481,
      price: 71.73,
    });
    expect(parseXtbComment('OPEN BUY 10 @ 21.390')).toEqual({
      side: 'buy',
      quantity: 10,
      price: 21.39,
    });
    expect(parseXtbComment('CLOSE BUY 0.0448/0.2232 @ 105.5450')).toEqual({
      side: 'sell',
      quantity: 0.0448,
      price: 105.545,
    });
    expect(parseXtbComment('Transfer from 1 to 2')).toBeNull();
  });

  it('converts Excel serial dates (UTC) and the filename currency', () => {
    expect(xtbDate(46353.377103032406)).toBe('2026-11-27');
    expect(xtbDate('2026-11-27 09:03:01')).toBe('2026-11-27');
    expect(xtbCurrencyFromFilename('EUR_12345678_2006-01-01_2026-12-01.xlsx')).toBe('EUR');
    expect(xtbCurrencyFromFilename('report.xlsx')).toBeNull();
  });

  const header = [
    'Type',
    'Instrument',
    'Ticker',
    'Category',
    'Time',
    'Amount',
    'ID',
    'Comment',
    'Product',
    'Position ID',
  ];
  const workbook = {
    'Cash Operations': [
      ['Account number', '12345678'],
      ['Cash Operations'],
      header,
      [
        'Stock purchase',
        'FTSE All-World',
        'VWCE.DE',
        'ETF',
        46353.37,
        -42.02,
        '11',
        'OPEN BUY VWCE.DE 0.2534/1.2534 @ 165.84',
        'Investment Plans',
        '1',
      ],
      [
        'Stock purchase',
        'FTSE All-World',
        'VWCE.DE',
        'ETF',
        46353.37,
        -165.84,
        '12',
        'OPEN BUY VWCE.DE 1/1.2534 @ 165.84',
        'Investment Plans',
        '1',
      ],
      [
        'Stock purchase',
        'Core STOXX Europe 600',
        'MEUD.FR',
        'ETF',
        46328.3,
        -1.05,
        '13',
        'OPEN BUY MEUD.FR 0.0033 @ 318.55',
        'Investment Plans',
        '2',
      ],
      [
        'Stock purchase',
        'Apple',
        'AAPL.US',
        'STC',
        46300.5,
        -184.0,
        '14',
        'OPEN BUY 1 @ 200.00',
        'My Trades',
        '3',
      ],
      [
        'Stock sell',
        'FTSE All-World',
        'VWCE.DE',
        'ETF',
        46354.4,
        170,
        '15',
        'CLOSE BUY 1/1.2534 @ 170.00',
        'Investment Plans',
        '1',
      ],
      ['Deposit', '', '', '', 46353.3, 300, '16', 'deposit', 'My Trades', ''],
      ['Dividend', 'X', 'X.DE', 'ETF', 46353.3, 3.29, '17', 'X.DE EUR 0.33/ SHR', 'My Trades', ''],
      ['Total', '', '', '', '', 3.31],
    ],
    'Open Positions': [
      ['Product', 'Metric', 'Amount', 'Currency'],
      ['Investment Plans', 'Open position value', 214.6, 'EUR'],
      [],
      ['Product', 'Instrument/Position', 'Ticker', 'Category', 'Type', 'Volume'],
      ['Investment Plan', 'FTSE All-World', 'VWCE.DE', 'ETF', '', 0.2534],
      ['Investment Plan', '1', 'VWCE.DE', '', 'BUY', 0.2534],
      ['Investment Plan', '2', 'MEUD.FR', '', 'BUY', 0.0033],
    ],
  };

  it('turns cash operations into trades and counts everything else as skipped', () => {
    const r = parseXtbWorkbook(workbook, 'EUR_12345678_x.xlsx');
    expect(r.accountNumber).toBe('12345678');
    expect(r.trades).toHaveLength(5);
    expect(r.skipped).toEqual({ Deposit: 1, Dividend: 1 });
    expect(r.reportedValue).toBe(214.6);
    expect(r.trades[0]).toMatchObject({
      externalId: 'xtb:11',
      symbol: 'VWCE.DE',
      isin: 'IE00BK5BQT80',
      side: 'buy',
      quantity: 0.2534,
      price: 165.84,
      currency: 'EUR',
      date: '2026-11-27',
    });
    expect(r.trades[2]).toMatchObject({ symbol: 'MEUD.PA', price: 318.55 });
    // 1 × $200 cost €184: the price is taken in the account currency.
    expect(r.trades[3]).toMatchObject({
      symbol: 'AAPL',
      assetType: 'stock',
      price: 184,
      currency: 'EUR',
    });
    expect(r.trades[4]).toMatchObject({
      side: 'sell',
      quantity: 1,
      price: 170,
    });
  });

  it('checks the rebuilt quantities against XTB open positions', () => {
    const rows = summariseInstruments(parseXtbWorkbook(workbook), []);
    const vwce = rows.find((r) => r.instrumentKey === 'VWCE.DE');
    expect(vwce).toMatchObject({
      quantity: 0.2534,
      reportedQuantity: 0.2534,
      trades: 3,
    });
    expect(rows.find((r) => r.instrumentKey === 'AAPL.US')).toMatchObject({
      quantity: 1,
      reportedQuantity: 0,
    });
  });

  it('rejects a workbook that is not an XTB statement', () => {
    expect(() => parseXtbWorkbook({ Sheet1: [['a', 'b']] })).toThrow();
  });
});

describe('Trade Republic', () => {
  const csv = [
    '"datetime","date","account_type","category","type","asset_class","name","symbol","shares","price","amount","fee","tax","currency","original_amount","original_currency","fx_rate","description","transaction_id","counterparty_name","counterparty_iban","payment_reference","mcc_code"',
    '"2026-08-24T14:34:29Z","2026-08-24","DEFAULT","TRADING","BUY","FUND","FTSE All-World USD (Acc)","IE00BK5BQT80","0.0035630000","165.5600000000","-0.59","","","EUR","","","","Savings plan","t1","","","",""',
    '"2026-09-02T15:55:18Z","2026-09-02","DEFAULT","TRADING","BUY","STOCK","Some Co","US0000000001","2","10","-21","-1","","EUR","","","","Order","t2","","","",""',
    '"2026-09-03T10:00:00Z","2026-09-03","DEFAULT","TRADING","SELL","FUND","FTSE All-World USD (Acc)","IE00BK5BQT80","0.001","170","0.17","","","EUR","","","","Sell","t3","","","",""',
    '"2026-08-23T08:40:00Z","2026-08-23","DEFAULT","CASH","CARD_TRANSACTION","","Shop","","","","-13.13","","","EUR","","","","Shop","c1","","","","5814"',
    '"2026-09-01T02:27:13Z","2026-09-01","DEFAULT","CASH","BENEFITS_SAVEBACK","FUND","FTSE All-World USD (Acc)","IE00BK5BQT80","","","2.14","","","EUR","","","","reward","c2","","","",""',
  ].join('\n');

  it('recognises the export by its header', () => {
    expect(isTradeRepublicCsv(csv)).toBe(true);
    expect(isTradeRepublicCsv('Symbol,Name\nAAPL,Apple')).toBe(false);
  });

  it('keeps TRADING buys/sells and resolves known ISINs', () => {
    const r = parseTradeRepublicCsv(csv);
    expect(r.trades).toHaveLength(3);
    expect(r.skipped).toEqual({
      'Card transaction': 1,
      'Benefits saveback': 1,
    });
    expect(r.trades[0]).toMatchObject({
      externalId: 'tr:t1',
      symbol: 'VWCE.DE',
      isin: 'IE00BK5BQT80',
      assetType: 'etf',
      quantity: 0.003563,
      price: 165.56,
    });
    expect(r.trades[1]).toMatchObject({
      symbol: '',
      assetType: 'stock',
      fees: 1,
    });
    expect(r.trades[2]).toMatchObject({ side: 'sell', quantity: 0.001 });
  });

  it('prefers the symbol already used for an ISIN and skips imported trades', () => {
    const r = parseTradeRepublicCsv(csv);
    const rows = summariseInstruments(r, [{ symbol: 'VWCE.AS', isin: 'IE00BK5BQT80' }]);
    expect(rows.find((i) => i.instrumentKey === 'IE00BK5BQT80')?.symbol).toBe('VWCE.AS');
    const unresolved = rows.find((i) => i.instrumentKey === 'US0000000001');
    expect(unresolved?.symbol).toBe('');

    const existing = [{ symbol: 'VWCE.AS', isin: 'IE00BK5BQT80', date: '2026-08-24', side: 'buy' as const, quantity: 0.003563, price: 165.56, currency: 'EUR' as const, externalId: 'tr:t1' }];
    const { transactions, alreadyImported } = toTransactions(r, rows, 'acc-tr', existing);
    expect(alreadyImported).toBe(1);
    // The unresolved stock has no symbol, so it is left out.
    expect(transactions).toHaveLength(1);
    expect(transactions[0]).toMatchObject({
      symbol: 'VWCE.AS',
      accountId: 'acc-tr',
      externalId: 'tr:t3',
      side: 'sell',
    });
  });

  it('recognises a trade already recorded by hand, by instrument, day, side, quantity and price', () => {
    const r = parseTradeRepublicCsv(csv);
    const rows = summariseInstruments(r, []);
    const manual = (over: Record<string, unknown>) => ({
      symbol: 'VWCE.DE',
      date: '2026-09-03',
      side: 'sell' as const,
      quantity: 0.001,
      price: 170.4, // within 1% of the export's 170
      currency: 'EUR' as const,
      ...over,
    });
    // Matches the sell (t3); the buy on 24 Aug has no counterpart.
    const plan = toTransactions(r, rows, 'acc', [manual({})]);
    expect(plan.alreadyRecorded).toBe(1);
    expect(plan.transactions.map((t) => t.externalId)).toEqual(['tr:t1']);

    // A different day, quantity or a price off by more than 1% is a different trade.
    for (const over of [{ date: '2026-09-04' }, { quantity: 0.002 }, { price: 175 }, { side: 'buy' as const }]) {
      expect(toTransactions(r, rows, 'acc', [manual(over)]).alreadyRecorded).toBe(0);
    }
    // Matched by ISIN even under another symbol.
    expect(toTransactions(r, rows, 'acc', [manual({ symbol: 'VWCE.AS', isin: 'IE00BK5BQT80' })]).alreadyRecorded).toBe(1);
  });

  it('matches each existing transaction once, so two identical trades stay two', () => {
    const lines = csv.split(String.fromCharCode(10));
    const twice = [lines[0], lines[1], lines[1].replace('"t1"', '"t1b"')].join(String.fromCharCode(10));
    const r = parseTradeRepublicCsv(twice);
    const one = { symbol: 'VWCE.DE', date: '2026-08-24', side: 'buy' as const, quantity: 0.003563, price: 165.56, currency: 'EUR' as const };
    const plan = toTransactions(r, summariseInstruments(r, []), 'acc', [one]);
    expect(plan.alreadyRecorded).toBe(1);
    expect(plan.transactions).toHaveLength(1);
  });
});
