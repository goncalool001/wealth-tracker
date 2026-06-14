import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enGB from '@/locales/en-GB/translation.json';
import ptPT from '@/locales/pt-PT/translation.json';
import { useUiStore, type Language } from '@/store/uiStore';

export const resources = {
  'en-GB': { translation: enGB },
  'pt-PT': { translation: ptPT },
} as const;

export const SUPPORTED_LANGUAGES: Language[] = ['en-GB', 'pt-PT'];

void i18n.use(initReactI18next).init({
  resources,
  lng: useUiStore.getState().language,
  fallbackLng: 'en-GB',
  supportedLngs: SUPPORTED_LANGUAGES,
  interpolation: { escapeValue: false },
  returnNull: false,
});

// Language changes are applied via the useApplyTheme hook (single source of truth).
export default i18n;
