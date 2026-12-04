import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  setStoredToken,
  signupDeveloper
} from '../api/client.js';

const AuthContext = createContext(null);

export function getHomeRouteForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'manager') return '/manager';
  return '/developer';
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    const stored = getStoredToken();
    if (!stored) {
      setIsLoading(false);
      return;
    }

    fetchCurrentUser()
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        logout();
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [logout]);

  const login = useCallback(
    async ({ email, password, role }) => {
      const data = await loginUser({ email, password, role });
      queryClient.clear();
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    },
    [queryClient]
  );

  const signup = useCallback(
    async ({ name, email, password }) => {
      const data = await signupDeveloper({ name, email, password });
      queryClient.clear();
      setStoredToken(data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    },
    [queryClient]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: Boolean(user && token),
        login,
        signup,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
