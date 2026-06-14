import type { CurrencyCode } from '@/constants/finance';
import type { Language, Theme } from '@/store/uiStore';

/** The authenticated principal, normalised across real and demo auth. */
export interface AppUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  /** True when running against the local/demo backend (no Firebase configured). */
  isDemo: boolean;
}

/** Per-user preferences stored at users/{uid}. */
export interface UserSettings {
  baseCurrency: CurrencyCode;
  theme: Theme;
  language: Language;
}
