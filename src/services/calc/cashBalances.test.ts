import { describe, expect, it } from 'vitest';
import {
  accountBalanceOn,
  cashRecordDates,
  monthEnd,
  recordBalance,
  removeBalanceRecord,
  totalCashOn,
} from '@/services/calc/cashBalances';
import type { Account } from '@/types/account';

const account = (over: Partial<Account>): Account => ({
  id: 'a',
  name: 'Bank',
  type: 'bank',
  balance: 1000,
  currency: 'EUR',
  createdAt: Date.parse('2026-10-01'),
  updatedAt: Date.parse('2026-10-01'),
  ...over,
});

describe('cash balances over time', () => {
  it('reads the latest record on or before a date', () => {
    const bank = account({
      balance: 1700,
      balanceHistory: [
        { date: '2026-11-30', balance: 1700 },
        { date: '2026-10-31', balance: 1200 },
      ],
    });
    expect(accountBalanceOn(bank, '2026-11-15')).toBe(1200);
    expect(accountBalanceOn(bank, '2026-11-30')).toBe(1700);
    expect(accountBalanceOn(bank, '2026-09-01')).toBe(1200); // before the first: the first
    expect(accountBalanceOn(account({}), '2026-01-01')).toBe(1000); // no history: current
  });

  it('sums cash accounts only, in EUR', () => {
    const accounts = [
      account({ id: 'b', balance: 500 }),
      account({ id: 'usd', balance: 100, currency: 'USD' }),
      account({ id: 'brk', type: 'broker', balance: 9999 }),
      account({ id: 'loan', type: 'loan', balance: 3000 }),
    ];
    expect(totalCashOn(accounts, '2026-12-01')).toBeCloseTo(500 + 92, 6);
  });

  it('keeps the previous balance when the first record is made', () => {
    const next = recordBalance(account({ balance: 1000 }), '2026-11-30', 1675.9);
    expect(next.balance).toBe(1675.9);
    expect(next.balanceHistory).toEqual([
      { date: '2026-10-01', balance: 1000 },
      { date: '2026-11-30', balance: 1675.9 },
    ]);
  });

  it('keeps the current balance when the first record is back-dated', () => {
    const bank = account({ balance: 3250.5, updatedAt: Date.parse('2026-12-01') });
    const next = recordBalance(bank, '2026-10-31', 2900);
    expect(next.balance).toBe(3250.5);
    expect(next.balanceHistory).toEqual([
      { date: '2026-10-31', balance: 2900 },
      { date: '2026-12-01', balance: 3250.5 },
    ]);
  });

  it('replaces a same-day record, and a back-dated one leaves the current balance', () => {
    let bank = account({ balanceHistory: [{ date: '2026-11-30', balance: 1600 }], balance: 1600 });
    bank = { ...bank, ...recordBalance(bank, '2026-11-30', 1675.9) };
    expect(bank.balanceHistory).toEqual([{ date: '2026-11-30', balance: 1675.9 }]);
    bank = { ...bank, ...recordBalance(bank, '2026-10-31', 1200) };
    expect(bank.balance).toBe(1675.9);
    expect(cashRecordDates([bank])).toEqual(['2026-10-31', '2026-11-30']);
    const removed = removeBalanceRecord(bank, '2026-11-30');
    expect(removed.balance).toBe(1200);
  });

  it('knows month ends', () => {
    expect(monthEnd('2026-11')).toBe('2026-11-30');
    expect(monthEnd('2028-02')).toBe('2028-02-29');
  });
});
