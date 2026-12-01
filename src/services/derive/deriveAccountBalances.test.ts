import { describe, expect, it } from 'vitest';
import {
  deriveAccountBalances,
  investedReconciles,
  primaryAccountOfType,
  resolveHoldingAccountId,
} from '@/services/derive/deriveAccountBalances';
import { derivePortfolio } from '@/services/calc/portfolio';
import type { Account } from '@/types/account';
import type { Position } from '@/services/calc/portfolio';
import type { Transaction } from '@/types/transaction';
import type { PriceQuote } from '@/types/market';

const account = (over: Partial<Account>): Account => ({
  id: 'a',
  name: 'Account',
  type: 'broker',
  balance: 0,
  currency: 'EUR',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

const position = (over: Partial<Position>): Position => ({
  symbol: 'AAPL',
  name: 'Apple Inc.',
  assetType: 'stock',
  currency: 'EUR',
  quantity: 1,
  avgCostEur: 100,
  currentPrice: 100,
  currentPriceEur: 100,
  marketValueEur: 100,
  costBasisEur: 100,
  plEur: 0,
  plPct: 0,
  allocationPct: 0,
  ...over,
});

describe('primaryAccountOfType', () => {
  it('returns the earliest-created account of a type', () => {
    const accounts = [
      account({ id: 'b2', type: 'broker', createdAt: 200 }),
      account({ id: 'b1', type: 'broker', createdAt: 100 }),
      account({ id: 'c1', type: 'crypto', createdAt: 50 }),
    ];
    expect(primaryAccountOfType(accounts, 'broker')?.id).toBe('b1');
    expect(primaryAccountOfType(accounts, 'crypto')?.id).toBe('c1');
    expect(primaryAccountOfType(accounts, 'bank')).toBeUndefined();
  });
});

describe('resolveHoldingAccountId', () => {
  const accounts = [
    account({ id: 'brk1', type: 'broker', createdAt: 100 }),
    account({ id: 'brk2', type: 'broker', createdAt: 200 }),
    account({ id: 'cry1', type: 'crypto', createdAt: 100 }),
  ];

  it('honours an explicit mapping to an existing investment account', () => {
    expect(resolveHoldingAccountId('AAPL', 'stock', accounts, { AAPL: 'brk2' })).toBe('brk2');
  });

  it('falls back to the primary broker for stocks/ETFs and primary crypto for crypto', () => {
    expect(resolveHoldingAccountId('AAPL', 'stock', accounts, {})).toBe('brk1');
    expect(resolveHoldingAccountId('VWCE', 'etf', accounts, {})).toBe('brk1');
    expect(resolveHoldingAccountId('BTC', 'crypto', accounts, {})).toBe('cry1');
  });

  it('ignores a mapping to a missing or non-investment account and uses the default', () => {
    expect(resolveHoldingAccountId('AAPL', 'stock', accounts, { AAPL: 'gone' })).toBe('brk1');
    const withBank = [...accounts, account({ id: 'bank1', type: 'bank' })];
    expect(resolveHoldingAccountId('AAPL', 'stock', withBank, { AAPL: 'bank1' })).toBe('brk1');
  });

  it('returns null when no suitable account exists', () => {
    expect(resolveHoldingAccountId('BTC', 'crypto', [], {})).toBeNull();
  });
});

describe('deriveAccountBalances', () => {
  it('rolls holdings into mapped/default accounts and keeps cash as the manual balance', () => {
    const accounts = [
      account({ id: 'bank', type: 'bank', balance: 1000, currency: 'EUR' }),
      account({ id: 'usd', type: 'cash', balance: 100, currency: 'USD' }), // 92 EUR
      account({ id: 'brk', type: 'broker', createdAt: 100 }),
      account({ id: 'cry', type: 'crypto', createdAt: 100 }),
    ];
    const positions = [
      position({ symbol: 'AAPL', assetType: 'stock', marketValueEur: 600 }),
      position({ symbol: 'VWCE', assetType: 'etf', marketValueEur: 400 }),
      position({ symbol: 'BTC', assetType: 'crypto', marketValueEur: 250 }),
    ];

    const b = deriveAccountBalances(positions, accounts, {});
    expect(b.byAccountId.bank).toBeCloseTo(1000);
    expect(b.byAccountId.usd).toBeCloseTo(92);
    expect(b.byAccountId.brk).toBeCloseTo(1000); // 600 + 400
    expect(b.byAccountId.cry).toBeCloseTo(250);
    expect(b.holdingsByAccountId.brk.map((h) => h.symbol)).toEqual(['AAPL', 'VWCE']);
    expect(b.totalCashEur).toBeCloseTo(1092);
    expect(b.totalInvestedEur).toBeCloseTo(1250);
    expect(b.unassignedEur).toBeCloseTo(0);
  });

  it('counts holdings with no resolvable account as unassigned (still reconciles)', () => {
    const accounts = [account({ id: 'bank', type: 'bank', balance: 500, currency: 'EUR' })];
    const positions = [position({ symbol: 'AAPL', assetType: 'stock', marketValueEur: 777 })];

    const b = deriveAccountBalances(positions, accounts, {});
    expect(b.totalInvestedEur).toBeCloseTo(777);
    expect(b.unassignedEur).toBeCloseTo(777);
    expect(b.unassignedHoldings.map((h) => h.symbol)).toEqual(['AAPL']);
    expect(investedReconciles(b, 777)).toBe(true);
  });

  it('reconciles to the cent against derivePortfolio for a realistic mixed portfolio', () => {
    const tx = (over: Partial<Transaction>): Transaction => ({
      id: Math.random().toString(),
      symbol: 'AAPL',
      name: 'Apple',
      assetType: 'stock',
      side: 'buy',
      quantity: 1,
      price: 1,
      currency: 'USD',
      date: '2024-01-01',
      createdAt: 0,
      updatedAt: 0,
      ...over,
    });
    const transactions = [
      tx({
        symbol: 'AAPL',
        assetType: 'stock',
        quantity: 10,
        price: 150,
        currency: 'USD',
      }),
      tx({
        symbol: 'VWCE',
        assetType: 'etf',
        quantity: 25,
        price: 105,
        currency: 'EUR',
      }),
      tx({
        symbol: 'BTC',
        assetType: 'crypto',
        quantity: 0.05,
        price: 38000,
        currency: 'EUR',
      }),
    ];
    const prices = new Map<string, PriceQuote>([
      ['AAPL', { symbol: 'AAPL', price: 170, currency: 'USD', changePercent: 0 }],
      ['VWCE', { symbol: 'VWCE', price: 112, currency: 'EUR', changePercent: 0 }],
      ['BTC', { symbol: 'BTC', price: 41000, currency: 'EUR', changePercent: 0 }],
    ]);
    const accounts = [
      account({ id: 'brk', type: 'broker', createdAt: 100 }),
      account({ id: 'cry', type: 'crypto', createdAt: 100 }),
    ];

    const portfolio = derivePortfolio(transactions, prices);
    const b = deriveAccountBalances(portfolio.positions, accounts, {});

    expect(b.byAccountId.brk + b.byAccountId.cry + b.unassignedEur).toBeCloseTo(
      portfolio.summary.totalValueEur,
    );
    expect(investedReconciles(b, portfolio.summary.totalValueEur)).toBe(true);
  });
});

describe('deriveAccountBalances — trades pinned to an account', () => {
  const accounts = [
    account({ id: 'xtb', type: 'broker', createdAt: 100 }),
    account({ id: 'tr', type: 'broker', createdAt: 200 }),
  ];
  const tx = (accountId: string | undefined, quantity: number, side: 'buy' | 'sell' = 'buy') => ({
    symbol: 'VWCE.DE',
    side,
    quantity,
    ...(accountId ? { accountId } : {}),
  });

  it('splits one fund held at two brokers by the quantity bought in each', () => {
    const positions = [
      position({
        symbol: 'VWCE.DE',
        assetType: 'etf',
        quantity: 4,
        marketValueEur: 400,
      }),
    ];
    const b = deriveAccountBalances(positions, accounts, {}, [tx('xtb', 3), tx('tr', 1)]);
    expect(b.byAccountId.xtb).toBeCloseTo(300, 6);
    expect(b.byAccountId.tr).toBeCloseTo(100, 6);
    expect(b.accountsBySymbol['VWCE.DE']).toEqual({
      pinned: ['xtb', 'tr'],
      unpinned: false,
    });
    expect(investedReconciles(b, 400)).toBe(true);
  });

  it('sends unpinned quantity through the map / class default', () => {
    const positions = [
      position({
        symbol: 'VWCE.DE',
        assetType: 'etf',
        quantity: 2,
        marketValueEur: 200,
      }),
    ];
    const b = deriveAccountBalances(positions, accounts, { 'VWCE.DE': 'tr' }, [
      tx('xtb', 1),
      tx(undefined, 1),
    ]);
    expect(b.byAccountId.xtb).toBeCloseTo(100, 6);
    expect(b.byAccountId.tr).toBeCloseTo(100, 6);
    expect(b.accountsBySymbol['VWCE.DE']).toEqual({
      pinned: ['xtb'],
      unpinned: true,
    });
  });

  it('nets sells within an account and ignores an account that sold out', () => {
    const positions = [
      position({
        symbol: 'VWCE.DE',
        assetType: 'etf',
        quantity: 1,
        marketValueEur: 150,
      }),
    ];
    const b = deriveAccountBalances(positions, accounts, {}, [
      tx('xtb', 2),
      tx('xtb', 2, 'sell'),
      tx('tr', 1),
    ]);
    expect(b.byAccountId.xtb).toBe(0);
    expect(b.byAccountId.tr).toBe(150);
  });

  it('treats a trade pinned to a deleted account as unpinned', () => {
    const positions = [position({ symbol: 'VWCE.DE', assetType: 'etf', marketValueEur: 100 })];
    const b = deriveAccountBalances(positions, accounts, {}, [tx('gone', 1)]);
    expect(b.byAccountId.xtb).toBe(100);
    expect(b.accountsBySymbol['VWCE.DE']).toEqual({
      pinned: [],
      unpinned: true,
    });
  });
});
