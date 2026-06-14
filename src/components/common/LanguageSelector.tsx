import { useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore, type Language } from '@/store/uiStore';
import { SUPPORTED_LANGUAGES } from '@/i18n';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

export function LanguageSelector() {
  const { t } = useTranslation();
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, () => setOpen(false), open);

  const choose = (lng: Language) => {
    setLanguage(lng);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t('language.label')}
        title={t('language.label')}
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-content-muted transition hover:bg-surface-2 hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <Globe className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-surface p-1 shadow-card dark:shadow-card-dark animate-scale-in"
        >
          {SUPPORTED_LANGUAGES.map((lng) => (
            <button
              key={lng}
              role="menuitemradio"
              aria-checked={language === lng}
              onClick={() => choose(lng)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition',
                language === lng
                  ? 'bg-surface-2 font-semibold text-content'
                  : 'text-content-muted hover:bg-surface-2 hover:text-content',
              )}
            >
              {t(`language.${lng}`)}
              {language === lng && <Check className="h-4 w-4 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
