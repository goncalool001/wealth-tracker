import { Wallet, PiggyBank, TrendingUp, Sparkles, RotateCcw, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { StatCard } from '@/components/common/StatCard';
import { ChartCard } from '@/components/charts/ChartCard';
import { Button } from '@/components/common/Button';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { TextField, SliderField } from '@/components/forms/fields';
import { InvestmentAreaChart } from '@/components/charts/InvestmentAreaChart';
import { ContributionScheduleEditor } from '@/components/planning/ContributionScheduleEditor';
import { useInvestmentPlan } from '@/hooks/usePlanning';
import { useFormatters } from '@/hooks/useFormatters';
import { usePlanningStore, type PlanningDefaults } from '@/store/planningStore';
import type { SolveTarget } from '@/services/calc/planning';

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

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function InvestmentCalculator({ defaults }: InvestmentCalculatorProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const inv = usePlanningStore((s) => s.investment);
  const setInvestment = usePlanningStore((s) => s.setInvestment);
  const resetInvestmentToData = usePlanningStore((s) => s.resetInvestmentToData);
  const { result, issues } = useInvestmentPlan(inv);

  const num = (value: string) => {
    const n = Number(value);
    return Number.isNaN(n) ? 0 : n;
  };

  const solving = inv.solveFor !== 'endAmount';
  const ok = result.ok;
  const projection = ok ? result.projection : null;
  const solvedValue = ok ? result.value : null;

  const solveOptions: SegmentOption<SolveTarget>[] = SOLVE_TARGETS.map((v) => ({
    value: v,
    label: t(`planning.solve.${v}`),
  }));

  // The field being solved becomes a read-only display of the solved value.
  const startingShown =
    inv.solveFor === 'startingAmount' && solvedValue !== null ? Math.round(solvedValue) : inv.startingAmount;
  const returnShown =
    inv.solveFor === 'returnRate' && solvedValue !== null ? solvedValue * 100 : inv.returnPct;
  const yearsShown =
    inv.solveFor === 'years' && solvedValue !== null ? solvedValue : inv.years;

  const realFactor =
    projection && projection.endBalanceReal > 0
      ? projection.endBalanceNominal / projection.endBalanceReal
      : 1;
  const real = (nominal: number) => nominal / realFactor;

  const solvedHeadline = (): string => {
    if (!ok || solvedValue === null) return '—';
    switch (inv.solveFor) {
      case 'returnRate':
        return fmt.percent(solvedValue * 100);
      case 'years':
        return `${fmt.number(solvedValue, 1)}y`;
      default:
        return fmt.currency(solvedValue);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* Inputs */}
      <Card className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-content">{t('planning.inputs')}</h3>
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

        <div>
          <p className="mb-1.5 text-sm font-medium text-content">{t('planning.investment.solveFor')}</p>
          <div className="overflow-x-auto">
            <SegmentedControl
              options={solveOptions}
              value={inv.solveFor}
              onChange={(v) => setInvestment({ solveFor: v })}
              ariaLabel={t('planning.investment.solveFor')}
            />
          </div>
        </div>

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
            disabled={inv.solveFor === 'startingAmount'}
            hint={t('planning.fromDataHint')}
          />
          <TextField
            id="inv-salary"
            label={t('planning.investment.monthlySalary')}
            type="number"
            inputMode="decimal"
            value={String(inv.monthlySalary)}
            onChange={(v) => setInvestment({ monthlySalary: num(v) })}
          />
        </div>

        <SliderField
          id="inv-return"
          label={t('planning.investment.return')}
          min={0}
          max={15}
          step={0.1}
          value={clamp(returnShown, 0, 15)}
          onChange={(v) => setInvestment({ returnPct: v })}
          display={`${returnShown.toFixed(1)}%`}
          disabled={inv.solveFor === 'returnRate'}
        />
        <div className="grid grid-cols-2 gap-4">
          <SliderField
            id="inv-inflation"
            label={t('planning.investment.inflation')}
            min={0}
            max={8}
            step={0.1}
            value={inv.inflationPct}
            onChange={(v) => setInvestment({ inflationPct: v })}
            display={`${inv.inflationPct.toFixed(1)}%`}
          />
          <SliderField
            id="inv-years"
            label={t('planning.investment.years')}
            min={1}
            max={50}
            value={clamp(Math.round(yearsShown), 1, 50)}
            onChange={(v) => setInvestment({ years: v })}
            display={`${Math.round(yearsShown)}y`}
            disabled={inv.solveFor === 'years'}
          />
        </div>

        <SliderField
          id="inv-salary-growth"
          label={t('planning.investment.salaryGrowth')}
          min={0}
          max={10}
          step={0.1}
          value={inv.salaryGrowthPct}
          onChange={(v) => setInvestment({ salaryGrowthPct: v })}
          display={`${inv.salaryGrowthPct.toFixed(1)}%`}
        />

        <ContributionScheduleEditor
          idPrefix="inv-sched"
          schedule={inv.schedule}
          issues={issues}
          onChange={(schedule) => setInvestment({ schedule })}
        />
      </Card>

      {/* Results */}
      <div className="space-y-4">
        {!ok ? (
          <Card className="flex items-center gap-3 p-5 text-sm text-negative">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {result.reason === 'unsupported'
              ? t('planning.investment.contributionMultiPhase')
              : t('planning.investment.noSolution')}
          </Card>
        ) : (
          <>
            {solving && (
              <Card className="p-5">
                <p className="text-sm text-content-muted">
                  {t('planning.investment.result')}: {t(`planning.solve.${inv.solveFor}`)}
                </p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-primary">{solvedHeadline()}</p>
              </Card>
            )}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard
                label={t('planning.investment.endBalance')}
                value={fmt.currency(projection!.endBalanceNominal)}
                hint={`${t('planning.investment.real')}: ${fmt.currency(projection!.endBalanceReal)}`}
                icon={Wallet}
                accent="bg-primary/15 text-primary"
              />
              <StatCard
                label={t('planning.investment.totalStarting')}
                value={fmt.currency(projection!.startingAmount)}
                hint={`${t('planning.investment.real')}: ${fmt.currency(real(projection!.startingAmount))}`}
                icon={PiggyBank}
                accent="bg-teal-500/15 text-teal-500"
              />
              <StatCard
                label={t('planning.investment.totalContributions')}
                value={fmt.currency(projection!.totalContributions)}
                hint={`${t('planning.investment.real')}: ${fmt.currency(real(projection!.totalContributions))}`}
                icon={Sparkles}
                accent="bg-violet-500/15 text-violet-500"
              />
              <StatCard
                label={t('planning.investment.totalGrowth')}
                value={fmt.currency(projection!.totalGrowthNominal)}
                hint={`${t('planning.investment.real')}: ${fmt.currency(real(projection!.totalGrowthNominal))}`}
                icon={TrendingUp}
                accent="bg-positive/15 text-positive"
              />
            </div>

            <ChartCard title={t('pages.planning.title')}>
              <InvestmentAreaChart projection={projection!} />
            </ChartCard>

            <Card className="overflow-hidden">
              <div className="border-b border-border px-5 py-4">
                <h3 className="font-semibold text-content">{t('planning.investment.breakdown')}</h3>
              </div>
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full text-sm">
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
          </>
        )}
      </div>
    </div>
  );
}
