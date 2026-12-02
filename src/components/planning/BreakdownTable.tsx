import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { SegmentedControl, type SegmentOption } from '@/components/common/SegmentedControl';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import { runProjection } from '@/services/calc/projection';
import type { ProjectionInput } from '@/services/calc/planning';

type Granularity = 'year' | 'month';

interface BreakdownTableProps {
  input: ProjectionInput;
  horizonYears: number;
  /** When set, adds a "% of FIRE" column (real balance ÷ FIRE number). */
  fireNumber?: number;
}

/**
 * Full-width month/year breakdown at the bottom of the page: period,
 * contributions and balance. Investment adds a real-terms column; FIRE (whose
 * projection is already in real terms) adds "% of FIRE" instead.
 */
export function BreakdownTable({ input, horizonYears, fireNumber }: BreakdownTableProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const [granularity, setGranularity] = useState<Granularity>('year');
  const eur = (v: number) => fmt.currency(v, 'EUR', { maximumFractionDigits: 0 });
  const isFire = fireNumber !== undefined;
  // Real terms (Investment) or the share of the FIRE number (FIRE).
  const fourth = (real: number) =>
    isFire
      ? t('planning.breakdown.firePctOf', {
          pct: fmt.percent(fireNumber > 0 ? (real / fireNumber) * 100 : 0),
        })
      : t('planning.table.realOf', { value: eur(real) });
  const cell = 'px-3 sm:px-5';

  const rows = useMemo(() => {
    const { series } = runProjection({
      ...input,
      years: horizonYears,
      emitMonthly: granularity === 'month',
    });
    return series.filter((p) => p.monthIndex > 0); // skip the starting snapshot
  }, [input, horizonYears, granularity]);

  const options: SegmentOption<Granularity>[] = [
    { value: 'year', label: t('planning.breakdown.year') },
    { value: 'month', label: t('planning.breakdown.month') },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('planning.breakdown.title')}</h3>
        <SegmentedControl
          options={options}
          value={granularity}
          onChange={setGranularity}
          ariaLabel={t('planning.breakdown.title')}
        />
      </div>
      <div className="max-h-96 overflow-auto">
        {/* On a phone three columns fit; the fourth figure sits under the balance. */}
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-surface">
            <tr className="border-b border-border text-left text-xs text-content-subtle">
              <th className={cn(cell, 'py-2.5 font-normal')}>{t('planning.breakdown.period')}</th>
              <th className={cn(cell, 'py-2.5 text-right font-normal')}>
                {t('planning.table.contributions')}
              </th>
              <th className={cn(cell, 'py-2.5 text-right font-normal')}>
                {t('planning.table.balance')}
              </th>
              <th className={cn(cell, 'hidden py-2.5 text-right font-normal sm:table-cell')}>
                {isFire ? t('planning.breakdown.firePct') : t('planning.table.real')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.monthIndex} className="border-b border-border/60 last:border-0">
                <td className={cn(cell, 'py-2 text-content')}>
                  {granularity === 'year'
                    ? t('planning.breakdown.yearN', { n: Math.round(p.year) })
                    : t('planning.breakdown.monthN', { n: p.monthIndex })}
                </td>
                <td className={cn(cell, 'py-2 text-right tabular-nums text-content-muted')}>
                  {eur(p.contributionsCumulative)}
                </td>
                <td className={cn(cell, 'py-2 text-right tabular-nums')}>
                  <span className="block font-semibold text-content">{eur(p.balanceNominal)}</span>
                  <span className="block text-xs text-content-subtle sm:hidden">{fourth(p.balanceReal)}</span>
                </td>
                <td className={cn(cell, 'hidden py-2 text-right tabular-nums text-content-muted sm:table-cell')}>
                  {fourth(p.balanceReal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
