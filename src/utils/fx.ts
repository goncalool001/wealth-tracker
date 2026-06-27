import { BASE_CURRENCY, type CurrencyCode } from '@/constants/finance';

/**
 * Mock FX rates expressed as "1 unit of currency = X EUR". This is the single
 * place currency conversion happens; swap this table for a live rates provider
 * later (same signature) without touching call sites.
 */
const RATES_TO_EUR: Record<string, number> = {
  EUR: 1,
  USD: 0.92,
  GBP: 1.17,
  CHF: 1.04,
  JPY: 0.0061,
  CAD: 0.68,
  AUD: 0.61,
  BRL: 0.16,
};

/** Conversion factor from `currency` to EUR (falls back to 1 for unknown codes). */
export function getRateToEur(currency: string): number {
  const rate = RATES_TO_EUR[currency];
  if (rate === undefined) {
    if (import.meta.env.DEV) {
      console.error(`[fx] No EUR rate for currency "${currency}" — defaulting to 1:1.`);
    }
    return 1;
  }
  return rate;
}

/** Convert an amount in its own currency to the base currency (EUR). */
export function toEur(amount: number, currency: string): number {
  return amount * getRateToEur(currency);
}

/** Convert an EUR amount into another currency. */
export function fromEur(amountEur: number, currency: CurrencyCode): number {
  return amountEur / getRateToEur(currency);
}

export { BASE_CURRENCY };
