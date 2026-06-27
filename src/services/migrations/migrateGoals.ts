import { goalsService } from '@/services/firestore/goalsService';
import type { Goal } from '@/types/goal';

const FLAG = (uid: string): string => `wt:migrated:goals:${uid}`;

/** A stored goal that may pre-date the linked-accounts model. */
type LegacyGoal = Goal & { currentAmount?: number };

/**
 * One-time, idempotent, non-destructive migration to the linked-accounts goal
 * model: each existing goal keeps its typed amount as `manualCurrentAmount` and
 * starts with no linked accounts, so nothing breaks and the user can opt in to
 * funding goals from accounts. Guarded per-uid via a localStorage flag.
 */
export async function migrateGoals(uid: string): Promise<void> {
  if (localStorage.getItem(FLAG(uid)) === '1') return;
  localStorage.setItem(FLAG(uid), '1');

  try {
    const goals = (await goalsService.list(uid)) as LegacyGoal[];
    await Promise.all(
      goals
        .filter((g) => g.manualCurrentAmount === undefined || g.linkedAccountIds === undefined)
        .map((g) =>
          goalsService.update(uid, g.id, {
            manualCurrentAmount: g.manualCurrentAmount ?? g.currentAmount ?? 0,
            linkedAccountIds: g.linkedAccountIds ?? [],
          }),
        ),
    );
  } catch {
    // Allow a retry on the next load.
    localStorage.removeItem(FLAG(uid));
  }
}
