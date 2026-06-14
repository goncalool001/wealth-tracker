/** Pure Intl-based formatters. Pass a BCP-47 locale (e.g. the i18n language). */

export function formatCurrency(
  amount: number,
  currency = 'EUR',
  locale = 'en-GB',
  options: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
    ...options,
  }).format(Number.isFinite(amount) ? amount : 0);
}

/** Compact currency, e.g. €1.2K / €3.4M — for KPI cards and axes. */
export function formatCurrencyCompact(amount: number, currency = 'EUR', locale = 'en-GB'): string {
  return formatCurrency(amount, currency, locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
}

export function formatNumber(value: number, locale = 'en-GB', digits = 2): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);
}

/** Format a 0–100 percentage value. */
export function formatPercent(value: number, locale = 'en-GB', digits = 1): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format((Number.isFinite(value) ? value : 0) / 100);
}

/** Format a signed value with an explicit + for positives (for P/L). */
export function formatSigned(
  value: number,
  formatter: (v: number) => string,
): string {
  const formatted = formatter(Math.abs(value));
  if (value > 0) return `+${formatted}`;
  if (value < 0) return `-${formatted}`;
  return formatted;
}

export function formatDate(isoDate: string, locale = 'en-GB'): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}
