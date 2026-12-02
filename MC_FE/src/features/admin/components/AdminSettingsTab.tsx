import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Gift,
  Globe,
  Mail,
  Percent,
  Save,
  Settings,
  Shield,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  CourseGiftCandidate,
  CourseGiftPolicy,
  PlatformSettings,
} from '../types/adminTypes';
import { adminApi } from '../services/adminApi';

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

  const [giftPolicy, setGiftPolicy] = useState<CourseGiftPolicy>({
    giftCourseId: null,
    giftCourseTitle: null,
    isActive: false,
  });
  const [giftCandidates, setGiftCandidates] = useState<CourseGiftCandidate[]>([]);
  const [giftLoading, setGiftLoading] = useState(true);
  const [giftSaving, setGiftSaving] = useState(false);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([
      adminApi.getCourseGiftPolicy(),
      adminApi.getCourseGiftCandidates(),
    ])
      .then(([policy, candidates]) => {
        if (!isCurrent) return;
        setGiftPolicy(policy);
        setGiftCandidates(candidates);
      })
      .catch((error) => {
        if (isCurrent)
          setGiftMessage(
            error instanceof Error
              ? error.message
              : 'Không tải được cấu hình khóa tặng.'
          );
      })
      .finally(() => {
        if (isCurrent) setGiftLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const handleSaveGiftPolicy = async () => {
    setGiftSaving(true);
    setGiftMessage(null);
    try {
      const saved = await adminApi.updateCourseGiftPolicy(giftPolicy);
      setGiftPolicy(saved);
      setGiftMessage(
        saved.isActive
          ? `Đã bật tặng kèm khóa “${saved.giftCourseTitle}” cho các khóa trả phí.`
          : 'Đã tắt cấp quyền tặng mới. Các quyền đã cấp vẫn được giữ đến khi hết hạn hoặc bị thu hồi theo chính sách.'
      );
    } catch (error) {
      setGiftMessage(
        error instanceof Error
          ? error.message
          : 'Không thể lưu cấu hình khóa tặng.'
      );
    } finally {
      setGiftSaving(false);
    }
  };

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

        {/* Global AI course gift policy */}
        <section className="p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-4">
          <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
            <Gift className="w-4 h-4 text-amber-500" />
            <span>Ưu đãi tặng khóa AI</span>
          </h2>
          <p className="text-xs leading-relaxed text-[var(--admin-text-secondary)]">
            Admin chọn một khóa AI đã xuất bản và đang bán. Khi thanh toán một khóa trả phí khác thành công, học viên được cấp quyền vào khóa AI; quyền tặng gắn với khóa đã mua và được thu hồi khi chứng chỉ khóa đó được cấp.
          </p>
          {giftLoading ? (
            <p className="text-sm text-[var(--admin-text-secondary)]">
              Đang tải cấu hình…
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end">
                <div>
                  <label
                    htmlFor="gift-ai-course"
                    className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
                  >
                    Khóa AI được tặng
                  </label>
                  <select
                    id="gift-ai-course"
                    value={giftPolicy.giftCourseId ?? ''}
                    onChange={(event) =>
                      setGiftPolicy({
                        ...giftPolicy,
                        giftCourseId: event.target.value
                          ? Number(event.target.value)
                          : null,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="">Chọn khóa đã xuất bản và có phí</option>
                    {giftCandidates.map((candidate) => (
                      <option key={candidate.courseId} value={candidate.courseId}>
                        {candidate.title} —{' '}
                        {candidate.price.toLocaleString('vi-VN')} VNĐ
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm text-[var(--admin-text-primary)] pb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={giftPolicy.isActive}
                    onChange={(event) =>
                      setGiftPolicy({
                        ...giftPolicy,
                        isActive: event.target.checked,
                      })
                    }
                  />
                  <span>Bật cấp quyền tặng</span>
                </label>
              </div>
              {giftMessage && (
                <p
                  role="status"
                  style={{ color: 'var(--admin-accent-blue)' }}
                  className="text-xs font-medium"
                >
                  {giftMessage}
                </p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleSaveGiftPolicy()}
                  disabled={
                    giftSaving || (giftPolicy.isActive && !giftPolicy.giftCourseId)
                  }
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  {giftSaving ? 'Đang lưu…' : 'Lưu chính sách tặng'}
                </button>
              </div>
            </>
          )}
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
