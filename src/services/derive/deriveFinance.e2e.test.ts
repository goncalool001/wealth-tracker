import { describe, expect, it } from 'vitest';
import { deriveFinance, investedReconciles, type DeriveFinanceInput } from '@/services/derive';
import type { Account } from '@/types/account';
import type { Transaction } from '@/types/transaction';
import type { Goal } from '@/types/goal';
import type { MonthlyEntry } from '@/types/monthly';
import type { PriceQuote } from '@/types/market';

/**
 * End-to-end acceptance test for the single source of truth: adding ONE Buy
 * transaction must propagate — through the pure derivation layer that every page
 * reads — to portfolio value, the linked broker account balance, Total Invested,
 * net worth, the goal funded by that account, and that month's invested/savings,
 * all reconciling to the cent. (Every page renders from deriveFinance, so proving
 * it here proves the whole app propagates.)
 */

const GOAL_ID = 'g1';
const BROKER_ID = 'brk';

function baseInput(): DeriveFinanceInput {
  const bank: Account = {
    id: 'bank', name: 'Bank', type: 'bank', balance: 1000, currency: 'EUR', createdAt: 0, updatedAt: 0,
  };
  const broker: Account = {
    id: BROKER_ID, name: 'Broker', type: 'broker', balance: 0, currency: 'EUR', createdAt: 1, updatedAt: 0,
  };
  const tx: Transaction = {
    id: 't1', symbol: 'AAPL', name: 'Apple', assetType: 'stock', side: 'buy',
    quantity: 10, price: 100, currency: 'EUR', date: '2024-03-05', createdAt: 0, updatedAt: 0,
  };
  const goal: Goal = {
    id: GOAL_ID, name: 'Goal', targetAmount: 10000, currency: 'EUR',
    linkedAccountIds: [BROKER_ID], manualCurrentAmount: 0, createdAt: 0, updatedAt: 0,
  };
  const month: MonthlyEntry = {
    id: '2024-03', month: '2024-03', income: 3000, endCash: 2000, currency: 'EUR', createdAt: 0, updatedAt: 0,
  };
  return {
    accounts: [bank, broker],
    transactions: [tx],
    prices: new Map<string, PriceQuote>([
      ['AAPL', { symbol: 'AAPL', price: 100, currency: 'EUR', changePercent: 0 }],
    ]),
    goals: [goal],
    monthly: [month],
    holdingAccountMap: {}, // AAPL (stock) defaults to the primary broker
  };
}

const snapshot = (input: DeriveFinanceInput) => {
  const f = deriveFinance(input);
  const march = f.monthly.rows.find((r) => r.month === '2024-03')!;
  return {
    portfolioValue: f.portfolio.summary.totalValueEur,
    brokerBalance: f.accountBalances.byAccountId[BROKER_ID],
    totalInvested: f.accountTotals.totalInvestedEur,
    netWorth: f.netWorth.netWorthEur,
    goalCurrent: f.goals.find((g) => g.goal.id === GOAL_ID)!.current,
    monthInvested: march.investedEur,
    monthSavings: march.savingsEur,
    reconciles: investedReconciles(f.accountBalances, f.portfolio.summary.totalValueEur),
  };
};

describe('deriveFinance — end-to-end propagation', () => {
  it('one Buy propagates to portfolio, account, net worth, goal and the month', () => {
    const before = snapshot(baseInput());

    // Baseline: 10 AAPL @ 100 = 1000; cash (bank) 1000.
    expect(before).toMatchObject({
      portfolioValue: 1000,
      brokerBalance: 1000,
      totalInvested: 1000,
      netWorth: 2000, // 1000 cash + 1000 invested
      goalCurrent: 1000, // goal linked to the broker
      monthInvested: 1000,
      monthSavings: 2000, // netDeployed 1000 + ΔCash (2000 − 1000 seed)
      reconciles: true,
    });

    // Add ONE Buy of 5 @ 100 (= 500) in the same month.
    const input = baseInput();
    input.transactions.push({
      id: 't2', symbol: 'AAPL', name: 'Apple', assetType: 'stock', side: 'buy',
      quantity: 5, price: 100, currency: 'EUR', date: '2024-03-20', createdAt: 0, updatedAt: 0,
    });
    const after = snapshot(input);

    // The +500 flows everywhere, consistently.
    expect(after.portfolioValue).toBeCloseTo(before.portfolioValue + 500);
    expect(after.brokerBalance).toBeCloseTo(before.brokerBalance + 500);
    expect(after.totalInvested).toBeCloseTo(before.totalInvested + 500);
    expect(after.netWorth).toBeCloseTo(before.netWorth + 500);
    expect(after.goalCurrent).toBeCloseTo(before.goalCurrent + 500);
    expect(after.monthInvested).toBeCloseTo(before.monthInvested + 500);
    expect(after.monthSavings).toBeCloseTo((before.monthSavings ?? 0) + 500);
    expect(after.reconciles).toBe(true);

    // Net worth stays exactly cash + invested, never double-counted.
    expect(after.netWorth).toBeCloseTo(1000 + after.totalInvested);
  });
});
