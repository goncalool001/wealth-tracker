import { runProjection } from '@/services/calc/projection';
import { addMonths, todayIso } from '@/utils/date';
import type { ContributionPhase, FireInput, FireResult } from '@/services/calc/planning';

/**
 * FIRE math in real (today's-money) terms, reusing the projection engine.
 * FIRE number = annualExpenses / SWR (4% → 25×). Years-to-FI is the first month
 * the projected real balance reaches the FIRE number.
 */
export function computeFire(input: FireInput): FireResult {
  const {
    currentInvested,
    annualExpenses,
    swr,
    realReturn,
    annualContribution,
    currentAge,
    targetFiAge,
  } = input;

  const fireNumber = swr > 0 ? annualExpenses / swr : Number.POSITIVE_INFINITY;
  const hasFiniteTarget = Number.isFinite(fireNumber) && fireNumber > 0;
  const progressPct = hasFiniteTarget ? (currentInvested / fireNumber) * 100 : 0;
  const alreadyFi = currentInvested >= fireNumber;

  const horizonYears = Math.max(1, Math.min(100, Math.round(100 - currentAge)));
  const savingsPhase: ContributionPhase = {
    fromYear: 1,
    toYear: horizonYears,
    mode: 'amount',
    value: annualContribution / 12,
    frequency: 'monthly',
    timing: 'begin',
  };

  const projection = runProjection({
    startingAmount: currentInvested,
    annualReturn: realReturn,
    years: horizonYears,
    schedule: [savingsPhase],
    annualInflation: 0,
    crossoverTarget: hasFiniteTarget ? fireNumber : undefined,
  });

  const monthsToFi = projection.crossoverMonth;
  const yearsToFi = monthsToFi !== null ? monthsToFi / 12 : null;
  const fiAge = yearsToFi !== null ? currentAge + yearsToFi : null;
  const fiDate = monthsToFi !== null ? addMonths(todayIso(), monthsToFi) : null;

  const yearsToTarget = Math.max(0, targetFiAge - currentAge);
  const coastFireNumber = hasFiniteTarget
    ? fireNumber / Math.pow(1 + realReturn, yearsToTarget)
    : fireNumber;
  const coastReached = currentInvested >= coastFireNumber;

  return {
    fireNumber,
    progressPct,
    monthsToFi,
    yearsToFi,
    fiAge,
    fiDate,
    coastFireNumber,
    coastReached,
    alreadyFi,
    projection,
  };
}
