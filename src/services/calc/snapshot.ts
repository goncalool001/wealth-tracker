import { round2 } from '@/utils/round';
import type { CreateInput } from '@/types/common';
import type { DailySnapshot } from '@/types/snapshot';

export interface SnapshotParams {
  date: string;
  netWorthEur: number;
  portfolioValueEur: number;
  cashEur: number;
  /** Per-goal progress percentage (0–100), keyed by goal id, from the derivation layer. */
  goalProgress: Record<string, number>;
}

/** Builds today's snapshot payload, capturing wealth + per-goal progress. */
export function buildSnapshot(params: SnapshotParams): CreateInput<DailySnapshot> {
  return {
    date: params.date,
    netWorthEur: round2(params.netWorthEur),
    portfolioValueEur: round2(params.portfolioValueEur),
    cashEur: round2(params.cashEur),
    goalProgress: params.goalProgress,
  };
}
