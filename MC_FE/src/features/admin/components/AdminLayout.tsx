import { NotificationBell } from '../../../components/NotificationBell';

import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FolderTree,
  DollarSign,
  Settings,
  Menu,
  X,
  Search,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Home,
  Mic2,
  MessageSquare,
  Clock3,
  Activity,
  Headset,
  Server,
} from 'lucide-react';

import { AdminTabType } from '../types/adminTypes';
import { User } from '../../../types';
import VoiceCoachAdminPage from '../../voiceJourney/voiceCoachAdminPage';
import { AdminThemeProvider } from '../theme/AdminThemeContext';
import { AdminThemeToggle } from '../theme/AdminThemeToggle';
import { useAdminTheme } from '../theme/useAdminTheme';

interface AdminLayoutProps {
  activeTab: AdminTabType;
  onTabChange: (tab: AdminTabType) => void;
  currentUser: User | null;
  onNavigateHome: () => void;
  onLogout: () => void;
  pendingApprovalsCount?: number;
  children: React.ReactNode;
}

type CourseSubTab = 'mc' | 'ai-voice';

export const AdminLayout: React.FC<AdminLayoutProps> = (props) => (
  <AdminThemeProvider>
    <AdminLayoutInner {...props} />
  </AdminThemeProvider>
);

const AdminLayoutInner: React.FC<AdminLayoutProps> = ({
  activeTab,
  onTabChange,
  currentUser,
  onNavigateHome,
  onLogout,
  pendingApprovalsCount = 0,
  children,
}) => {
  const { theme } = useAdminTheme();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);

  const [courseSubTab, setCourseSubTab] = useState<CourseSubTab>('mc');

  const navItems = [
    {
      id: 'overview' as AdminTabType,
      label: 'Tổng Quan',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'users' as AdminTabType,
      label: 'Người Dùng',
      icon: Users,
      badge: null,
    },
    {
      id: 'courses' as AdminTabType,
      label: 'Khóa Học',
      icon: BookOpen,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : null,
      badgeColor: 'bg-amber-500 text-slate-950 font-bold',
    },
    {
      id: 'categories' as AdminTabType,
      label: 'Danh Mục',
      icon: FolderTree,
      badge: null,
    },
    {
      id: 'financials' as AdminTabType,
      label: 'Tài Chính & Payout',
      icon: DollarSign,
      badge: null,
    },
    {
      id: 'reports' as AdminTabType, label: 'Báo cáo & Thống kê', icon: Activity, badge: null,
    },
    {
      id: 'settings' as AdminTabType,
      label: 'Cấu Hình Hệ Thống',
      icon: Settings,
      badge: null,
    },
    {
      id: 'forum' as AdminTabType,
      label: 'Diễn Đàn',
      icon: MessageSquare,
      badge: null,
    },
    {
      id: 'reviews' as AdminTabType,
      label: 'Đánh Giá Khóa Học',
      icon: ShieldAlert,
      badge: null,
    },
    {
      id: 'access-extensions' as AdminTabType,
      label: 'Gia hạn quyền học',
      icon: Clock3,
      badge: null,
    },
    { id: 'support-requests' as AdminTabType, label: 'Yêu cầu hỗ trợ', icon: Headset, badge: null },
    { id: 'activity-logs' as AdminTabType, label: 'Nhật ký hoạt động', icon: Activity, badge: null },
    { id: 'monitoring' as AdminTabType, label: 'Giám Sát Hệ Thống', icon: Server, badge: null },
  ];

  return (
    <div
      data-admin-theme={theme}
      className="admin-hub-root h-screen h-[100dvh] bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white overflow-hidden"
    >
      {/* Top Header Navigation */}
      <header className="h-14 lg:h-16 shrink-0 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 flex items-center justify-between px-2 sm:px-4 lg:px-6">
        {/* Brand & Toggle Sidebar */}
        <div className="flex items-center gap-2 lg:gap-3">
          <button type="button" onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'} aria-expanded={mobileOpen} aria-controls="admin-sidebar"
            className="lg:hidden flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800">
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:block p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="Toggle Sidebar"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>

          <div
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-600/30 group-hover:scale-105 transition-transform">
              <Mic2 className="w-5 h-5" />
            </div>

            <div className="hidden xl:block">
              <div className="text-xl font-black tracking-tight text-white leading-none flex items-center gap-1">
                MSEEK
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 inline-block" />
                <span className="ml-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 tracking-wider uppercase">
                  ADMIN HUB
                </span>
              </div>

              <div className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase mt-0.5">
                Master The Art
              </div>
            </div>
          </div>
        </div>

        {/* Global Admin Search Bar */}
        <div className="hidden lg:flex items-center max-w-md w-full relative mx-4">
          <Search className="w-4 h-4 absolute left-3.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Tìm kiếm"
            placeholder="Tìm nhanh học viên, giảng viên, khóa học hoặc mã đơn..."
            className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-9 pr-4 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 transition"
          />
        </div>

        {/* Header Right Actions */}
        <div className="flex min-w-0 items-center gap-1 sm:gap-2 lg:gap-3">
          <AdminThemeToggle />
          <button
            type="button"
            onClick={onNavigateHome}
            className="hidden xl:flex items-center space-x-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700/50 transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-blue-400" />
            <span>Trang Chủ Học Viên</span>
          </button>

          <button type="button" onClick={() => setSearchOpen(!searchOpen)} aria-label="Tìm kiếm" aria-expanded={searchOpen} className="lg:hidden flex h-11 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800">
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
          {/* Notifications */}
          <NotificationBell />

          {/* User Profile */}
          <div className="flex items-center gap-2 lg:gap-3 pl-2 border-l border-slate-800">
            <img
              src={
                currentUser?.avatar ||
                'https://ui-avatars.com/api/?name=Admin&background=2563eb&color=fff'
              }
              alt={currentUser?.name || 'Admin'}
              className="hidden sm:block w-8 h-8 shrink-0 rounded-full border border-blue-500/30 object-cover"
            />

            <div className="hidden lg:block text-left">
              <p className="text-xs font-semibold text-white truncate max-w-[120px]">
                {currentUser?.name || 'Quản trị viên'}
              </p>

              <p className="text-[10px] text-slate-400 truncate max-w-[120px]">
                {currentUser?.email || 'admin@mseek.edu.vn'}
              </p>
            </div>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Đăng xuất"
              className="flex h-11 w-10 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="lg:hidden shrink-0 border-b border-slate-800 bg-slate-900 p-3">
          <input type="search" autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} aria-label="Tìm kiếm" placeholder="Tìm học viên, khóa học, mã đơn..." className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-base text-white focus:border-blue-500 focus:outline-none" />
        </div>
      )}
      {/* Main Body */}
      <div className="relative flex flex-1 min-h-0 min-w-0 overflow-hidden">
        {mobileOpen && <button type="button" aria-label="Đóng menu" onClick={() => setMobileOpen(false)} className="absolute inset-0 z-40 bg-black/60 lg:hidden" />}
        {/* Sidebar */}
        <aside
          id="admin-sidebar"
          className={`absolute inset-y-0 left-0 z-50 w-72 max-w-[85vw] lg:static lg:z-auto lg:max-w-none ${
            sidebarCollapsed ? 'lg:w-16' : 'lg:w-64'
          } ${mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible lg:translate-x-0'} border-r border-slate-800 bg-slate-900 lg:bg-slate-900/50 backdrop-blur-md flex flex-col transition-all duration-200 shrink-0 overflow-y-auto overscroll-contain`}
        >
          <div className="p-3 space-y-1 flex-1">
            <button type="button" onClick={() => { setMobileOpen(false); onNavigateHome(); }} className="lg:hidden flex w-full min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-blue-400"><Home className="h-5 w-5" /> Trang chủ học viên</button>
            <div className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Danh mục quản trị</span>
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { onTabChange(item.id); setMobileOpen(false); }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-3 min-h-11 py-2.5 rounded-xl text-sm lg:text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <div className="flex items-center gap-2 lg:gap-3">
                    <Icon
                      className={`w-5 h-5 shrink-0 lg:w-4 lg:h-4 ${
                        isActive ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>{item.label}</span>
                  </div>

                  {item.badge != null && (
                    <span
                      className={`${sidebarCollapsed ? 'lg:hidden' : ''} px-2 py-0.5 text-[10px] rounded-full ${
                        item.badgeColor || 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Sidebar Footer Badge */}
          {(
            <div className={`${sidebarCollapsed ? 'lg:hidden' : ''} p-4 m-3 shrink-0 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-800 text-xs text-slate-400 space-y-2`}>
              <div className="flex items-center space-x-2 text-blue-400 font-semibold">
                <ShieldAlert className="w-4 h-4" />
                <span>Quyền Hạn Cao Nhất</span>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Đang vận hành hệ thống ở chế độ Admin Bảo Mật. mọi thao tác được ghi log.
              </p>
            </div>
          )}
        </aside>

        {/* Content Region */}
        <main className="flex-1 min-w-0 min-h-0 overflow-auto overscroll-contain p-3 sm:p-5 lg:p-8 bg-slate-950">
          {activeTab === 'courses' && (
            <div className="mb-6">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-3 border-b border-slate-800 pb-4">
                <button
                  type="button"
                  onClick={() => setCourseSubTab('mc')}
                  className={`rounded-xl min-h-12 px-2 sm:px-5 py-3 text-xs sm:text-sm font-semibold transition ${
                    courseSubTab === 'mc'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <BookOpen className="mr-2 inline-block h-4 w-4" />
                  Khóa học MC
                </button>

                <button
                  type="button"
                  onClick={() => setCourseSubTab('ai-voice')}
                  className={`rounded-xl min-h-12 px-2 sm:px-5 py-3 text-xs sm:text-sm font-semibold transition ${
                    courseSubTab === 'ai-voice'
                      ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/20'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Mic2 className="mr-2 inline-block h-4 w-4" />
                  AI Voice Journey
                </button>
              </div>

              <p className="mt-3 text-sm text-slate-400">
                {courseSubTab === 'mc'
                  ? 'Quản lý và kiểm duyệt các khóa học MC thông thường.'
                  : 'Quản lý chương trình luyện giọng AI, thư viện kỹ năng, bài học và bài tập chuẩn.'}
              </p>
            </div>
          )}

          {activeTab === 'courses' && courseSubTab === 'ai-voice' ? (
            <VoiceCoachAdminPage />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};
