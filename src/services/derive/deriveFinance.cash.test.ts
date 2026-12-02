import { describe, expect, it } from 'vitest';
import { deriveFinance } from '@/services/derive/deriveFinance';
import type { Account } from '@/types/account';
import type { MonthlyEntry } from '@/types/monthly';

const base = { createdAt: 0, updatedAt: 0 };
const bank: Account = {
  ...base,
  id: 'bank',
  name: 'ActivoBank',
  type: 'bank',
  balance: 1675.9,
  currency: 'EUR',
  balanceHistory: [
    { date: '2026-08-31', balance: 1000 },
    { date: '2026-09-30', balance: 1300 },
    { date: '2026-10-31', balance: 1500 },
  ],
};
const entry = (month: string, over: Partial<MonthlyEntry> = {}): MonthlyEntry => ({
  ...base,
  id: month,
  month,
  income: 2000,
  endCash: 0,
  currency: 'EUR',
  ...over,
});

describe('Monthly Finance from recorded balances', () => {
  const out = deriveFinance({
    accounts: [bank],
    transactions: [],
    prices: new Map(),
    goals: [],
    monthly: [
      entry('2026-09', { endCashFromAccounts: true }),
      entry('2026-10', { endCashFromAccounts: true }),
      entry('2026-11', { endCash: 1600 }), // typed by hand: kept
    ],
  });
  const [sep, oct, nov] = out.monthly.rows;

  it('takes end cash from the balances on each month end', () => {
    expect(sep.endCashEur).toBe(1300);
    expect(oct.endCashEur).toBe(1500);
    expect(nov.endCashEur).toBe(1600);
  });

  it('starts the first month from the balance recorded the day before it', () => {
    expect(sep.startCashEur).toBe(1000);
    expect(sep.savingsEur).toBe(300);
    expect(oct.savingsEur).toBe(200);
  });
});
