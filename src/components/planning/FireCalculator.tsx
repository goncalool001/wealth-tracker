import { Flame, CalendarClock, TrendingUp, Target, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { ChartCard } from '@/components/charts/ChartCard';
import { Button } from '@/components/common/Button';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { TextField } from '@/components/forms/fields';
import { NumberStepper } from '@/components/forms/NumberStepper';
import { GoalGauge } from '@/components/goals/GoalGauge';
import { FireProjectionChart } from '@/components/charts/FireProjectionChart';
import { ContributionScheduleEditor } from '@/components/planning/ContributionScheduleEditor';
import { PlanningHeadline } from '@/components/planning/PlanningHeadline';
import { PlanningKpiRow, type PlanningKpi } from '@/components/planning/PlanningKpiRow';
import { PlanningShell } from '@/components/planning/PlanningShell';
import { ScenarioBar } from '@/components/planning/ScenarioBar';
import { ScenarioDeltas } from '@/components/planning/ScenarioDeltas';
import { MilestoneLadder } from '@/components/planning/MilestoneLadder';
import { InsightCards } from '@/components/planning/InsightCards';
import { useFirePlan } from '@/hooks/usePlanning';
import { useFireScenarios } from '@/hooks/useScenarios';
import { useFormatters } from '@/hooks/useFormatters';
import { useChartTheme } from '@/hooks/useChartTheme';
import { deriveMilestones, visibleMilestones } from '@/services/calc/milestones';
import { deriveFireInsights } from '@/services/calc/insights';
import type { FireInput } from '@/services/calc/planning';
import { usePlanningStore, type PlanMode, type PlanningDefaults } from '@/store/planningStore';
import { cn } from '@/utils/cn';
import { scenarioColors } from '@/utils/color';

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
  const activeScenarios = usePlanningStore((s) => s.activeScenarios);
  const toggleScenario = usePlanningStore((s) => s.toggleScenario);
  const result = useFirePlan(fire);
  const theme = useChartTheme();
  const scen = useFireScenarios(fire, activeScenarios);
  const scenColors = scenarioColors(theme.palette, scen.scenarios.length);
  const scenarioLines = scen.scenarios.map((s, i) => ({
    label: t(`planning.scenarios.${s.key}`),
    color: scenColors[i],
    points: s.points,
  }));
  const advanced = mode === 'advanced';
  const salaryVisible = fire.schedule.some((p) => p.mode === 'percentOfSalary');

  const fireInput: FireInput = {
    currentInvested: fire.currentInvested,
    annualExpenses: fire.annualExpenses,
    swr: fire.swrPct / 100,
    realReturn: fire.realReturnPct / 100,
    currentAge: fire.currentAge,
    targetFiAge: fire.targetFiAge,
    schedule: fire.schedule,
    monthlySalary: fire.monthlySalary,
  };
  const insights = deriveFireInsights(fireInput, result);
  const milestones = visibleMilestones(
    deriveMilestones(result.projection.series, undefined, (p) => p.balanceReal),
  );
  const milestoneMarkers = milestones
    .filter((m) => m.reachedYear !== null)
    .map((m) => ({
      x: Math.round(m.reachedYear as number),
      y: m.value,
      label: fmt.currencyCompact(m.value),
    }));

  const compact = (value: number) => (Number.isFinite(value) ? fmt.currencyCompact(value) : '—');
  const exact = (value: number) => (Number.isFinite(value) ? fmt.currency(value) : '—');
  const num = (value: string) => {
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
  };

  const modeOptions: SegmentOption<PlanMode>[] = [
    { value: 'simple', label: t('planning.mode.simple') },
    { value: 'advanced', label: t('planning.mode.advanced') },
  ];

  const yearsToFiLabel = result.alreadyFi
    ? t('planning.fire.alreadyFi')
    : result.yearsToFi === null
      ? t('planning.fire.neverFi')
      : `${fmt.number(result.yearsToFi, 1)}`;

  const kpis: PlanningKpi[] = [
    {
      label: t('planning.fire.fireNumber'),
      value: compact(result.fireNumber),
      valueTitle: exact(result.fireNumber),
      countTo: result.fireNumber,
      format: compact,
      icon: Flame,
      accent: 'bg-amber-500/15 text-amber-500',
    },
    {
      label: t('planning.fire.progress'),
      value: fmt.percent(result.progressPct),
      countTo: result.progressPct,
      format: (n: number) => fmt.percent(n),
      icon: Target,
      accent: 'bg-primary/15 text-primary',
    },
    {
      label: t('planning.fire.yearsToFi'),
      value: yearsToFiLabel,
      countTo: result.alreadyFi || result.yearsToFi === null ? undefined : result.yearsToFi,
      format: (n: number) => fmt.number(n, 1),
      icon: TrendingUp,
      accent: 'bg-positive/15 text-positive',
    },
    {
      label: t('planning.fire.fiDate'),
      value: result.fiDate ? fmt.date(result.fiDate) : '—',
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

          <div className="grid grid-cols-2 gap-4">
            <TextField
              id="fire-invested"
              label={t('planning.fire.currentInvested')}
              type="number"
              inputMode="decimal"
              value={String(fire.currentInvested)}
              onChange={(v) => setFire({ currentInvested: num(v) })}
              hint={t('planning.fromDataHint')}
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

          <div className="grid grid-cols-2 gap-4">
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

          <div className="grid grid-cols-2 gap-4">
            <NumberStepper
              id="fire-age"
              label={t('planning.fire.currentAge')}
              min={18}
              max={75}
              value={fire.currentAge}
              onChange={(v) => setFire({ currentAge: v })}
            />
            {advanced && (
              <NumberStepper
                id="fire-target-age"
                label={t('planning.fire.targetFiAge')}
                min={Math.max(fire.currentAge + 1, 25)}
                max={90}
                value={fire.targetFiAge}
                onChange={(v) => setFire({ targetFiAge: v })}
              />
            )}
          </div>

          {advanced ? (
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
          </Card>
        }
        results={
          <>
          <Card className="p-5">
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <div className="w-28 shrink-0">
                <GoalGauge
                  progressPct={Math.min(100, result.progressPct)}
                  status={result.progressPct >= 100 ? 'achieved' : 'on_track'}
                />
              </div>
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <p className="text-sm text-content-muted">{t('planning.fire.progress')}</p>
                <p className="text-2xl font-bold tracking-tight text-content">
                  {fmt.percent(result.progressPct)}
                </p>
                <p className="mt-1 truncate text-sm text-content-muted">
                  {compact(fire.currentInvested)} / {compact(result.fireNumber)}
                </p>
              </div>
            </div>
          </Card>

          <ScenarioBar tab="fire" active={activeScenarios} onToggle={toggleScenario} />

          <ChartCard title={t('pages.planning.title')}>
            <FireProjectionChart
              result={result}
              scenarios={scenarioLines}
              milestones={milestoneMarkers}
            />
          </ChartCard>

          <InsightCards insights={insights} />

          <MilestoneLadder milestones={milestones} />

          <ScenarioDeltas
            tab="fire"
            base={scen.base}
            scenarios={scen.scenarios}
            colors={scenColors}
          />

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
                      result.coastReached ? 'text-positive' : 'text-content-muted',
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
                      : 'bg-surface-2 text-content-muted',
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
          </>
        }
      />
    </div>
  );
}
