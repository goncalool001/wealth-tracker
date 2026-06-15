import { snapshotsService } from '@/services/firestore/snapshotsService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { DailySnapshot } from '@/types/snapshot';

const hooks = createEntityHooks<DailySnapshot>(snapshotsService, queryKeys.snapshots);

/** Read-only list of daily snapshots (written by useEnsureSnapshot). */
export const useSnapshots = hooks.useList;
