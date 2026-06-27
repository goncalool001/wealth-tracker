import { beforeEach, describe, expect, it } from 'vitest';
import { migrateMonthly } from '@/services/migrations/migrateMonthly';
import { monthlyService } from '@/services/firestore/monthlyService';
import { accountsService } from '@/services/firestore/accountsService';
import { deriveMonthlyEngine } from '@/services/derive/monthlyEngine';

const monthlyKey = (uid: string) => `wt:data:monthly_finance/${uid}/items`;

describe('migrateMonthly', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('maps salary→income and back-solves endCash so savings reproduce the old saved', async () => {
    const uid = 'm-mig';
    // A cash account giving a base of 1000, plus a broker (ignored for cash base).
    await accountsService.create(uid, { name: 'Bank', type: 'bank', balance: 1000, currency: 'EUR' });
    localStorage.setItem(
      monthlyKey(uid),
      JSON.stringify([
        { id: '2026-01', month: '2026-01', salary: 3000, expenses: 2000, saved: 800, invested: 200, currency: 'EUR', createdAt: 0, updatedAt: 0 },
        { id: '2026-02', month: '2026-02', salary: 3000, expenses: 1800, saved: 600, invested: 200, currency: 'EUR', createdAt: 0, updatedAt: 0 },
      ]),
    );

    await migrateMonthly(uid);

    const entries = await monthlyService.list(uid);
    const jan = entries.find((e) => e.month === '2026-01');
    const feb = entries.find((e) => e.month === '2026-02');
    expect(jan?.income).toBe(3000);
    expect(jan?.startCash).toBe(1000);
    expect(jan?.endCash).toBe(1800); // 1000 + 800
    expect(feb?.endCash).toBe(2400); // 1800 + 600
    // Legacy fields preserved (not discarded).
    expect((jan as { saved?: number }).saved).toBe(800);

    // The engine reproduces the old monthly savings (no transactions those months).
    const rows = deriveMonthlyEngine(entries, {}, 1000);
    expect(rows[0].savingsEur).toBeCloseTo(800);
    expect(rows[1].savingsEur).toBeCloseTo(600);
  });

  it('is idempotent — a second run leaves migrated months unchanged', async () => {
    const uid = 'm-mig-2';
    await accountsService.create(uid, { name: 'Bank', type: 'bank', balance: 500, currency: 'EUR' });
    localStorage.setItem(
      monthlyKey(uid),
      JSON.stringify([
        { id: '2026-01', month: '2026-01', salary: 3000, saved: 700, currency: 'EUR', createdAt: 0, updatedAt: 0 },
      ]),
    );

    await migrateMonthly(uid);
    const afterFirst = (await monthlyService.list(uid))[0].endCash;
    localStorage.removeItem(`wt:migrated:monthly:${uid}`);
    await migrateMonthly(uid);
    const afterSecond = (await monthlyService.list(uid))[0].endCash;

    expect(afterFirst).toBe(1200); // 500 + 700
    expect(afterSecond).toBe(1200);
  });
});
