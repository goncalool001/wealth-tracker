import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark';
export type Language = 'en-GB' | 'pt-PT';
export type QuickAction = 'account' | 'transaction' | 'goal' | 'monthly';

interface UiState {
  theme: Theme;
  language: Language;
  /** Mobile sidebar drawer open state (not persisted). */
  sidebarOpen: boolean;
  /** Import/Export modal open state (not persisted). */
  importExportOpen: boolean;
  /** Active quick-action modal from the FAB (not persisted). */
  quickAction: QuickAction | null;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setLanguage: (language: Language) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setImportExportOpen: (open: boolean) => void;
  setQuickAction: (action: QuickAction | null) => void;
}

const prefersDark = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-color-scheme: dark)').matches;

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: prefersDark() ? 'dark' : 'light',
      language: 'en-GB',
      sidebarOpen: false,
      importExportOpen: false,
      quickAction: null,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setLanguage: (language) => set({ language }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      setImportExportOpen: (importExportOpen) => set({ importExportOpen }),
      setQuickAction: (quickAction) => set({ quickAction }),
    }),
    {
      name: 'wt-theme',
      partialize: (state) => ({ theme: state.theme, language: state.language }),
    },
  ),
);
