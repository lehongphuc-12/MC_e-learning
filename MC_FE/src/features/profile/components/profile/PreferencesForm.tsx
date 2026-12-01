import React, { useState } from 'react';
import { Bell, Check, Loader2, Shield } from 'lucide-react';

interface PreferencesFormProps {
  onSaveSuccess: (msg: string) => void;
  onSaveError: (msg: string) => void;
}

interface SettingsState {
  notifyCourses: boolean;
  notifyAnnouncements: boolean;
  notifyReplies: boolean;
  profilePublic: boolean;
  twoFactor: boolean;
}

const STORAGE_KEY = 'mseek_profile_preferences';

const DEFAULT_SETTINGS: SettingsState = {
  notifyCourses: true,
  notifyAnnouncements: true,
  notifyReplies: false,
  profilePublic: true,
  twoFactor: false,
};

function loadSavedPreferences(): SettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface ToggleRowProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  id,
  title,
  description,
  checked,
  onChange,
}) => (
  <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
    <label htmlFor={id} className="space-y-0.5 cursor-pointer flex-1">
      <span className="block text-sm font-semibold text-slate-800">{title}</span>
      <span className="block text-xs text-slate-500 leading-relaxed">{description}</span>
    </label>
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-0.5 ${
        checked ? 'bg-blue-600' : 'bg-slate-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const PreferencesForm: React.FC<PreferencesFormProps> = ({
  onSaveSuccess,
  onSaveError,
}) => {
  const [settingsForm, setSettingsForm] = useState<SettingsState>(loadSavedPreferences);
  const [isSaving, setIsSaving] = useState(false);

  const handleSettingsSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settingsForm));
      setTimeout(() => {
        setIsSaving(false);
        onSaveSuccess('Đã lưu tùy chọn hệ thống trên trình duyệt của bạn.');
      }, 250);
    } catch {
      setIsSaving(false);
      onSaveError('Không thể lưu tùy chọn hệ thống.');
    }
  };

  return (
    <form
      onSubmit={handleSettingsSave}
      className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6"
    >
      <div className="border-b border-slate-100 pb-5">
        <h2 className="text-lg font-bold text-slate-900">Tùy chọn hệ thống</h2>
        <p className="text-sm text-slate-500 mt-1">
          Thiết lập thông báo học tập và quyền riêng tư cho tài khoản của bạn.
        </p>
      </div>

      <div className="space-y-6">
        {/* Notifications */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Bell className="w-3.5 h-3.5" />
            <span>Thông báo qua Email</span>
          </h3>
          <div className="divide-y divide-slate-100">
            <ToggleRow
              id="pref-notify-courses"
              title="Cập nhật khóa học"
              description="Nhận thông báo khi có bài giảng video hoặc tài liệu mới trong khóa học bạn đã đăng ký."
              checked={settingsForm.notifyCourses}
              onChange={(v) => setSettingsForm((s) => ({ ...s, notifyCourses: v }))}
            />
            <ToggleRow
              id="pref-notify-announcements"
              title="Thông báo từ Học viện MSEEK"
              description="Nhận tin tức sự kiện, workshop MC và các ưu đãi khóa học mới."
              checked={settingsForm.notifyAnnouncements}
              onChange={(v) => setSettingsForm((s) => ({ ...s, notifyAnnouncements: v }))}
            />
            <ToggleRow
              id="pref-notify-replies"
              title="Phản hồi và bình luận"
              description="Nhận thông báo khi giảng viên hoặc học viên khác trả lời thảo luận của bạn."
              checked={settingsForm.notifyReplies}
              onChange={(v) => setSettingsForm((s) => ({ ...s, notifyReplies: v }))}
            />
          </div>
        </div>

        <div className="h-px bg-slate-100" />

        {/* Privacy */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Shield className="w-3.5 h-3.5" />
            <span>Quyền riêng tư & Bảo vệ</span>
          </h3>
          <div className="divide-y divide-slate-100">
            <ToggleRow
              id="pref-profile-public"
              title="Hiển thị hồ sơ công khai"
              description="Cho phép học viên khác xem thành tích học tập và chứng chỉ bạn đã đạt được."
              checked={settingsForm.profilePublic}
              onChange={(v) => setSettingsForm((s) => ({ ...s, profilePublic: v }))}
            />
            <ToggleRow
              id="pref-two-factor"
              title="Xác thực hai bước (2FA)"
              description="Tăng cường bảo mật khi đăng nhập từ thiết bị lạ."
              checked={settingsForm.twoFactor}
              onChange={(v) => setSettingsForm((s) => ({ ...s, twoFactor: v }))}
            />
          </div>
        </div>
      </div>

      <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-400">
          Các tùy chọn này được lưu cục bộ trên trình duyệt hiện tại.
        </span>
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              <span>Lưu tùy chọn</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
