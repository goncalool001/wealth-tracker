import { migrateHoldingAccountMap } from '@/services/migrations/migrateHoldingAccountMap';
import { migrateGoals } from '@/services/migrations/migrateGoals';
import { migrateMonthly } from '@/services/migrations/migrateMonthly';

/**
 * Runs all data migrations for a user, in order. Each migration is idempotent
 * and guarded by its own per-uid flag, so this is safe to call on every app
 * open. Never throws — a failed migration is retried on the next load.
 */
export async function runMigrations(uid: string): Promise<void> {
  await migrateHoldingAccountMap(uid);
  await migrateGoals(uid);
  await migrateMonthly(uid);
}
