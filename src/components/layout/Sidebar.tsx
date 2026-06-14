import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { NAV_ITEMS } from '@/constants/nav';
import { Logo } from '@/components/common/Logo';
import { cn } from '@/utils/cn';

interface SidebarProps {
  /** Called after navigating — used to close the mobile drawer. */
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { t } = useTranslation();

  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="px-2 py-3">
        <Logo />
      </div>

      <nav className="mt-2 flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive
                  ? 'bg-primary-soft text-primary'
                  : 'text-content-muted hover:bg-surface-2 hover:text-content',
              )
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>

      <div className="rounded-xl border border-border bg-surface-2/60 p-3 text-xs text-content-muted">
        {t('app.tagline')}
      </div>
    </div>
  );
}
