import { useRef, useState } from 'react';
import { ArrowDownUp, Check, LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useClickOutside } from '@/hooks/useClickOutside';
import { useUiStore, type Language, type Theme } from '@/store/uiStore';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';
import { initialsFor } from '@/utils/initials';

const THEMES: Theme[] = ['light', 'dark'];

/**
 * The account menu: who is signed in, the app's settings (theme, language,
 * import/export) and sign out — so the header carries no row of bare icon buttons.
 */
export function UserMenu() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const setImportExportOpen = useUiStore((s) => s.setImportExportOpen);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  if (!user) return null;

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  const item =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-content transition hover:bg-surface-2';

  return (
    <div
      className="relative"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={user.displayName ?? user.email ?? t('shell.settings')}
        className="grid h-8 w-8 place-items-center overflow-hidden rounded-full bg-surface-2 text-xs font-medium text-content transition hover:ring-2 hover:ring-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-content/30"
      >
        {user.photoURL ? (
          <img src={user.photoURL} alt="" className="h-8 w-8 object-cover" />
        ) : (
          initialsFor(user.displayName, user.email)
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-float animate-scale-in"
        >
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-medium text-content">
              {user.displayName ?? t('auth.demoBadge')}
            </p>
            <p className="truncate text-xs text-content-subtle">{user.email}</p>
          </div>

          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              setImportExportOpen(true);
            }}
          >
            <ArrowDownUp className="h-4 w-4 text-content-subtle" aria-hidden />
            {t('importExport.open')}
          </button>

          <div className="my-1 h-px bg-border" />
          <p className="px-3 pb-1 pt-1.5 text-xs text-content-subtle">{t('theme.toggle')}</p>
          {THEMES.map((value) => (
            <button
              key={value}
              type="button"
              role="menuitemradio"
              aria-checked={theme === value}
              className={item}
              onClick={() => setTheme(value)}
            >
              <Check className={cn('h-4 w-4', theme === value ? 'text-content' : 'invisible')} aria-hidden />
              {t(`theme.${value}`)}
            </button>
          ))}

          <p className="px-3 pb-1 pt-2 text-xs text-content-subtle">{t('language.label')}</p>
          {SUPPORTED_LANGUAGES.map((lng: Language) => (
            <button
              key={lng}
              type="button"
              role="menuitemradio"
              aria-checked={language === lng}
              className={item}
              onClick={() => setLanguage(lng)}
            >
              <Check className={cn('h-4 w-4', language === lng ? 'text-content' : 'invisible')} aria-hidden />
              {t(`language.${lng}`)}
            </button>
          ))}

          <div className="my-1 h-px bg-border" />
          <button type="button" role="menuitem" onClick={handleSignOut} className={item}>
            <LogOut className="h-4 w-4 text-content-subtle" aria-hidden />
            {t('auth.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
