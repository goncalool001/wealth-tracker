import { accountSnapshotsService } from '@/services/firestore/snapshotsService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { AccountSnapshot } from '@/types/snapshot';

const hooks = createEntityHooks<AccountSnapshot>(
  accountSnapshotsService,
  queryKeys.accountSnapshots,
);

/** Read-only list of daily account snapshots (cash / invested / net worth over time). */
export const useAccountSnapshots = hooks.useList;
