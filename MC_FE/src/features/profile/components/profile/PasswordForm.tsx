import { Check, Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import React, { useState } from 'react';
import { useChangePasswordMutation } from '../../hooks/useProfileQueries';

interface PasswordFormProps {
  isGoogleLogin?: boolean;
  onSaveSuccess: (message: string) => void;
  onSaveError: (message: string) => void;
}

export const PasswordForm: React.FC<PasswordFormProps> = ({
  isGoogleLogin,
  onSaveSuccess,
  onSaveError,
}) => {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const changePasswordMutation = useChangePasswordMutation();

  const checks = {
    minLength: newPassword.length >= 8,
    hasUpper: /[A-Z]/.test(newPassword),
    hasNumber: /[0-9]/.test(newPassword),
    hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
  };

  const score =
    (checks.minLength ? 25 : 0) +
    (checks.hasUpper ? 25 : 0) +
    (checks.hasNumber ? 25 : 0) +
    (checks.hasSpecial ? 25 : 0);

  const confirmMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isGoogleLogin && !oldPassword) {
      onSaveError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }

    if (newPassword.length < 6) {
      onSaveError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      onSaveError('Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }

    changePasswordMutation.mutate(
      {
        oldPassword: isGoogleLogin ? null : oldPassword,
        newPassword,
        confirmPassword,
      },
      {
        onSuccess: (res) => {
          if (res.success) {
            onSaveSuccess('Đã đổi mật khẩu thành công!');
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
          } else {
            onSaveError(
              res.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại.'
            );
          }
        },
        onError: (err: any) => {
          onSaveError(
            err.message || 'Lỗi kết nối máy chủ. Vui lòng thử lại sau.'
          );
        },
      }
    );
  };

  const isLoading = changePasswordMutation.isPending;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
      <div className="border-b border-slate-100 pb-5">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
          <KeyRound className="w-5 h-5 text-blue-600" />
          <span>Mật khẩu & Bảo mật</span>
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Cập nhật mật khẩu định kỳ để bảo vệ tài khoản MSEEK của bạn.
        </p>
      </div>

      {isGoogleLogin && (
        <div className="p-4 bg-blue-50 border border-blue-200/80 text-blue-900 rounded-xl text-xs space-y-1">
          <p className="font-semibold">Tài khoản liên kết Google</p>
          <p className="text-blue-800">
            Tài khoản này được tạo qua Google. Bạn có thể tạo mật khẩu mới mà không cần nhập mật khẩu cũ.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
        {!isGoogleLogin && (
          <div className="space-y-1.5">
            <label htmlFor="old-password" className="block text-xs font-semibold text-slate-700">
              Mật khẩu hiện tại
            </label>
            <div className="relative">
              <input
                id="old-password"
                type={showOld ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Nhập mật khẩu hiện tại"
                required
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <button
                type="button"
                onClick={() => setShowOld((prev) => !prev)}
                aria-label={showOld ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="new-password" className="block text-xs font-semibold text-slate-700">
            Mật khẩu mới
          </label>
          <div className="relative">
            <input
              id="new-password"
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập tối thiểu 6 ký tự"
              required
              minLength={6}
              className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
            />
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              aria-label={showNew ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
              className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {newPassword && (
            <div className="pt-2 space-y-2">
              <div className="flex gap-1.5 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    score <= 25
                      ? 'bg-rose-500'
                      : score <= 50
                      ? 'bg-amber-500'
                      : score <= 75
                      ? 'bg-blue-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${score}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Độ mạnh:{' '}
                  <strong className="text-slate-800">
                    {score <= 25
                      ? 'Yếu'
                      : score <= 50
                      ? 'Trung bình'
                      : score <= 75
                      ? 'Khá'
                      : 'Mạnh'}
                  </strong>
                </span>
                <span className="text-[11px] text-slate-400">
                  Nên gồm ≥8 ký tự, chữ hoa, số và ký tự đặc biệt
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirm-password" className="block text-xs font-semibold text-slate-700">
            Xác nhận mật khẩu mới
          </label>
          <div className="relative">
            <input
              id="confirm-password"
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              required
              minLength={6}
              aria-invalid={confirmMismatch}
              className={`w-full pl-10 pr-10 py-2.5 bg-white border rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                confirmMismatch
                  ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
                  : 'border-slate-200 focus:ring-blue-500/20 focus:border-blue-600'
              }`}
            />
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'}
              className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {confirmMismatch && (
            <p className="text-xs text-rose-600 font-medium">
              Mật khẩu xác nhận chưa khớp với mật khẩu mới.
            </p>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading || confirmMismatch}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-xs transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang cập nhật...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Cập nhật mật khẩu</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};
