import { create } from 'zustand';
import type { AppUser } from '@/types/user';

export type AuthStatus = 'loading' | 'ready';

interface AuthState {
  user: AppUser | null;
  status: AuthStatus;
  setUser: (user: AppUser | null) => void;
}

/** Holds the current auth principal. Populated by useInitAuth from the auth service. */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: 'loading',
  setUser: (user) => set({ user, status: 'ready' }),
}));
