// =============================================================================
// InstructorLayout.tsx — Dedicated Layout Wrapper for Instructor Portal
// =============================================================================

import React from 'react';
import { Menu, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { InstructorSidebar } from '../InstructorSidebar';
import { InstructorTopbar } from '../InstructorTopbar';
import { ScreenType, User } from '../../types';

interface InstructorLayoutProps {
  children: React.ReactNode;
  user: User | null;
  onLogout: () => void;
  onNavigate?: (screen: ScreenType) => void;
  showFooter?: boolean;
}

export const InstructorLayout: React.FC<InstructorLayoutProps> = ({
  children,
  user,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const location = useLocation();

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white max-md:h-[100dvh]">
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-[80] bg-slate-950/50 md:hidden"
        />
      )}

      {/* Left Sidebar — display: contents preserves desktop flex layout */}
      <div
        id="instructor-sidebar"
        className={`md:contents max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-[90] max-md:max-w-[calc(100vw-56px)] max-md:bg-slate-900 ${mobileMenuOpen ? 'max-md:block' : 'max-md:hidden'}`}
      >
        <button
          type="button"
          aria-label="Đóng menu giảng viên"
          onClick={() => setMobileMenuOpen(false)}
          className="absolute left-full top-2 ml-1 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-900 shadow-md md:hidden"
        >
          <X size={22} />
        </button>
        <div className="md:contents max-md:h-[100dvh] max-md:overflow-y-auto max-md:overflow-x-hidden max-md:[&>*]:!h-[100dvh] max-md:[&>*]:max-w-full">
          <InstructorSidebar user={user} onLogout={onLogout} />
        </div>
      </div>

      {/* Right main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex shrink-0 items-center border-b border-slate-200 bg-white px-2 md:hidden">
          <button
            type="button"
            aria-label="Mở menu giảng viên"
            aria-expanded={mobileMenuOpen}
            aria-controls="instructor-sidebar"
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
          >
            <Menu size={23} />
          </button>
        </div>
        {/* Top bar */}
        <InstructorTopbar user={user} onLogout={onLogout} />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto max-md:min-h-0 max-md:min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
};
