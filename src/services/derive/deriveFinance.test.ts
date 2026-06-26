import { describe, expect, it } from 'vitest';
import { deriveFinance, type DeriveFinanceInput } from '@/services/derive';
import { derivePortfolio } from '@/services/calc/portfolio';
import { deriveAccountTotals } from '@/services/calc/accountTotals';
import { deriveNetWorth } from '@/services/calc/netWorth';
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
  currentAmount: 0,
  currency: 'EUR',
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
      account({ id: 'brk', type: 'broker', balance: 9999, currency: 'EUR' }),
    ],
    transactions: [txn({ side: 'buy', quantity: 10, price: 100, currency: 'USD' })],
    prices: new Map<string, PriceQuote>([
      ['AAPL', { symbol: 'AAPL', price: 120, currency: 'USD', changePercent: 0 }],
    ]),
    goals: [goal({ id: 'g1', targetAmount: 2604, currentAmount: 1302 })],
    // Intentionally out of order to exercise chronological sorting.
    monthly: [
      month({ id: '2024-02', month: '2024-02', saved: 600, invested: 600 }),
      month({ id: '2024-01', month: '2024-01', saved: 500, invested: 500 }),
    ],
  };
}

describe('deriveFinance', () => {
  it('composes the existing calc functions without changing their results (golden)', () => {
    const input = fixture();
    const out = deriveFinance(input);

    const portfolio = derivePortfolio(input.transactions, input.prices);
    const accountTotals = deriveAccountTotals(input.accounts);
    const avg = averageMonthlyContribution(input.monthly);

    expect(out.portfolio).toEqual(portfolio);
    expect(out.accountTotals).toEqual(accountTotals);
    expect(out.netWorth).toEqual(deriveNetWorth(accountTotals, portfolio.summary));
    expect(out.monthly.entries).toEqual(sortByMonth(input.monthly));
    expect(out.monthly.avgMonthlyContribution).toBe(avg);
    out.monthly.rows.forEach((row) => {
      expect(row.rates).toEqual(deriveMonthlyRates(row.entry));
    });
    out.goals.forEach((row) => {
      expect(row.derived).toEqual(deriveGoal(row.goal, avg));
    });
  });

  it('produces the expected concrete figures for the fixture', () => {
    const out = deriveFinance(fixture());

    // Portfolio: 10 AAPL @ 120 USD * 0.92 = 1104 EUR market value.
    expect(out.portfolio.summary.totalValueEur).toBeCloseTo(1104);
    // Cash = bank 1000 + savings 500 (broker balance is not cash).
    expect(out.accountTotals.totalCashEur).toBeCloseTo(1500);
    // Net worth = cash 1500 + portfolio 1104. The transaction-based portfolio
    // value takes precedence over the manual broker balance, so the same
    // investments are never double-counted.
    expect(out.netWorth.netWorthEur).toBeCloseTo(2604);
    // avg contribution = ((500+500)+(600+600))/2 = 1100.
    expect(out.monthly.avgMonthlyContribution).toBeCloseTo(1100);
    // Months sorted ascending; latest is February.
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
    expect(out.portfolio.positions).toEqual([]);
    expect(out.goals).toEqual([]);
    expect(out.monthly.latest).toBeNull();
    expect(out.monthly.avgMonthlyContribution).toBe(0);
  });
});
