import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark';
export type Language = 'en-GB' | 'pt-PT';
export type QuickAction = 'account' | 'transaction' | 'goal' | 'monthly';
/** History-chart time window in days, or 'all' for the full history. */
import type { ChartRange } from '@/utils/chartRange';
export type { ChartRange };
/** Geography breakdown view mode. */
export type GeoView = 'map' | 'chart';
/** Dashboard trailing-average window in months, or 'all' for every recorded month. */
export type DashboardWindow = 3 | 6 | 12 | 'all';

interface UiState {
  theme: Theme;
  language: Language;
  /** Phone/tablet navigation sheet open state (not persisted). */
  menuOpen: boolean;
  /** Import/Export modal open state (not persisted). */
  importExportOpen: boolean;
  /** Active quick-add modal, opened from the New menu or the phone sheet (not persisted). */
  quickAction: QuickAction | null;
  /** History-chart range (Portfolio + Accounts), not persisted. */
  chartRange: ChartRange;
  /** Geography breakdown map/chart toggle, not persisted. */
  geoView: GeoView;
  /** Dashboard card averages window, not persisted. */
  dashboardWindow: DashboardWindow;
  /** The holding the portfolio line charts focus on (null = all), not persisted. */
  focusedHolding: string | null;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLanguage: (language: Language) => void;
  setMenuOpen: (open: boolean) => void;
  setImportExportOpen: (open: boolean) => void;
  setQuickAction: (action: QuickAction | null) => void;
  setChartRange: (range: ChartRange) => void;
  setGeoView: (view: GeoView) => void;
  setDashboardWindow: (window: DashboardWindow) => void;
  setFocusedHolding: (symbol: string | null) => void;
}

const prefersDark = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: prefersDark() ? 'dark' : 'light',
      language: 'en-GB',
      menuOpen: false,
      importExportOpen: false,
      quickAction: null,
      chartRange: '3m',
      geoView: 'chart',
      dashboardWindow: 3,
      focusedHolding: null,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setLanguage: (language) => set({ language }),
      setMenuOpen: (menuOpen) => set({ menuOpen }),
      setImportExportOpen: (importExportOpen) => set({ importExportOpen }),
      setQuickAction: (quickAction) => set({ quickAction }),
      setChartRange: (chartRange) => set({ chartRange }),
      setGeoView: (geoView) => set({ geoView }),
      setDashboardWindow: (dashboardWindow) => set({ dashboardWindow }),
      setFocusedHolding: (focusedHolding) => set({ focusedHolding }),
    }),
    {
      name: 'wt-theme',
      partialize: (state) => ({ theme: state.theme, language: state.language }),
    },
  ),
);
