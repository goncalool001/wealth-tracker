import { describe, expect, it } from 'vitest';
import { deriveFinance } from '@/services/derive/deriveFinance';
import { addMonths, todayIso } from '@/utils/date';
import type { Account } from '@/types/account';
import type { MonthlyEntry } from '@/types/monthly';

const base = { createdAt: 0, updatedAt: 0 };
const today = todayIso();
const threeMonthsAgo = addMonths(today, -3);

const bank: Account = {
  ...base,
  id: 'bank',
  name: 'Bank',
  type: 'bank',
  balance: 5000,
  currency: 'EUR',
};
const car: Account = {
  ...base,
  id: 'car',
  name: 'Car',
  type: 'loan',
  balance: 2000,
  currency: 'EUR',
  loan: {
    ratePct: 8.2,
    interestTaxPct: 4,
    instalment: 100,
    paymentDay: Number(threeMonthsAgo.slice(8, 10)),
    prepaymentMode: 'instalment',
    balanceDate: threeMonthsAgo,
    events: [],
  },
};
const monthOf = (iso: string) => iso.slice(0, 7);
const entry = (month: string): MonthlyEntry => ({
  ...base,
  id: month,
  month,
  income: 2000,
  endCash: 5000,
  currency: 'EUR',
});

describe('deriveFinance with a loan', () => {
  const out = deriveFinance({
    accounts: [bank, car],
    transactions: [],
    prices: new Map(),
    goals: [],
    monthly: [entry(monthOf(addMonths(today, -2))), entry(monthOf(addMonths(today, -1)))],
  });
  const loan = out.loans[0];

  it('runs the schedule and subtracts what is owed from net worth, never from cash', () => {
    expect(out.loans).toHaveLength(1);
    // Three instalments of ~100 since the stated 2,000, mostly capital.
    expect(loan.summary.balance).toBeLessThan(1800);
    expect(loan.summary.balance).toBeGreaterThan(1700);
    expect(out.accountTotals.totalCashEur).toBe(5000);
    expect(out.netWorth.debtEur).toBeCloseTo(loan.summary.balance, 6);
    expect(out.netWorth.netWorthEur).toBeCloseTo(5000 - loan.summary.balance, 6);
    expect(out.accountBalances.byAccountId.car).toBeCloseTo(-loan.summary.balance, 6);
  });

  it("counts each month's capital repaid as savings", () => {
    const last = out.monthly.rows[out.monthly.rows.length - 1];
    expect(last.debtRepaidEur).toBeGreaterThan(80);
    expect(last.debtRepaidEur).toBeLessThan(100);
    // Cash unchanged, nothing invested: the savings are exactly the capital repaid.
    expect(last.savingsEur).toBeCloseTo(last.debtRepaidEur, 6);
    expect(last.repaidRate).toBeCloseTo((last.debtRepaidEur / 2000) * 100, 6);
  });

  it('tracks a payoff goal against the loan', () => {
    const withGoal = deriveFinance({
      accounts: [bank, car],
      transactions: [],
      prices: new Map(),
      goals: [
        {
          ...base,
          id: 'g',
          name: 'Car paid off',
          kind: 'payoff',
          loanAccountId: 'car',
          targetAmount: 2000,
          currency: 'EUR',
          targetDate: addMonths(today, 6),
          linkedAccountIds: [],
          manualCurrentAmount: 0,
        },
      ],
      monthly: [],
    });
    const row = withGoal.goals[0];
    expect(row.loan?.account.id).toBe('car');
    // Repaid so far = what was owed when set − what is owed now.
    expect(row.current).toBeCloseTo(2000 - row.loan!.summary.balance, 6);
    expect(row.derived.estimatedDate).toBe(row.loan!.summary.payoffDate);
    // ~1,750 left over 6 instalments needs ~300/month, not the scheduled 100.
    expect(row.derived.status).toBe('behind');
    expect(row.derived.requiredMonthly).toBeGreaterThan(280);
    expect(row.derived.requiredMonthly).toBeLessThan(320);
  });
});
