import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ADMIN_THEME_STORAGE_KEY,
  AdminTheme,
  AdminThemeContext,
} from './useAdminTheme';
import './admin-theme.css';

const getInitialAdminTheme = (): AdminTheme => {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(ADMIN_THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const AdminThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setThemeState] = useState<AdminTheme>(getInitialAdminTheme);

  const setTheme = useCallback((nextTheme: AdminTheme) => {
    setThemeState(nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors in restricted browsing modes
    }
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      isDark: theme === 'dark',
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  );

  return (
    <AdminThemeContext.Provider value={value}>
      {children}
    </AdminThemeContext.Provider>
  );
};
