import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

interface RowActionsProps {
  onEdit: () => void;
  onDelete: () => void;
  /** Names the row for screen readers ("Edit Revolut"). */
  label: string;
}

const MENU_HEIGHT = 96;

/**
 * Edit and delete for a row. From the large breakpoint up: two icons that show
 * on hover or focus. Below it, one "more" button with a small menu, so a
 * phone row keeps its width for the name and the figure.
 */
export function RowActions({ onEdit, onDelete, label }: RowActionsProps) {
  const { t } = useTranslation();
  const [menu, setMenu] = useState<CSSProperties | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(menuRef, () => setMenu(null), menu !== null);

  // A fixed menu doesn't follow its row: close it when the page moves.
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menu]);

  const toggle = () => {
    if (menu) {
      setMenu(null);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    // Fixed to the viewport, so a card's overflow can't clip it; above the
    // button when there's no room below.
    const below = rect.bottom + 4 + MENU_HEIGHT < window.innerHeight;
    setMenu({
      position: 'fixed',
      right: window.innerWidth - rect.right,
      ...(below ? { top: rect.bottom + 4 } : { bottom: window.innerHeight - rect.top + 4 }),
    });
  };

  const run = (action: () => void) => {
    setMenu(null);
    action();
  };

  const icon = 'grid h-9 w-9 place-items-center rounded-lg text-content-muted transition';

  return (
    <>
      <div className="hidden items-center gap-1 transition lg:flex lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`${t('common.edit')}: ${label}`}
          className={cn(icon, 'hover:bg-surface-2 hover:text-content')}
        >
          <Pencil className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`${t('common.delete')}: ${label}`}
          className={cn(icon, 'hover:bg-negative/10 hover:text-negative')}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div
        className="lg:hidden"
        ref={menuRef}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setMenu(null);
        }}
      >
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          aria-haspopup="menu"
          aria-expanded={menu !== null}
          aria-label={`${t('common.actions')}: ${label}`}
          className={cn(icon, '-mr-2 hover:bg-surface-2 hover:text-content')}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
        {menu && (
          <div
            role="menu"
            style={menu}
            className="z-50 w-40 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-float animate-scale-in"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onEdit)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-content transition hover:bg-surface-2"
            >
              <Pencil className="h-4 w-4 text-content-subtle" aria-hidden />
              {t('common.edit')}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onDelete)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-negative transition hover:bg-negative/10"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              {t('common.delete')}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
