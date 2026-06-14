import type { DailySnapshot } from '@/types/snapshot';
import { createCrudService } from '@/services/data/createCrudService';

/**
 * CRUD for daily_snapshots/{uid}/days. The document id is the date (YYYY-MM-DD),
 * so use `set(uid, date, data)` to write today's snapshot idempotently.
 */
export const snapshotsService = createCrudService<DailySnapshot>('daily_snapshots', 'days');
