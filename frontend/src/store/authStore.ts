import { create } from 'zustand';
import { User } from '../types/legal';

const STORAGE_KEY = 'legal_portal_auth';

interface StoredAuth {
  token: string;
  user: User;
}

function readStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (parsed && parsed.token && parsed.user) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, token: string) => void;
  updateUser: (user: User) => void;
  clearAuth: () => void;
}

const initial = readStoredAuth();

export const useAuthStore = create<AuthState>((set) => ({
  user: initial?.user ?? null,
  token: initial?.token ?? null,
  isAuthenticated: Boolean(initial?.token && initial?.user),

  setAuth: (user, token) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, token }));
    set({ user, token, isAuthenticated: true });
  },

  updateUser: (user) => {
    set((state) => {
      if (state.token) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ user, token: state.token }));
      }
      return { user };
    });
  },

  clearAuth: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ user: null, token: null, isAuthenticated: false });
  }
}));
