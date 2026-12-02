import { describe, expect, it } from 'vitest';
import {
  averageMonthlySavings,
  deriveFinance,
  investedReconciles,
  type DeriveFinanceInput,
} from '@/services/derive';
import { derivePortfolio } from '@/services/calc/portfolio';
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
  id: '2024-05',
  month: '2024-05',
  income: 3000,
  endCash: 0,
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
    // Months with no transactions, so savings = ΔCash. Cash seed = 1500 (bank+sav).
    // 2024-05: 1500→2600 (+1100); 2024-06: 2600→3700 (+1100). Out of order on purpose.
    monthly: [
      month({ id: '2024-06', month: '2024-06', income: 3000, endCash: 3700 }),
      month({ id: '2024-05', month: '2024-05', income: 3000, endCash: 2600 }),
    ],
  };
}

describe('deriveFinance', () => {
  it('reuses the portfolio/goal calc functions and feeds them derived inputs (golden)', () => {
    const input = fixture();
    const out = deriveFinance(input);
    const avg = averageMonthlySavings(out.monthly.rows);

    expect(out.portfolio).toEqual(derivePortfolio(input.transactions, input.prices));
    // Each goal is forecast from its own pace (linked investment accounts'
    // contributions, else the trailing-average net savings).
    out.goals.forEach((row) => {
      expect(row.derived).toEqual(
        deriveGoal(row.goal, row.current, row.pace?.monthlyEur ?? 0, {
          annualReturnPct: row.goal.annualReturnPct,
        }),
      );
      if (row.pace?.basis === 'monthly') expect(row.pace.monthlyEur).toBe(avg);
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
    // Months chained from the 1500 cash seed; each adds 1100 → avg savings 1100.
    expect(out.monthly.rows.map((r) => r.month)).toEqual(['2024-05', '2024-06']);
    expect(out.monthly.rows[0].startCashEur).toBeCloseTo(1500);
    expect(out.monthly.rows[0].savingsEur).toBeCloseTo(1100);
    expect(out.monthly.rows[1].startCashEur).toBeCloseTo(2600);
    expect(out.monthly.avgMonthlySavings).toBeCloseTo(1100);
    expect(out.monthly.latest?.month).toBe('2024-06');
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
    expect(out.monthly.avgMonthlySavings).toBe(0);
  });
});
