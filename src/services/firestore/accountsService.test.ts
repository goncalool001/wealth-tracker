import { beforeEach, describe, expect, it } from 'vitest';
import { accountsService } from '@/services/firestore/accountsService';
import type { CreateInput } from '@/types/common';
import type { Account } from '@/types/account';

const sample: CreateInput<Account> = {
  name: 'Bank',
  type: 'bank',
  balance: 100,
  currency: 'EUR',
};

describe('accountsService (local backend)', () => {
  beforeEach(() => localStorage.clear());

  it('creates, lists, updates and removes documents', async () => {
    const created = await accountsService.create('u1', sample);
    expect(created.id).toBeTruthy();
    expect(created.createdAt).toBeGreaterThan(0);
    expect(created.balance).toBe(100);

    expect(await accountsService.list('u1')).toHaveLength(1);

    const updated = await accountsService.update('u1', created.id, { balance: 250 });
    expect(updated.balance).toBe(250);
    expect(updated.updatedAt).toBeGreaterThanOrEqual(created.updatedAt);

    await accountsService.remove('u1', created.id);
    expect(await accountsService.list('u1')).toHaveLength(0);
  });

  it('isolates data per user (uid scoping)', async () => {
    await accountsService.create('u1', sample);
    expect(await accountsService.list('u1')).toHaveLength(1);
    // A different user must not see u1's data.
    expect(await accountsService.list('u2')).toHaveLength(0);
  });
});
