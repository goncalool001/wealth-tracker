import type { Config } from 'tailwindcss';

/**
 * Design tokens are defined as space-separated RGB channels in src/styles/index.css
 * (under :root and .dark) and consumed here via rgb(var(--token) / <alpha-value>) so
 * Tailwind opacity modifiers keep working and the whole palette is theme-aware.
 */
const withAlpha = (variable: string) => `rgb(var(${variable}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: withAlpha('--c-bg'),
        surface: withAlpha('--c-surface'),
        'surface-2': withAlpha('--c-surface-2'),
        border: withAlpha('--c-border'),
        content: {
          DEFAULT: withAlpha('--c-text'),
          muted: withAlpha('--c-text-muted'),
          subtle: withAlpha('--c-text-subtle'),
        },
        primary: {
          DEFAULT: withAlpha('--c-primary'),
          hover: withAlpha('--c-primary-hover'),
          soft: withAlpha('--c-primary-soft'),
        },
        positive: withAlpha('--c-positive'),
        negative: withAlpha('--c-negative'),
        warning: withAlpha('--c-warning'),
        accent: withAlpha('--c-accent'),
      },
      fontFamily: {
        sans: [
          'Inter',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(0 0 0 / 0.04), 0 8px 24px -12px rgb(0 0 0 / 0.12)',
        'card-dark': '0 1px 2px 0 rgb(0 0 0 / 0.4), 0 12px 32px -16px rgb(0 0 0 / 0.6)',
        glow: '0 0 0 1px rgb(var(--c-primary) / 0.25), 0 8px 30px -8px rgb(var(--c-primary) / 0.35)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'slide-up': 'slide-up 0.25s ease-out',
        'scale-in': 'scale-in 0.15s ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
