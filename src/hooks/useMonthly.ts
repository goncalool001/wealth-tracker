import { monthlyService } from '@/services/firestore/monthlyService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { MonthlyEntry } from '@/types/monthly';

const hooks = createEntityHooks<MonthlyEntry>(monthlyService, queryKeys.monthly);

export const useMonthly = hooks.useList;
/** Create or edit a month — keyed by the month id (YYYY-MM), so it's idempotent. */
export const useUpsertMonthly = hooks.useUpsert;
export const useDeleteMonthly = hooks.useRemove;
