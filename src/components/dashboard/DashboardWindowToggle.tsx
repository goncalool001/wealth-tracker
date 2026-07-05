import { useTranslation } from 'react-i18next';
import { useUiStore, type DashboardWindow } from '@/store/uiStore';
import { cn } from '@/utils/cn';

const WINDOWS: DashboardWindow[] = [3, 6, 12, 'all'];

/** Shared 3M/6M/12M/all-time pill toggle for the Dashboard average cards (Zustand UI state). */
export function DashboardWindowToggle() {
  const { t } = useTranslation();
  const window = useUiStore((s) => s.dashboardWindow);
  const setWindow = useUiStore((s) => s.setDashboardWindow);

  return (
    <div className="inline-flex rounded-lg border border-border bg-surface-2 p-0.5" role="group">
      {WINDOWS.map((w) => (
        <button
          key={w}
          type="button"
          aria-pressed={window === w}
          onClick={() => setWindow(w)}
          className={cn(
            'rounded-md px-2.5 py-1 text-xs font-medium transition',
            window === w
              ? 'bg-surface text-content shadow-sm'
              : 'text-content-muted hover:text-content',
          )}
        >
          {t(`dashboard.windows.${w}`)}
        </button>
      ))}
    </div>
  );
}
