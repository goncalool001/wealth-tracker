import { Menu, ArrowDownUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { UserMenu } from '@/components/common/UserMenu';
import { Logo } from '@/components/common/Logo';
import { useUiStore } from '@/store/uiStore';

export function Topbar() {
  const { t } = useTranslation();
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const setImportExportOpen = useUiStore((s) => s.setImportExportOpen);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-bg/80 px-4 backdrop-blur lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Open menu"
          className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-content-muted transition hover:bg-surface-2 hover:text-content lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="lg:hidden">
          <Logo withText={false} />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setImportExportOpen(true)}
          aria-label={t('importExport.open')}
          title={t('importExport.open')}
          className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-content-muted transition hover:bg-surface-2 hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <ArrowDownUp className="h-[18px] w-[18px]" />
        </button>
        <LanguageSelector />
        <ThemeToggle />
        <div className="ml-1 hidden h-6 w-px bg-border sm:block" />
        <UserMenu />
      </div>
    </header>
  );
}
