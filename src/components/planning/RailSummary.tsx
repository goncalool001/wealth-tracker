import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

interface RailSummaryFireProps {
  progressPct: number;
  invested: number;
  fireNumber: number;
}

/**
 * Bottom of the FIRE input rail — fills the height beside the chart. A progress
 * ring toward the FIRE number plus an invested / target readout.
 */
export function RailSummaryFire({ progressPct, invested, fireNumber }: RailSummaryFireProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const clamped = Math.min(100, Math.max(0, progressPct));
  const dash = (clamped / 100) * RING_C;

  return (
    <Card className="flex flex-col justify-center gap-3.5 p-5">
      <div className="flex items-center gap-4">
        <div className="relative h-[74px] w-[74px] shrink-0">
          <svg viewBox="0 0 120 120" className="h-[74px] w-[74px]">
            <circle cx="60" cy="60" r={RING_R} fill="none" stroke="rgb(var(--c-surface-2))" strokeWidth="12" />
            <circle
              cx="60"
              cy="60"
              r={RING_R}
              fill="none"
              stroke="rgb(var(--c-primary))"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${RING_C}`}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div className="absolute inset-0 grid place-items-center text-base font-semibold text-content">
            {fmt.percent(progressPct, 0)}
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium text-content-muted">{t('planning.rail.towardNumber')}</p>
          <p className="mt-0.5 truncate text-[15px] font-semibold text-content">
            {fmt.currencyCompact(invested)}{' '}
            <span className="font-medium text-content-subtle">/ {fmt.currencyCompact(fireNumber)}</span>
          </p>
          <p className="mt-1.5 text-xs leading-snug text-content-subtle">{t('planning.rail.fireNote')}</p>
        </div>
      </div>
    </Card>
  );
}

interface RailSummaryInvestmentProps {
  endValue: number;
  /** Money put in (starting capital + contributions). */
  moneyIn: number;
  growth: number;
}

/**
 * Bottom of the Investment input rail — the contributions-vs-growth split of the
 * end balance as a stacked bar with a small legend.
 */
export function RailSummaryInvestment({ endValue, moneyIn, growth }: RailSummaryInvestmentProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  const total = moneyIn + growth || 1;
  const contribPct = (moneyIn / total) * 100;
  const growthPct = (growth / total) * 100;

  return (
    <Card className="flex flex-col justify-center gap-3 p-5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-content-muted">{t('planning.rail.builds')}</span>
        <span className="text-[15px] font-semibold text-content">{fmt.currencyCompact(endValue)}</span>
      </div>
      <div className="flex h-3 overflow-hidden rounded-full bg-surface-2">
        <div className="bg-content-subtle/50" style={{ width: `${contribPct}%` }} />
        <div className="bg-data" style={{ width: `${growthPct}%` }} />
      </div>
      <div className="flex flex-col gap-2.5">
        <LegendRow color="bg-content-subtle/50" label={t('planning.series.contributions')} value={fmt.currencyCompact(moneyIn)} />
        <LegendRow color="bg-data" label={t('planning.series.growth')} value={fmt.currencyCompact(growth)} />
      </div>
    </Card>
  );
}

function LegendRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="inline-flex items-center gap-2 text-xs font-medium text-content-muted">
        <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
        {label}
      </span>
      <span className="text-[13px] font-semibold text-content">{value}</span>
    </div>
  );
}
