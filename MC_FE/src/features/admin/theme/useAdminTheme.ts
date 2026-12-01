import { createContext, useContext } from 'react';

export type AdminTheme = 'light' | 'dark';

export const ADMIN_THEME_STORAGE_KEY = 'mseek_admin_theme';

export interface AdminThemeContextValue {
  theme: AdminTheme;
  isDark: boolean;
  setTheme: (theme: AdminTheme) => void;
  toggleTheme: () => void;
}

export const AdminThemeContext = createContext<AdminThemeContextValue>({
  theme: 'light',
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export const useAdminTheme = (): AdminThemeContextValue => {
  return useContext(AdminThemeContext);
};
