import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, apiGet, apiPost, initApi, onUnauthorized, setAuthToken } from './api';
import { clearCachedUser, readCachedUser, readToken, writeCachedUser } from './storage';
import type { AuthResponse, User } from './types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  isAdmin: boolean;
  role: string;
  signIn: (schoolId: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const ADMIN_ROLES = ['adviser', 'president', 'officer'];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const persistUser = useCallback(async (next: User) => {
    setUser(next);
    await writeCachedUser(next);
  }, []);

  const signOut = useCallback(async (tellServer = true) => {
    if (tellServer) {
      try {
        await apiPost('/mobile_logout.php', {});
      } catch {
        // The local session is cleared regardless.
      }
    }
    await setAuthToken(null);
    await clearCachedUser();
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      void signOut(false);
    });
    return () => onUnauthorized(null);
  }, [signOut]);

  useEffect(() => {
    let active = true;
    (async () => {
      await initApi();
      const storedToken = await readToken();
      const cached = await readCachedUser<User>();
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }
      if (active) setToken(storedToken);
      try {
        const fresh = await apiGet<User>('/get_current_user.php');
        if (!active) return;
        await persistUser({ ...cached, ...fresh });
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          await signOut(false);
        } else if (cached) {
          // Offline start: trust the last profile so cached screens stay usable.
          setUser(cached);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [persistUser, signOut]);

  const signIn = useCallback(
    async (schoolId: string, password: string) => {
      const response = await apiPost<AuthResponse>(
        '/mobile_login.php',
        { school_id: schoolId.trim(), password },
        { auth: false }
      );
      if (!response?.token) throw new ApiError(500, 'The server did not return a session token.');
      await setAuthToken(response.token);
      setToken(response.token);
      await persistUser(response.user);
    },
    [persistUser]
  );

  const refreshProfile = useCallback(async () => {
    try {
      const fresh = await apiGet<User>('/get_current_user.php');
      setUser((previous) => {
        const merged = { ...previous, ...fresh };
        void writeCachedUser(merged);
        return merged;
      });
    } catch {
      // Profile refresh is best-effort; the cached profile remains visible.
    }
  }, []);

  const role = (user?.role || '').toLowerCase();

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      isAdmin: ADMIN_ROLES.includes(role),
      role,
      signIn,
      signOut,
      refreshProfile,
    }),
    [user, token, loading, role, signIn, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
