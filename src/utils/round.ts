/** Rounds to 2 decimal places (currency cents). Single shared rounding helper. */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
