import { authService } from '@/services/auth/authService';
import { useAuthStore, type AuthStatus } from '@/store/authStore';
import type { AppUser } from '@/types/user';

export interface UseAuth {
  user: AppUser | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  /** Whether real Google sign-in is available (Firebase configured). */
  isConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useAuth(): UseAuth {
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);

  return {
    user,
    status,
    isAuthenticated: user !== null,
    isConfigured: authService.isConfigured,
    signInWithGoogle: () => authService.signInWithGoogle(),
    signInDemo: () => authService.signInDemo(),
    signOut: () => authService.signOut(),
  };
}
