import { portfolioSnapshotsService } from '@/services/firestore/snapshotsService';
import { queryKeys } from '@/constants/queryKeys';
import { createEntityHooks } from '@/hooks/createEntityHooks';
import type { PortfolioSnapshot } from '@/types/snapshot';

const hooks = createEntityHooks<PortfolioSnapshot>(
  portfolioSnapshotsService,
  queryKeys.portfolioSnapshots,
);

/** Read-only list of daily portfolio snapshots (written by useEnsureSnapshot + cron). */
export const usePortfolioSnapshots = hooks.useList;
