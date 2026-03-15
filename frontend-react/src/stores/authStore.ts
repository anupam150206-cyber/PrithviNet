// frontend-react/src/stores/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type UserRole = 'super_admin' | 'regional_officer' | 'monitoring_team' | 'industry_user' | 'citizen';

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
  zone_id: string | null;
}

interface LoginInput {
  email: string;
  password: string;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  login: (credentials: LoginInput) => Promise<void>;
  logout: () => void;
  setUser: (user: AuthUser | null) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      login: async (credentials) => {
        const fallbackRole: UserRole = credentials.email.includes('admin')
          ? 'super_admin'
          : credentials.email.includes('officer')
          ? 'regional_officer'
          : credentials.email.includes('team')
          ? 'monitoring_team'
          : credentials.email.includes('industry')
          ? 'industry_user'
          : 'citizen';

        set({
          token: 'demo-jwt-token',
          user: {
            id: 'demo-user-id',
            name: credentials.email.split('@')[0],
            role: fallbackRole,
            zone_id: null,
          },
        });
      },
      logout: () => set({ user: null, token: null }),
      setUser: (user) => set({ user }),
    }),
    {
      name: 'prithvinet-auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
