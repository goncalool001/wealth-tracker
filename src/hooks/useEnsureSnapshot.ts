import { useEffect, useRef } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { usePortfolio } from '@/hooks/usePortfolio';
import { useGoals } from '@/hooks/useGoals';
import { useHoldingAccountMap } from '@/hooks/useHoldingAccountMap';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { deriveAccountTotals } from '@/services/calc/accountTotals';
import { deriveNetWorth } from '@/services/calc/netWorth';
import { buildSnapshot } from '@/services/calc/snapshot';
import { deriveAccountBalances } from '@/services/derive/deriveAccountBalances';
import { deriveGoalCurrent } from '@/services/derive/deriveGoalCurrent';
import { snapshotsService } from '@/services/firestore/snapshotsService';
import { queryClient } from '@/services/queryClient';
import { queryKeys } from '@/constants/queryKeys';
import { todayIso } from '@/utils/date';

/**
 * On app open, once accounts/goals/portfolio are loaded, writes exactly one
 * snapshot for today (idempotent via the date document id). Powers history charts.
 */
export function useEnsureSnapshot(): void {
  const uid = useCurrentUid();
  const { data: accounts, isSuccess: accountsReady } = useAccounts();
  const { data: goals, isSuccess: goalsReady } = useGoals();
  const { portfolio, isLoading: txLoading, pricesLoading } = usePortfolio();
  const { map: holdingMap, isLoading: mapLoading } = useHoldingAccountMap();
  const written = useRef(false);

  useEffect(() => {
    if (!uid || written.current) return;
    if (!accountsReady || !goalsReady || txLoading || pricesLoading || mapLoading) return;
    written.current = true;

    void (async () => {
      try {
        const today = todayIso();
        if (await snapshotsService.get(uid, today)) return;

        const totals = deriveAccountTotals(accounts ?? []);
        const netWorth = deriveNetWorth(totals, portfolio.summary);

        // Goal progress reads the same derived current amounts the pages show,
        // so stored history can never drift from the live figures.
        const balances = deriveAccountBalances(portfolio.positions, accounts ?? [], holdingMap);
        const goalProgress: Record<string, number> = {};
        for (const goal of goals ?? []) {
          const current = deriveGoalCurrent(goal, balances);
          goalProgress[goal.id] =
            goal.targetAmount > 0
              ? Math.min(100, Math.max(0, (current / goal.targetAmount) * 100))
              : 0;
        }

        const snapshot = buildSnapshot({
          date: today,
          netWorthEur: netWorth.netWorthEur,
          portfolioValueEur: portfolio.summary.totalValueEur,
          cashEur: totals.totalCashEur,
          goalProgress,
        });
        await snapshotsService.set(uid, today, snapshot);
        void queryClient.invalidateQueries({ queryKey: queryKeys.snapshots(uid) });
      } catch {
        written.current = false; // allow a retry on next mount
      }
    })();
  }, [
    uid,
    accountsReady,
    goalsReady,
    txLoading,
    pricesLoading,
    mapLoading,
    accounts,
    goals,
    portfolio,
    holdingMap,
  ]);
}
