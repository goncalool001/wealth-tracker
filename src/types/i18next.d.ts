import 'i18next';
import type enGB from '@/locales/en-GB/translation.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: {
      translation: typeof enGB;
    };
    returnNull: false;
  }
}
