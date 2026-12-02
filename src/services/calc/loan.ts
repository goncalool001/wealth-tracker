import type { LoanEvent, LoanTerms } from '@/types/account';
import { daysBetweenIso } from '@/utils/date';

/**
 * Amortising-loan schedule ("método francês"): each month the interest is
 * balance × TAN ÷ 12, a tax is charged on that interest (Imposto do Selo, 4% in
 * Portugal), and the rest of the instalment repays capital. Reproduces bank
 * payment plans to the cent; everything here is pure.
 */

export type LoanStepKind = 'instalment' | 'prepayment' | 'balance';

export interface LoanStep {
  date: string;
  kind: LoanStepKind;
  /** Money paid in this step (0 for a stated balance). */
  payment: number;
  interest: number;
  tax: number;
  /** Capital repaid (negative when a stated balance is higher than calculated). */
  capital: number;
  /** Balance after this step. */
  balance: number;
  /** Scheduled instalment from this step on. */
  instalment: number;
}

const MAX_STEPS = 1200; // 100 years of monthly payments

/** Rounds to cents, immune to binary-float artefacts like 12.735 → 12.73. */
export const cents = (n: number): number => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;

/** Monthly rate including the tax on interest. */
export const effectiveMonthlyRate = (
  terms: Pick<LoanTerms, 'ratePct' | 'interestTaxPct'>,
): number => (terms.ratePct / 100 / 12) * (1 + terms.interestTaxPct / 100);

/** Payments left to clear `balance` at `instalment`, or Infinity if it never amortises. */
export function paymentsLeft(balance: number, instalment: number, monthlyRate: number): number {
  if (balance <= 0) return 0;
  if (monthlyRate === 0) return Math.ceil(balance / instalment);
  const ratio = 1 - (balance * monthlyRate) / instalment;
  if (ratio <= 0) return Infinity;
  const n = -Math.log(ratio) / Math.log(1 + monthlyRate);
  // A plan built for n payments lands within rounding of a whole number.
  return Math.abs(n - Math.round(n)) < 0.05 ? Math.round(n) : Math.ceil(n);
}

/** The level instalment that clears `balance` in `n` payments. */
export function annuityInstalment(balance: number, n: number, monthlyRate: number): number {
  if (n <= 0) return balance;
  if (monthlyRate === 0) return cents(balance / n);
  return cents((balance * monthlyRate) / (1 - (1 + monthlyRate) ** -n));
}

/** Whole calendar months from `a` to `b` (1 Feb → 1 Dec = 10; 2 Feb → 1 Dec = 9). */
function wholeMonthsBetween(a: string, b: string): number {
  const [ya, ma, da] = a.split('-').map(Number);
  const [yb, mb, db] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma) - (db < da ? 1 : 0);
}

const daysInMonth = (year: number, month0: number) =>
  new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();

function dueDateIn(year: number, month0: number, day: number): string {
  const d = Math.min(day, daysInMonth(year, month0));
  return new Date(Date.UTC(year, month0, d)).toISOString().slice(0, 10);
}

/** First instalment date strictly after `date`. */
export function nextDueDate(date: string, paymentDay: number): string {
  const [y, m] = date.split('-').map(Number);
  const sameMonth = dueDateIn(y, m - 1, paymentDay);
  if (sameMonth > date) return sameMonth;
  return dueDateIn(m === 12 ? y + 1 : y, m === 12 ? 0 : m, paymentDay);
}

export interface LoanStart {
  /** Balance owed on `terms.balanceDate`. */
  balance: number;
  terms: LoanTerms;
}

/**
 * Runs the schedule from the stated balance through every instalment and
 * logged event up to `until` (inclusive), or until the loan is repaid. On a
 * day with both, the instalment comes first (as on a bank statement).
 */
export function simulateLoan(
  start: LoanStart,
  until: string,
  extraEvents: LoanEvent[] = [],
): LoanStep[] {
  const { terms } = start;
  const rateNoTax = terms.ratePct / 100 / 12;
  const rate = effectiveMonthlyRate(terms);
  const events = [...terms.events, ...extraEvents]
    .filter((e) => e.date >= terms.balanceDate && e.date <= until)
    .sort((a, b) => a.date.localeCompare(b.date));

  let balance = cents(start.balance);
  let instalment = terms.instalment;
  // No instalment = an informal loan (e.g. family) repaid when possible: only
  // logged repayments and stated balances move it.
  const scheduled = instalment > 0;
  let due = nextDueDate(terms.balanceDate, terms.paymentDay);
  let e = 0;
  const steps: LoanStep[] = [];

  const applyEvent = (event: LoanEvent) => {
    if (event.kind === 'balance') {
      const stated = cents(Math.max(0, event.amount));
      steps.push({
        date: event.date,
        kind: 'balance',
        payment: 0,
        interest: 0,
        tax: 0,
        capital: cents(balance - stated),
        balance: stated,
        instalment,
      });
      balance = stated;
      return;
    }
    const paid = cents(Math.min(Math.max(0, event.amount), balance));
    if (paid <= 0) return;
    const before = balance;
    balance = cents(balance - paid);
    // Keep the end date and lower the instalment, or keep the instalment and finish sooner.
    if (scheduled && terms.prepaymentMode === 'instalment' && balance > 0) {
      const n = paymentsLeft(before, instalment, rate);
      if (Number.isFinite(n)) instalment = annuityInstalment(balance, n, rate);
    }
    steps.push({
      date: event.date,
      kind: 'prepayment',
      payment: paid,
      interest: 0,
      tax: 0,
      capital: paid,
      balance,
      instalment,
    });
  };

  while (scheduled && steps.length < MAX_STEPS && balance > 0) {
    // Events before the next instalment happen first.
    while (e < events.length && events[e].date < due && balance > 0) applyEvent(events[e++]);
    if (balance <= 0 || due > until) break;

    const interest = cents(balance * rateNoTax);
    const charged = cents(balance * rate); // interest + tax, rounded once like the bank
    const tax = cents(charged - interest);
    // The cent-rounded instalment leaves a few cents over at the end; like the
    // bank, fold that into the last instalment rather than add a tiny extra one.
    const owed = balance + charged;
    const residual = owed - instalment;
    const payment = cents(residual < Math.max(1, instalment * 0.02) ? owed : instalment);
    const capital = cents(payment - charged);
    balance = cents(balance - capital);
    steps.push({
      date: due,
      kind: 'instalment',
      payment,
      interest,
      tax,
      capital,
      balance,
      instalment,
    });
    if (capital <= 0) break; // never amortises: stop rather than loop forever

    while (e < events.length && events[e].date === due && balance > 0) applyEvent(events[e++]);
    due = nextDueDate(due, terms.paymentDay);
  }
  // Events after the last instalment but within range (e.g. a final repayment).
  while (e < events.length && balance > 0) applyEvent(events[e++]);
  return steps;
}

/**
 * Owed on a day before the stated balance. Nothing before the loan started;
 * from the start, what was borrowed eases in a straight line down to the
 * stated balance (the payments in between aren't known). Without a start date,
 * the stated balance.
 */
export function balanceBefore(start: LoanStart, date: string): number {
  const { startDate, originalAmount, balanceDate } = start.terms;
  if (!startDate) return start.balance;
  if (date < startDate) return 0;
  const span = daysBetweenIso(startDate, balanceDate);
  if (originalAmount === undefined || span <= 0) return start.balance;
  const done = Math.min(span, daysBetweenIso(startDate, date));
  return cents(originalAmount + ((start.balance - originalAmount) * done) / span);
}

/** Balance on `date` from a simulation; before the stated date, see `balanceBefore`. */
export function balanceOn(start: LoanStart, steps: readonly LoanStep[], date: string): number {
  let balance = date < start.terms.balanceDate ? balanceBefore(start, date) : start.balance;
  for (const step of steps) {
    if (step.date > date) break;
    balance = step.balance;
  }
  return balance;
}

export interface LoanSummary {
  /** Owed today. */
  balance: number;
  /** Instalment in effect today (0 for a loan without fixed instalments). */
  instalment: number;
  /** False for a loan without fixed instalments: it only moves with logged repayments. */
  scheduled: boolean;
  /**
   * After every logged change (a repayment dated after today included): the
   * date of the last one (or today), the balance then, and the instalment from
   * then on. What any "how much would it take" question starts from.
   */
  settled: { date: string; balance: number; instalment: number };
  /** The next scheduled instalment, with its split. */
  next: LoanStep | null;
  /** Date of the last payment, or null if the instalment never clears the loan. */
  payoffDate: string | null;
  paymentsLeft: number;
  /** Interest + tax still to pay on the current schedule. */
  interestLeft: number;
  /** Everything up to today. */
  history: LoanStep[];
  /** Everything after today, to the last payment. */
  schedule: LoanStep[];
}

const FAR_FUTURE = '2199-12-31';

export function summariseLoan(
  start: LoanStart,
  today: string,
  extraEvents: LoanEvent[] = [],
): LoanSummary {
  const steps = simulateLoan(start, FAR_FUTURE, extraEvents);
  const history = steps.filter((s) => s.date <= today);
  const schedule = steps.filter((s) => s.date > today);
  const last = history[history.length - 1];
  const balance = last ? last.balance : start.balance;
  const instalments = schedule.filter((s) => s.kind === 'instalment');
  const finalStep = steps[steps.length - 1];
  const repaid = (finalStep?.balance ?? balance) <= 0;
  const settledDate = [...start.terms.events, ...extraEvents].reduce(
    (latest, e) => (e.date > latest ? e.date : latest),
    today,
  );
  const settledBalance = balanceOn(start, steps, settledDate);
  const instalmentNow = last?.instalment ?? start.terms.instalment;
  const settledInstalment =
    steps.find((s) => s.kind === 'instalment' && s.date > settledDate)?.instalment ?? instalmentNow;
  return {
    balance,
    instalment: instalmentNow,
    scheduled: start.terms.instalment > 0,
    settled: { date: settledDate, balance: settledBalance, instalment: settledInstalment },
    next: instalments[0] ?? null,
    payoffDate: repaid ? (finalStep?.date ?? null) : null,
    paymentsLeft: repaid ? instalments.length : Infinity,
    interestLeft: cents(instalments.reduce((sum, s) => sum + s.interest + s.tax, 0)),
    history,
    schedule,
  };
}

/**
 * What a partial repayment of `amount` today would change: interest saved and,
 * by the loan's prepayment mode, months saved or the new instalment.
 */
export function prepaymentEffect(start: LoanStart, today: string, amount: number) {
  const base = summariseLoan(start, today);
  const event: LoanEvent = { id: 'what-if', date: today, kind: 'prepayment', amount };
  const after = summariseLoan(start, today, [event]);
  return {
    interestSaved: cents(base.interestLeft - after.interestLeft),
    monthsSaved: Number.isFinite(base.paymentsLeft) ? base.paymentsLeft - after.paymentsLeft : 0,
    // The instalment once every logged change has happened (a repayment already
    // logged for after today changes it again).
    newInstalment: after.settled.instalment,
    newPayoffDate: after.payoffDate,
  };
}

/** Capital repaid per month (YYYY-MM) up to `today`: instalments' capital plus repayments. */
export function capitalRepaidByMonth(
  steps: readonly LoanStep[],
  today: string,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const step of steps) {
    if (step.date > today || step.kind === 'balance') continue;
    const month = step.date.slice(0, 7);
    out.set(month, cents((out.get(month) ?? 0) + step.capital));
  }
  return out;
}

/**
 * The level instalment that would clear the loan by `targetDate`, counting
 * from after every logged change: null when no instalment falls in between.
 */
export function instalmentToClearBy(
  start: LoanStart,
  summary: LoanSummary,
  targetDate: string,
): number | null {
  const { settled } = summary;
  if (settled.balance <= 0) return null;
  // Without a schedule, count whole months until the target.
  const n = summary.scheduled
    ? summary.schedule.filter(
        (s) => s.kind === 'instalment' && s.date > settled.date && s.date <= targetDate,
      ).length
    : wholeMonthsBetween(settled.date, targetDate);
  return n > 0 ? annuityInstalment(settled.balance, n, effectiveMonthlyRate(start.terms)) : null;
}
