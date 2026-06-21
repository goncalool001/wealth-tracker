import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
  formatMonth,
  formatMonthYear,
  formatNumber,
  formatPercent,
} from '@/utils/format';

/** Formatters bound to the current i18n locale. */
export function useFormatters() {
  const { i18n } = useTranslation();
  const locale = i18n.language;

  return useMemo(
    () => ({
      locale,
      currency: (amount: number, currency = 'EUR', options?: Intl.NumberFormatOptions) =>
        formatCurrency(amount, currency, locale, options),
      currencyCompact: (amount: number, currency = 'EUR') =>
        formatCurrencyCompact(amount, currency, locale),
      number: (value: number, digits?: number) => formatNumber(value, locale, digits),
      percent: (value: number, digits?: number) => formatPercent(value, locale, digits),
      date: (isoDate: string) => formatDate(isoDate, locale),
      monthYear: (isoDate: string) => formatMonthYear(isoDate, locale),
      month: (yearMonth: string) => formatMonth(yearMonth, locale),
    }),
    [locale],
  );
}
