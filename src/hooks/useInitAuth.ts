import { useEffect } from 'react';
import { authService } from '@/services/auth/authService';
import { ensureDemoSeed } from '@/services/data/seed';
import { useAuthStore } from '@/store/authStore';

/**
 * Subscribes to auth state once at the app root and mirrors it into the auth
 * store. Demo users get their dataset seeded before being marked ready.
 */
export function useInitAuth(): void {
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    const unsubscribe = authService.init((user) => {
      void (async () => {
        if (user?.isDemo) await ensureDemoSeed(user.uid);
        setUser(user);
      })();
    });
    return unsubscribe;
  }, [setUser]);
}
