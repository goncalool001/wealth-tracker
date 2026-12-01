import { useMemo } from 'react';
import { useUiStore } from '@/store/uiStore';

export interface ChartTheme {
  dark: boolean;
  text: string;
  textMuted: string;
  axisLine: string;
  splitLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  /**
   * Role colours by index (kept positional for existing charts):
   * 0 the one data hue (the screen's main series) · 1 positive · 2 secondary
   * series in ink · 3 reference lines · 4 secondary in ink · 5 negative · 6 faint.
   */
  palette: string[];
  /** Parts of a whole, largest first: the data hue, then greys stepping lighter. */
  ramp: string[];
}

// Achromatic ledger: chrome and secondary series in ink and greys, one hue on the
// main data element, green/red only as small change signals.
const LIGHT: ChartTheme = {
  dark: false,
  text: '#0a0a0a',
  textMuted: '#6b6b6b',
  axisLine: '#e6e6e6',
  splitLine: '#f0f0f0',
  tooltipBg: '#ffffff',
  tooltipBorder: '#e6e6e6',
  palette: ['#1d5fbf', '#2e7d32', '#3d3d3d', '#8a8a8a', '#3d3d3d', '#c4242a', '#b3b3b3'],
  ramp: ['#1d5fbf', '#141414', '#5c5c5c', '#8a8a8a', '#b3b3b3', '#d4d4d4'],
};

const DARK: ChartTheme = {
  dark: true,
  text: '#f5f5f5',
  textMuted: '#949494',
  axisLine: '#262626',
  splitLine: '#1c1c1c',
  tooltipBg: '#111111',
  tooltipBorder: '#262626',
  palette: ['#5b8def', '#3fc07a', '#d4d4d4', '#8a8a8a', '#d4d4d4', '#e5566f', '#5c5c5c'],
  ramp: ['#5b8def', '#ededed', '#b3b3b3', '#8a8a8a', '#5c5c5c', '#3d3d3d'],
};

export function useChartTheme(): ChartTheme {
  const theme = useUiStore((s) => s.theme);
  return useMemo(() => (theme === 'dark' ? DARK : LIGHT), [theme]);
}
