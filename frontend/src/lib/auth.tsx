import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, session } from './api';
import type { User } from './types';

interface AuthState {
  user: User | null;
  /** true mientras se intenta recuperar la sesión guardada al abrir la app. */
  loading: boolean;
  signIn(login: string, password: string): Promise<void>;
  signUp(data: { email: string; username: string; displayName: string; password: string; inviteCode: string }): Promise<void>;
  signOut(): Promise<void>;
  updateUser(user: User): void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const reset = useCallback(async () => {
    await session.clear();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  useEffect(() => {
    session.onExpired(() => void reset());
    (async () => {
      try {
        if (await session.restore()) setUser(await api.me.get());
      } catch {
        // Sin conexión o sesión caducada: se pedirá login.
      } finally {
        setLoading(false);
      }
    })();
  }, [reset]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      async signIn(login, password) {
        const auth = await api.auth.login({ login, password });
        await session.start(auth);
        setUser(auth.user);
      },
      async signUp(data) {
        const auth = await api.auth.register(data);
        await session.start(auth);
        setUser(auth.user);
      },
      async signOut() {
        await api.auth.logout();
        await reset();
      },
      updateUser: setUser,
    }),
    [user, loading, reset],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
