import { Link, NavLink } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Logo } from '@/components/common/Logo';
import { UserMenu } from '@/components/common/UserMenu';
import { NewMenu } from '@/components/layout/NewMenu';
import { NAV_ITEMS } from '@/constants/nav';
import { ROUTES } from '@/constants/routes';
import { useUiStore } from '@/store/uiStore';
import { cn } from '@/utils/cn';

/**
 * The shell: a 56px bar on the page ground over the same centred column as the
 * content, so the mark sits on the column's left edge and the account on its
 * right. Text links on desktop; below `lg` a menu button opens the sheet.
 */
export function AppHeader() {
  const { t } = useTranslation();
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg">
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center gap-8 px-4 sm:px-6">
        <Link to={ROUTES.dashboard} className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-content/30">
          <Logo />
        </Link>

        <nav aria-label={t('shell.mainNav')} className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ to, labelKey }) => (
            <NavLink
              key={to}
              to={to}
              end={to === ROUTES.dashboard}
              className={({ isActive }) =>
                cn(
                  'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                  isActive ? 'bg-surface-2 text-content' : 'text-content-muted hover:text-content',
                )
              }
            >
              {t(labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <div className="hidden lg:block">
            <NewMenu />
          </div>
          <div className="hidden lg:block">
            <UserMenu />
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t('shell.openMenu')}
            className="grid h-10 w-10 place-items-center rounded-xl text-content-muted transition hover:bg-surface-2 hover:text-content lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </header>
  );
}
