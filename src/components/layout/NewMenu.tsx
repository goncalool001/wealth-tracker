import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore, type QuickAction } from '@/store/uiStore';
import { useClickOutside } from '@/hooks/useClickOutside';
import { QUICK_ACTIONS } from '@/constants/quickActions';

/** Add anything from any screen: a quiet outlined control, never a floating button. */
export function NewMenu() {
  const { t } = useTranslation();
  const setQuickAction = useUiStore((s) => s.setQuickAction);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  const choose = (action: QuickAction) => {
    setOpen(false);
    setQuickAction(action);
  };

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
        className="btn-outline h-8 px-3"
      >
        <Plus className="h-4 w-4" aria-hidden />
        {t('shell.new')}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-52 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-float animate-scale-in"
        >
          {QUICK_ACTIONS.map(({ key, icon: Icon, labelKey }) => (
            <button
              key={key}
              type="button"
              role="menuitem"
              onClick={() => choose(key)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-content transition hover:bg-surface-2"
            >
              <Icon className="h-4 w-4 text-content-subtle" aria-hidden />
              {t(labelKey)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
