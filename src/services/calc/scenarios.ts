// Pure scenario layer for the Planning calculators. Each scenario is a small
// delta applied to the base inputs (extra monthly saving, a higher return, lower
// expenses); the hooks run the existing engine on the result. No UI imports.

import type { FireInput, ProjectionInput, ContributionPhase } from './planning';

export type ScenarioKey = 'plus100' | 'plus500' | 'higherReturn' | 'lowerExpenses';
export type ScenarioTab = 'fire' | 'investment';

export interface ScenarioDef {
  key: ScenarioKey;
  /** Extra contribution in € per month (added to amount-mode phases). */
  monthlyDelta?: number;
  /** Added to the annual/real return (0.01 = +1pp). */
  returnDelta?: number;
  /** Multiplies annual expenses (0.9 = −10%); FIRE only. */
  expensesFactor?: number;
  /** Which tabs the scenario applies to. */
  tabs: ScenarioTab[];
}

export const SCENARIOS: ScenarioDef[] = [
  { key: 'plus100', monthlyDelta: 100, tabs: ['fire', 'investment'] },
  { key: 'plus500', monthlyDelta: 500, tabs: ['fire', 'investment'] },
  { key: 'higherReturn', returnDelta: 0.01, tabs: ['fire', 'investment'] },
  { key: 'lowerExpenses', expensesFactor: 0.9, tabs: ['fire'] },
];

export function scenariosForTab(tab: ScenarioTab): ScenarioDef[] {
  return SCENARIOS.filter((d) => d.tabs.includes(tab));
}

/** Add a per-month delta to every fixed-amount phase (annual phases get ×12). */
function bumpSchedule(schedule: ContributionPhase[], monthlyDelta: number): ContributionPhase[] {
  return schedule.map((p) =>
    p.mode === 'amount'
      ? { ...p, value: Math.max(0, p.value + (p.frequency === 'monthly' ? monthlyDelta : monthlyDelta * 12)) }
      : p,
  );
}

export function scenarioProjectionInput(base: ProjectionInput, def: ScenarioDef): ProjectionInput {
  return {
    ...base,
    annualReturn: base.annualReturn + (def.returnDelta ?? 0),
    schedule: def.monthlyDelta ? bumpSchedule(base.schedule, def.monthlyDelta) : base.schedule,
  };
}

export function scenarioFireInput(base: FireInput, def: ScenarioDef): FireInput {
  return {
    ...base,
    realReturn: base.realReturn + (def.returnDelta ?? 0),
    annualExpenses: base.annualExpenses * (def.expensesFactor ?? 1),
    schedule: def.monthlyDelta ? bumpSchedule(base.schedule, def.monthlyDelta) : base.schedule,
  };
}
