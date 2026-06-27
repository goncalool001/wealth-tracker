import { describe, expect, it } from 'vitest';
import {
  averageMonthlySavings,
  deriveMonthlyEngine,
  deriveMonthlyTxTotals,
  type MonthlyTxTotals,
} from '@/services/derive/monthlyEngine';
import type { MonthlyEntry } from '@/types/monthly';
import type { Transaction } from '@/types/transaction';

const entry = (over: Partial<MonthlyEntry>): MonthlyEntry => ({
  id: over.month ?? '2024-01',
  month: '2024-01',
  income: 3000,
  endCash: 0,
  currency: 'EUR',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

describe('deriveMonthlyEngine — worked examples', () => {
  it('income 3000, start 5000, end 5500, buys 800, sells 0 → savings 1300 (43.3%)', () => {
    const txTotals: MonthlyTxTotals = { '2024-01': { buysEur: 800, sellsEur: 0 } };
    const [row] = deriveMonthlyEngine([entry({ month: '2024-01', income: 3000, endCash: 5500 })], txTotals, 5000);

    expect(row.startCashEur).toBe(5000);
    expect(row.investedEur).toBe(800);
    expect(row.netDeployedEur).toBe(800);
    expect(row.deltaCashEur).toBe(500);
    expect(row.savingsEur).toBe(1300);
    expect(row.expensesEur).toBe(1700);
    expect(row.savingsRate).toBeCloseTo(43.33, 1);
    expect(row.investmentRate).toBeCloseTo(26.67, 1);
  });

  it('same but sells 300 → net deployed 500, savings 1000 (33.3%), invested still 800', () => {
    const txTotals: MonthlyTxTotals = { '2024-01': { buysEur: 800, sellsEur: 300 } };
    const [row] = deriveMonthlyEngine([entry({ month: '2024-01', income: 3000, endCash: 5500 })], txTotals, 5000);

    expect(row.investedEur).toBe(800);
    expect(row.soldEur).toBe(300);
    expect(row.netDeployedEur).toBe(500);
    expect(row.savingsEur).toBe(1000);
    expect(row.expensesEur).toBe(2000);
    expect(row.savingsRate).toBeCloseTo(33.33, 1);
  });
});

describe('deriveMonthlyEngine — chaining & edge cases', () => {
  it('chains start-of-month cash from the previous month endCash', () => {
    const rows = deriveMonthlyEngine(
      [
        entry({ month: '2024-02', income: 3000, endCash: 6000 }),
        entry({ month: '2024-01', income: 3000, endCash: 5500 }),
      ],
      {},
      5000,
    );
    // Sorted ascending: Jan first (seed 5000), Feb chains from Jan's 5500.
    expect(rows[0].month).toBe('2024-01');
    expect(rows[0].startCashEur).toBe(5000);
    expect(rows[1].month).toBe('2024-02');
    expect(rows[1].startCashEur).toBe(5500);
    expect(rows[1].deltaCashEur).toBe(500);
  });

  it('honours a startCash override on the earliest month', () => {
    const [row] = deriveMonthlyEngine([entry({ month: '2024-01', endCash: 5000, startCash: 4000 })], {}, 9999);
    expect(row.startCashEur).toBe(4000);
  });

  it('returns null rates when income is 0', () => {
    const [row] = deriveMonthlyEngine([entry({ month: '2024-01', income: 0, endCash: 5500 })], {}, 5000);
    expect(row.savingsRate).toBeNull();
    expect(row.investmentRate).toBeNull();
  });

  it('returns null savings when the end balance is unknown', () => {
    const [row] = deriveMonthlyEngine(
      [entry({ month: '2024-01', income: 3000, endCash: 0, needsEndBalance: true })],
      { '2024-01': { buysEur: 800, sellsEur: 0 } },
      5000,
    );
    expect(row.needsEndBalance).toBe(true);
    expect(row.savingsEur).toBeNull();
    expect(row.expensesEur).toBeNull();
    expect(row.savingsRate).toBeNull();
    // Income-based investment rate is still computable.
    expect(row.investmentRate).toBeCloseTo(26.67, 1);
  });
});

describe('deriveMonthlyTxTotals', () => {
  it('groups Buy/Sell value by month, converted to EUR', () => {
    const tx = (over: Partial<Transaction>): Transaction => ({
      id: Math.random().toString(),
      symbol: 'AAPL',
      name: 'Apple',
      assetType: 'stock',
      side: 'buy',
      quantity: 1,
      price: 100,
      currency: 'EUR',
      date: '2024-01-10',
      createdAt: 0,
      updatedAt: 0,
      ...over,
    });
    const totals = deriveMonthlyTxTotals([
      tx({ date: '2024-01-10', side: 'buy', quantity: 10, price: 100, currency: 'EUR' }), // 1000
      tx({ date: '2024-01-20', side: 'sell', quantity: 2, price: 100, currency: 'USD' }), // 200 USD = 184 EUR
      tx({ date: '2024-02-05', side: 'buy', quantity: 1, price: 500, currency: 'EUR' }), // 500
    ]);
    expect(totals['2024-01'].buysEur).toBeCloseTo(1000);
    expect(totals['2024-01'].sellsEur).toBeCloseTo(184);
    expect(totals['2024-02'].buysEur).toBeCloseTo(500);
  });
});

describe('averageMonthlySavings', () => {
  it('averages net savings over months with a known figure', () => {
    const rows = deriveMonthlyEngine(
      [
        entry({ month: '2024-01', income: 3000, endCash: 6000 }), // start 5000 → savings 1000
        entry({ month: '2024-02', income: 3000, endCash: 6500 }), // start 6000 → savings 500
      ],
      {},
      5000,
    );
    expect(averageMonthlySavings(rows)).toBeCloseTo(750);
  });

  it('returns 0 with no months', () => {
    expect(averageMonthlySavings([])).toBe(0);
  });
});
