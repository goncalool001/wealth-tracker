import { accountsService } from '@/services/firestore/accountsService';
import { transactionsService } from '@/services/firestore/transactionsService';
import { holdingAccountMapService } from '@/services/firestore/settingsService';
import { primaryAccountOfType } from '@/services/derive/deriveAccountBalances';
import { INVESTED_ACCOUNT_TYPES, type AccountType } from '@/constants/finance';
import { HOLDING_ACCOUNT_MAP_ID } from '@/types/settings';
import type { Account } from '@/types/account';

const FLAG = (uid: string): string => `wt:migrated:holdingMap:${uid}`;

const accountTypeForAsset = (assetType: string): AccountType =>
  assetType === 'crypto' ? 'crypto' : 'broker';

/**
 * One-time, idempotent, non-destructive migration to the derived investment-balance
 * model:
 *  - seeds `holdingAccountMap` so each held symbol routes to the primary Broker
 *    (stocks/ETFs) or primary Crypto account (auto-creating one if a class has
 *    holdings but no account), without overwriting any existing user choices;
 *  - moves each investment account's manual balance into `legacyBalance` and
 *    zeroes `balance`, so no figure is silently lost for one release.
 *
 * Guarded per-uid via a localStorage flag (set first, cleared on failure to retry).
 */
export async function migrateHoldingAccountMap(uid: string): Promise<void> {
  if (localStorage.getItem(FLAG(uid)) === '1') return;
  localStorage.setItem(FLAG(uid), '1');

  try {
    const [accounts, transactions, existing] = await Promise.all([
      accountsService.list(uid),
      transactionsService.list(uid),
      holdingAccountMapService.get(uid, HOLDING_ACCOUNT_MAP_ID),
    ]);

    const working: Account[] = [...accounts];

    const ensurePrimary = async (type: AccountType, name: string): Promise<Account | undefined> => {
      const needed = transactions.some((t) => accountTypeForAsset(t.assetType) === type);
      if (!needed) return primaryAccountOfType(working, type);
      const found = primaryAccountOfType(working, type);
      if (found) return found;
      const created = await accountsService.create(uid, {
        name,
        type,
        balance: 0,
        currency: 'EUR',
      });
      working.push(created);
      return created;
    };

    const broker = await ensurePrimary('broker', 'Brokerage');
    const crypto = await ensurePrimary('crypto', 'Crypto');

    // Seed the map for symbols that don't already have an explicit assignment.
    const map: Record<string, string> = { ...(existing?.map ?? {}) };
    for (const tx of transactions) {
      const sym = tx.symbol.toUpperCase();
      if (map[sym]) continue;
      const target = accountTypeForAsset(tx.assetType) === 'crypto' ? crypto : broker;
      if (target) map[sym] = target.id;
    }
    await holdingAccountMapService.set(uid, HOLDING_ACCOUNT_MAP_ID, { map });

    // Preserve any remaining manual investment-account balances.
    await Promise.all(
      working
        .filter(
          (a) =>
            INVESTED_ACCOUNT_TYPES.includes(a.type) &&
            a.legacyBalance === undefined &&
            a.balance !== 0,
        )
        .map((a) => accountsService.update(uid, a.id, { legacyBalance: a.balance, balance: 0 })),
    );
  } catch {
    // Allow a retry on the next load.
    localStorage.removeItem(FLAG(uid));
  }
}
