import type { CreateInput } from '@/types/common';
import type { DailySnapshot } from '@/types/snapshot';
import type { Goal } from '@/types/goal';

const round2 = (value: number): number => Math.round(value * 100) / 100;

interface SnapshotParams {
  date: string;
  netWorthEur: number;
  portfolioValueEur: number;
  cashEur: number;
  goals: Goal[];
}

/** Builds today's snapshot payload, capturing wealth + per-goal progress. */
export function buildSnapshot(params: SnapshotParams): CreateInput<DailySnapshot> {
  const goalProgress: Record<string, number> = {};
  for (const goal of params.goals) {
    goalProgress[goal.id] =
      goal.targetAmount > 0
        ? Math.min(100, Math.max(0, (goal.currentAmount / goal.targetAmount) * 100))
        : 0;
  }

  return {
    date: params.date,
    netWorthEur: round2(params.netWorthEur),
    portfolioValueEur: round2(params.portfolioValueEur),
    cashEur: round2(params.cashEur),
    goalProgress,
  };
}
