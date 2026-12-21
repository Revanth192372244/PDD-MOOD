import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { initApiBaseUrl, setAccessTokenCache, setAuthFailureHandler } from '../api/client';
import { authService } from '../api/authService';
import { tokenStorage } from '../utils/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(async () => {
    setAccessTokenCache(null);
    await tokenStorage.clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      setUser(null);
    });
    return () => setAuthFailureHandler(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        await initApiBaseUrl();
        const storedAccess = await tokenStorage.getAccessToken();
        const storedRefresh = await tokenStorage.getRefreshToken();
        if (storedAccess) {
          setAccessTokenCache(storedAccess);
          const me = await authService.getMe();
          if (active) setUser(me);
        } else if (storedRefresh) {
          const data = await authService.refresh(storedRefresh);
          setAccessTokenCache(data.access_token);
          await tokenStorage.saveTokens(data.access_token, data.refresh_token);
          if (active) setUser(data.user);
        }
      } catch {
        if (active) await clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await authService.register({ name, email, password });
    setAccessTokenCache(data.access_token);
    await tokenStorage.saveTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await authService.login({ email, password });
    setAccessTokenCache(data.access_token);
    await tokenStorage.saveTokens(data.access_token, data.refresh_token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // ignore logout network errors when clearing local session
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
