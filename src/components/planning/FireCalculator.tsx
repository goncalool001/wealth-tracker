import { useMemo } from 'react';
import { Flame, CalendarClock, TrendingUp, Target, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { ChartCard } from '@/components/charts/ChartCard';
import { Button } from '@/components/common/Button';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { TextField } from '@/components/forms/fields';
import { NumberStepper } from '@/components/forms/NumberStepper';
import { FireProjectionChart, type ScenarioLine } from '@/components/charts/FireProjectionChart';
import { ContributionScheduleEditor } from '@/components/planning/ContributionScheduleEditor';
import { PlanningHeadline } from '@/components/planning/PlanningHeadline';
import { PlanningKpiRow, type PlanningKpi } from '@/components/planning/PlanningKpiRow';
import { PlanningShell } from '@/components/planning/PlanningShell';
import { RailSummaryFire } from '@/components/planning/RailSummary';
import { ScenarioPills } from '@/components/planning/ScenarioPills';
import { InsightCards } from '@/components/planning/InsightCards';
import { BreakdownTable } from '@/components/planning/BreakdownTable';
import { useFirePlan } from '@/hooks/usePlanning';
import { useFormatters } from '@/hooks/useFormatters';
import { useChartTheme } from '@/hooks/useChartTheme';
import { computeFire } from '@/services/calc/fire';
import { deriveFireInsights } from '@/services/calc/insights';
import type { FireInput, ProjectionInput } from '@/services/calc/planning';
import { usePlanningStore, type PlanMode, type PlanningDefaults } from '@/store/planningStore';
import { cn } from '@/utils/cn';

interface FireCalculatorProps {
  defaults: PlanningDefaults;
}

export function FireCalculator({ defaults }: FireCalculatorProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const mode = usePlanningStore((s) => s.mode);
  const setMode = usePlanningStore((s) => s.setMode);
  const fire = usePlanningStore((s) => s.fire);
  const setFire = usePlanningStore((s) => s.setFire);
  const resetFireToData = usePlanningStore((s) => s.resetFireToData);
  const bands = usePlanningStore((s) => s.bands);
  const toggleBand = usePlanningStore((s) => s.toggleBand);
  const result = useFirePlan(fire);
  const theme = useChartTheme();
  const advanced = mode === 'advanced';
  const salaryVisible = fire.schedule.some((p) => p.mode === 'percentOfSalary');

  const compact = (value: number) => (Number.isFinite(value) ? fmt.currencyCompact(value) : '—');
  const exact = (value: number) => (Number.isFinite(value) ? fmt.currency(value) : '—');
  const num = (value: string) => {
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
  };

  const fireInput: FireInput = useMemo(
    () => ({
      currentInvested: fire.currentInvested,
      annualExpenses: fire.annualExpenses,
      swr: fire.swrPct / 100,
      realReturn: fire.realReturnPct / 100,
      currentAge: fire.currentAge,
      targetFiAge: fire.targetFiAge,
      schedule: fire.schedule,
      monthlySalary: fire.monthlySalary,
    }),
    [fire],
  );

  const insights = deriveFireInsights(fireInput, result);

  // Optimistic (+2pp) / pessimistic (−2pp) real-return bands for the chart.
  const scenarioLines: ScenarioLine[] = [];
  if (bands.optimistic) {
    scenarioLines.push({
      label: t('planning.scenarios.optimistic'),
      color: theme.palette[1],
      points: computeFire({ ...fireInput, realReturn: fireInput.realReturn + 0.02 }).projection.series.map(
        (p) => p.balanceReal,
      ),
    });
  }
  if (bands.pessimistic) {
    scenarioLines.push({
      label: t('planning.scenarios.pessimistic'),
      color: theme.palette[5],
      points: computeFire({
        ...fireInput,
        realReturn: Math.max(0, fireInput.realReturn - 0.02),
      }).projection.series.map((p) => p.balanceReal),
    });
  }

  // Breakdown table: real-terms projection, capped a few years past FI.
  const tableHorizon = Math.min(
    Math.max((result.yearsToFi !== null ? Math.ceil(result.yearsToFi) : 30) + 5, 20),
    50,
  );
  const tableInput: ProjectionInput = useMemo(
    () => ({
      startingAmount: fire.currentInvested,
      annualReturn: fire.realReturnPct / 100,
      years: tableHorizon,
      schedule: fire.schedule,
      annualInflation: 0,
      monthlySalary: fire.monthlySalary,
    }),
    [fire, tableHorizon],
  );

  const modeOptions: SegmentOption<PlanMode>[] = [
    { value: 'simple', label: t('planning.mode.simple') },
    { value: 'advanced', label: t('planning.mode.advanced') },
  ];

  const yrs = t('planning.fire.yrs');
  const yearsToFiValue = result.alreadyFi
    ? t('planning.fire.alreadyFi')
    : result.yearsToFi === null
      ? t('planning.fire.neverFi')
      : `${fmt.number(result.yearsToFi, 1)} ${yrs}`;

  const kpis: PlanningKpi[] = [
    {
      label: t('planning.fire.fireNumber'),
      value: compact(result.fireNumber),
      valueTitle: exact(result.fireNumber),
      countTo: result.fireNumber,
      format: compact,
      hint: t('planning.fire.kpiSwr', { swr: fmt.percent(fire.swrPct, 1) }),
      icon: Flame,
      accent: 'bg-amber-500/15 text-amber-500',
    },
    {
      label: t('planning.fire.progress'),
      value: fmt.percent(result.progressPct),
      countTo: result.progressPct,
      format: (n: number) => fmt.percent(n),
      progress: result.progressPct,
      icon: Target,
      accent: 'bg-primary/15 text-primary',
    },
    {
      label: t('planning.fire.yearsToFi'),
      value: yearsToFiValue,
      countTo: result.alreadyFi || result.yearsToFi === null ? undefined : result.yearsToFi,
      format: (n: number) => `${fmt.number(n, 1)} ${yrs}`,
      hint: result.fiAge !== null ? t('planning.fire.kpiReachAge', { age: Math.round(result.fiAge) }) : undefined,
      icon: TrendingUp,
      accent: 'bg-positive/15 text-positive',
    },
    {
      label: t('planning.fire.fiDate'),
      value: result.fiDate ? fmt.monthYear(result.fiDate) : '—',
      hint: result.fiDate ? t('planning.fire.kpiIfUnchanged') : undefined,
      icon: CalendarClock,
      accent: 'bg-violet-500/15 text-violet-500',
    },
  ];

  return (
    <div className="space-y-6">
      <PlanningHeadline tab="fire" fire={result} />
      <PlanningKpiRow items={kpis} />

      <PlanningShell
        inputs={
          <Card className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl options={modeOptions} value={mode} onChange={setMode} />
              <Button type="button" variant="ghost" size="sm" onClick={() => resetFireToData(defaults)}>
                <RotateCcw className="h-4 w-4" />
                {t('planning.resetToData')}
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <TextField
                id="fire-invested"
                label={t('planning.fire.currentInvested')}
                type="number"
                inputMode="decimal"
                value={String(fire.currentInvested)}
                onChange={(v) => setFire({ currentInvested: num(v) })}
              />
              <TextField
                id="fire-expenses"
                label={t('planning.fire.annualExpenses')}
                type="number"
                inputMode="decimal"
                value={String(fire.annualExpenses)}
                onChange={(v) => setFire({ annualExpenses: num(v) })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <NumberStepper
                id="fire-swr"
                label={t('planning.fire.swr')}
                min={2}
                max={6}
                step={0.1}
                suffix="%"
                value={fire.swrPct}
                onChange={(v) => setFire({ swrPct: v })}
              />
              <NumberStepper
                id="fire-return"
                label={t('planning.fire.realReturn')}
                min={0}
                max={20}
                step={0.1}
                suffix="%"
                value={fire.realReturnPct}
                onChange={(v) => setFire({ realReturnPct: v })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <NumberStepper
                id="fire-age"
                label={t('planning.fire.currentAge')}
                min={18}
                max={75}
                value={fire.currentAge}
                onChange={(v) => setFire({ currentAge: v })}
              />
              {advanced ? (
                <NumberStepper
                  id="fire-target-age"
                  label={t('planning.fire.targetFiAge')}
                  min={Math.max(fire.currentAge + 1, 25)}
                  max={90}
                  value={fire.targetFiAge}
                  onChange={(v) => setFire({ targetFiAge: v })}
                />
              ) : (
                <TextField
                  id="fire-monthly-savings"
                  label={t('planning.fire.monthlySavings')}
                  type="number"
                  inputMode="decimal"
                  value={String(fire.schedule[0]?.value ?? 0)}
                  onChange={(v) => setFire({ schedule: [{ ...fire.schedule[0], value: num(v) }] })}
                />
              )}
            </div>

            {advanced && (
              <>
                {salaryVisible && (
                  <TextField
                    id="fire-salary"
                    label={t('planning.fire.monthlySalary')}
                    type="number"
                    inputMode="decimal"
                    value={String(fire.monthlySalary)}
                    onChange={(v) => setFire({ monthlySalary: num(v) })}
                  />
                )}
                <ContributionScheduleEditor
                  idPrefix="fire-sched"
                  schedule={fire.schedule}
                  onChange={(schedule) => setFire({ schedule })}
                />
              </>
            )}
          </Card>
        }
        railSummary={
          <RailSummaryFire
            progressPct={result.progressPct}
            invested={fire.currentInvested}
            fireNumber={result.fireNumber}
          />
        }
        chart={
          <ChartCard
            fill
            title={t('planning.chart.fireTitle')}
            subtitle={t('planning.chart.fireSub')}
            action={<ScenarioPills bands={bands} onToggle={toggleBand} />}
            footnote={t('planning.scenarios.bandsNote')}
          >
            <FireProjectionChart
              result={result}
              currentAge={fire.currentAge}
              scenarios={scenarioLines}
              height="100%"
            />
          </ChartCard>
        }
        below={
          <>
            {advanced && (
              <Card className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-content-muted">{t('planning.fire.coast')}</p>
                    <p
                      title={exact(result.coastFireNumber)}
                      className="mt-1 truncate text-2xl font-bold tracking-tight text-content"
                    >
                      {compact(result.coastFireNumber)}
                    </p>
                    <p
                      className={cn(
                        'mt-1 text-sm font-medium',
                        result.coastReached ? 'text-positive' : 'text-amber-500',
                      )}
                    >
                      {result.coastReached
                        ? t('planning.fire.coastReached')
                        : t('planning.fire.coastNotReached')}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                      result.coastReached
                        ? 'bg-positive/15 text-positive'
                        : 'bg-amber-500/15 text-amber-500',
                    )}
                  >
                    <Flame className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                </div>
                <p className="border-t border-border pt-3 text-sm leading-relaxed text-content-muted">
                  {t('planning.fire.coastExplain')}
                </p>
              </Card>
            )}

            <InsightCards insights={insights} />

            <BreakdownTable input={tableInput} horizonYears={tableHorizon} fireNumber={result.fireNumber} />
          </>
        }
      />
    </div>
  );
}
