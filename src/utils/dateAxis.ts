interface AxisFormatters {
  locale: string;
  /** Formats a YYYY-MM month, e.g. "Sep 26". */
  month: (yearMonth: string) => string;
}

const MONTH_STEPS = [1, 2, 3, 6, 12] as const;
const MAX_LABELS = 8;

export interface DailyAxisLabels {
  interval: (index: number) => boolean;
  formatter: (value: string) => string;
  hideOverlap: true;
}

/**
 * Labels for a daily category axis that never repeat: over a long range only
 * month starts are labelled ("Sep 26"), thinned to every 2/3/6/12 months so
 * they don't collide; over a short one, about six evenly spaced days
 * ("15 Nov"). Labelling every point with its month printed the same month
 * five times in a row.
 */
export function dailyAxisLabels(dates: readonly string[], fmt: AxisFormatters): DailyAxisLabels {
  if (dates.length <= 45) {
    const step = Math.max(1, Math.round(dates.length / 6));
    const day = new Intl.DateTimeFormat(fmt.locale, { day: 'numeric', month: 'short' });
    return {
      interval: (i) => i % step === 0,
      formatter: (v) => day.format(new Date(`${v}T00:00:00`)),
      hideOverlap: true,
    };
  }
  // A boundary in the last few points would sit on the plot's edge and be cut off.
  const lastLabelled = dates.length - 1 - Math.ceil(dates.length * 0.04);
  const isBoundary = (i: number) =>
    i > 0 && dates[i]?.slice(0, 7) !== dates[i - 1]?.slice(0, 7);
  // Over a long range every month is too many: label every 2/3/6/12 months,
  // aligned to the calendar (quarters, half-years, years), at most ~8 labels.
  const boundaries = dates.filter((_, i) => isBoundary(i)).length;
  const step = MONTH_STEPS.find((n) => boundaries / n <= MAX_LABELS) ?? 12;
  const monthIndex = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
  return {
    interval: (i) =>
      i <= lastLabelled && isBoundary(i) && monthIndex(dates[i]) % step === 0,
    formatter: (v) => fmt.month(v.slice(0, 7)),
    hideOverlap: true,
  };
}

/** True for points dated to the minute (YYYY-MM-DDTHH:mm): a 1D line. */
export const isIntraday = (dates: readonly string[]): boolean => (dates[0]?.length ?? 0) > 10;

const timeOf = (value: string) => value.slice(11, 16);

/**
 * Labels for a time-of-day axis: the hours, thinned to every 2 or 3 when the
 * line spans the whole day, so they never collide.
 */
export function intradayAxisLabels(dates: readonly string[]): DailyAxisLabels {
  const hourAt = (i: number) => Number(dates[i]?.slice(11, 13));
  const isHour = (i: number) => i > 0 && hourAt(i) !== hourAt(i - 1);
  const hours = dates.filter((_, i) => isHour(i)).length;
  const step = [1, 2, 3, 4, 6].find((n) => hours / n <= MAX_LABELS) ?? 6;
  return {
    interval: (i) => isHour(i) && hourAt(i) % step === 0,
    formatter: (v) => `${v.slice(11, 13)}:00`,
    hideOverlap: true,
  };
}

/** Axis labels for a line of days or, for 1D, of times. */
export function lineAxisLabels(dates: readonly string[], fmt: AxisFormatters): DailyAxisLabels {
  return isIntraday(dates) ? intradayAxisLabels(dates) : dailyAxisLabels(dates, fmt);
}

/** A point's date for a tooltip: the time for a 1D line, the date otherwise. */
export function pointLabel(value: string, formatDate: (iso: string) => string): string {
  return value.length > 10 ? timeOf(value) : formatDate(value);
}
