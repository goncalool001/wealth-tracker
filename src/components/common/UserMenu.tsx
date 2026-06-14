import { useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useClickOutside } from '@/hooks/useClickOutside';
import { ROUTES } from '@/constants/routes';

function initialsFor(name: string | null, email: string | null): string {
  const source = name?.trim() || email?.trim() || '?';
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

export function UserMenu() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  if (!user) return null;

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-border bg-surface p-1 pr-2 transition hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {user.photoURL ? (
          <img src={user.photoURL} alt="" className="h-8 w-8 rounded-lg object-cover" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-xs font-bold text-white">
            {initialsFor(user.displayName, user.email)}
          </span>
        )}
        <span className="hidden max-w-[8rem] truncate text-sm font-medium text-content sm:block">
          {user.displayName ?? user.email}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-card dark:shadow-card-dark animate-scale-in"
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-sm font-semibold text-content">
              {user.displayName ?? t('auth.demoBadge')}
            </p>
            <p className="truncate text-xs text-content-muted">{user.email}</p>
            {user.isDemo && (
              <span className="mt-1.5 inline-block rounded-md bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning">
                {t('auth.demoBadge')}
              </span>
            )}
          </div>
          <button
            role="menuitem"
            onClick={handleSignOut}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-content-muted transition hover:bg-surface-2 hover:text-content"
          >
            <LogOut className="h-4 w-4" />
            {t('auth.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}
