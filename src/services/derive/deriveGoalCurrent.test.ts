import { describe, expect, it } from 'vitest';
import { deriveGoalCurrent } from '@/services/derive/deriveGoalCurrent';
import type { Goal } from '@/types/goal';
import type { DerivedAccountBalances } from '@/services/derive/deriveAccountBalances';

const goal = (over: Partial<Goal>): Goal => ({
  id: 'g',
  name: 'Goal',
  targetAmount: 10000,
  currency: 'EUR',
  linkedAccountIds: [],
  manualCurrentAmount: 0,
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

const balances = (byAccountId: Record<string, number>): DerivedAccountBalances => ({
  byAccountId,
  holdingsByAccountId: {},
  unassignedEur: 0,
  unassignedHoldings: [],
  accountsBySymbol: {},
  totalDebtEur: 0,
  totalCashEur: 0,
  investmentBalanceEur: 0,
  totalInvestedEur: 0,
});

describe('deriveGoalCurrent', () => {
  it('uses the manual amount when no accounts are linked', () => {
    expect(deriveGoalCurrent(goal({ manualCurrentAmount: 2400 }), balances({}))).toBe(2400);
  });

  it('sums the balances of linked accounts (EUR goal)', () => {
    const b = balances({ bank: 1000, brk: 2500, other: 999 });
    expect(deriveGoalCurrent(goal({ linkedAccountIds: ['bank', 'brk'] }), b)).toBeCloseTo(3500);
  });

  it('ignores a manual amount once accounts are linked', () => {
    const b = balances({ bank: 1000 });
    expect(
      deriveGoalCurrent(goal({ linkedAccountIds: ['bank'], manualCurrentAmount: 99999 }), b),
    ).toBeCloseTo(1000);
  });

  it('converts the linked EUR total back into a non-EUR goal currency', () => {
    // USD→EUR is 0.92, so EUR→USD divides by 0.92. 920 EUR = 1000 USD.
    const b = balances({ acc: 920 });
    expect(deriveGoalCurrent(goal({ currency: 'USD', linkedAccountIds: ['acc'] }), b)).toBeCloseTo(
      1000,
    );
  });

  it('treats a missing linked account as zero', () => {
    expect(deriveGoalCurrent(goal({ linkedAccountIds: ['gone'] }), balances({}))).toBe(0);
  });
});
