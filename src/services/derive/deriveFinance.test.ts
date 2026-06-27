import { describe, expect, it } from 'vitest';
import { deriveFinance, investedReconciles, type DeriveFinanceInput } from '@/services/derive';
import { derivePortfolio } from '@/services/calc/portfolio';
import {
  averageMonthlyContribution,
  deriveMonthlyRates,
  sortByMonth,
} from '@/services/calc/monthly';
import { deriveGoal } from '@/services/calc/goals';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';
import type { PriceQuote } from '@/types/market';

const account = (over: Partial<Account>): Account => ({
  id: 'a',
  name: 'Account',
  type: 'bank',
  balance: 0,
  currency: 'EUR',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

const txn = (over: Partial<Transaction>): Transaction => ({
  id: 't',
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

const goal = (over: Partial<Goal>): Goal => ({
  id: 'g',
  name: 'Goal',
  targetAmount: 1000,
  currency: 'EUR',
  linkedAccountIds: [],
  manualCurrentAmount: 0,
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

const month = (over: Partial<MonthlyEntry>): MonthlyEntry => ({
  id: '2024-01',
  month: '2024-01',
  salary: 3000,
  expenses: 2000,
  saved: 500,
  invested: 500,
  currency: 'EUR',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

function fixture(): DeriveFinanceInput {
  return {
    accounts: [
      account({ id: 'bank', type: 'bank', balance: 1000, currency: 'EUR' }),
      account({ id: 'sav', type: 'savings', balance: 500, currency: 'EUR' }),
      // Manual broker balance is now ignored — its balance comes from the portfolio.
      account({ id: 'brk', type: 'broker', balance: 9999, currency: 'EUR' }),
    ],
    transactions: [txn({ side: 'buy', quantity: 10, price: 100, currency: 'USD' })],
    prices: new Map<string, PriceQuote>([
      ['AAPL', { symbol: 'AAPL', price: 120, currency: 'USD', changePercent: 0 }],
    ]),
    goals: [goal({ id: 'g1', targetAmount: 2604, manualCurrentAmount: 1302 })],
    // Intentionally out of order to exercise chronological sorting.
    monthly: [
      month({ id: '2024-02', month: '2024-02', saved: 600, invested: 600 }),
      month({ id: '2024-01', month: '2024-01', saved: 500, invested: 500 }),
    ],
  };
}

describe('deriveFinance', () => {
  it('reuses the portfolio/monthly/goal calc functions unchanged (golden)', () => {
    const input = fixture();
    const out = deriveFinance(input);
    const avg = averageMonthlyContribution(input.monthly);

    expect(out.portfolio).toEqual(derivePortfolio(input.transactions, input.prices));
    expect(out.monthly.entries).toEqual(sortByMonth(input.monthly));
    expect(out.monthly.avgMonthlyContribution).toBe(avg);
    out.monthly.rows.forEach((row) => {
      expect(row.rates).toEqual(deriveMonthlyRates(row.entry));
    });
    out.goals.forEach((row) => {
      expect(row.derived).toEqual(deriveGoal(row.goal, row.current, avg));
    });
  });

  it('derives investment-account balances from the portfolio (not the manual balance)', () => {
    const out = deriveFinance(fixture());

    // Portfolio: 10 AAPL @ 120 USD * 0.92 = 1104 EUR market value.
    expect(out.portfolio.summary.totalValueEur).toBeCloseTo(1104);
    // The broker's manual 9999 is ignored; its balance is the rolled-up holdings.
    expect(out.accountBalances.byAccountId.brk).toBeCloseTo(1104);
    expect(out.accountBalances.byAccountId.bank).toBeCloseTo(1000);
    expect(out.accountBalances.byAccountId.sav).toBeCloseTo(500);
    expect(out.accountBalances.unassignedEur).toBeCloseTo(0);

    // Total Invested = portfolio value; Total Cash = bank + savings.
    expect(out.accountTotals.totalInvestedEur).toBeCloseTo(1104);
    expect(out.accountTotals.totalCashEur).toBeCloseTo(1500);
    // Net worth = cash 1500 + invested 1104, with no double-counting.
    expect(out.netWorth.netWorthEur).toBeCloseTo(2604);

    // Reconciliation: Total Invested === portfolio value, to the cent.
    expect(investedReconciles(out.accountBalances, out.portfolio.summary.totalValueEur)).toBe(true);
  });

  it('computes monthly + goal figures for the fixture', () => {
    const out = deriveFinance(fixture());
    // avg contribution = ((500+500)+(600+600))/2 = 1100.
    expect(out.monthly.avgMonthlyContribution).toBeCloseTo(1100);
    expect(out.monthly.entries.map((e) => e.month)).toEqual(['2024-01', '2024-02']);
    expect(out.monthly.latest?.entry.month).toBe('2024-02');
    // Goal: 1302/2604 = 50%; remaining 1302; ceil(1302/1100) = 2 months.
    const g = out.goals[0];
    expect(g.derived.progressPct).toBeCloseTo(50);
    expect(g.derived.remaining).toBeCloseTo(1302);
    expect(g.derived.monthsToComplete).toBe(2);
  });

  it('returns safe zeros for empty collections', () => {
    const out = deriveFinance({
      accounts: [],
      transactions: [],
      prices: new Map(),
      goals: [],
      monthly: [],
    });
    expect(out.netWorth.netWorthEur).toBe(0);
    expect(out.accountTotals.totalInvestedEur).toBe(0);
    expect(out.portfolio.positions).toEqual([]);
    expect(out.goals).toEqual([]);
    expect(out.monthly.latest).toBeNull();
    expect(out.monthly.avgMonthlyContribution).toBe(0);
  });
});
