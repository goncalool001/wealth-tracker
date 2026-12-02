/** The name to show for an instrument: its name, or the symbol when there is none. */
export function instrumentName(name: string | undefined, symbol: string): string {
  const trimmed = name?.trim() ?? '';
  return trimmed && trimmed.toUpperCase() !== symbol.toUpperCase() ? trimmed : symbol;
}

/** Whether the name adds anything beyond the symbol (so the symbol is worth showing beside it). */
export function hasDistinctName(name: string | undefined, symbol: string): boolean {
  return instrumentName(name, symbol) !== symbol;
}
