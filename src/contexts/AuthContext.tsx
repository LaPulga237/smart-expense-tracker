import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { CurrencyCode, ThemeOption, User } from '../types/finance';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  theme: ThemeOption;
  unreadNotifications: number;
  setUnreadNotifications: React.Dispatch<React.SetStateAction<number>>;
  refreshNotificationsCount: () => Promise<void>;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { name: string; email: string; password: string; currency: CurrencyCode }) => Promise<void>;
  logout: () => Promise<void>;
  updateLocalUser: (user: User) => void;
  toggleTheme: () => Promise<void>;
  setThemePreference: (theme: ThemeOption) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function applyThemeClass(theme: ThemeOption) {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  try {
    localStorage.setItem('fintrack_theme', theme);
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [theme, setTheme] = useState<ThemeOption>(() => {
    try {
      return localStorage.getItem('fintrack_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const refreshNotificationsCount = useCallback(async () => {
    try {
      const res = await api.get<{ unreadCount: number }>('/api/notifications');
      setUnreadNotifications(res.unreadCount);
    } catch {
      // silent if logged out
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.get<{ user: User }>('/api/auth/me');
      setUser(data.user);
      setTheme(data.user.theme);
      applyThemeClass(data.user.theme);
      await refreshNotificationsCount();
    } catch {
      setUser(null);
      setUnreadNotifications(0);
    } finally {
      setLoading(false);
    }
  }, [refreshNotificationsCount]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api.post<{ user: User }>('/api/auth/login', { email, password });
      setUser(data.user);
      setTheme(data.user.theme);
      applyThemeClass(data.user.theme);
      await refreshNotificationsCount();
    },
    [refreshNotificationsCount]
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; currency: CurrencyCode }) => {
      const data = await api.post<{ user: User }>('/api/auth/register', payload);
      setUser(data.user);
      setTheme(data.user.theme);
      applyThemeClass(data.user.theme);
      setUnreadNotifications(0);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout');
    } finally {
      setUser(null);
      setUnreadNotifications(0);
    }
  }, []);

  const updateLocalUser = useCallback((nextUser: User) => {
    setUser(nextUser);
    setTheme(nextUser.theme);
    applyThemeClass(nextUser.theme);
  }, []);

  const setThemePreference = useCallback((next: ThemeOption) => {
    setTheme(next);
    applyThemeClass(next);
  }, []);

  const toggleTheme = useCallback(async () => {
    const next: ThemeOption = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyThemeClass(next);
    if (user) {
      try {
        const res = await api.put<{ user: User }>('/api/auth/profile', { theme: next });
        setUser(res.user);
      } catch {
        // leave local theme toggled
      }
    }
  }, [theme, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        theme,
        unreadNotifications,
        setUnreadNotifications,
        refreshNotificationsCount,
        refreshUser,
        login,
        register,
        logout,
        updateLocalUser,
        toggleTheme,
        setThemePreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
