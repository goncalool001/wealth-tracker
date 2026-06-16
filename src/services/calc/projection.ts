import type {
  ContributionTiming,
  ProjectionInput,
  ProjectionPoint,
  ProjectionResult,
  ScheduleIssue,
  ContributionPhase,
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

    if (m % 12 === 0 || m === months) pushPoint(m);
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

/**
 * Validates that a schedule is contiguous, ordered and covers the horizon.
 * Returns structured issues (the UI maps codes to localized messages).
 */
export function validateSchedule(
  phases: ContributionPhase[],
  horizonYears: number,
): ScheduleIssue[] {
  const issues: ScheduleIssue[] = [];
  if (phases.length === 0) return issues;

  phases.forEach((phase, index) => {
    if (phase.toYear < phase.fromYear) issues.push({ code: 'range', phaseIndex: index });
  });

  const ordered = phases
    .map((phase, index) => ({ phase, index }))
    .sort((a, b) => a.phase.fromYear - b.phase.fromYear);

  for (let i = 1; i < ordered.length; i += 1) {
    const prev = ordered[i - 1].phase;
    const curr = ordered[i];
    if (curr.phase.fromYear <= prev.toYear) {
      issues.push({ code: 'overlap', phaseIndex: curr.index });
    } else if (curr.phase.fromYear > prev.toYear + 1) {
      issues.push({ code: 'gap', phaseIndex: curr.index });
    }
  }

  const last = ordered[ordered.length - 1];
  if (last.phase.toYear < horizonYears) {
    issues.push({ code: 'coverage', phaseIndex: last.index });
  }

  return issues;
}
