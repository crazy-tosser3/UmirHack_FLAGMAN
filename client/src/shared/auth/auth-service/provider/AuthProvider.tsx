import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext, type SignupData } from '../context/auth.context';
import api, { refreshAccessToken, setAccessToken } from '@lib/api';
import type { AccessBlock, TelegramAuthData, User } from '@lib/types';

const BLOCK_STORAGE_KEY = 'pantry.access-block';

function readStoredBlock(): AccessBlock | null {
  try {
    const raw = sessionStorage.getItem(BLOCK_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AccessBlock) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [block, setBlock] = useState<AccessBlock | null>(readStoredBlock);

  const clearBlock = useCallback(() => {
    sessionStorage.removeItem(BLOCK_STORAGE_KEY);
    setBlock(null);
  }, []);

  const applyBlock = useCallback((detail: Omit<AccessBlock, 'checkedAt'> & { checkedAt?: string }) => {
    const next: AccessBlock = {
      ...detail,
      checkedAt: detail.checkedAt ?? new Date().toISOString(),
    };
    sessionStorage.setItem(BLOCK_STORAGE_KEY, JSON.stringify(next));
    setAccessToken(null);
    setUser(null);
    setBlock(next);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      try {
        const token = await refreshAccessToken();
        if (!token) {
          return;
        }
        const response = await api.get('/auth/me');
        if (isMounted) {
          setUser(response.data.user ?? response.data);
        }
      } catch {
        if (isMounted) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    checkSession();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    const handleLogout = () => {
      setAccessToken(null);
      setUser(null);
    };

    const handleBlocked = (event: Event) => {
      const detail = (event as CustomEvent<AccessBlock>).detail;
      if (detail?.code) {
        applyBlock(detail);
      }
    };

    window.addEventListener('auth:logout', handleLogout);
    window.addEventListener('auth:blocked', handleBlocked);
    return () => {
      window.removeEventListener('auth:logout', handleLogout);
      window.removeEventListener('auth:blocked', handleBlocked);
    };
  }, [applyBlock]);

  useEffect(() => {
    if (!user || block) {
      return;
    }

    const check = () => {
      api.get('/auth/me').catch(() => {});
    };
    const timer = window.setInterval(check, 60_000);
    const onFocus = () => {
      if (document.visibilityState === 'visible') check();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, block]);

  const startSession = useCallback(async (accessToken: string, fallback: User) => {
    setAccessToken(accessToken);
    clearBlock();
    try {
      const me = await api.get<User>('/auth/me');
      setUser(me.data);
    } catch {
      setUser(fallback);
    }
  }, [clearBlock]);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    const { accessToken, user } = response.data;

    await startSession(accessToken, user);

    return response.data;
  }, [startSession]);

  const signup = useCallback(async (data: SignupData) => {
    const response = await api.post('/auth/signup', data);
    await startSession(response.data.accessToken, response.data.user);
  }, [startSession]);

  const switchRestaurant = useCallback(async (restaurantId: string) => {
    const response = await api.post('/auth/switch', { restaurantId });
    setAccessToken(response.data.accessToken);
    const me = await api.get<User>('/auth/me');
    setUser(me.data);
    window.location.assign('/dashboard');
  }, []);

  const loginTelegram = useCallback(async (data: TelegramAuthData) => {
    const response = await api.post('/auth/telegram', data);
    const { accessToken, user } = response.data;

    await startSession(accessToken, user);
  }, [startSession]);

  const updateUser = useCallback((next: User) => {
    setUser(next);
    if (next.status === 'active') {
      clearBlock();
    }
  }, [clearBlock]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
      clearBlock();
    }
  }, [clearBlock]);

  const value = useMemo(() => ({
    user,
    restaurants: user?.restaurants ?? [],
    loading,
    isAuthenticated: Boolean(user) && !block,
    block,
    login,
    signup,
    switchRestaurant,
    loginTelegram,
    updateUser,
    logout,
  }), [user, loading, block, login, signup, switchRestaurant, loginTelegram, updateUser, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
