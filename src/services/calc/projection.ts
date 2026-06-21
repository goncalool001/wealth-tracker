import type {
  ContributionTiming,
  ProjectionInput,
  ProjectionPoint,
  ProjectionResult,
} from '@/services/calc/planning';

/**
 * Monthly-stepping projection engine shared by the Investment and FIRE
 * calculators (and a future Monte Carlo wrapper). Pure and deterministic.
 *
 * Per month: monthly effective return `r_m = (1 + rAnnual)^(1/12) − 1`; the
 * active phase's contribution is applied at the beginning (before growth) or
 * end (after growth) of the period. Real figures deflate the nominal balance by
 * `(1 + inflation)^(months/12)`.
 */
export function runProjection(input: ProjectionInput): ProjectionResult {
  const {
    startingAmount,
    annualReturn,
    years,
    schedule,
    annualInflation = 0,
    monthlySalary = 0,
    annualSalaryGrowth = 0,
    crossoverTarget,
    emitMonthly = false,
  } = input;

  const months = Math.max(0, Math.round(years * 12));
  const rMonthly = Math.pow(1 + annualReturn, 1 / 12) - 1;

  let balance = startingAmount;
  let contributionsCumulative = 0;

  const deflate = (nominal: number, monthIndex: number): number =>
    nominal / Math.pow(1 + annualInflation, monthIndex / 12);

  const series: ProjectionPoint[] = [];
  const pushPoint = (monthIndex: number): void => {
    series.push({
      year: monthIndex / 12,
      monthIndex,
      balanceNominal: balance,
      balanceReal: deflate(balance, monthIndex),
      startingPrincipal: startingAmount,
      contributionsCumulative,
      growthCumulative: balance - startingAmount - contributionsCumulative,
    });
  };

  let crossoverMonth: number | null =
    crossoverTarget !== undefined && balance >= crossoverTarget ? 0 : null;

  pushPoint(0);

  for (let m = 1; m <= months; m += 1) {
    const year = Math.floor((m - 1) / 12) + 1;
    const monthInYear = ((m - 1) % 12) + 1;
    const salary = monthlySalary * Math.pow(1 + annualSalaryGrowth, year - 1);

    const phase = schedule.find((p) => p.fromYear <= year && year <= p.toYear);
    let contribution = 0;
    let timing: ContributionTiming = 'end';
    if (phase) {
      timing = phase.timing;
      const baseAmount =
        phase.mode === 'percentOfSalary' ? salary * (phase.value / 100) : phase.value;
      if (phase.frequency === 'monthly') {
        contribution = baseAmount;
      } else {
        const injectionMonth =
          phase.timing === 'begin' ? monthInYear === 1 : monthInYear === 12 || m === months;
        contribution = injectionMonth ? baseAmount : 0;
      }
    }

    if (timing === 'begin') {
      balance += contribution;
      contributionsCumulative += contribution;
      balance *= 1 + rMonthly;
    } else {
      balance *= 1 + rMonthly;
      balance += contribution;
      contributionsCumulative += contribution;
    }

    if (crossoverTarget !== undefined && crossoverMonth === null && balance >= crossoverTarget) {
      crossoverMonth = m;
    }

    if (emitMonthly || m % 12 === 0 || m === months) pushPoint(m);
  }

  const endBalanceNominal = balance;
  return {
    series,
    endBalanceNominal,
    endBalanceReal: deflate(endBalanceNominal, months),
    startingAmount,
    totalContributions: contributionsCumulative,
    totalGrowthNominal: endBalanceNominal - startingAmount - contributionsCumulative,
    crossoverMonth,
  };
}
