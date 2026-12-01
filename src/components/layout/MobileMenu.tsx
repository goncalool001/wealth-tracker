import { useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowDownUp, Check, LogOut, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/common/Logo';
import { NAV_ITEMS } from '@/constants/nav';
import { QUICK_ACTIONS } from '@/constants/quickActions';
import { ROUTES } from '@/constants/routes';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { useUiStore, type Language, type Theme } from '@/store/uiStore';
import { cn } from '@/utils/cn';
import { initialsFor } from '@/utils/initials';

const THEMES: Theme[] = ['light', 'dark'];

/**
 * The phone/tablet navigation sheet. Mounted only while open, so nothing sits
 * over the page when it is closed; locks the page scroll and closes on Escape.
 */
export function MobileMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);
  const setQuickAction = useUiStore((s) => s.setQuickAction);
  const setImportExportOpen = useUiStore((s) => s.setImportExportOpen);
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = () => setMenuOpen(false);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [setMenuOpen]);

  const row =
    'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] text-content transition hover:bg-surface-2';
  const group = 'px-3 pb-1 pt-5 text-xs text-content-subtle';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('shell.mainNav')}
      className="fixed inset-0 z-50 overflow-y-auto bg-bg animate-fade-in lg:hidden"
    >
      <div className="flex h-14 items-center justify-between border-b border-border px-4 sm:px-6">
        <Logo />
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          aria-label={t('shell.closeMenu')}
          className="grid h-10 w-10 place-items-center rounded-xl text-content-muted transition hover:bg-surface-2 hover:text-content"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="mx-auto max-w-lg px-2 pb-10 pt-3 sm:px-4">
        <nav aria-label={t('shell.mainNav')} className="flex flex-col gap-0.5">
          {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === ROUTES.dashboard}
              onClick={close}
              className={({ isActive }) =>
                cn(row, 'font-medium', isActive ? 'bg-surface-2' : 'text-content-muted')
              }
            >
              <Icon className="h-4 w-4 text-content-subtle" aria-hidden />
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>

        <p className={group}>{t('shell.new')}</p>
        {QUICK_ACTIONS.map(({ key, icon: Icon, labelKey }) => (
          <button
            key={key}
            type="button"
            className={row}
            onClick={() => {
              close();
              setQuickAction(key);
            }}
          >
            <Icon className="h-4 w-4 text-content-subtle" aria-hidden />
            {t(labelKey)}
          </button>
        ))}

        <p className={group}>{t('shell.settings')}</p>
        <button
          type="button"
          className={row}
          onClick={() => {
            close();
            setImportExportOpen(true);
          }}
        >
          <ArrowDownUp className="h-4 w-4 text-content-subtle" aria-hidden />
          {t('importExport.open')}
        </button>
        <div className="mt-1 grid grid-cols-2 gap-1 px-1">
          {THEMES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => setTheme(value)}
              className={cn(
                'flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm transition',
                theme === value ? 'bg-surface-2 text-content' : 'text-content-muted hover:text-content',
              )}
            >
              {theme === value && <Check className="h-4 w-4" aria-hidden />}
              {t(`theme.${value}`)}
            </button>
          ))}
          {SUPPORTED_LANGUAGES.map((lng: Language) => (
            <button
              key={lng}
              type="button"
              aria-pressed={language === lng}
              onClick={() => setLanguage(lng)}
              className={cn(
                'flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm transition',
                language === lng ? 'bg-surface-2 text-content' : 'text-content-muted hover:text-content',
              )}
            >
              {language === lng && <Check className="h-4 w-4" aria-hidden />}
              {t(`language.${lng}`)}
            </button>
          ))}
        </div>

        {user && (
          <>
            <div className="mx-3 mt-6 flex items-center gap-3 border-t border-border pt-5">
              <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-surface-2 text-xs font-medium text-content">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" className="h-9 w-9 object-cover" />
                ) : (
                  initialsFor(user.displayName, user.email)
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-content">
                  {user.displayName ?? t('auth.demoBadge')}
                </p>
                <p className="truncate text-xs text-content-subtle">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              className={cn(row, 'mt-2')}
              onClick={async () => {
                close();
                await signOut();
                navigate(ROUTES.login, { replace: true });
              }}
            >
              <LogOut className="h-4 w-4 text-content-subtle" aria-hidden />
              {t('auth.signOut')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
