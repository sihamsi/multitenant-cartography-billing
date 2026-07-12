import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuthRole = 'none' | 'admin' | 'tenant';

interface AuthState {
  role: AuthRole;
  token: string | null;
  tenantId: string | null;
  tenantName: string | null;
  adminEmail: string | null;
  loginAsAdmin: (token: string, email: string) => void;
  loginAsTenant: (token: string, tenantId: string, tenantName: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      role: 'none',
      token: null,
      tenantId: null,
      tenantName: null,
      adminEmail: null,

      loginAsAdmin: (token: string, email: string) =>
        set({ role: 'admin', token, adminEmail: email, tenantId: 'default', tenantName: 'default' }),

      loginAsTenant: (token: string, tenantId: string, tenantName: string) =>
        set({ role: 'tenant', token, tenantId, tenantName, adminEmail: null }),

      logout: () =>
        set({ role: 'none', token: null, tenantId: null, tenantName: null, adminEmail: null }),

      isAuthenticated: () => get().role !== 'none',
    }),
    { name: 'carto-auth-v3' }
  )
);
