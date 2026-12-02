import { describe, expect, it } from 'vitest';
import {
  balanceBefore,
  balanceOn,
  instalmentToClearBy,
  capitalRepaidByMonth,
  nextDueDate,
  prepaymentEffect,
  simulateLoan,
  summariseLoan,
  type LoanStart,
} from '@/services/calc/loan';
import type { LoanTerms } from '@/types/account';

// A real Portuguese car-loan plan: TAN 8.2%, 4% Imposto do Selo, instalment on the 3rd.
//   03.12.2026 Prestação dezembro   −58.34   3382.75
//   03.12.2026 Amortização parcial −1500.00  1882.75
//   03.01.2027 Prestação janeiro    −32.47   1863.66
//   03.02.2027 Prestação fevereiro  −32.47   1844.43
const terms = (over: Partial<LoanTerms> = {}): LoanTerms => ({
  ratePct: 8.2,
  interestTaxPct: 4,
  instalment: 58.34,
  paymentDay: 3,
  prepaymentMode: 'instalment',
  balanceDate: '2026-11-03',
  events: [{ id: 'p1', date: '2026-12-03', kind: 'prepayment', amount: 1500 }],
  ...over,
});
// Balance after the November instalment, implied by the December line.
const car: LoanStart = { balance: 3416.81, terms: terms() };

describe('loan schedule', () => {
  it('reproduces the bank plan to the cent, including the partial repayment', () => {
    const steps = simulateLoan(car, '2027-02-28');
    expect(steps.map((s) => [s.date, s.kind, s.payment, s.balance])).toEqual([
      ['2026-12-03', 'instalment', 58.34, 3382.75],
      ['2026-12-03', 'prepayment', 1500, 1882.75],
      ['2027-01-03', 'instalment', 32.47, 1863.66],
      ['2027-02-03', 'instalment', 32.47, 1844.43],
    ]);
    // January: 12.87 interest + 0.51 stamp duty, 19.09 capital.
    expect(steps[2]).toMatchObject({ interest: 12.87, tax: 0.51, capital: 19.09 });
  });

  it('keeps the term and lowers the instalment after a partial repayment', () => {
    const s = summariseLoan(car, '2026-12-15');
    expect(s.balance).toBe(1882.75);
    expect(s.instalment).toBe(32.47);
    expect(s.paymentsLeft).toBe(75);
    expect(s.payoffDate?.slice(0, 7)).toBe('2033-03');
    expect(s.next).toMatchObject({ date: '2027-01-03', payment: 32.47 });
    expect(s.interestLeft).toBeGreaterThan(540);
    expect(s.interestLeft).toBeLessThan(565);
  });

  it('in term mode keeps the instalment and finishes sooner', () => {
    const termCar = { ...car, terms: terms({ prepaymentMode: 'term' }) };
    const s = summariseLoan(termCar, '2026-12-15');
    expect(s.instalment).toBe(58.34);
    expect(s.paymentsLeft).toBeLessThan(40);
  });

  it('lets a balance from the bank replace the calculated one', () => {
    const stated = {
      ...car,
      terms: terms({
        events: [...terms().events, { id: 'b', date: '2027-01-10', kind: 'balance', amount: 1850 }],
      }),
    };
    const steps = simulateLoan(stated, '2027-02-28');
    expect(balanceOn(stated, steps, '2027-01-15')).toBe(1850);
    expect(steps[steps.length - 1].date).toBe('2027-02-03');
  });

  it('reports the what-if instalment after repayments already logged', () => {
    // Today is before the logged 1,500: an extra 500 now still ends on one instalment, below 32.47.
    const effect = prepaymentEffect(car, '2026-12-01', 500);
    expect(effect.newInstalment).toBeLessThan(32.47);
    expect(effect.newInstalment).toBeGreaterThan(20);
    expect(effect.interestSaved).toBeGreaterThan(100);
  });

  it('says what instalment clears the loan by a date, after logged repayments', () => {
    const today = '2026-12-01';
    const summary = summariseLoan(car, today);
    // Today 3,416.81 at 58.34, but the logged 1,500 on 3 Dec leaves 1,882.75 at 32.47.
    expect(summary.settled).toEqual({ date: '2026-12-03', balance: 1882.75, instalment: 32.47 });
    // 24 instalments (Jan 2027 – Dec 2028) to clear 1,882.75.
    const needed = instalmentToClearBy(car, summary, '2028-12-31');
    expect(needed).toBeGreaterThan(85);
    expect(needed).toBeLessThan(86);
    // Its own end date needs exactly the current instalment.
    expect(instalmentToClearBy(car, summary, summary.payoffDate!)).toBeCloseTo(32.47, 1);
  });

  it('values a what-if repayment', () => {
    const effect = prepaymentEffect(
      {
        balance: 1882.75,
        terms: terms({
          instalment: 32.47,
          balanceDate: '2026-12-03',
          events: [],
          prepaymentMode: 'term',
        }),
      },
      '2026-12-15',
      500,
    );
    expect(effect.interestSaved).toBeGreaterThan(100);
    expect(effect.monthsSaved).toBeGreaterThan(10);
  });

  it('sums capital repaid per month, prepayments included', () => {
    const steps = simulateLoan(car, '2027-01-31');
    const byMonth = capitalRepaidByMonth(steps, '2027-01-31');
    expect(byMonth.get('2026-12')).toBeCloseTo(34.06 + 1500, 2);
    expect(byMonth.get('2027-01')).toBe(19.09);
  });

  it('handles short months and stops when an instalment never amortises', () => {
    expect(nextDueDate('2027-01-31', 31)).toBe('2027-02-28');
    expect(nextDueDate('2027-02-10', 3)).toBe('2027-03-03');
    const stuck = summariseLoan(
      { balance: 10000, terms: terms({ instalment: 50, events: [] }) },
      '2026-11-10',
    );
    expect(stuck.payoffDate).toBeNull();
  });

  it('handles an informal 0% loan without instalments', () => {
    const family: LoanStart = {
      balance: 1500,
      terms: terms({
        ratePct: 0,
        instalment: 0,
        paymentDay: 1,
        balanceDate: '2026-12-01',
        events: [{ id: 'r', date: '2027-01-15', kind: 'prepayment', amount: 200 }],
      }),
    };
    const s = summariseLoan(family, '2027-02-01');
    expect(s.scheduled).toBe(false);
    expect(s.balance).toBe(1300);
    expect(s.next).toBeNull();
    expect(s.payoffDate).toBeNull();
    expect(s.interestLeft).toBe(0);
    // 1,300 over the 10 whole months from today (1 Feb) to 1 Dec 2027.
    expect(instalmentToClearBy(family, s, '2027-12-01')).toBe(130);
    expect(
      capitalRepaidByMonth(simulateLoan(family, '2027-02-01'), '2027-02-01').get('2027-01'),
    ).toBe(200);
  });
});

describe('balance before the stated date', () => {
  // The car loan: 6788.48 borrowed on 15 Feb 2026, 3416.81 owed on 3 Nov 2026.
  const started: LoanStart = {
    balance: 3416.81,
    terms: terms({ startDate: '2026-02-15', originalAmount: 6788.48 }),
  };

  it('owes nothing before the loan started', () => {
    expect(balanceBefore(started, '2026-02-14')).toBe(0);
    expect(balanceOn(started, [], '2025-07-01')).toBe(0);
  });

  it('runs from the amount borrowed down to the stated balance', () => {
    expect(balanceBefore(started, '2026-02-15')).toBe(6788.48);
    expect(balanceBefore(started, '2026-11-03')).toBe(3416.81);
    const mid = balanceBefore(started, '2026-06-25');
    expect(mid).toBeLessThan(6788.48);
    expect(mid).toBeGreaterThan(3416.81);
  });

  it('holds the stated balance from the start when the amount borrowed is unknown', () => {
    const noOriginal: LoanStart = { balance: 1500, terms: terms({ startDate: '2026-03-01' }) };
    expect(balanceBefore(noOriginal, '2026-02-28')).toBe(0);
    expect(balanceBefore(noOriginal, '2026-05-01')).toBe(1500);
  });

  it('carries the stated balance back without a start date', () => {
    expect(balanceOn(car, [], '2020-01-01')).toBe(3416.81);
  });
});
