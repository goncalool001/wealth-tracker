import { accountsService } from '@/services/firestore/accountsService';
import { monthlyService } from '@/services/firestore/monthlyService';
import { INVESTED_ACCOUNT_TYPES } from '@/constants/finance';
import { toEur } from '@/utils/fx';
import type { MonthlyEntry } from '@/types/monthly';

const FLAG = (uid: string): string => `wt:migrated:monthly:${uid}`;

/** A stored month that may pre-date the income/endCash model. */
type LegacyMonthly = MonthlyEntry & {
  salary?: number;
  saved?: number;
  invested?: number;
  expenses?: number;
};

/**
 * One-time, idempotent, non-destructive migration to the income/endCash model:
 *  - `salary` → `income`;
 *  - back-solves `endCash` by chaining ΔCash ≈ the old `saved` from a base equal
 *    to the current cash total (set as the earliest month's `startCash` seed), so
 *    each month's derived savings reproduces the old `saved` figure;
 *  - updates (not overwrites) the docs, so the legacy fields are preserved for
 *    one release. Guarded per-uid via a localStorage flag.
 */
export async function migrateMonthly(uid: string): Promise<void> {
  if (localStorage.getItem(FLAG(uid)) === '1') return;
  localStorage.setItem(FLAG(uid), '1');

  try {
    const [accounts, entries] = await Promise.all([
      accountsService.list(uid),
      monthlyService.list(uid),
    ]);
    const legacy = (entries as LegacyMonthly[]).filter((e) => e.income === undefined);
    if (legacy.length === 0) return;

    const baseCash = accounts
      .filter((a) => !INVESTED_ACCOUNT_TYPES.includes(a.type))
      .reduce((sum, a) => sum + toEur(a.balance, a.currency), 0);

    const sorted = [...legacy].sort((a, b) => a.month.localeCompare(b.month));
    let running = baseCash;
    for (let i = 0; i < sorted.length; i += 1) {
      const e = sorted[i];
      const endCash = running + (e.saved ?? 0);
      await monthlyService.update(uid, e.month, {
        income: e.salary ?? 0,
        endCash,
        ...(i === 0 ? { startCash: baseCash } : {}),
      });
      running = endCash;
    }
  } catch {
    // Allow a retry on the next load.
    localStorage.removeItem(FLAG(uid));
  }
}
