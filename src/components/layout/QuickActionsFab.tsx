import { useRef, useState } from 'react';
import { Plus, PieChart, Target, Wallet, CalendarRange, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore, type QuickAction } from '@/store/uiStore';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

interface ActionItem {
  key: QuickAction;
  icon: LucideIcon;
  labelKey: `quickActions.${QuickAction}`;
}

const ACTIONS: ActionItem[] = [
  { key: 'transaction', icon: PieChart, labelKey: 'quickActions.transaction' },
  { key: 'goal', icon: Target, labelKey: 'quickActions.goal' },
  { key: 'account', icon: Wallet, labelKey: 'quickActions.account' },
  { key: 'monthly', icon: CalendarRange, labelKey: 'quickActions.monthly' },
];

export function QuickActionsFab() {
  const { t } = useTranslation();
  const setQuickAction = useUiStore((s) => s.setQuickAction);
  const [expanded, setExpanded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setExpanded(false), expanded);

  const choose = (action: QuickAction) => {
    setExpanded(false);
    setQuickAction(action);
  };

  return (
    <div ref={ref} className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      {expanded &&
        ACTIONS.map(({ key, icon: Icon, labelKey }, i) => (
          <div
            key={key}
            className="flex items-center gap-3 animate-slide-up"
            style={{ animationDelay: `${i * 30}ms` }}
          >
            <span className="rounded-lg bg-surface px-2.5 py-1 text-sm font-medium text-content shadow-card dark:shadow-card-dark">
              {t(labelKey)}
            </span>
            <button
              type="button"
              onClick={() => choose(key)}
              aria-label={t(labelKey)}
              className="grid h-11 w-11 place-items-center rounded-full border border-border bg-surface text-content shadow-card transition hover:bg-surface-2 dark:shadow-card-dark"
            >
              <Icon className="h-5 w-5" />
            </button>
          </div>
        ))}

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-label={t('quickActions.label')}
        aria-expanded={expanded}
        className="grid h-14 w-14 place-items-center rounded-full bg-primary text-white shadow-glow transition hover:bg-primary-hover active:scale-95"
      >
        <Plus className={cn('h-6 w-6 transition-transform', expanded && 'rotate-45')} aria-hidden />
      </button>
    </div>
  );
}
