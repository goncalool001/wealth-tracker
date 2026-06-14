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
  /** General-purpose categorical palette. */
  palette: string[];
}

const LIGHT: ChartTheme = {
  dark: false,
  text: '#111827',
  textMuted: '#646e7c',
  axisLine: '#e2e6ec',
  splitLine: '#eef1f5',
  tooltipBg: '#ffffff',
  tooltipBorder: '#e2e6ec',
  palette: ['#4f46e5', '#059669', '#9333ea', '#d97706', '#0d9488', '#dc2626', '#0284c7'],
};

const DARK: ChartTheme = {
  dark: true,
  text: '#edf0f5',
  textMuted: '#9ca4b2',
  axisLine: '#262c39',
  splitLine: '#1c212c',
  tooltipBg: '#11141c',
  tooltipBorder: '#262c39',
  palette: ['#817cff', '#34d399', '#c084fc', '#fbbf24', '#2dd4bf', '#f87171', '#38bdf8'],
};

export function useChartTheme(): ChartTheme {
  const theme = useUiStore((s) => s.theme);
  return useMemo(() => (theme === 'dark' ? DARK : LIGHT), [theme]);
}
