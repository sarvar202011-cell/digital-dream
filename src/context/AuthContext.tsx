import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setAuthToken } from '../services/api';
import type { AuthSession, LoginPayload, User } from '../types';

const SESSION_KEY = 'kursxona.session';

interface AuthValue {
  session: AuthSession | null;
  login: (p: LoginPayload) => Promise<AuthSession>;
  logout: () => void;
  /** Profil oʻzgargach (ism, email) sessiyadagi foydalanuvchini yangilash. */
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthValue | null>(null);

function readSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const s = raw ? (JSON.parse(raw) as AuthSession) : null;
    setAuthToken(s?.token ?? null);
    return s;
  } catch {
    return null;
  }
}

function writeSession(s: AuthSession | null): void {
  setAuthToken(s?.token ?? null);
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* saqlab boʻlmasa, sessiya faqat shu oynada qoladi */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(readSession);

  const apply = useCallback((s: AuthSession | null) => {
    writeSession(s);
    setSession(s);
  }, []);

  // Supabase sessiyasi tugasa, saytdagi sessiya ham tozalanadi
  useEffect(() => api.auth.onSessionLost(() => apply(null)), [apply]);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      login: async (p) => {
        const s = await api.auth.login(p);
        apply(s);
        return s;
      },
      updateUser: (user) => {
        if (session) apply({ ...session, user });
      },
      logout: () => {
        apply(null);
        api.auth.logout().catch(() => {
          /* tarmoq boʻlmasa ham saytdan chiqiladi */
        });
      },
    }),
    [session, apply],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth AuthProvider ichida ishlatilishi kerak');
  return ctx;
}
