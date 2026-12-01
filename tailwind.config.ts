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
          ink: withAlpha('--c-on-primary'),
        },
        // The one data hue: the screen's main series and nothing in the chrome.
        data: withAlpha('--c-data'),
        positive: withAlpha('--c-positive'),
        negative: withAlpha('--c-negative'),
        warning: withAlpha('--c-warning'),
        accent: withAlpha('--c-accent'),
      },
      fontFamily: {
        sans: [
          'Geist',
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
      // Geist ships at 400/500/700 and 700 is reserved for money, so titles and
      // labels marked semibold render at 500.
      fontWeight: {
        semibold: '500',
      },
      // Tight, bimodal radii: 8px for cards and panels, 6px for controls.
      borderRadius: {
        xl: '6px',
        '2xl': '8px',
        '3xl': '8px',
      },
      // Surfaces at rest carry no shadow (a 1px border separates them); only what
      // truly floats — menus, dialogs, popovers — gets `shadow-float`.
      boxShadow: {
        card: 'none',
        'card-dark': 'none',
        glow: 'none',
        float: '0 8px 24px -8px rgb(0 0 0 / 0.18), 0 2px 6px rgb(0 0 0 / 0.06)',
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
