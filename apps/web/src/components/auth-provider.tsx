'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setAccessToken } from '@/lib/api';

export interface SessionUser { id: string; email: string; displayName: string; status: string }
export interface SessionOrganization { id: string; name: string; slug: string }
export interface Session { user: SessionUser; organization: SessionOrganization; role: string }

export function AuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    api.refresh().then((result) => {
      if (mounted) setSession(result);
    }).catch(() => {
      setAccessToken(null);
      if (mounted) setSession(null);
    }).finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  const acceptSession = (next: Session & { accessToken: string }) => {
    setAccessToken(next.accessToken);
    setSession({ user: next.user, organization: next.organization, role: next.role });
  };
  const signOut = async () => {
    try { await api.logout(); } finally { setAccessToken(null); setSession(null); router.push('/login'); }
  };

  return <AuthContext.Provider value={{ session, ready, acceptSession, signOut }}>{children}</AuthContext.Provider>;
}

import { createContext, useContext } from 'react';
interface AuthContextValue { session: Session | null; ready: boolean; acceptSession: (session: Session & { accessToken: string }) => void; signOut: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | null>(null);
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider');
  return value;
}
