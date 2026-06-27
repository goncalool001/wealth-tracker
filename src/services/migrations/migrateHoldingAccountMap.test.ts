import { beforeEach, describe, expect, it } from 'vitest';
import { migrateHoldingAccountMap } from '@/services/migrations/migrateHoldingAccountMap';
import { accountsService } from '@/services/firestore/accountsService';
import { transactionsService } from '@/services/firestore/transactionsService';
import { holdingAccountMapService } from '@/services/firestore/settingsService';
import { HOLDING_ACCOUNT_MAP_ID } from '@/types/settings';

// Firebase is unconfigured under test, so the services use the localStorage backend.
const UID = 'migrate-test-user';

async function seedAccountsAndTx() {
  const broker = await accountsService.create(UID, {
    name: 'Trading 212',
    type: 'broker',
    balance: 8650.3,
    currency: 'EUR',
  });
  const crypto = await accountsService.create(UID, {
    name: 'Coinbase',
    type: 'crypto',
    balance: 2120.75,
    currency: 'EUR',
  });
  const bank = await accountsService.create(UID, {
    name: 'Revolut',
    type: 'bank',
    balance: 1000,
    currency: 'EUR',
  });
  await transactionsService.create(UID, {
    symbol: 'AAPL',
    name: 'Apple',
    assetType: 'stock',
    side: 'buy',
    quantity: 10,
    price: 150,
    currency: 'USD',
    date: '2024-03-15',
  });
  await transactionsService.create(UID, {
    symbol: 'BTC',
    name: 'Bitcoin',
    assetType: 'crypto',
    side: 'buy',
    quantity: 0.05,
    price: 38000,
    currency: 'EUR',
    date: '2024-01-10',
  });
  return { broker, crypto, bank };
}

describe('migrateHoldingAccountMap', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('seeds the map by class and moves manual investment balances into legacyBalance', async () => {
    const { broker, crypto, bank } = await seedAccountsAndTx();

    await migrateHoldingAccountMap(UID);

    const doc = await holdingAccountMapService.get(UID, HOLDING_ACCOUNT_MAP_ID);
    expect(doc?.map.AAPL).toBe(broker.id);
    expect(doc?.map.BTC).toBe(crypto.id);

    const accounts = await accountsService.list(UID);
    const brk = accounts.find((a) => a.id === broker.id);
    const cry = accounts.find((a) => a.id === crypto.id);
    const bnk = accounts.find((a) => a.id === bank.id);

    expect(brk?.balance).toBe(0);
    expect(brk?.legacyBalance).toBe(8650.3);
    expect(cry?.balance).toBe(0);
    expect(cry?.legacyBalance).toBe(2120.75);
    // Cash accounts are untouched.
    expect(bnk?.balance).toBe(1000);
    expect(bnk?.legacyBalance).toBeUndefined();
  });

  it('is idempotent and non-destructive when run again', async () => {
    const { broker } = await seedAccountsAndTx();
    await migrateHoldingAccountMap(UID);

    // Force a re-run by clearing only the guard flag.
    localStorage.removeItem(`wt:migrated:holdingMap:${UID}`);
    await migrateHoldingAccountMap(UID);

    const accounts = await accountsService.list(UID);
    // No duplicate broker/crypto accounts were created.
    expect(accounts.filter((a) => a.type === 'broker')).toHaveLength(1);
    expect(accounts.filter((a) => a.type === 'crypto')).toHaveLength(1);
    // Legacy balance is preserved, not clobbered to 0.
    expect(accounts.find((a) => a.id === broker.id)?.legacyBalance).toBe(8650.3);
  });

  it('auto-creates a primary account when a held class has none', async () => {
    await transactionsService.create(UID, {
      symbol: 'VWCE',
      name: 'Vanguard FTSE All-World',
      assetType: 'etf',
      side: 'buy',
      quantity: 25,
      price: 105,
      currency: 'EUR',
      date: '2024-05-20',
    });

    await migrateHoldingAccountMap(UID);

    const accounts = await accountsService.list(UID);
    const broker = accounts.find((a) => a.type === 'broker');
    expect(broker).toBeDefined();
    const doc = await holdingAccountMapService.get(UID, HOLDING_ACCOUNT_MAP_ID);
    expect(doc?.map.VWCE).toBe(broker?.id);
  });
});
