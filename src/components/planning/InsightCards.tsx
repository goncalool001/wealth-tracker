import { TrendingUp, Sparkles, Info, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { Insight, InsightKey, InsightTone } from '@/services/calc/insights';

interface InsightCardsProps {
  insights: Insight[];
}

const TONE: Record<InsightTone, { chip: string; icon: LucideIcon }> = {
  positive: { chip: 'bg-positive/15 text-positive', icon: TrendingUp },
  primary: { chip: 'bg-primary/15 text-primary', icon: Sparkles },
  muted: { chip: 'bg-surface-2 text-content-muted', icon: Info },
};

/** 2–4 plain-language insight cards with worked numbers. */
export function InsightCards({ insights }: InsightCardsProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();
  if (insights.length === 0) return null;

  const compact = (v: number) => fmt.currencyCompact(v);
  const pct = (v: number) => fmt.percent(v);

  // Format the raw params per insight so the i18n interpolation reads naturally.
  const format = (key: InsightKey, p: Record<string, number>): Record<string, string | number> => {
    switch (key) {
      case 'growthSplit':
        return { growthPct: pct(p.growthPct), growth: compact(p.growth), end: compact(p.end) };
      case 'crossover':
        return { year: Math.round(p.year) };
      case 'contribInvest':
        return { delta: compact(p.delta), years: Math.round(p.years) };
      case 'progress':
        return { progressPct: pct(p.progressPct), fireNumber: compact(p.fireNumber) };
      case 'contribFire':
        return { months: Math.round(p.months) };
      case 'coastReached':
        return { age: Math.round(p.age) };
      case 'coastPending':
        return { coastNumber: compact(p.coastNumber), age: Math.round(p.age) };
      default:
        return {};
    }
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {insights.map((insight) => {
        const tone = TONE[insight.tone];
        const Icon = tone.icon;
        return (
          <Card
            key={insight.key}
            className="flex items-start gap-3 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary/30"
          >
            <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl', tone.chip)}>
              <Icon className="h-[18px] w-[18px]" aria-hidden />
            </span>
            <p className="text-sm leading-relaxed text-content">
              {t(`planning.insights.${insight.key}`, format(insight.key, insight.params))}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
