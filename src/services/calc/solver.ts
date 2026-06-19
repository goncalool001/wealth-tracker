import { runProjection } from '@/services/calc/projection';
import type { ProjectionInput, SolveResult, SolveTarget } from '@/services/calc/planning';

type SolvableTarget = Exclude<SolveTarget, 'endAmount'>;

interface Bounds {
  lo: number;
  hi: number;
}

// End balance is monotonically increasing in each of these unknowns, so
// bisection over the forward engine is robust (no fragile closed forms).
const DEFAULT_BOUNDS: Record<SolvableTarget, Bounds> = {
  startingAmount: { lo: 0, hi: 1e9 },
  returnRate: { lo: -0.95, hi: 1 },
  years: { lo: 0, hi: 100 },
  contribution: { lo: 0, hi: 1e7 },
};

function withUnknown(base: ProjectionInput, unknown: SolvableTarget, x: number): ProjectionInput {
  switch (unknown) {
    case 'startingAmount':
      return { ...base, startingAmount: x };
    case 'returnRate':
      return { ...base, annualReturn: x };
    case 'years':
      return { ...base, years: x };
    case 'contribution':
      return { ...base, schedule: [{ ...base.schedule[0], value: x }] };
    default: {
      const exhaustive: never = unknown;
      return exhaustive;
    }
  }
}

const MAX_ITERATIONS = 200;

/**
 * Solves for one unknown given the rest, by root-finding (bisection) over the
 * forward projection. Returns a clear "no solution in range" result when the
 * target is unreachable within the bounds.
 */
export function solveProjection(
  unknown: SolveTarget,
  targetEnd: number,
  base: ProjectionInput,
): SolveResult {
  if (unknown === 'endAmount') {
    const projection = runProjection(base);
    return { ok: true, value: projection.endBalanceNominal, projection, clamped: false };
  }

  // Solving for a single uniform contribution only makes sense with one phase.
  if (unknown === 'contribution' && base.schedule.length !== 1) {
    return { ok: false, reason: 'unsupported' };
  }

  const bounds = DEFAULT_BOUNDS[unknown];
  const f = (x: number): number =>
    runProjection(withUnknown(base, unknown, x)).endBalanceNominal - targetEnd;
  const tol = Math.max(1, Math.abs(targetEnd) * 1e-7);

  let lo = bounds.lo;
  let hi = bounds.hi;
  const flo = f(lo);
  const fhi = f(hi);

  const finish = (x: number, clamped = false): SolveResult => ({
    ok: true,
    value: x,
    projection: runProjection(withUnknown(base, unknown, x)),
    clamped,
  });

  if (Math.abs(flo) <= tol) return finish(lo);
  if (Math.abs(fhi) <= tol) return finish(hi);
  // Target unreachable within bounds: return the closest achievable value rather
  // than dead-ending, so the UI always shows a sensible (flagged) result.
  if (Math.sign(flo) === Math.sign(fhi)) {
    return Math.abs(flo) <= Math.abs(fhi) ? finish(lo, true) : finish(hi, true);
  }

  // Bisect on the interval (not just the end-balance residual) so the solved
  // input itself is precise, not merely close in output terms.
  const loSign = Math.sign(flo);
  let mid = (lo + hi) / 2;
  for (let i = 0; i < MAX_ITERATIONS; i += 1) {
    mid = (lo + hi) / 2;
    const fmid = f(mid);
    if (fmid === 0 || hi - lo < 1e-7) break;
    if (Math.sign(fmid) === loSign) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return finish(mid);
}
