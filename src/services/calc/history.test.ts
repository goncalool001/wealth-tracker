import { describe, expect, it } from 'vitest';
import {
  cashOnDate,
  holdingPeriodPl,
  periodPl,
  reconstructPortfolioHistory,
  type PriceHistory,
} from '@/services/calc/history';
import { derivePortfolio } from '@/services/calc/portfolio';
import type { Transaction } from '@/types/transaction';

const tx = (over: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(36),
  createdAt: 0,
  updatedAt: 0,
  symbol: 'VWCE.DE',
  name: 'FTSE All-World',
  assetType: 'etf',
  side: 'buy',
  quantity: 1,
  price: 100,
  currency: 'EUR',
  date: '2026-01-05',
  ...over,
});

const history = (symbol: string, points: [string, number][], currency = 'EUR'): [string, PriceHistory] => [
  symbol,
  { symbol, currency, points },
];

describe('reconstructPortfolioHistory', () => {
  it('values each day at the latest close, carrying it over days without one', () => {
    const rows = reconstructPortfolioHistory(
      [tx({ quantity: 2, price: 100, date: '2026-01-02' })],
      new Map([history('VWCE.DE', [['2026-01-02', 101], ['2026-01-05', 110]])]),
      '2026-01-05',
    );
    expect(rows.map((r) => [r.date, r.marketValue])).toEqual([
      ['2026-01-02', 202],
      ['2026-01-03', 202],
      ['2026-01-04', 202],
      ['2026-01-05', 220],
    ]);
    expect(rows.every((r) => r.totalCost === 200)).toBe(true);
  });

  it('applies buys and sells on their day and falls back to the trade price', () => {
    const rows = reconstructPortfolioHistory(
      [
        tx({ symbol: 'GONE.DE', quantity: 10, price: 20, date: '2026-01-01' }),
        tx({ symbol: 'GONE.DE', side: 'sell', quantity: 10, price: 21, date: '2026-01-03' }),
      ],
      new Map(),
      '2026-01-04',
    );
    expect(rows.map((r) => r.marketValue)).toEqual([200, 200, 0, 0]);
  });

  it('ends on the same value and cost as the live portfolio for the same prices', () => {
    const trades = [
      tx({ quantity: 2, price: 100, date: '2026-01-01' }),
      tx({ quantity: 1, price: 130, date: '2026-01-02' }),
      tx({ side: 'sell', quantity: 1, price: 140, date: '2026-01-03' }),
      tx({ symbol: 'BTC', assetType: 'crypto', quantity: 0.5, price: 60000, currency: 'USD', date: '2026-01-02' }),
    ];
    const rows = reconstructPortfolioHistory(
      trades,
      new Map([history('VWCE.DE', [['2026-01-03', 150]]), history('BTC', [['2026-01-03', 90000]])]),
      '2026-01-03',
    );
    const live = derivePortfolio(
      trades,
      new Map([
        ['VWCE.DE', { symbol: 'VWCE.DE', price: 150, currency: 'EUR', changePercent: 0 }],
        ['BTC', { symbol: 'BTC', price: 90000, currency: 'EUR', changePercent: 0 }],
      ]),
    );
    const last = rows[rows.length - 1];
    expect(last.marketValue).toBeCloseTo(live.summary.totalValueEur, 6);
    expect(last.totalCost).toBeCloseTo(live.summary.totalCostEur, 6);
  });
});

describe('cashOnDate', () => {
  it('takes the latest record on or before the day, and the first record before that', () => {
    const cash = cashOnDate([
      { date: '2026-02-28', cash: 2000 },
      { date: '2026-01-31', cash: 1000 },
    ]);
    expect(cash?.('2026-01-15')).toBe(1000);
    expect(cash?.('2026-02-10')).toBe(1000);
    expect(cash?.('2026-03-01')).toBe(2000);
    expect(cashOnDate([])).toBeNull();
  });
});

describe('periodPl', () => {
  const pt = (date: string, marketValue: number, netFlow = 0) => ({ date, marketValue, totalCost: 0, netFlow });

  it('does not count deposits as gains or sales as losses', () => {
    const points = [
      pt('2026-11-01', 1000),
      pt('2026-11-10', 1550, 500), // bought 500, market +50
      pt('2026-11-20', 1100, -480), // sold 480 worth, market +30
      pt('2026-12-01', 1120),
    ];
    const r = periodPl(points, '2026-11-01');
    expect(r?.pl).toBeCloseTo(100, 6); // 1120 − 1000 − (500 − 480)
    expect(r?.pct).toBeCloseTo((100 / (1000 + 10)) * 100, 6);
  });

  it('counts from zero when the range starts before the first trade', () => {
    const r = periodPl([pt('2026-11-10', 1000, 1000), pt('2026-12-01', 1100)], '2026-01-01');
    expect(r?.pl).toBeCloseTo(100, 6);
    expect(r?.pct).toBeCloseTo(20, 6); // 100 / (0 + 500)
  });

  it('carries money in and out per day in the rebuilt history', () => {
    const rows = reconstructPortfolioHistory(
      [tx({ quantity: 2, price: 100, fees: 1, date: '2026-01-01' }), tx({ side: 'sell', quantity: 1, price: 120, date: '2026-01-02' })],
      new Map(),
      '2026-01-02',
    );
    expect(rows.map((r) => r.netFlow)).toEqual([201, -120]);
  });
});

describe('holdingPeriodPl', () => {
  it("measures one holding's period P/L from its own trades, ending on the live value", () => {
    const trades = [
      tx({ symbol: 'VWCE.DE', quantity: 2, price: 100, date: '2026-01-01' }),
      tx({ symbol: 'VWCE.DE', quantity: 1, price: 110, date: '2026-01-03' }),
      tx({ symbol: 'OTHER', quantity: 5, price: 10, date: '2026-01-01' }),
    ];
    const histories = new Map([history('VWCE.DE', [['2026-01-01', 100], ['2026-01-02', 105], ['2026-01-03', 110]])]);
    // From 2 Jan (value 210): +1 bought at 110 on 3 Jan, live value 360 → 360 − 210 − 110 = 40.
    const r = holdingPeriodPl(trades, 'vwce.de', histories, '2026-01-04', '2026-01-02', 360);
    expect(r?.pl).toBeCloseTo(40, 6);
    expect(holdingPeriodPl(trades, 'NONE', histories, '2026-01-04', null, 0)).toBeNull();
  });
});
