// Pure wealth-milestone derivation: when does the projection cross €100k, €250k,
// €500k, €1M …? Used for chart pins and the milestone ladder. No UI imports.

import type { ProjectionPoint } from './planning';

export interface Milestone {
  /** Threshold in € (nominal for Investment, real for FIRE). */
  value: number;
  /** Fractional year the balance first reaches the threshold, or null if never. */
  reachedYear: number | null;
}

export const DEFAULT_MILESTONES = [100_000, 250_000, 500_000, 1_000_000, 2_000_000];

/**
 * For each threshold, the (interpolated) year the picked balance first reaches it.
 * `series` is the engine's yearly snapshots; `pick` selects nominal vs real.
 */
export function deriveMilestones(
  series: ProjectionPoint[],
  thresholds: number[] = DEFAULT_MILESTONES,
  pick: (p: ProjectionPoint) => number = (p) => p.balanceNominal,
): Milestone[] {
  return thresholds.map((value) => {
    let reachedYear: number | null = null;
    for (let i = 0; i < series.length; i++) {
      if (pick(series[i]) >= value) {
        if (i === 0) {
          reachedYear = series[0].year;
        } else {
          const prev = series[i - 1];
          const cur = series[i];
          const pv = pick(prev);
          const cv = pick(cur);
          const frac = cv === pv ? 0 : (value - pv) / (cv - pv);
          reachedYear = prev.year + frac * (cur.year - prev.year);
        }
        break;
      }
    }
    return { value, reachedYear };
  });
}

/** Keep thresholds that are reached within the horizon plus the next one (the goal). */
export function visibleMilestones(milestones: Milestone[]): Milestone[] {
  const lastReached = milestones.reduce((acc, m, i) => (m.reachedYear !== null ? i : acc), -1);
  return milestones.filter((_, i) => i <= lastReached + 1);
}
