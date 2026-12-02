import { describe, expect, it } from 'vitest';
import { deriveGoalPace } from '@/services/derive/goalPace';
import type { Account } from '@/types/account';
import type { Goal } from '@/types/goal';
import type { Transaction } from '@/types/transaction';

const account = (
  id: string,
  type: Account['type'] = 'broker',
  name = id,
  createdAt = 0,
): Account => ({
  id,
  name,
  type,
  balance: 0,
  currency: 'EUR',
  createdAt,
  updatedAt: 0,
});
const goal = (linkedAccountIds: string[]): Goal => ({
  id: 'g',
  name: '10k',
  targetAmount: 10000,
  currency: 'EUR',
  linkedAccountIds,
  manualCurrentAmount: 0,
  createdAt: 0,
  updatedAt: 0,
});
const buy = (
  date: string,
  amount: number,
  accountId?: string,
  side: 'buy' | 'sell' = 'buy',
): Transaction => ({
  id: `${date}-${amount}`,
  symbol: 'VWCE.DE',
  name: 'FTSE All-World',
  assetType: 'etf',
  side,
  quantity: 1,
  price: amount,
  currency: 'EUR',
  date,
  createdAt: 0,
  updatedAt: 0,
  ...(accountId ? { accountId } : {}),
});

// XTB is the older broker, so it is the default for trades with no account.
const accounts = [
  account('xtb', 'broker', 'XTB', 1),
  account('tr', 'broker', 'Trade Republic', 2),
  account('bank', 'bank'),
];
const TODAY = '2026-12-01';

describe('deriveGoalPace', () => {
  it('takes the median monthly net contribution over the last 6 complete months', () => {
    const txs = [
      buy('2026-06-03', 300, 'xtb'),
      buy('2026-07-03', 300, 'xtb'),
      buy('2026-08-03', 1500, 'xtb'), // one-off
      buy('2026-09-03', 300, 'xtb'),
      buy('2026-09-20', 40, 'tr'),
      buy('2026-10-03', 300, 'xtb'),
      buy('2026-11-03', 300, 'xtb'),
      buy('2026-12-01', 999, 'xtb'), // current month: ignored
    ];
    const pace = deriveGoalPace(goal(['xtb', 'tr']), txs, accounts, {}, 0, TODAY);
    expect(pace).toEqual({
      monthlyEur: 300,
      basis: 'accounts',
      months: 6,
      accountNames: ['XTB', 'Trade Republic'],
    });
  });

  it('counts empty months as zero, nets sells, and ignores other accounts', () => {
    const txs = [
      buy('2026-06-03', 400, 'xtb'),
      buy('2026-07-03', 400, 'xtb'),
      buy('2026-07-10', 100, 'xtb', 'sell'),
      buy('2026-09-03', 400, 'xtb'),
      buy('2026-10-03', 400, 'tr'), // not linked
    ];
    // Jun 400, Jul 300, Aug 0, Sep 400, Oct 0, Nov 0 → median 150.
    expect(deriveGoalPace(goal(['xtb']), txs, accounts, {}, 0, TODAY)?.monthlyEur).toBe(150);
  });

  it('starts the window at the first trade so a new account is not diluted', () => {
    const txs = [buy('2026-10-05', 200, 'tr'), buy('2026-11-05', 260, 'tr')];
    expect(deriveGoalPace(goal(['tr']), txs, accounts, {}, 0, TODAY)).toMatchObject({
      monthlyEur: 230,
      months: 2,
    });
  });

  it('routes trades without an account through the holding map', () => {
    const txs = [buy('2026-11-05', 250)];
    expect(
      deriveGoalPace(goal(['tr']), txs, accounts, { 'VWCE.DE': 'tr' }, 0, TODAY)?.monthlyEur,
    ).toBe(250);
    expect(deriveGoalPace(goal(['tr']), txs, accounts, {}, 0, TODAY)).toBeNull(); // defaults to XTB
  });

  it('falls back to monthly savings without linked investment accounts, else null', () => {
    expect(deriveGoalPace(goal(['bank']), [], accounts, {}, 420, TODAY)).toMatchObject({
      monthlyEur: 420,
      basis: 'monthly',
    });
    expect(deriveGoalPace(goal([]), [], accounts, {}, 0, TODAY)).toBeNull();
    expect(
      deriveGoalPace(goal(['xtb']), [buy('2026-12-01', 300, 'xtb')], accounts, {}, 0, TODAY),
    ).toBeNull();
  });
});
