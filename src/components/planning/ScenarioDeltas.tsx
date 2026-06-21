import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { BaseOutcome, ScenarioOutcome } from '@/hooks/useScenarios';
import type { PlanTab } from '@/store/planningStore';

interface ScenarioDeltasProps {
  tab: PlanTab;
  base: BaseOutcome;
  scenarios: ScenarioOutcome[];
  /** Line colours, aligned to `scenarios`. */
  colors: string[];
}

/**
 * Compact Δ table: each active scenario vs the current plan. FIRE compares
 * years-to-FI (sooner is better); Investment compares the end balance.
 */
export function ScenarioDeltas({ tab, base, scenarios, colors }: ScenarioDeltasProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  if (scenarios.length === 0) return null;
  const isFire = tab === 'fire';

  const years = (v: number | null) => (v === null ? '∞' : `${fmt.number(v, 1)}y`);
  const absolute = (o: BaseOutcome) =>
    isFire ? years(o.yearsToFi) : fmt.currencyCompact(o.endValue);

  const deltaCell = (s: ScenarioOutcome) => {
    if (isFire) {
      if (s.yearsToFi === null || base.yearsToFi === null) return { text: '—', tone: 'muted' };
      const d = base.yearsToFi - s.yearsToFi; // positive = reach FI sooner
      return {
        text: `${d > 0 ? '−' : d < 0 ? '+' : ''}${fmt.number(Math.abs(d), 1)}y`,
        tone: d > 0 ? 'positive' : d < 0 ? 'negative' : 'muted',
      };
    }
    const d = s.endValue - base.endValue;
    return {
      text: `${d >= 0 ? '+' : '−'}${fmt.currencyCompact(Math.abs(d))}`,
      tone: d >= 0 ? 'positive' : 'negative',
    };
  };

  const toneClass: Record<string, string> = {
    positive: 'text-positive',
    negative: 'text-negative',
    muted: 'text-content-muted',
  };

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold text-content">{t('planning.scenarios.deltaTitle')}</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-content-subtle">
              <th className="px-5 py-2.5 font-semibold">{t('planning.scenarios.scenario')}</th>
              <th className="px-5 py-2.5 text-right font-semibold">
                {isFire ? t('planning.fire.yearsToFi') : t('planning.scenarios.endValue')}
              </th>
              <th className="px-5 py-2.5 text-right font-semibold">
                {isFire ? t('planning.scenarios.deltaYears') : t('planning.scenarios.deltaEnd')}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border/60">
              <td className="px-5 py-2.5 font-medium text-content">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-content-subtle" />
                  {t('planning.scenarios.current')}
                </span>
              </td>
              <td className="px-5 py-2.5 text-right tabular-nums text-content">{absolute(base)}</td>
              <td className="px-5 py-2.5 text-right tabular-nums text-content-subtle">—</td>
            </tr>
            {scenarios.map((s, i) => {
              const d = deltaCell(s);
              return (
                <tr key={s.key} className="border-b border-border/60 last:border-0">
                  <td className="px-5 py-2.5 font-medium text-content">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: colors[i] }}
                      />
                      {t(`planning.scenarios.${s.key}`)}
                    </span>
                  </td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-content">{absolute(s)}</td>
                  <td
                    className={cn(
                      'px-5 py-2.5 text-right font-semibold tabular-nums',
                      toneClass[d.tone],
                    )}
                  >
                    {d.text}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
