import { NotificationBell } from '../../../components/NotificationBell';

import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock3,
  DollarSign,
  FolderTree,
  Headset,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Mic2,
  Server,
  Settings,
  ShieldAlert,
  Users,
  X,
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

interface NavItem {
  id: AdminTabType;
  label: string;
  icon: React.ElementType;
  badge?: number | null;
}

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [courseSubTab, setCourseSubTab] = useState<CourseSubTab>('mc');

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Tổng quan',
      items: [{ id: 'overview', label: 'Tổng quan hệ thống', icon: LayoutDashboard }],
    },
    {
      title: 'Đào tạo & Nội dung',
      items: [
        {
          id: 'courses',
          label: 'Khóa học',
          icon: BookOpen,
          badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : null,
        },
        { id: 'categories', label: 'Danh mục', icon: FolderTree },
        { id: 'reviews', label: 'Đánh giá khóa học', icon: ShieldAlert },
        { id: 'forum', label: 'Diễn đàn', icon: MessageSquare },
      ],
    },
    {
      title: 'Người dùng & Hỗ trợ',
      items: [
        { id: 'users', label: 'Người dùng', icon: Users },
        { id: 'access-extensions', label: 'Gia hạn quyền học', icon: Clock3 },
        { id: 'support-requests', label: 'Yêu cầu hỗ trợ', icon: Headset },
      ],
    },
    {
      title: 'Tài chính & Hệ thống',
      items: [
        { id: 'financials', label: 'Tài chính & Đối soát', icon: DollarSign },
        { id: 'settings', label: 'Cấu hình hệ thống', icon: Settings },
        { id: 'activity-logs', label: 'Nhật ký hoạt động', icon: Activity },
        { id: 'monitoring', label: 'Giám sát hệ thống', icon: Server },
      ],
    },
  ];

  const handleSelectTab = (tab: AdminTabType) => {
    onTabChange(tab);
    setMobileMenuOpen(false);
  };

  const renderNavContent = (isCollapsed: boolean) => (
    <nav aria-label="Danh mục quản trị" className="p-3 space-y-5">
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-1">
          {!isCollapsed && (
            <div className="px-3 pb-1 text-[11px] font-bold text-[var(--admin-text-muted)] uppercase tracking-wider">
              {group.title}
            </div>
          )}
          {group.items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                title={isCollapsed ? item.label : undefined}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--admin-nav-active-bg)',
                        color: 'var(--admin-nav-active-text)',
                        borderColor: 'var(--admin-nav-active-border)',
                      }
                    : undefined
                }
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer border ${
                  isActive
                    ? 'font-semibold'
                    : 'font-medium text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] border-transparent'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </div>

                {!isCollapsed && item.badge != null && (
                  <span className="px-2 py-0.5 text-[10px] rounded-full bg-amber-500 text-slate-950 font-bold tabular-nums shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div
      data-admin-theme={theme}
      className="admin-hub-root h-screen bg-[var(--admin-bg-canvas)] text-[var(--admin-text-primary)] flex flex-col font-sans selection:bg-blue-600 selection:text-white overflow-hidden"
    >
      {/* Top Header Navigation */}
      <header className="h-16 shrink-0 border-b border-[var(--admin-border)] bg-[var(--admin-bg-surface)] sticky top-0 z-40 flex items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Mở menu quản trị"
            className="lg:hidden p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="hidden lg:inline-flex p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 cursor-pointer group text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
              <Mic2 className="w-5 h-5" />
            </div>

            <div className="hidden sm:block">
              <div className="text-lg font-extrabold tracking-tight text-[var(--admin-text-primary)] leading-none flex items-center gap-2">
                <span>MSEEK</span>
                <span
                  style={{
                    backgroundColor: 'var(--admin-accent-blue-bg)',
                    color: 'var(--admin-accent-blue)',
                    borderColor: 'var(--admin-nav-active-border)',
                  }}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-md border tracking-wider uppercase"
                >
                  Quản trị
                </span>
              </div>
              <div className="text-[11px] font-medium text-[var(--admin-text-secondary)] mt-0.5">
                Hệ thống quản lý đào tạo
              </div>
            </div>
          </button>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <AdminThemeToggle />

          <button
            type="button"
            onClick={onNavigateHome}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-3 py-1.5 rounded-xl border border-[var(--admin-border)] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-blue-500" />
            <span>Trang chủ học viên</span>
          </button>

          <NotificationBell />

          <div className="flex items-center gap-2.5 pl-2.5 border-l border-[var(--admin-border)]">
            <img
              src={
                currentUser?.avatar ||
                'https://ui-avatars.com/api/?name=Admin&background=2563eb&color=fff'
              }
              alt={currentUser?.name || 'Admin'}
              className="w-8 h-8 rounded-full border border-[var(--admin-border-strong)] object-cover"
            />

            <div className="hidden xl:block text-left">
              <p className="text-xs font-semibold text-[var(--admin-text-primary)] truncate max-w-[140px]">
                {currentUser?.name || 'Quản trị viên'}
              </p>
              <p className="text-[11px] text-[var(--admin-text-secondary)] truncate max-w-[140px]">
                {currentUser?.email || 'admin@mseek.edu.vn'}
              </p>
            </div>

            <button
              type="button"
              onClick={onLogout}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-[var(--admin-bg-surface)] border-r border-[var(--admin-border)] flex flex-col overflow-y-auto">
            <div className="h-16 px-4 border-b border-[var(--admin-border)] flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-[var(--admin-text-primary)]">
                Danh mục quản trị
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Đóng menu quản trị"
                className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavContent(false)}</div>
          </aside>
        </div>
      )}

      {/* Main Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col border-r border-[var(--admin-border)] bg-[var(--admin-bg-surface)] overflow-y-auto transition-all duration-200 shrink-0 ${
            sidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          {renderNavContent(sidebarCollapsed)}
        </aside>

        {/* Content Region */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[var(--admin-bg-canvas)]">
          {activeTab === 'courses' && (
            <div className="mb-6">
              <div className="inline-flex flex-wrap gap-2 p-1.5 rounded-xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setCourseSubTab('mc')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    courseSubTab === 'mc'
                      ? 'bg-blue-600 text-white'
                      : 'text-[var(--admin-text-secondary)] hover:bg-[var(--admin-bg-hover)] hover:text-[var(--admin-text-primary)]'
                  }`}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Khóa học MC</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCourseSubTab('ai-voice')}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    courseSubTab === 'ai-voice'
                      ? 'bg-blue-600 text-white'
                      : 'text-[var(--admin-text-secondary)] hover:bg-[var(--admin-bg-hover)] hover:text-[var(--admin-text-primary)]'
                  }`}
                >
                  <Mic2 className="h-4 w-4" />
                  <span>AI Voice Journey</span>
                </button>
              </div>

              <p className="mt-3 text-sm text-[var(--admin-text-secondary)]">
                {courseSubTab === 'mc'
                  ? 'Quản lý và kiểm duyệt các khóa học MC từ giảng viên.'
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
