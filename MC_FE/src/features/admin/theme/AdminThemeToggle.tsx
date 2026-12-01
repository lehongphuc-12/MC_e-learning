import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useAdminTheme } from './useAdminTheme';

export const AdminThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useAdminTheme();
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? 'Chuyển sang Dark Mode' : 'Chuyển sang Light Mode'}
      title={isLight ? 'Chuyển sang Dark Mode' : 'Chuyển sang Light Mode'}
      className="admin-theme-toggle inline-flex items-center gap-1.5 rounded-xl border border-slate-700/50 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
    >
      {isLight ? (
        <>
          <Moon className="h-3.5 w-3.5 text-indigo-500" />
          <span className="hidden sm:inline">Tối</span>
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Sáng</span>
        </>
      )}
    </button>
  );
};
