import { useEffect, useRef } from 'react';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import { useCurrentUid } from '@/hooks/useCurrentUid';
import { buildSnapshot } from '@/services/calc/snapshot';
import { round2 } from '@/utils/round';
import {
  accountSnapshotsService,
  portfolioSnapshotsService,
  snapshotsService,
} from '@/services/firestore/snapshotsService';
import { queryClient } from '@/services/queryClient';
import { queryKeys } from '@/constants/queryKeys';
import { todayIso } from '@/utils/date';

/**
 * On app open, once the derived finance bundle is ready, writes today's snapshots
 * (idempotent via the date document id): the wealth/goal `daily_snapshots` doc
 * plus the `portfolioSnapshots` and `accountSnapshots` points that power the
 * Portfolio and Accounts history charts. Every figure comes from the shared
 * derivation layer, so stored history can never drift from the live pages. The
 * daily Vercel cron writes the same docs server-side for days the app isn't opened.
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

        const goalProgress: Record<string, number> = {};
        for (const row of finance.goals) {
          goalProgress[row.goal.id] = row.derived.progressPct;
        }
        const { portfolio, accountTotals, netWorth } = finance;

        await Promise.all([
          snapshotsService.set(
            uid,
            today,
            buildSnapshot({
              date: today,
              netWorthEur: netWorth.netWorthEur,
              portfolioValueEur: portfolio.summary.totalValueEur,
              cashEur: accountTotals.totalCashEur,
              goalProgress,
            }),
          ),
          portfolioSnapshotsService.set(uid, today, {
            date: today,
            marketValue: round2(portfolio.summary.totalValueEur),
            totalCost: round2(portfolio.summary.totalCostEur),
            pl: round2(portfolio.summary.totalPlEur),
            currency: 'EUR',
          }),
          accountSnapshotsService.set(uid, today, {
            date: today,
            totalCash: round2(accountTotals.totalCashEur),
            totalInvested: round2(accountTotals.totalInvestedEur),
            // Derive from the rounded parts so the stored total always adds up.
            netWorth: round2(round2(accountTotals.totalCashEur) + round2(accountTotals.totalInvestedEur)),
            currency: 'EUR',
          }),
        ]);

        void queryClient.invalidateQueries({ queryKey: queryKeys.snapshots(uid) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.portfolioSnapshots(uid) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.accountSnapshots(uid) });
      } catch {
        written.current = false; // allow a retry on next mount
      }
    })();
  }, [uid, isLoading, pricesLoading, isError, finance]);
}
