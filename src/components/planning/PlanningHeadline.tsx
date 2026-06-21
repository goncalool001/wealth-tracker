import { Flame, TrendingUp, PartyPopper, Target, Info, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFormatters } from '@/hooks/useFormatters';
import { cn } from '@/utils/cn';
import type { FireResult } from '@/services/calc/planning';
import type { PlanTab } from '@/store/planningStore';

export interface InvestmentHeadline {
  startingAmount: number;
  monthlyContribution: number;
  years: number;
  endBalance: number;
}

export interface RequiredHeadline {
  monthly: number;
  target: number;
  years: number;
}

interface PlanningHeadlineProps {
  tab: PlanTab;
  fire?: FireResult;
  investment?: InvestmentHeadline;
  /** When solving for the required contribution, overrides the forward sentence. */
  required?: RequiredHeadline;
}

const TONE: Record<string, string> = {
  positive: 'bg-positive/15 text-positive',
  primary: 'bg-primary/15 text-primary',
  muted: 'bg-surface-2 text-content-muted',
};

export function PlanningHeadline({ tab, fire, investment, required }: PlanningHeadlineProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  let icon: LucideIcon = Info;
  let text = '';
  let tone = 'muted';

  if (tab === 'fire' && fire) {
    if (fire.alreadyFi) {
      icon = PartyPopper;
      tone = 'positive';
      text = t('planning.headline.alreadyFi');
    } else if (fire.yearsToFi !== null && fire.fiAge !== null && fire.fiDate) {
      icon = Flame;
      tone = 'primary';
      text = t('planning.headline.fiIn', {
        years: fmt.number(fire.yearsToFi, 1),
        age: Math.round(fire.fiAge),
        date: fmt.monthYear(fire.fiDate),
      });
    } else {
      icon = Info;
      tone = 'muted';
      text = t('planning.headline.fiNever');
    }
  } else if (tab === 'investment' && required) {
    icon = Target;
    tone = 'primary';
    text = t('planning.required.headline', {
      monthly: fmt.currency(required.monthly, 'EUR', { maximumFractionDigits: 0 }),
      years: required.years,
      target: fmt.currencyCompact(required.target),
    });
  } else if (tab === 'investment' && investment) {
    icon = TrendingUp;
    tone = 'primary';
    text = t('planning.headline.investment', {
      starting: fmt.currencyCompact(investment.startingAmount),
      monthly: fmt.currencyCompact(investment.monthlyContribution),
      years: investment.years,
      end: fmt.currencyCompact(investment.endBalance),
    });
  }

  const Icon = icon;
  return (
    <div className="flex animate-fade-in items-center gap-3">
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', TONE[tone])}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <p className="text-balance text-lg font-semibold tracking-tight text-content sm:text-xl">
        {text}
      </p>
    </div>
  );
}
