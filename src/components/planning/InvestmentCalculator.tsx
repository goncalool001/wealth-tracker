import {
  Wallet,
  PiggyBank,
  TrendingUp,
  Sparkles,
  Target,
  RotateCcw,
  AlertCircle,
  Info,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { ChartCard } from '@/components/charts/ChartCard';
import { Button } from '@/components/common/Button';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { TextField } from '@/components/forms/fields';
import { NumberStepper } from '@/components/forms/NumberStepper';
import { ProjectionChart, type ProjectionLine } from '@/components/charts/ProjectionChart';
import { ContributionScheduleEditor } from '@/components/planning/ContributionScheduleEditor';
import { PlanningHeadline } from '@/components/planning/PlanningHeadline';
import { PlanningKpiRow, type PlanningKpi } from '@/components/planning/PlanningKpiRow';
import { PlanningShell } from '@/components/planning/PlanningShell';
import { RailSummaryInvestment } from '@/components/planning/RailSummary';
import { ScenarioBar } from '@/components/planning/ScenarioBar';
import { ScenarioDeltas } from '@/components/planning/ScenarioDeltas';
import { MilestoneLadder } from '@/components/planning/MilestoneLadder';
import { InsightCards } from '@/components/planning/InsightCards';
import { useInvestmentPlan } from '@/hooks/usePlanning';
import { useInvestmentScenarios } from '@/hooks/useScenarios';
import { useFormatters } from '@/hooks/useFormatters';
import { useChartTheme } from '@/hooks/useChartTheme';
import { deriveMilestones, visibleMilestones } from '@/services/calc/milestones';
import { deriveInvestmentInsights } from '@/services/calc/insights';
import { usePlanningStore, type PlanMode, type PlanningDefaults } from '@/store/planningStore';
import type { ProjectionInput, SolveTarget } from '@/services/calc/planning';
import { cn } from '@/utils/cn';
import { scenarioColors } from '@/utils/color';

interface InvestmentCalculatorProps {
  defaults: PlanningDefaults;
}

const SOLVE_TARGETS: SolveTarget[] = [
  'endAmount',
  'startingAmount',
  'returnRate',
  'years',
  'contribution',
];

export function InvestmentCalculator({ defaults }: InvestmentCalculatorProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const mode = usePlanningStore((s) => s.mode);
  const setMode = usePlanningStore((s) => s.setMode);
  const inv = usePlanningStore((s) => s.investment);
  const setInvestment = usePlanningStore((s) => s.setInvestment);
  const resetInvestmentToData = usePlanningStore((s) => s.resetInvestmentToData);
  const activeScenarios = usePlanningStore((s) => s.activeScenarios);
  const toggleScenario = usePlanningStore((s) => s.toggleScenario);
  const result = useInvestmentPlan(inv);
  const theme = useChartTheme();
  const advanced = mode === 'advanced';
  const salaryVisible = inv.schedule.some((p) => p.mode === 'percentOfSalary');

  const num = (value: string) => {
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
  };
  const compact = (value: number) => fmt.currencyCompact(value);
  const exact = (value: number) => fmt.currency(value);
  /** Whole-euro figure for monthly contributions (no awkward "€792.8"). */
  const monthly = (value: number) => fmt.currency(value, 'EUR', { maximumFractionDigits: 0 });

  const solving = inv.solveFor !== 'endAmount';
  const goalMode = inv.solveFor === 'contribution';
  const ok = result.ok;
  const projection = ok ? result.projection : null;
  const solvedValue = ok ? result.value : null;
  const clamped = ok ? result.clamped : false;
  const requiredMode = goalMode && ok && solvedValue !== null;

  // Scenarios only apply to a forward projection (not while solving).
  const scen = useInvestmentScenarios(inv, solving ? [] : activeScenarios);
  const scenColors = scenarioColors(theme.palette, scen.scenarios.length);

  // Insights + milestones apply to a forward projection (not while solving).
  const showExtras = !solving && projection !== null;

  // Hero chart: balance area (primary) + contributions line (teal) + scenario overlays.
  const heroCategories = projection ? projection.series.map((p) => Math.round(p.year)) : [];
  const heroLines: ProjectionLine[] = projection
    ? [
        {
          name: t('planning.series.balance'),
          color: theme.palette[0],
          points: projection.series.map((p) => p.balanceNominal),
          area: true,
          endLabel: compact(projection.endBalanceNominal),
        },
        {
          name: t('planning.series.contributions'),
          color: theme.palette[4],
          points: projection.series.map((p) => p.startingPrincipal + p.contributionsCumulative),
          dashed: true,
        },
        ...(showExtras
          ? scen.scenarios.map((s, i) => ({
              name: t(`planning.scenarios.${s.key}`),
              color: scenColors[i],
              points: s.points,
              dashed: true,
            }))
          : []),
      ]
    : [];
  const invInput: ProjectionInput = {
    startingAmount: inv.startingAmount,
    annualReturn: inv.returnPct / 100,
    years: inv.years,
    schedule: inv.schedule,
    annualInflation: inv.inflationPct / 100,
    monthlySalary: inv.monthlySalary,
    annualSalaryGrowth: inv.salaryGrowthPct / 100,
  };
  const insights = showExtras ? deriveInvestmentInsights(invInput, projection!) : [];
  const milestones = showExtras
    ? visibleMilestones(deriveMilestones(projection!.series, undefined, (p) => p.balanceNominal))
    : [];
  const milestoneMarkers = milestones
    .filter((m) => m.reachedYear !== null)
    .map((m) => ({ x: Math.round(m.reachedYear as number), y: m.value, label: compact(m.value) }));

  const modeOptions: SegmentOption<PlanMode>[] = [
    { value: 'simple', label: t('planning.mode.simple') },
    { value: 'advanced', label: t('planning.mode.advanced') },
  ];
  const goalOptions: SegmentOption<'project' | 'reachGoal'>[] = [
    { value: 'project', label: t('planning.simpleMode.project') },
    { value: 'reachGoal', label: t('planning.simpleMode.reachGoal') },
  ];
  const solveOptions: SegmentOption<SolveTarget>[] = SOLVE_TARGETS.map((v) => ({
    value: v,
    label: t(`planning.solve.${v}`),
  }));

  const startingShown =
    solving && inv.solveFor === 'startingAmount' && solvedValue !== null
      ? Math.round(solvedValue)
      : inv.startingAmount;
  const returnShown =
    solving && inv.solveFor === 'returnRate' && solvedValue !== null
      ? solvedValue * 100
      : inv.returnPct;
  const yearsShown =
    solving && inv.solveFor === 'years' && solvedValue !== null
      ? Math.round(solvedValue)
      : inv.years;

  const realFactor =
    projection && projection.endBalanceReal > 0
      ? projection.endBalanceNominal / projection.endBalanceReal
      : 1;
  const realHint = (nominal: number) =>
    advanced ? `${t('planning.investment.real')}: ${compact(nominal / realFactor)}` : undefined;

  const solvedHeadline = (): string => {
    if (!ok || solvedValue === null) return '—';
    switch (inv.solveFor) {
      case 'returnRate':
        return fmt.percent(solvedValue * 100);
      case 'years':
        return `${fmt.number(solvedValue, 1)}y`;
      case 'contribution':
        return `${monthly(solvedValue)}${t('planning.required.perMonth')}`;
      default:
        return compact(solvedValue);
    }
  };

  const kpis: PlanningKpi[] = projection
    ? [
        {
          label: t('planning.investment.endBalance'),
          value: compact(projection.endBalanceNominal),
          valueTitle: exact(projection.endBalanceNominal),
          countTo: projection.endBalanceNominal,
          format: compact,
          hint: realHint(projection.endBalanceNominal),
          icon: Wallet,
          accent: 'bg-primary/15 text-primary',
        },
        {
          label: t('planning.investment.totalStarting'),
          value: compact(projection.startingAmount),
          valueTitle: exact(projection.startingAmount),
          countTo: projection.startingAmount,
          format: compact,
          hint: realHint(projection.startingAmount),
          icon: PiggyBank,
          accent: 'bg-teal-500/15 text-teal-500',
        },
        {
          label: t('planning.investment.totalContributions'),
          value: compact(projection.totalContributions),
          valueTitle: exact(projection.totalContributions),
          countTo: projection.totalContributions,
          format: compact,
          hint: realHint(projection.totalContributions),
          icon: Sparkles,
          accent: 'bg-violet-500/15 text-violet-500',
        },
        {
          label: t('planning.investment.totalGrowth'),
          value: compact(projection.totalGrowthNominal),
          valueTitle: exact(projection.totalGrowthNominal),
          countTo: projection.totalGrowthNominal,
          format: compact,
          hint: realHint(projection.totalGrowthNominal),
          icon: TrendingUp,
          accent: 'bg-positive/15 text-positive',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {projection && (
        <>
          <PlanningHeadline
            tab="investment"
            investment={{
              startingAmount: projection.startingAmount,
              monthlyContribution: inv.schedule[0]?.value ?? 0,
              years: inv.years,
              endBalance: projection.endBalanceNominal,
            }}
            required={
              requiredMode
                ? { monthly: solvedValue!, target: inv.targetEnd, years: inv.years }
                : undefined
            }
          />
          <PlanningKpiRow items={kpis} />
        </>
      )}

      <PlanningShell
        inputs={
          <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl options={modeOptions} value={mode} onChange={setMode} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => resetInvestmentToData(defaults)}
            >
              <RotateCcw className="h-4 w-4" />
              {t('planning.resetToData')}
            </Button>
          </div>

          {!advanced && (
            <SegmentedControl
              options={goalOptions}
              value={goalMode ? 'reachGoal' : 'project'}
              onChange={(v) =>
                setInvestment({ solveFor: v === 'reachGoal' ? 'contribution' : 'endAmount' })
              }
              ariaLabel={t('planning.simpleMode.reachGoal')}
            />
          )}

          {advanced && (
            <div>
              <p className="mb-1.5 text-sm font-medium text-content">
                {t('planning.investment.solveFor')}
              </p>
              <div className="overflow-x-auto">
                <SegmentedControl
                  options={solveOptions}
                  value={inv.solveFor}
                  onChange={(v) => setInvestment({ solveFor: v })}
                  ariaLabel={t('planning.investment.solveFor')}
                />
              </div>
            </div>
          )}

          {solving && (
            <TextField
              id="inv-target"
              label={t('planning.investment.targetEnd')}
              type="number"
              inputMode="decimal"
              value={String(inv.targetEnd)}
              onChange={(v) => setInvestment({ targetEnd: num(v) })}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="inv-starting"
              label={t('planning.investment.startingAmount')}
              type="number"
              inputMode="decimal"
              value={String(startingShown)}
              onChange={(v) => setInvestment({ startingAmount: num(v) })}
              disabled={solving && inv.solveFor === 'startingAmount'}
              hint={t('planning.fromDataHint')}
            />
            {!advanced && !goalMode && (
              <TextField
                id="inv-monthly"
                label={t('planning.investment.monthlyContribution')}
                type="number"
                inputMode="decimal"
                value={String(inv.schedule[0]?.value ?? 0)}
                onChange={(v) => setInvestment({ schedule: [{ ...inv.schedule[0], value: num(v) }] })}
              />
            )}
            {advanced && salaryVisible && (
              <TextField
                id="inv-salary"
                label={t('planning.investment.monthlySalary')}
                type="number"
                inputMode="decimal"
                value={String(inv.monthlySalary)}
                onChange={(v) => setInvestment({ monthlySalary: num(v) })}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <NumberStepper
              id="inv-return"
              label={t('planning.investment.return')}
              min={0}
              max={20}
              step={0.1}
              suffix="%"
              value={returnShown}
              onChange={(v) => setInvestment({ returnPct: v })}
              disabled={solving && inv.solveFor === 'returnRate'}
            />
            <NumberStepper
              id="inv-years"
              label={t('planning.investment.years')}
              min={1}
              max={50}
              suffix="y"
              value={yearsShown}
              onChange={(v) => setInvestment({ years: v })}
              disabled={solving && inv.solveFor === 'years'}
            />
          </div>

          {advanced && (
            <>
              <NumberStepper
                id="inv-inflation"
                label={t('planning.investment.inflation')}
                min={0}
                max={8}
                step={0.1}
                suffix="%"
                value={inv.inflationPct}
                onChange={(v) => setInvestment({ inflationPct: v })}
              />
              {salaryVisible && (
                <NumberStepper
                  id="inv-salary-growth"
                  label={t('planning.investment.salaryGrowth')}
                  min={0}
                  max={10}
                  step={0.1}
                  suffix="%"
                  value={inv.salaryGrowthPct}
                  onChange={(v) => setInvestment({ salaryGrowthPct: v })}
                />
              )}
              <ContributionScheduleEditor
                idPrefix="inv-sched"
                schedule={inv.schedule}
                onChange={(schedule) => setInvestment({ schedule })}
              />
            </>
          )}
          </Card>
        }
        railSummary={
          projection ? (
            <RailSummaryInvestment
              endValue={projection.endBalanceNominal}
              moneyIn={projection.startingAmount + projection.totalContributions}
              growth={projection.totalGrowthNominal}
            />
          ) : undefined
        }
        chart={
          !ok ? (
            <Card className="flex items-center gap-3 p-5 text-sm text-negative">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {t('planning.investment.contributionMultiPhase')}
            </Card>
          ) : (
            <ChartCard
              fill
              title={t('planning.chart.investTitle')}
              subtitle={t('planning.chart.investSub')}
              action={
                !solving ? (
                  <ScenarioBar
                    tab="investment"
                    active={activeScenarios}
                    onToggle={toggleScenario}
                    compact
                  />
                ) : undefined
              }
            >
              <ProjectionChart
                categories={heroCategories}
                lines={heroLines}
                milestones={milestoneMarkers}
                showLegend
                height="100%"
              />
            </ChartCard>
          )
        }
        below={
          !ok ? undefined : (
            <>
              {solving && (
                <Card
                  className={cn('p-5', goalMode && 'border-primary/30 bg-primary/[0.04]')}
                >
                  <div className="flex items-center gap-2 text-sm text-content-muted">
                    {goalMode && <Target className="h-4 w-4 shrink-0 text-primary" />}
                    <span>
                      {goalMode
                        ? t('planning.required.label')
                        : `${t('planning.investment.result')}: ${t(`planning.solve.${inv.solveFor}`)}`}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-3xl font-bold tracking-tight text-primary">
                    {solvedHeadline()}
                  </p>
                  {goalMode && (
                    <p className="mt-1 text-sm text-content-muted">
                      {t('planning.required.sub', {
                        target: compact(inv.targetEnd),
                        years: inv.years,
                      })}
                    </p>
                  )}
                  {clamped && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-content-muted">
                      <Info className="h-3.5 w-3.5 shrink-0" />
                      {t('planning.investment.clamped')}
                    </p>
                  )}
                </Card>
              )}

              {!solving && (
                <>
                  <InsightCards insights={insights} />
                  <MilestoneLadder milestones={milestones} />
                  <ScenarioDeltas
                    tab="investment"
                    base={scen.base}
                    scenarios={scen.scenarios}
                    colors={scenColors}
                  />
                </>
              )}

              {advanced && (
                <Card className="overflow-hidden">
                  <div className="border-b border-border px-5 py-4">
                    <h3 className="font-semibold text-content">
                      {t('planning.investment.breakdown')}
                    </h3>
                  </div>
                  <div className="max-h-72 overflow-auto">
                    <table className="w-full min-w-[460px] text-sm">
                      <thead className="sticky top-0 bg-surface">
                        <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-content-subtle">
                          <th className="px-5 py-2.5 font-semibold">{t('planning.table.year')}</th>
                          <th className="px-5 py-2.5 text-right font-semibold">
                            {t('planning.table.contributions')}
                          </th>
                          <th className="px-5 py-2.5 text-right font-semibold">
                            {t('planning.table.balance')}
                          </th>
                          <th className="px-5 py-2.5 text-right font-semibold">
                            {t('planning.table.real')}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {projection!.series.map((p) => (
                          <tr key={p.monthIndex} className="border-b border-border/60 last:border-0">
                            <td className="px-5 py-2 text-content">{Math.round(p.year)}</td>
                            <td className="px-5 py-2 text-right tabular-nums text-content-muted">
                              {fmt.currency(p.contributionsCumulative)}
                            </td>
                            <td className="px-5 py-2 text-right font-semibold tabular-nums text-content">
                              {fmt.currency(p.balanceNominal)}
                            </td>
                            <td className="px-5 py-2 text-right tabular-nums text-content-muted">
                              {fmt.currency(p.balanceReal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          )
        }
      />
    </div>
  );
}
