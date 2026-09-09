import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setCachedUserId, setToken } from './api';
import { isSupabaseConfigured, supabase } from './supabase';

export type User = { id: string; email: string; name?: string | null; credits: number };

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Optimistically apply server-returned credit balance (e.g. after generate). */
  applyCreditsBalance: (balance: number) => void;
};

const Ctx = createContext<AuthCtx | null>(null);

async function loadProfile(userId: string, email: string | undefined): Promise<User> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, display_name, credits')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) {
    // Trigger may lag a moment after signup
    return { id: userId, email: email || '', name: null, credits: 0 };
  }
  return {
    id: data.id,
    email: data.email || email || '',
    name: data.display_name,
    credits: data.credits ?? 0,
  };
}

async function syncSessionToken() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token ?? null;
  await setToken(token);
  return data.session;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      await setCachedUserId(null);
      await setToken(null);
      return;
    }
    const session = await syncSessionToken();
    if (!session?.user) {
      setUser(null);
      await setCachedUserId(null);
      return;
    }
    const profile = await loadProfile(session.user.id, session.user.email);
    setUser(profile);
    await setCachedUserId(profile.id);
  }, []);

  const applyCreditsBalance = useCallback((balance: number) => {
    if (!Number.isFinite(balance) || balance < 0) return;
    setUser((prev) => (prev ? { ...prev, credits: Math.floor(balance) } : prev));
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await refresh();
      } catch {
        if (mounted) {
          setUser(null);
          await setToken(null);
          await setCachedUserId(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(async () => {
      try {
        await refresh();
      } catch {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(error.message);
    await setToken(data.session?.access_token ?? null);
    const profile = await loadProfile(data.user!.id, data.user!.email);
    setUser(profile);
    await setCachedUserId(profile.id);
  }, []);

  const register = useCallback(async (email: string, password: string, name?: string) => {
    if (!isSupabaseConfigured) throw new Error('Supabase is not configured');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name || undefined } },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      throw new Error('Check your email to confirm the account, then sign in.');
    }
    await setToken(data.session.access_token);
    // Profile trigger may need a beat
    await new Promise((r) => setTimeout(r, 400));
    const profile = await loadProfile(data.user!.id, data.user!.email);
    setUser(profile);
    await setCachedUserId(profile.id);
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    await setToken(null);
    await setCachedUserId(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh, applyCreditsBalance }),
    [user, loading, login, register, logout, refresh, applyCreditsBalance],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
