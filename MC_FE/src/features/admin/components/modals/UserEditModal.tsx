import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, Shield, User, X } from 'lucide-react';
import { AdminUser, UserRole, UserStatus } from '../../types/adminTypes';

interface UserEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AdminUser | null;
  onSave: (updatedUser: Partial<AdminUser>) => void;
}

const inputClass =
  'w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl pl-9 pr-4 py-2.5 text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-blue-500 transition-colors';

export const UserEditModal: React.FC<UserEditModalProps> = ({
  isOpen,
  onClose,
  user,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [status, setStatus] = useState<UserStatus>('active');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
      setRole(user.role);
      setStatus(user.status);
    } else {
      setName('');
      setEmail('');
      setRole('student');
      setStatus('active');
    }
  }, [user, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    onSave({
      id: user?.id,
      name: name.trim(),
      email: email.trim(),
      role,
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-edit-modal-title"
        className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-[var(--admin-text-primary)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--admin-border)]">
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--admin-accent-blue-bg)',
                color: 'var(--admin-accent-blue)',
              }}
              className="p-2 rounded-lg"
            >
              <User className="w-5 h-5" />
            </div>
            <h3 id="user-edit-modal-title" className="font-semibold text-lg text-[var(--admin-text-primary)]">
              {user ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="user-modal-name"
              className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
            >
              Họ và tên
            </label>
            <div className="relative">
              <User className="w-4 h-4 absolute left-3 top-3 text-[var(--admin-text-muted)]" />
              <input
                id="user-modal-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn A"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="user-modal-email"
              className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
            >
              Địa chỉ email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-[var(--admin-text-muted)]" />
              <input
                id="user-modal-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="user-modal-role"
                className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
              >
                Vai trò
              </label>
              <div className="relative">
                <Shield className="w-4 h-4 absolute left-3 top-3 text-[var(--admin-text-muted)]" />
                <select
                  id="user-modal-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="student">Học viên</option>
                  <option value="instructor">Giảng viên</option>
                  <option value="admin">Quản trị viên</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="user-modal-status"
                className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
              >
                Trạng thái
              </label>
              <div className="relative">
                <CheckCircle2 className="w-4 h-4 absolute left-3 top-3 text-[var(--admin-text-muted)]" />
                <select
                  id="user-modal-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as UserStatus)}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="active">Hoạt động</option>
                  <option value="locked">Bị khóa</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[var(--admin-text-primary)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] border border-[var(--admin-border)] rounded-xl transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors cursor-pointer"
            >
              {user ? 'Lưu thay đổi' : 'Thêm người dùng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
