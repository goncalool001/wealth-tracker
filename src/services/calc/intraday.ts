/**
 * The portfolio through one day: every few minutes, each holding at its latest
 * price so far. Everything here is pure.
 */

export interface IntradayHistory {
  symbol: string;
  currency: string;
  /** The previous session's close, the day's starting point. */
  previousClose: number | null;
  /** [epoch ms, price] every few minutes through the latest session. */
  points: [number, number][];
}

export interface IntradayHolding {
  symbol: string;
  quantity: number;
  /** Its value now (EUR), used whole when it has no intraday prices. */
  liveValueEur: number;
}

export interface IntradayPoint {
  /** Local date and time, YYYY-MM-DDTHH:mm. */
  date: string;
  /** Σ quantity × price (EUR). */
  value: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Epoch ms as a local YYYY-MM-DDTHH:mm. */
export function localMinute(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * The holdings' combined value at every time any of them traded on or after
 * `sinceMs`. Before a holding's first price of the day it counts at its last
 * earlier price (a session that ended before `sinceMs`, e.g. Friday's on a
 * Saturday), else its previous close; a holding without intraday prices counts at its live value
 * throughout. Empty when nothing traded since `sinceMs` (before the open).
 */
export function intradayValue(
  holdings: readonly IntradayHolding[],
  histories: ReadonlyMap<string, IntradayHistory>,
  toEur: (amount: number, currency: string) => number,
  sinceMs: number,
): IntradayPoint[] {
  const series = holdings.map((h) => {
    const history = histories.get(h.symbol.toUpperCase());
    const all = history?.points ?? [];
    const points = all.filter(([t]) => t >= sinceMs);
    const earlier = all.filter(([t]) => t < sinceMs);
    const opening =
      earlier.length > 0 ? earlier[earlier.length - 1][1] : (history?.previousClose ?? null);
    return { holding: h, history, points, opening };
  });
  const times = [...new Set(series.flatMap((s) => s.points.map(([t]) => t)))].sort((a, b) => a - b);
  if (times.length === 0) return [];

  // Walk the timeline with a cursor per holding.
  const cursor = series.map(() => -1);
  return times.map((time) => {
    let value = 0;
    series.forEach((s, i) => {
      while (cursor[i] + 1 < s.points.length && s.points[cursor[i] + 1][0] <= time) cursor[i] += 1;
      const price = cursor[i] >= 0 ? s.points[cursor[i]][1] : s.opening;
      value +=
        s.history && price !== null
          ? toEur(s.holding.quantity * price, s.history.currency)
          : s.holding.liveValueEur;
    });
    return { date: localMinute(time), value: Math.round(value * 100) / 100 };
  });
}

/** Start of the local day `isoDate` (YYYY-MM-DD), in epoch ms. */
export const startOfLocalDay = (isoDate: string): number =>
  new Date(`${isoDate}T00:00:00`).getTime();
