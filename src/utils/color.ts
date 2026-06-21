/** Append a 0–1 alpha channel to a #rrggbb hex colour, returning #rrggbbaa. */
export function hexAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${a}`;
}

/**
 * Colours for scenario overlay lines, skipping palette[0] (the base line) and
 * palette[1] (the FIRE reference) so they stay visually distinct.
 */
export function scenarioColors(palette: string[], count: number): string[] {
  return Array.from({ length: count }, (_, i) => palette[(i + 2) % palette.length]);
}
