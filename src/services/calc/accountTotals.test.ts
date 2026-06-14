import { describe, expect, it } from 'vitest';
import { deriveAccountTotals } from '@/services/calc/accountTotals';
import type { Account } from '@/types/account';

const acc = (over: Partial<Account>): Account => ({
  id: 'x',
  name: 'n',
  type: 'bank',
  balance: 0,
  currency: 'EUR',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

describe('deriveAccountTotals', () => {
  it('splits cash vs invested and converts to EUR', () => {
    const totals = deriveAccountTotals([
      acc({ type: 'bank', balance: 1000, currency: 'EUR' }),
      acc({ type: 'savings', balance: 500, currency: 'EUR' }),
      acc({ type: 'broker', balance: 1000, currency: 'EUR' }),
      acc({ type: 'crypto', balance: 200, currency: 'EUR' }),
      acc({ type: 'cash', balance: 100, currency: 'USD' }), // 100 * 0.92 = 92 EUR
    ]);

    expect(totals.totalCashEur).toBeCloseTo(1592); // 1000 + 500 + 92
    expect(totals.totalInvestedEur).toBeCloseTo(1200); // 1000 + 200
    expect(totals.totalEur).toBeCloseTo(2792);
  });

  it('returns zeros for no accounts', () => {
    expect(deriveAccountTotals([])).toEqual({
      totalCashEur: 0,
      totalInvestedEur: 0,
      totalEur: 0,
    });
  });
});
