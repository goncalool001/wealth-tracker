import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useUiStore } from '@/store/uiStore';
import { useEnsureSnapshot } from '@/hooks/useEnsureSnapshot';
import { AppHeader } from '@/components/layout/AppHeader';
import { MobileMenu } from '@/components/layout/MobileMenu';
import { QuickAddModals } from '@/components/layout/QuickAddModals';
import { ImportExportModal } from '@/components/importExport/ImportExportModal';

export function AppLayout() {
  const menuOpen = useUiStore((s) => s.menuOpen);
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);
  const location = useLocation();

  // Write today's wealth snapshot once per day (idempotent).
  useEnsureSnapshot();

  // Close the phone menu and start each screen at the top on navigation.
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname, setMenuOpen]);

  return (
    <div className="min-h-full">
      <AppHeader />
      {/* One centred column shared with the header: 1200px, 16/24px gutters. */}
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-6 sm:px-6 lg:pt-9">
        <Outlet />
      </main>

      {menuOpen && <MobileMenu />}
      <QuickAddModals />
      <ImportExportModal />
    </div>
  );
}
