import { useEffect, useRef } from 'react';
import { useDerivedFinance } from '@/hooks/useDerivedFinance';
import type { DerivedFinance } from '@/services/derive/types';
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
 * Writes today's snapshots from the derived finance bundle, overwriting any
 * earlier write today (the doc id is the date): the wealth/goal
 * `daily_snapshots` doc plus the `portfolioSnapshots` and `accountSnapshots`
 * points. Every figure comes from the shared derivation layer, so stored
 * history can never drift from the live pages.
 */
export async function writeTodaySnapshots(uid: string, finance: DerivedFinance): Promise<void> {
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
      totalDebt: round2(accountTotals.totalDebtEur),
      // Derive from the rounded parts so the stored total always adds up.
      netWorth: round2(
        round2(accountTotals.totalCashEur) +
          round2(accountTotals.totalInvestedEur) -
          round2(accountTotals.totalDebtEur),
      ),
      currency: 'EUR',
    }),
  ]);

  void queryClient.invalidateQueries({ queryKey: queryKeys.snapshots(uid) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.portfolioSnapshots(uid) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.accountSnapshots(uid) });
}

/**
 * On app open, once the derived finance bundle is ready, writes today's
 * snapshots. The daily Vercel cron writes the same docs server-side for days the
 * app isn't opened, and the admin can force a write (see ForceUpdateButton).
 */
export function useEnsureSnapshot(): void {
  const uid = useCurrentUid();
  const { finance, isLoading, pricesLoading, isError } = useDerivedFinance();
  const written = useRef(false);

  useEffect(() => {
    if (!uid || written.current) return;
    if (isLoading || pricesLoading || isError) return;
    written.current = true;
    writeTodaySnapshots(uid, finance).catch(() => {
      written.current = false; // allow a retry on next mount
    });
  }, [uid, isLoading, pricesLoading, isError, finance]);
}
