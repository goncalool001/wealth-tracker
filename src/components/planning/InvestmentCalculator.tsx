import { useMemo } from 'react';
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
import { ScenarioPills } from '@/components/planning/ScenarioPills';
import { InsightCards } from '@/components/planning/InsightCards';
import { BreakdownTable } from '@/components/planning/BreakdownTable';
import { useInvestmentPlan } from '@/hooks/usePlanning';
import { useFormatters } from '@/hooks/useFormatters';
import { useChartTheme } from '@/hooks/useChartTheme';
import { runProjection } from '@/services/calc/projection';
import { deriveInvestmentInsights } from '@/services/calc/insights';
import { usePlanningStore, type PlanMode, type PlanningDefaults } from '@/store/planningStore';
import type { ProjectionInput, SolveTarget } from '@/services/calc/planning';
import { cn } from '@/utils/cn';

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
  const bands = usePlanningStore((s) => s.bands);
  const toggleBand = usePlanningStore((s) => s.toggleBand);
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
  const monthly = (value: number) => fmt.currency(value, 'EUR', { maximumFractionDigits: 0 });

  const solving = inv.solveFor !== 'endAmount';
  const goalMode = inv.solveFor === 'contribution';
  const ok = result.ok;
  const projection = ok ? result.projection : null;
  const solvedValue = ok ? result.value : null;
  const clamped = ok ? result.clamped : false;
  const requiredMode = goalMode && ok && solvedValue !== null;
  const showExtras = !solving && projection !== null;

  const invInput: ProjectionInput = useMemo(
    () => ({
      startingAmount: inv.startingAmount,
      annualReturn: inv.returnPct / 100,
      years: inv.years,
      schedule: inv.schedule,
      annualInflation: inv.inflationPct / 100,
      monthlySalary: inv.monthlySalary,
      annualSalaryGrowth: inv.salaryGrowthPct / 100,
    }),
    [inv],
  );

  // Hero chart: balance area + contributions line + optimistic/pessimistic bands.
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
          color: theme.palette[3], // amber — distinct from the green optimistic band
          points: projection.series.map((p) => p.startingPrincipal + p.contributionsCumulative),
          dashed: true,
        },
      ]
    : [];
  if (showExtras && bands.optimistic) {
    heroLines.push({
      name: t('planning.scenarios.optimistic'),
      color: theme.palette[1],
      points: runProjection({ ...invInput, annualReturn: invInput.annualReturn + 0.02 }).series.map(
        (p) => p.balanceNominal,
      ),
      dashed: true,
    });
  }
  if (showExtras && bands.pessimistic) {
    heroLines.push({
      name: t('planning.scenarios.pessimistic'),
      color: theme.palette[5],
      points: runProjection({
        ...invInput,
        annualReturn: Math.max(0, invInput.annualReturn - 0.02),
      }).series.map((p) => p.balanceNominal),
      dashed: true,
    });
  }

  const insights = showExtras ? deriveInvestmentInsights(invInput, projection!) : [];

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
    solving && inv.solveFor === 'returnRate' && solvedValue !== null ? solvedValue * 100 : inv.returnPct;
  const yearsShown =
    solving && inv.solveFor === 'years' && solvedValue !== null ? Math.round(solvedValue) : inv.years;

  const realFactor =
    projection && projection.endBalanceReal > 0
      ? projection.endBalanceNominal / projection.endBalanceReal
      : 1;
  const growthPct =
    projection && projection.endBalanceNominal > 0
      ? (projection.totalGrowthNominal / projection.endBalanceNominal) * 100
      : 0;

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
          hint: advanced
            ? t('planning.investment.kpiReal', {
                value: compact(projection.endBalanceNominal / realFactor),
              })
            : t('planning.investment.kpiAfterYears', { years: inv.years }),
          icon: Wallet,
          accent: 'bg-primary/15 text-primary',
        },
        {
          label: t('planning.investment.totalInvested'),
          value: compact(projection.startingAmount),
          valueTitle: exact(projection.startingAmount),
          countTo: projection.startingAmount,
          format: compact,
          hint: t('planning.investment.kpiStartingCapital'),
          icon: PiggyBank,
          accent: 'bg-teal-500/15 text-teal-500',
        },
        {
          label: t('planning.investment.totalContributions'),
          value: compact(projection.totalContributions),
          valueTitle: exact(projection.totalContributions),
          countTo: projection.totalContributions,
          format: compact,
          hint: t('planning.investment.kpiOverYears', { years: inv.years }),
          icon: Sparkles,
          accent: 'bg-violet-500/15 text-violet-500',
        },
        {
          label: t('planning.investment.totalGrowth'),
          value: compact(projection.totalGrowthNominal),
          valueTitle: exact(projection.totalGrowthNominal),
          countTo: projection.totalGrowthNominal,
          format: compact,
          hint: t('planning.investment.kpiPctOfTotal', { pct: fmt.percent(growthPct, 0) }),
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

            <div className="grid grid-cols-2 gap-3.5">
              <TextField
                id="inv-starting"
                label={t('planning.investment.startingAmount')}
                type="number"
                inputMode="decimal"
                value={String(startingShown)}
                onChange={(v) => setInvestment({ startingAmount: num(v) })}
                disabled={solving && inv.solveFor === 'startingAmount'}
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

            <div className="grid grid-cols-2 gap-3.5">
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
                <div className="grid grid-cols-2 gap-3.5">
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
                </div>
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
              action={!solving ? <ScenarioPills bands={bands} onToggle={toggleBand} /> : undefined}
              footnote={!solving ? t('planning.scenarios.bandsNote') : undefined}
            >
              <ProjectionChart
                categories={heroCategories}
                lines={heroLines}
                showLegend
                height="100%"
                xFormatter={(v) => (Number(v) === 0 ? t('planning.chart.now') : `${v}y`)}
              />
            </ChartCard>
          )
        }
        below={
          !ok ? undefined : (
            <>
              {solving && (
                <Card className={cn('p-5', goalMode && 'border-primary/30 bg-primary/[0.04]')}>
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
                      {t('planning.required.sub', { target: compact(inv.targetEnd), years: inv.years })}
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

              {showExtras && (
                <>
                  <InsightCards insights={insights} />
                  <BreakdownTable input={invInput} horizonYears={inv.years} />
                </>
              )}
            </>
          )
        }
      />
    </div>
  );
}
