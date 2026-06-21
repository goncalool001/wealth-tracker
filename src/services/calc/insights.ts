// Pure insight engine: reads the engine's output and surfaces 2–4 plain-language
// observations with worked numbers. No UI/i18n — returns keys + raw params that
// the InsightCards component formats and translates.

import { runProjection } from './projection';
import { computeFire } from './fire';
import { scenarioProjectionInput, scenarioFireInput, SCENARIOS } from './scenarios';
import type { FireInput, FireResult, ProjectionInput, ProjectionResult } from './planning';

export type InsightTone = 'positive' | 'primary' | 'muted';

export type InsightKey =
  | 'growthSplit'
  | 'crossover'
  | 'contribInvest'
  | 'progress'
  | 'contribFire'
  | 'coastReached'
  | 'coastPending';

export interface Insight {
  key: InsightKey;
  tone: InsightTone;
  /** Raw numbers; the component formats them for interpolation. */
  params: Record<string, number>;
}

const plus100 = SCENARIOS.find((s) => s.key === 'plus100')!;

export function deriveInvestmentInsights(
  input: ProjectionInput,
  result: ProjectionResult,
): Insight[] {
  const insights: Insight[] = [];
  const end = result.endBalanceNominal;
  const growth = result.totalGrowthNominal;

  // 1. How much of the end balance is compound growth vs money you put in.
  insights.push({
    key: 'growthSplit',
    tone: growth >= result.totalContributions ? 'positive' : 'primary',
    params: { growthPct: end > 0 ? (growth / end) * 100 : 0, growth, end },
  });

  // 2. The year compounding overtakes cumulative contributions.
  const crossover = result.series.find(
    (p) => p.contributionsCumulative > 0 && p.growthCumulative >= p.contributionsCumulative,
  );
  if (crossover && crossover.year > 0) {
    insights.push({ key: 'crossover', tone: 'primary', params: { year: Math.round(crossover.year) } });
  }

  // 3. The impact of saving €100/mo more.
  const more = runProjection(scenarioProjectionInput(input, plus100));
  const delta = more.endBalanceNominal - end;
  if (delta > 0) {
    insights.push({ key: 'contribInvest', tone: 'positive', params: { delta, years: input.years } });
  }

  return insights;
}

export function deriveFireInsights(input: FireInput, result: FireResult): Insight[] {
  const insights: Insight[] = [];

  // 1. Progress to the FIRE number.
  insights.push({
    key: 'progress',
    tone: result.progressPct >= 100 ? 'positive' : 'primary',
    params: { progressPct: result.progressPct, fireNumber: result.fireNumber },
  });

  // 2. The impact of saving €100/mo more on the time to FI.
  if (!result.alreadyFi && result.monthsToFi !== null) {
    const more = computeFire(scenarioFireInput(input, plus100));
    if (more.monthsToFi !== null) {
      const months = result.monthsToFi - more.monthsToFi;
      if (months > 0) {
        insights.push({ key: 'contribFire', tone: 'positive', params: { months } });
      }
    }
  }

  // 3. Coast FIRE status.
  if (result.coastReached) {
    insights.push({ key: 'coastReached', tone: 'positive', params: { age: input.targetFiAge } });
  } else {
    insights.push({
      key: 'coastPending',
      tone: 'muted',
      params: { coastNumber: result.coastFireNumber, age: input.targetFiAge },
    });
  }

  return insights;
}
