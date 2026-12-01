interface AxisFormatters {
  locale: string;
  /** Formats a YYYY-MM month, e.g. "Sep 26". */
  month: (yearMonth: string) => string;
}

export interface DailyAxisLabels {
  interval: (index: number) => boolean;
  formatter: (value: string) => string;
  hideOverlap: true;
}

/**
 * Labels for a daily category axis that never repeat: over a long range only
 * the first day of each month is labelled ("Sep 26"); over a short one, about
 * six evenly spaced days ("15 Nov"). Labelling every point with its month
 * printed the same month five times in a row.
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
  return {
    interval: (i) =>
      i > 0 && i <= lastLabelled && dates[i]?.slice(0, 7) !== dates[i - 1]?.slice(0, 7),
    formatter: (v) => fmt.month(v.slice(0, 7)),
    hideOverlap: true,
  };
}
