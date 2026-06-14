import { describe, expect, it } from 'vitest';
import { derivePortfolio } from '@/services/calc/portfolio';
import type { Transaction } from '@/types/transaction';
import type { PriceQuote } from '@/types/market';

const tx = (over: Partial<Transaction>): Transaction => ({
  id: Math.random().toString(),
  symbol: 'AAPL',
  name: 'Apple Inc.',
  assetType: 'stock',
  side: 'buy',
  quantity: 10,
  price: 100,
  currency: 'USD',
  date: '2024-01-01',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

describe('derivePortfolio', () => {
  it('computes held quantity, average cost, market value and P/L in EUR', () => {
    const transactions = [
      tx({ side: 'buy', quantity: 10, price: 100, currency: 'USD' }),
      tx({ side: 'sell', quantity: 4, price: 110, currency: 'USD' }),
    ];
    // USD→EUR is 0.92. Buy cost = 1000 USD = 920 EUR → avg 92 EUR/unit.
    const prices = new Map<string, PriceQuote>([
      ['AAPL', { symbol: 'AAPL', price: 120, currency: 'USD', changePercent: 0 }],
    ]);

    const { positions, summary } = derivePortfolio(transactions, prices);
    expect(positions).toHaveLength(1);
    const p = positions[0];
    expect(p.quantity).toBe(6);
    expect(p.avgCostEur).toBeCloseTo(92);
    expect(p.costBasisEur).toBeCloseTo(552); // 92 * 6
    expect(p.currentPriceEur).toBeCloseTo(110.4); // 120 * 0.92
    expect(p.marketValueEur).toBeCloseTo(662.4); // 110.4 * 6
    expect(p.plEur).toBeCloseTo(110.4);
    expect(p.plPct).toBeCloseTo(20);
    expect(p.allocationPct).toBeCloseTo(100);
    expect(summary.totalValueEur).toBeCloseTo(662.4);
    expect(summary.allocationByType.stock).toBeCloseTo(662.4);
  });

  it('excludes fully-sold positions and groups by symbol', () => {
    const transactions = [
      tx({ symbol: 'AAPL', side: 'buy', quantity: 5 }),
      tx({ symbol: 'AAPL', side: 'sell', quantity: 5 }),
      tx({ symbol: 'BTC', name: 'Bitcoin', assetType: 'crypto', side: 'buy', quantity: 1, price: 1000, currency: 'EUR' }),
    ];
    const prices = new Map<string, PriceQuote>([
      ['BTC', { symbol: 'BTC', price: 1500, currency: 'EUR', changePercent: 0 }],
    ]);

    const { positions } = derivePortfolio(transactions, prices);
    expect(positions.map((p) => p.symbol)).toEqual(['BTC']);
    expect(positions[0].plEur).toBeCloseTo(500);
  });
});
