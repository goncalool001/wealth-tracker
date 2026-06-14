import { useEffect } from 'react';
import i18n from '@/i18n';
import { useUiStore } from '@/store/uiStore';

/**
 * Single source of truth for applying UI preferences to the document:
 * toggles the `dark` class and keeps the document language + i18next in sync.
 * Mounted once at the app root.
 */
export function useApplyTheme(): void {
  const theme = useUiStore((s) => s.theme);
  const language = useUiStore((s) => s.language);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
    if (i18n.language !== language) {
      void i18n.changeLanguage(language);
    }
  }, [language]);
}
