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

/** Linear blend of two #rrggbb colours: t = 0 gives `from`, t = 1 gives `to`. */
export function mixHex(from: string, to: string, t: number): string {
  const k = Math.min(1, Math.max(0, t));
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) =>
    Math.round(channel(from, i) + (channel(to, i) - channel(from, i)) * k)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${out.join('')}`;
}
