import { useTranslation } from 'react-i18next';
import { useFormatters } from '@/hooks/useFormatters';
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


export function PlanningHeadline({ tab, fire, investment, required }: PlanningHeadlineProps) {
  const { t } = useTranslation();
  const fmt = useFormatters();

  let text = '';

  if (tab === 'fire' && fire) {
    if (fire.alreadyFi) {
      text = t('planning.headline.alreadyFi');
    } else if (fire.yearsToFi !== null && fire.fiAge !== null && fire.fiDate) {
      text = t('planning.headline.fiIn', {
        years: fmt.number(fire.yearsToFi, 1),
        age: Math.round(fire.fiAge),
        date: fmt.monthYear(fire.fiDate),
      });
    } else {
      text = t('planning.headline.fiNever');
    }
  } else if (tab === 'investment' && required) {
    text = t('planning.required.headline', {
      monthly: fmt.currency(required.monthly, 'EUR', { maximumFractionDigits: 0 }),
      years: required.years,
      target: fmt.currencyCompact(required.target),
    });
  } else if (tab === 'investment' && investment) {
    text = t('planning.headline.investment', {
      starting: fmt.currencyCompact(investment.startingAmount),
      monthly: fmt.currencyCompact(investment.monthlyContribution),
      years: investment.years,
      end: fmt.currencyCompact(investment.endBalance),
    });
  }

  return (
    <p className="animate-fade-in text-balance text-lg font-semibold tracking-tight text-content sm:text-xl">
      {text}
    </p>
  );
}
