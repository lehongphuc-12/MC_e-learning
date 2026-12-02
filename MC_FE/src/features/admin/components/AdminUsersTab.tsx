import React, { useState } from 'react';
import {
  Briefcase,
  Edit2,
  GraduationCap,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Unlock,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminUser, UserRole, UserStatus } from '../types/adminTypes';

interface AdminUsersTabProps {
  users: AdminUser[];
  onAddUser: () => void;
  onEditUser: (user: AdminUser) => void;
  onToggleStatus: (userId: string, currentStatus: UserStatus) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
}

export const AdminUsersTab: React.FC<AdminUsersTabProps> = ({
  users,
  onAddUser,
  onEditUser,
  onToggleStatus,
  onRefresh,
  isLoading = false,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-rose-bg)',
              color: 'var(--admin-accent-rose)',
            }}
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border border-rose-500/20"
          >
            <Shield className="w-3 h-3 mr-1" /> Quản trị viên
          </span>
        );
      case 'instructor':
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-purple-bg)',
              color: 'var(--admin-accent-purple)',
            }}
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border border-purple-500/20"
          >
            <Briefcase className="w-3 h-3 mr-1" /> Giảng viên
          </span>
        );
      default:
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-blue-bg)',
              color: 'var(--admin-accent-blue)',
            }}
            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border border-blue-500/20"
          >
            <GraduationCap className="w-3 h-3 mr-1" /> Học viên
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-md:min-w-0 max-md:w-full max-md:space-y-4">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-md:flex-col max-md:items-stretch max-md:gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight flex items-center gap-2.5 max-md:text-xl max-md:leading-snug">
            <Users className="w-6 h-6 text-blue-500 max-md:shrink-0" />
            <span>Quản lý người dùng</span>
          </h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1 max-md:text-xs max-md:leading-relaxed">
            Danh sách tài khoản học viên, giảng viên và quản trị viên trong hệ thống.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto max-md:w-full max-md:self-stretch">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Làm mới danh sách người dùng"
              className="p-2.5 bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] disabled:opacity-50 text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] rounded-xl border border-[var(--admin-border)] transition-colors cursor-pointer max-md:min-h-[44px] max-md:min-w-[44px] max-md:flex max-md:items-center max-md:justify-center"
              title="Làm mới danh sách"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-blue-500' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onAddUser}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer max-md:flex-1 max-md:min-h-[44px] max-md:justify-center"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm người dùng</span>
          </button>
        </div>
      </div>

      {/* Filter Controls Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between bg-[var(--admin-bg-surface)] p-4 rounded-2xl border border-[var(--admin-border)] max-md:p-3 max-md:gap-3 max-md:min-w-0">
        <div className="relative flex-1 max-md:min-w-0">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-[var(--admin-text-muted)] max-md:top-1/2 max-md:-translate-y-1/2 max-md:pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo tên hoặc email tài khoản..."
            aria-label="Tìm theo tên hoặc email tài khoản"
            className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl pl-9 pr-4 py-2 text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-blue-500 max-md:text-base max-md:min-h-[44px] max-md:min-w-0"
          />
        </div>

        {/* Role Filter Tabs */}
        <div
          role="tablist"
          aria-label="Lọc theo vai trò"
          className="flex items-center gap-1 bg-[var(--admin-bg-canvas)] p-1 rounded-xl border border-[var(--admin-border)] self-start max-md:grid max-md:grid-cols-2 max-md:gap-1 max-md:w-full"
        >
          {(
            [
              { id: 'all', label: `Tất cả (${users.length})` },
              { id: 'student', label: 'Học viên' },
              { id: 'instructor', label: 'Giảng viên' },
              { id: 'admin', label: 'Quản trị viên' },
            ] as const
          ).map((tab) => {
            const isActive = roleFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setRoleFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer tabular-nums max-md:min-h-[44px] max-md:min-w-0 max-md:px-2 max-md:[overflow-wrap:anywhere] ${
                  isActive
                    ? 'bg-[var(--admin-bg-surface)] text-[var(--admin-text-primary)] font-semibold border border-[var(--admin-border)]'
                    : 'font-medium text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden max-md:min-w-0">
        <div className="overflow-x-auto max-md:overflow-x-visible">
          <table className="w-full text-left text-xs text-[var(--admin-text-secondary)] max-md:block">
            <thead className="bg-[var(--admin-bg-subtle)] text-[var(--admin-text-secondary)] uppercase text-[11px] font-bold tracking-wider border-b border-[var(--admin-border)] max-md:hidden">
              <tr>
                <th className="px-6 py-3.5">Tài khoản / Email</th>
                <th className="px-6 py-3.5">Vai trò</th>
                <th className="px-6 py-3.5">Trạng thái</th>
                <th className="px-6 py-3.5">Ngày tham gia</th>
                <th className="px-6 py-3.5">Hoạt động khóa học</th>
                <th className="px-6 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)] max-md:block max-md:divide-y-0 max-md:space-y-3 max-md:p-2">
              {filteredUsers.length === 0 ? (
                <tr className="max-md:block">
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-[var(--admin-text-muted)] max-md:block max-md:px-3 max-md:py-8"
                  >
                    <Users className="w-7 h-7 mx-auto mb-2 opacity-50" />
                    <p>Không tìm thấy người dùng nào phù hợp với bộ lọc.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="hover:bg-[var(--admin-bg-hover)] transition-colors max-md:grid max-md:grid-cols-2 max-md:gap-3 max-md:p-3 max-md:rounded-xl max-md:border max-md:border-[var(--admin-border)] max-md:min-w-0"
                  >
                    <td className="px-6 py-4 max-md:col-span-2 max-md:p-0 max-md:min-w-0">
                      <div className="flex items-center gap-3 max-md:min-w-0">
                        <img
                          src={
                            user.avatar ||
                            `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              user.name
                            )}&background=2563eb&color=fff`
                          }
                          alt={user.name}
                          className="w-9 h-9 rounded-full object-cover border border-[var(--admin-border-strong)] shrink-0"
                        />
                        <div className="max-md:min-w-0">
                          <p className="font-semibold text-[var(--admin-text-primary)] text-sm max-md:[overflow-wrap:anywhere]">
                            {user.name}
                          </p>
                          <p className="text-[var(--admin-text-secondary)] text-xs max-md:[overflow-wrap:anywhere]">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td
                      className="px-6 py-4 max-md:block max-md:p-0 max-md:min-w-0 max-md:[overflow-wrap:anywhere] max-md:before:block max-md:before:mb-1 max-md:before:text-[10px] max-md:before:text-[var(--admin-text-muted)] max-md:before:content-[attr(data-label)]"
                      data-label="Vai trò"
                    >
                      {getRoleBadge(user.role)}
                    </td>

                    <td
                      className="px-6 py-4 max-md:block max-md:p-0 max-md:min-w-0 max-md:[overflow-wrap:anywhere] max-md:before:block max-md:before:mb-1 max-md:before:text-[10px] max-md:before:text-[var(--admin-text-muted)] max-md:before:content-[attr(data-label)]"
                      data-label="Trạng thái"
                    >
                      {user.status === 'active' ? (
                        <span
                          style={{
                            backgroundColor: 'var(--admin-accent-emerald-bg)',
                            color: 'var(--admin-accent-emerald)',
                          }}
                          className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border border-emerald-500/20"
                        >
                          <UserCheck className="w-3 h-3 mr-1" /> Hoạt động
                        </span>
                      ) : (
                        <span
                          style={{
                            backgroundColor: 'var(--admin-accent-rose-bg)',
                            color: 'var(--admin-accent-rose)',
                          }}
                          className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium border border-rose-500/20"
                        >
                          <Lock className="w-3 h-3 mr-1" /> Bị khóa
                        </span>
                      )}
                    </td>

                    <td
                      className="px-6 py-4 text-[var(--admin-text-secondary)] tabular-nums max-md:block max-md:p-0 max-md:min-w-0 max-md:[overflow-wrap:anywhere] max-md:before:block max-md:before:mb-1 max-md:before:text-[10px] max-md:before:content-[attr(data-label)]"
                      data-label="Ngày tham gia"
                    >
                      {user.joinedDate}
                    </td>

                    <td
                      className="px-6 py-4 max-md:block max-md:p-0 max-md:min-w-0 max-md:[overflow-wrap:anywhere] max-md:before:block max-md:before:mb-1 max-md:before:text-[10px] max-md:before:text-[var(--admin-text-muted)] max-md:before:content-[attr(data-label)]"
                      data-label="Hoạt động khóa học"
                    >
                      {user.role === 'student' && (
                        <span className="text-[var(--admin-text-primary)] font-medium tabular-nums">
                          {user.coursesEnrolled || 0} khóa đăng ký
                        </span>
                      )}
                      {user.role === 'instructor' && (
                        <span
                          style={{ color: 'var(--admin-accent-purple)' }}
                          className="font-medium tabular-nums"
                        >
                          {user.coursesCreated || 0} khóa đã tạo
                        </span>
                      )}
                      {user.role === 'admin' && (
                        <span className="text-[var(--admin-text-muted)]">
                          Quản trị hệ thống
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 text-right max-md:col-span-2 max-md:p-0 max-md:pt-2 max-md:border-t max-md:border-[var(--admin-border)]">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditUser(user)}
                          aria-label={`Chỉnh sửa tài khoản ${user.name}`}
                          className="p-2 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-control-hover)] transition-colors cursor-pointer max-md:min-h-[44px] max-md:min-w-[44px] max-md:inline-flex max-md:items-center max-md:justify-center"
                          title="Chỉnh sửa tài khoản"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleStatus(user.id, user.status)}
                          aria-label={
                            user.status === 'active'
                              ? `Khóa tài khoản ${user.name}`
                              : `Mở khóa tài khoản ${user.name}`
                          }
                          style={{
                            color:
                              user.status === 'active'
                                ? 'var(--admin-accent-rose)'
                                : 'var(--admin-accent-emerald)',
                          }}
                          className={`p-2 rounded-lg transition-colors cursor-pointer max-md:min-h-[44px] max-md:min-w-[44px] max-md:inline-flex max-md:items-center max-md:justify-center ${
                            user.status === 'active'
                              ? 'hover:bg-rose-500/10'
                              : 'hover:bg-emerald-500/10'
                          }`}
                          title={user.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa'}
                        >
                          {user.status === 'active' ? (
                            <Lock className="w-4 h-4" />
                          ) : (
                            <Unlock className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
