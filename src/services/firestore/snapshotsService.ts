import type {
  AccountSnapshot,
  DailySnapshot,
  PortfolioSnapshot,
} from '@/types/snapshot';
import { createCrudService } from '@/services/data/createCrudService';

/**
 * CRUD for daily_snapshots/{uid}/days. The document id is the date (YYYY-MM-DD),
 * so use `set(uid, date, data)` to write today's snapshot idempotently.
 */
export const snapshotsService = createCrudService<DailySnapshot>('daily_snapshots', 'days');

/** CRUD for users/{uid}/portfolioSnapshots — doc id is the date (idempotent daily). */
export const portfolioSnapshotsService = createCrudService<PortfolioSnapshot>(
  'users',
  'portfolioSnapshots',
);

/** CRUD for users/{uid}/accountSnapshots — doc id is the date (idempotent daily). */
export const accountSnapshotsService = createCrudService<AccountSnapshot>(
  'users',
  'accountSnapshots',
);
