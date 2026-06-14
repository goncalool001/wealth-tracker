import type { MonthlyEntry } from '@/types/monthly';
import { createCrudService } from '@/services/data/createCrudService';

/**
 * CRUD for monthly_finance/{uid}/items. The document id is the month (YYYY-MM),
 * so use `set(uid, month, data)` to upsert a month idempotently.
 */
export const monthlyService = createCrudService<MonthlyEntry>('monthly_finance');
