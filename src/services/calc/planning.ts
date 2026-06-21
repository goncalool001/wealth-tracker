// Shared types for the Planning calculators (FIRE + Investment). Pure domain —
// no UI/Firebase imports — consumed by projection.ts, solver.ts and fire.ts.

export type ContributionMode = 'amount' | 'percentOfSalary';
export type ContributionFrequency = 'monthly' | 'annual';
export type ContributionTiming = 'begin' | 'end';

/** One contiguous phase of a contribution schedule (years are 1-based, inclusive). */
export interface ContributionPhase {
  fromYear: number;
  toYear: number;
  mode: ContributionMode;
  /** € amount, or a percentage of monthly salary when mode is percentOfSalary. */
  value: number;
  frequency: ContributionFrequency;
  timing: ContributionTiming;
}

export interface ProjectionInput {
  startingAmount: number;
  /** Annual return as a decimal (0.07 = 7%). */
  annualReturn: number;
  years: number;
  schedule: ContributionPhase[];
  /** Annual inflation as a decimal; used for real-terms figures. Default 0. */
  annualInflation?: number;
  /** Monthly salary for percentOfSalary phases. Default 0. */
  monthlySalary?: number;
  /** Annual salary growth as a decimal. Default 0. */
  annualSalaryGrowth?: number;
  /** If set, the engine records the first month the nominal balance reaches this. */
  crossoverTarget?: number;
  /** Emit a snapshot every month (for the breakdown table) instead of yearly. */
  emitMonthly?: boolean;
}

export interface ProjectionPoint {
  /** Fractional year at this snapshot (0 = now). */
  year: number;
  monthIndex: number;
  balanceNominal: number;
  balanceReal: number;
  /** Constant starting principal (for the stacked-area chart). */
  startingPrincipal: number;
  contributionsCumulative: number;
  growthCumulative: number;
}

export interface ProjectionResult {
  /** Yearly snapshots (index 0 = now), plus a final snapshot for partial years. */
  series: ProjectionPoint[];
  endBalanceNominal: number;
  endBalanceReal: number;
  startingAmount: number;
  totalContributions: number;
  totalGrowthNominal: number;
  /** First month the balance reached `crossoverTarget`, or null if never (or no target). */
  crossoverMonth: number | null;
}

export type SolveTarget =
  | 'endAmount'
  | 'startingAmount'
  | 'returnRate'
  | 'years'
  | 'contribution';

export type SolveResult =
  | { ok: true; value: number; projection: ProjectionResult; clamped: boolean }
  | { ok: false; reason: 'unsupported' };

export interface FireInput {
  currentInvested: number;
  /** Annual retirement expenses in today's money. */
  annualExpenses: number;
  /** Safe withdrawal rate as a decimal (0.04 = 4%). */
  swr: number;
  /** Expected real return as a decimal. */
  realReturn: number;
  currentAge: number;
  targetFiAge: number;
  /** Real-terms (today's money) savings schedule. */
  schedule: ContributionPhase[];
  /** Monthly salary for percentOfSalary phases. */
  monthlySalary?: number;
  annualSalaryGrowth?: number;
}

export interface FireResult {
  fireNumber: number;
  progressPct: number;
  monthsToFi: number | null;
  yearsToFi: number | null;
  fiAge: number | null;
  fiDate: string | null;
  coastFireNumber: number;
  coastReached: boolean;
  alreadyFi: boolean;
  /** Real-terms projection used by the FIRE chart. */
  projection: ProjectionResult;
}
