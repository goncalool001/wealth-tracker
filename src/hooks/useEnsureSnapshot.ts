import { useEffect, useRef } from 'react';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { buildSnapshot } from '@/services/calc/snapshot';
import { snapshotsService } from '@/services/firestore/snapshotsService';
import { queryClient } from '@/services/queryClient';
import { queryKeys } from '@/constants/queryKeys';
import { todayIso } from '@/utils/date';

/**
 * On app open, once the derived finance bundle is ready, writes exactly one
 * snapshot for today (idempotent via the date document id). Reads every figure
 * from the shared derivation layer, so stored history can never drift from the
 * live pages.
 */
export function useEnsureSnapshot(): void {
  const uid = useCurrentUid();
  const { finance, isLoading, pricesLoading, isError } = useDerivedFinance();
  const written = useRef(false);

  useEffect(() => {
    if (!uid || written.current) return;
    if (isLoading || pricesLoading || isError) return;
    written.current = true;

    void (async () => {
      try {
        const today = todayIso();
        if (await snapshotsService.get(uid, today)) return;

        const goalProgress: Record<string, number> = {};
        for (const row of finance.goals) {
          goalProgress[row.goal.id] = row.derived.progressPct;
        }

        const snapshot = buildSnapshot({
          date: today,
          netWorthEur: finance.netWorth.netWorthEur,
          portfolioValueEur: finance.portfolio.summary.totalValueEur,
          cashEur: finance.accountTotals.totalCashEur,
          goalProgress,
        });
        await snapshotsService.set(uid, today, snapshot);
        void queryClient.invalidateQueries({ queryKey: queryKeys.snapshots(uid) });
      } catch {
        written.current = false; // allow a retry on next mount
      }
    })();
  }, [uid, isLoading, pricesLoading, isError, finance]);
}
