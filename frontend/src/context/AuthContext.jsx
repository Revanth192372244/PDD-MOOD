import { createContext, useCallback, useEffect, useState } from 'react';
import { getAccessToken, setAccessToken, setAuthFailureHandler } from '../services/api';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearSession();
    });
    return () => setAuthFailureHandler(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function bootstrapAuth() {
      try {
        const existingToken = getAccessToken();
        if (existingToken) {
          const me = await authService.getMe();
          if (active) setUser(me);
        } else {
          // Attempt silent session restoration via HttpOnly refresh cookie
          const refreshed = await authService.refresh();
          if (refreshed?.access_token && active) {
            setAccessToken(refreshed.access_token);
            setUser(refreshed.user);
          }
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    }

    bootstrapAuth();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await authService.register({ name, email, password });
    setAccessToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await authService.login({ email, password });
    setAccessToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session regardless of server response
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const me = await authService.getMe();
    setUser(me);
    return me;
  }, []);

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
        refreshUser,
        clearSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
