import {
  ArrowLeft,
  Award,
  BarChart2,
  CheckCircle2,
  CreditCard,
  Lock,
  Mail,
  Pencil,
  Settings,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { User as UserType } from '../../../types';
import { ToastType } from '../../../components/common/Toast';
import { PurchaseHistoryTab } from '../../payment/pages/Purchasehistorytab';
import { CertificatesTab } from './profile/CertificatesTab';
import { PasswordForm } from './profile/PasswordForm';
import { PreferencesForm } from './profile/PreferencesForm';
import { ProfileInfoForm } from './profile/ProfileInfoForm';
import { ProfileOverview } from './profile/ProfileOverview';

interface ProfileScreenProps {
  user: UserType;
  onNavigate: (screen: any) => void;
  onUpdateUser?: (updatedUser: Partial<UserType>) => void;
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

type ProfileTab = 'overview' | 'certificates' | 'purchases' | 'profile' | 'password' | 'settings';

const ROLE_META: Record<string, { label: string; className: string }> = {
  admin: {
    label: 'Quản trị viên',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  instructor: {
    label: 'Giảng viên',
    className: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  student: {
    label: 'Học viên',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
};

const VALID_TABS: ProfileTab[] = ['overview', 'certificates', 'purchases', 'profile', 'password', 'settings'];

function normalizeTab(raw: string | null | undefined, role: UserType['role']): ProfileTab | null {
  if (!raw) return null;
  if (raw === 'payment-history' && role === 'student') return 'purchases';
  if (VALID_TABS.includes(raw as ProfileTab)) {
    if (raw === 'certificates' && role === 'admin') return 'overview';
    if (raw === 'purchases' && role !== 'student') return 'overview';
    return raw as ProfileTab;
  }
  return null;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  onNavigate,
  onUpdateUser,
  onToast,
}) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const hashTab = location.hash ? location.hash.slice(1) : null;

  const [activeTab, setActiveTab] = useState<ProfileTab>(
    () => normalizeTab(hashTab, user.role) ?? normalizeTab(requestedTab, user.role) ?? 'overview'
  );

  useEffect(() => {
    const next = normalizeTab(hashTab, user.role) ?? normalizeTab(requestedTab, user.role);
    if (next) {
      setActiveTab(next);
    }
  }, [hashTab, requestedTab, user.role]);

  const handleSelectTab = (tab: ProfileTab) => {
    setActiveTab(tab);
    const baseUrl = `${location.pathname}${location.search}`;
    const nextUrl =
      tab === 'overview' && !requestedTab ? baseUrl : `${baseUrl}#${tab}`;
    window.history.replaceState(null, '', nextUrl);
  };

  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [saveMessage, setSaveMessage] = useState('');

  const triggerAlert = (status: 'success' | 'error', message: string) => {
    setSaveStatus(status);
    setSaveMessage(message);
    onToast?.(
      status === 'success' ? 'Cập nhật thành công' : 'Cập nhật thất bại',
      message,
      status === 'success' ? 'success' : 'error'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (saveStatus === 'idle') return;
    const timer = setTimeout(() => {
      setSaveStatus('idle');
      setSaveMessage('');
    }, 4000);
    return () => clearTimeout(timer);
  }, [saveStatus]);

  const navGroups = useMemo(() => {
    const learningItems: { id: ProfileTab; label: string; icon: React.ElementType }[] = [
      { id: 'overview', label: 'Tổng quan', icon: BarChart2 },
    ];
    if (user.role !== 'admin') {
      learningItems.push({ id: 'certificates', label: 'Chứng chỉ của tôi', icon: Award });
    }
    if (user.role === 'student') {
      learningItems.push({ id: 'purchases', label: 'Lịch sử giao dịch', icon: CreditCard });
    }

    const accountItems: { id: ProfileTab; label: string; icon: React.ElementType }[] = [
      { id: 'profile', label: 'Thông tin cá nhân', icon: User },
      { id: 'password', label: 'Mật khẩu & Bảo mật', icon: Lock },
      { id: 'settings', label: 'Tùy chọn hệ thống', icon: Settings },
    ];

    return [
      { title: 'Hoạt động học tập', items: learningItems },
      { title: 'Tài khoản & Cài đặt', items: accountItems },
    ];
  }, [user.role]);

  const flatNavItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);
  const roleBadge = ROLE_META[user.role] || ROLE_META.student;

  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'MC')}&background=2563eb&color=fff&bold=true`;

  return (
    <div className="min-h-screen bg-slate-50/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20">
        {/* Top Breadcrumb / Back */}
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Quay lại trang chủ</span>
          </button>
        </div>

        {/* Profile Summary Header */}
        <header className="mb-6 rounded-2xl bg-white border border-slate-200 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 sm:gap-5 text-center sm:text-left">
              <div className="relative shrink-0">
                <img
                  src={user.avatar || fallbackAvatar}
                  alt={user.name}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = fallbackAvatar;
                  }}
                  className="w-20 h-20 rounded-full object-cover ring-4 ring-slate-100 bg-slate-100"
                />
                <button
                  type="button"
                  onClick={() => handleSelectTab('profile')}
                  aria-label="Đổi ảnh đại diện"
                  title="Đổi ảnh đại diện"
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-sm ring-2 ring-white transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {user.name}
                  </h1>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${roleBadge.className}`}>
                    {roleBadge.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {user.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Tài khoản đã xác thực
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-center sm:justify-end">
              <button
                type="button"
                onClick={() => handleSelectTab('profile')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-slate-500" />
                <span>Chỉnh sửa hồ sơ</span>
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Horizontal Tabs */}
          <nav
            aria-label="Danh mục hồ sơ"
            className="lg:hidden mt-5 pt-4 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {flatNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Main 12-col Grid: Desktop Sidebar + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <nav
              aria-label="Menu hồ sơ"
              className="bg-white rounded-2xl border border-slate-200 p-3 space-y-5"
            >
              {navGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  <div className="px-3 pt-1 pb-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-slate-100 text-slate-900 font-semibold'
                            : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>

          <div className="lg:col-span-9 space-y-6 min-w-0">
            {saveStatus !== 'idle' && (
              <div
                role="status"
                aria-live="polite"
                className={`p-4 rounded-2xl flex items-center gap-3 border ${
                  saveStatus === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {saveStatus === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Shield className="w-5 h-5 text-rose-600 shrink-0" />
                )}
                <span className="text-sm font-medium">{saveMessage}</span>
              </div>
            )}

            {activeTab === 'overview' && <ProfileOverview onNavigate={onNavigate} />}

            {activeTab === 'certificates' && <CertificatesTab />}

            {activeTab === 'purchases' && <PurchaseHistoryTab />}

            {activeTab === 'profile' && (
              <ProfileInfoForm
                user={user}
                onSaveSuccess={(msg) => triggerAlert('success', msg)}
                onSaveError={(msg) => triggerAlert('error', msg)}
                onUpdateUser={onUpdateUser}
              />
            )}

            {activeTab === 'password' && (
              <PasswordForm
                isGoogleLogin={user.isGoogleLogin}
                onSaveSuccess={(msg) => triggerAlert('success', msg)}
                onSaveError={(msg) => triggerAlert('error', msg)}
              />
            )}

            {activeTab === 'settings' && (
              <PreferencesForm
                onSaveSuccess={(msg) => triggerAlert('success', msg)}
                onSaveError={(msg) => triggerAlert('error', msg)}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
