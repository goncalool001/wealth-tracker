import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '@/store/uiStore';

/** Takes a line chart focused on one holding back to the whole portfolio. */
export function AllHoldingsButton() {
  const { t } = useTranslation();
  const setFocused = useUiStore((s) => s.setFocusedHolding);
  return (
    <button
      type="button"
      onClick={() => setFocused(null)}
      className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-content-muted transition hover:border-content-subtle/40 hover:text-content"
    >
      <X className="h-3.5 w-3.5" aria-hidden />
      {t('charts.allHoldings')}
    </button>
  );
}
