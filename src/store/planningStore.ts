import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ContributionPhase, SolveTarget } from '@/services/calc/planning';

export type PlanTab = 'fire' | 'investment';
export type PlanMode = 'simple' | 'advanced';
/** Which return-scenario bands are overlaid on the projection chart. */
export type ScenarioBand = 'optimistic' | 'pessimistic';

export interface PlanningDefaults {
  currentInvested: number;
  monthlySalary: number;
  monthlyExpenses: number;
  annualSavings: number;
}

export interface FireInputsUi {
  currentInvested: number;
  annualExpenses: number;
  swrPct: number;
  realReturnPct: number;
  currentAge: number;
  targetFiAge: number;
  monthlySalary: number;
  schedule: ContributionPhase[];
}

export interface InvestmentInputsUi {
  startingAmount: number;
  returnPct: number;
  inflationPct: number;
  years: number;
  monthlySalary: number;
  salaryGrowthPct: number;
  schedule: ContributionPhase[];
  solveFor: SolveTarget;
  targetEnd: number;
}

const monthlyPhase = (value: number, toYear: number): ContributionPhase => ({
  fromYear: 1,
  toYear,
  mode: 'amount',
  value,
  frequency: 'monthly',
  timing: 'end',
});

/** Collapse any schedule to a single fixed monthly phase (used by simple mode). */
const collapseSchedule = (schedule: ContributionPhase[], toYear: number): ContributionPhase[] => [
  monthlyPhase(schedule[0]?.value ?? 0, schedule[0]?.toYear ?? toYear),
];

const INITIAL_FIRE: FireInputsUi = {
  currentInvested: 10_000,
  annualExpenses: 24_000,
  swrPct: 4,
  realReturnPct: 5,
  currentAge: 30,
  targetFiAge: 55,
  monthlySalary: 3_000,
  schedule: [monthlyPhase(500, 60)],
};

const INITIAL_INVESTMENT: InvestmentInputsUi = {
  startingAmount: 10_000,
  returnPct: 7,
  inflationPct: 2.5,
  years: 30,
  monthlySalary: 3_000,
  salaryGrowthPct: 0,
  schedule: [monthlyPhase(500, 30)],
  solveFor: 'endAmount',
  targetEnd: 1_000_000,
};

interface PlanningState {
  activeTab: PlanTab;
  mode: PlanMode;
  prefilledFromData: boolean;
  fire: FireInputsUi;
  investment: InvestmentInputsUi;
  /** Optimistic (+2pp return) / pessimistic (−2pp) bands shown on the chart. */
  bands: Record<ScenarioBand, boolean>;
  setActiveTab: (tab: PlanTab) => void;
  setMode: (mode: PlanMode) => void;
  setFire: (patch: Partial<FireInputsUi>) => void;
  setInvestment: (patch: Partial<InvestmentInputsUi>) => void;
  toggleBand: (band: ScenarioBand) => void;
  resetFireToData: (defaults: PlanningDefaults) => void;
  resetInvestmentToData: (defaults: PlanningDefaults) => void;
  /** One-time prefill when app data first becomes available. */
  applyDefaults: (defaults: PlanningDefaults) => void;
}

export const usePlanningStore = create<PlanningState>()(
  persist(
    (set, get) => ({
      activeTab: 'fire',
      mode: 'simple',
      prefilledFromData: false,
      fire: INITIAL_FIRE,
      investment: INITIAL_INVESTMENT,
      bands: { optimistic: true, pessimistic: true },
      setActiveTab: (activeTab) => set({ activeTab }),
      setMode: (mode) =>
        set((s) =>
          mode === 'simple'
            ? {
                mode,
                fire: { ...s.fire, schedule: collapseSchedule(s.fire.schedule, 60) },
                investment: {
                  ...s.investment,
                  solveFor: 'endAmount',
                  schedule: collapseSchedule(s.investment.schedule, s.investment.years),
                },
              }
            : { mode },
        ),
      setFire: (patch) => set((s) => ({ fire: { ...s.fire, ...patch } })),
      setInvestment: (patch) => set((s) => ({ investment: { ...s.investment, ...patch } })),
      toggleBand: (band) =>
        set((s) => ({ bands: { ...s.bands, [band]: !s.bands[band] } })),
      resetFireToData: (d) =>
        set((s) => ({
          fire: {
            ...s.fire,
            currentInvested: d.currentInvested,
            annualExpenses: Math.round(d.monthlyExpenses * 12),
            monthlySalary: d.monthlySalary,
            schedule: [monthlyPhase(Math.round(d.annualSavings / 12), s.fire.schedule[0]?.toYear ?? 60)],
          },
        })),
      resetInvestmentToData: (d) =>
        set((s) => ({
          investment: {
            ...s.investment,
            startingAmount: d.currentInvested,
            monthlySalary: d.monthlySalary,
            schedule: [
              monthlyPhase(Math.round(d.annualSavings / 12), s.investment.schedule[0]?.toYear ?? s.investment.years),
            ],
          },
        })),
      applyDefaults: (d) => {
        if (get().prefilledFromData) return;
        get().resetFireToData(d);
        get().resetInvestmentToData(d);
        set({ prefilledFromData: true });
      },
    }),
    {
      name: 'wt-planning',
      partialize: (state) => ({
        activeTab: state.activeTab,
        mode: state.mode,
        prefilledFromData: state.prefilledFromData,
        fire: state.fire,
        investment: state.investment,
        bands: state.bands,
      }),
    },
  ),
);
