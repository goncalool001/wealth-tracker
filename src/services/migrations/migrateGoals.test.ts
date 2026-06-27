import { beforeEach, describe, expect, it } from 'vitest';
import { migrateGoals } from '@/services/migrations/migrateGoals';
import { goalsService } from '@/services/firestore/goalsService';

// goalsService uses the localStorage backend under test (Firebase unconfigured).
const goalsKey = (uid: string) => `wt:data:goals/${uid}/items`;

describe('migrateGoals', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('copies a legacy currentAmount to manualCurrentAmount and defaults linkedAccountIds', async () => {
    const uid = 'goal-mig';
    localStorage.setItem(
      goalsKey(uid),
      JSON.stringify([
        { id: 'g1', name: 'Emergency', targetAmount: 15000, currentAmount: 12000, currency: 'EUR', createdAt: 0, updatedAt: 0 },
      ]),
    );

    await migrateGoals(uid);

    const goals = await goalsService.list(uid);
    expect(goals[0].manualCurrentAmount).toBe(12000);
    expect(goals[0].linkedAccountIds).toEqual([]);
  });

  it('is idempotent and leaves already-migrated goals untouched', async () => {
    const uid = 'goal-mig-2';
    localStorage.setItem(
      goalsKey(uid),
      JSON.stringify([
        { id: 'g1', name: 'X', targetAmount: 1000, manualCurrentAmount: 500, linkedAccountIds: ['acc1'], currency: 'EUR', createdAt: 0, updatedAt: 0 },
      ]),
    );

    await migrateGoals(uid);
    localStorage.removeItem(`wt:migrated:goals:${uid}`);
    await migrateGoals(uid);

    const goals = await goalsService.list(uid);
    expect(goals[0].manualCurrentAmount).toBe(500);
    expect(goals[0].linkedAccountIds).toEqual(['acc1']);
  });
});
