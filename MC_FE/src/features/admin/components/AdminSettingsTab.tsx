import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Globe,
  Mail,
  Percent,
  Save,
  Settings,
  Shield,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { PlatformSettings } from '../types/adminTypes';

interface AdminSettingsTabProps {
  settings: PlatformSettings;
  onSaveSettings: (newSettings: PlatformSettings) => void;
}

const inputClass =
  'w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl px-4 py-2.5 text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-blue-500 transition-colors';

export const AdminSettingsTab: React.FC<AdminSettingsTabProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [formData, setFormData] = useState<PlatformSettings>(settings);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[var(--admin-text-secondary)]" />
          <span>Cấu hình nền tảng</span>
        </h1>
        <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
          Thiết lập tên thương hiệu, chính sách hoa hồng, bảo trì và chế độ kiểm duyệt hệ thống.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General Brand Settings */}
        <section className="p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-4">
          <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-500" />
            <span>Thông tin thương hiệu & hỗ trợ</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-site-name"
                className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
              >
                Tên học viện / Nền tảng
              </label>
              <input
                id="settings-site-name"
                type="text"
                value={formData.siteName}
                onChange={(e) =>
                  setFormData({ ...formData, siteName: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="settings-support-email"
                className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
              >
                Email hỗ trợ hệ thống
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-[var(--admin-text-muted)]" />
                <input
                  id="settings-support-email"
                  type="email"
                  value={formData.supportEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, supportEmail: e.target.value })
                  }
                  className={`${inputClass} pl-10`}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Commission & Payout Policy */}
        <section className="p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-4">
          <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
            <Percent className="w-4 h-4 text-emerald-500" />
            <span>Chính sách tài chính & hoa hồng</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-commission"
                className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
              >
                Tỷ lệ phí hoa hồng nền tảng (%)
              </label>
              <input
                id="settings-commission"
                type="number"
                min={0}
                max={100}
                value={formData.commissionRatePercent}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    commissionRatePercent: Number(e.target.value),
                  })
                }
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="settings-payout-min"
                className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
              >
                Ngưỡng rút tiền tối thiểu (VNĐ)
              </label>
              <input
                id="settings-payout-min"
                type="number"
                min={100000}
                value={formData.payoutMinimum}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    payoutMinimum: Number(e.target.value),
                  })
                }
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>
        </section>

        {/* Platform Control Switches */}
        <section className="p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-4">
          <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-500" />
            <span>Quy trình & chế độ hệ thống</span>
          </h2>

          <div className="divide-y divide-[var(--admin-border)]">
            <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
              <div>
                <p className="font-semibold text-[var(--admin-text-primary)] text-sm">
                  Yêu cầu Admin phê duyệt khóa học trước khi đăng
                </p>
                <p className="text-xs text-[var(--admin-text-secondary)] mt-0.5">
                  Khi bật, khóa học hoặc bài giảng mới từ giảng viên cần được Admin duyệt.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formData.requireCourseApproval}
                aria-label="Yêu cầu Admin phê duyệt khóa học trước khi đăng"
                onClick={() =>
                  setFormData({
                    ...formData,
                    requireCourseApproval: !formData.requireCourseApproval,
                  })
                }
                className="shrink-0 cursor-pointer"
              >
                {formData.requireCourseApproval ? (
                  <ToggleRight className="w-8 h-8 text-blue-500" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--admin-text-muted)]" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3">
              <div>
                <p
                  style={{ color: 'var(--admin-accent-rose)' }}
                  className="font-semibold text-sm flex items-center gap-1.5"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Chế độ bảo trì hệ thống</span>
                </p>
                <p className="text-xs text-[var(--admin-text-secondary)] mt-0.5">
                  Chỉ cho phép tài khoản Admin truy cập, tạm khóa các màn hình học viên.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formData.maintenanceMode}
                aria-label="Chế độ bảo trì hệ thống"
                onClick={() =>
                  setFormData({
                    ...formData,
                    maintenanceMode: !formData.maintenanceMode,
                  })
                }
                className="shrink-0 cursor-pointer"
              >
                {formData.maintenanceMode ? (
                  <ToggleRight className="w-8 h-8 text-rose-500" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--admin-text-muted)]" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
              <div>
                <p className="font-semibold text-[var(--admin-text-primary)] text-sm">
                  Bật Anti-Cheat khi xem video bài học
                </p>
                <p className="text-xs text-[var(--admin-text-secondary)] mt-0.5 leading-relaxed">
                  Chặn tua nhanh tới phần chưa xem, tạm dừng khi chuyển tab và kiểm tra thời lượng xem trên server.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={formData.videoAntiCheatEnabled}
                aria-label="Bật Anti-Cheat khi xem video bài học"
                onClick={() =>
                  setFormData({
                    ...formData,
                    videoAntiCheatEnabled: !formData.videoAntiCheatEnabled,
                  })
                }
                className="shrink-0 cursor-pointer"
              >
                {formData.videoAntiCheatEnabled ? (
                  <ToggleRight className="w-8 h-8 text-emerald-500" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--admin-text-muted)]" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Submit */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Lưu cấu hình</span>
          </button>
        </div>
      </form>
    </div>
  );
};
