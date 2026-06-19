import { Flame, CalendarClock, TrendingUp, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { StatCard } from '@/components/common/StatCard';
import { ChartCard } from '@/components/charts/ChartCard';
import { Button } from '@/components/common/Button';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { TextField, SliderField } from '@/components/forms/fields';
import { GoalGauge } from '@/components/goals/GoalGauge';
import { FireProjectionChart } from '@/components/charts/FireProjectionChart';
import { ContributionScheduleEditor } from '@/components/planning/ContributionScheduleEditor';
import { useFirePlan } from '@/hooks/usePlanning';
import { useFormatters } from '@/hooks/useFormatters';
import { usePlanningStore, type PlanMode, type PlanningDefaults } from '@/store/planningStore';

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
  const result = useFirePlan(fire);
  const advanced = mode === 'advanced';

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

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Inputs */}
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

        <SliderField
          id="fire-swr"
          label={t('planning.fire.swr')}
          min={2}
          max={6}
          step={0.1}
          value={fire.swrPct}
          onChange={(v) => setFire({ swrPct: v })}
          display={`${fire.swrPct.toFixed(1)}%`}
        />
        <SliderField
          id="fire-return"
          label={t('planning.fire.realReturn')}
          min={0}
          max={20}
          step={0.1}
          value={fire.realReturnPct}
          onChange={(v) => setFire({ realReturnPct: v })}
          display={`${fire.realReturnPct.toFixed(1)}%`}
        />

        <div className="grid grid-cols-2 gap-4">
          <SliderField
            id="fire-age"
            label={t('planning.fire.currentAge')}
            min={18}
            max={75}
            value={fire.currentAge}
            onChange={(v) => setFire({ currentAge: v })}
            display={`${fire.currentAge}`}
          />
          {advanced && (
            <SliderField
              id="fire-target-age"
              label={t('planning.fire.targetFiAge')}
              min={Math.max(fire.currentAge + 1, 25)}
              max={90}
              value={fire.targetFiAge}
              onChange={(v) => setFire({ targetFiAge: v })}
              display={`${fire.targetFiAge}`}
            />
          )}
        </div>

        {advanced ? (
          <>
            <TextField
              id="fire-salary"
              label={t('planning.fire.monthlySalary')}
              type="number"
              inputMode="decimal"
              value={String(fire.monthlySalary)}
              onChange={(v) => setFire({ monthlySalary: num(v) })}
            />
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

      {/* Results */}
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="w-32 shrink-0">
              <GoalGauge
                progressPct={Math.min(100, result.progressPct)}
                status={result.progressPct >= 100 ? 'achieved' : 'on_track'}
              />
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-sm text-content-muted">{t('planning.fire.fireNumber')}</p>
              <p
                title={exact(result.fireNumber)}
                className="truncate text-2xl font-bold tracking-tight text-content"
              >
                {compact(result.fireNumber)}
              </p>
              <p className="mt-1 text-sm text-content-muted">
                {t('planning.fire.progress')}: {fmt.percent(result.progressPct)}
              </p>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard
            label={t('planning.fire.yearsToFi')}
            value={yearsToFiLabel}
            icon={Flame}
            accent="bg-amber-500/15 text-amber-500"
          />
          <StatCard
            label={t('planning.fire.fiAge')}
            value={result.fiAge !== null ? fmt.number(result.fiAge, 1) : '—'}
            icon={TrendingUp}
            accent="bg-primary/15 text-primary"
          />
          <StatCard
            label={t('planning.fire.fiDate')}
            value={result.fiDate ? fmt.date(result.fiDate) : '—'}
            icon={CalendarClock}
            accent="bg-violet-500/15 text-violet-500"
          />
        </div>

        {advanced && (
          <StatCard
            label={t('planning.fire.coast')}
            value={compact(result.coastFireNumber)}
            valueTitle={exact(result.coastFireNumber)}
            hint={
              result.coastReached ? t('planning.fire.coastReached') : t('planning.fire.coastNotReached')
            }
            icon={Flame}
            accent={result.coastReached ? 'bg-positive/15 text-positive' : 'bg-surface-2 text-content-muted'}
          />
        )}

        <ChartCard title={t('pages.planning.title')}>
          <FireProjectionChart result={result} />
        </ChartCard>
      </div>
    </div>
  );
}
