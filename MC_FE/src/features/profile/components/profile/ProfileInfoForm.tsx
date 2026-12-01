import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { User as UserType } from '../../../../types';
import {
  useProfileQuery,
  useUpdateAvatarMutation,
  useUpdateProfileMutation,
} from '../../hooks/useProfileQueries';

interface ProfileInfoFormProps {
  user: UserType | { name: string; email: string; avatar?: string };
  onSaveSuccess: (msg: string) => void;
  onSaveError: (msg: string) => void;
  onUpdateUser?: (updatedUser: Partial<UserType>) => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80',
];

const getDefaultAvatarUrl = (name: string) => {
  const initials = name
    ? name
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'MC';
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=2563eb&color=fff&bold=true`;
};

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors';

export const ProfileInfoForm: React.FC<ProfileInfoFormProps> = ({
  user,
  onSaveSuccess,
  onSaveError,
  onUpdateUser,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const initialAvatar =
    'avatar' in user && user.avatar ? user.avatar : getDefaultAvatarUrl(user.name);

  const [savedAvatar, setSavedAvatar] = useState<string>(initialAvatar);
  const [previewAvatar, setPreviewAvatar] = useState<string>(initialAvatar);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const [profileForm, setProfileForm] = useState({
    name: user.name,
    email: user.email,
    phone: '',
    bio: '',
    gender: '',
    dateOfBirth: '',
    experienceLevel: '',
    learningGoal: '',
    preferredLanguage: 'vi',
  });

  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  const profileQuery = useProfileQuery();
  const updateProfileMutation = useUpdateProfileMutation();
  const updateAvatarMutation = useUpdateAvatarMutation();

  const hasPendingAvatarChange = pendingFile !== null || previewAvatar !== savedAvatar;

  const onUpdateUserRef = useRef(onUpdateUser);
  useEffect(() => {
    onUpdateUserRef.current = onUpdateUser;
  }, [onUpdateUser]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const revokePreviousObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    if (profileQuery.data?.success && profileQuery.data?.data) {
      const p = profileQuery.data.data;
      setProfileForm((prev) => ({
        ...prev,
        name: p.fullName || prev.name,
        email: p.email || prev.email,
        phone: p.phoneNumber || '',
        bio: p.bio || '',
        gender: p.gender || '',
        dateOfBirth: p.dateOfBirth ? String(p.dateOfBirth).split('T')[0] : '',
        experienceLevel: p.experienceLevel || '',
        learningGoal: p.learningGoal || '',
        preferredLanguage: p.preferredLanguage || 'vi',
      }));
      if (p.avatarUrl) {
        setSavedAvatar(p.avatarUrl);
        setPreviewAvatar(p.avatarUrl);
        if ('avatar' in user && user.avatar !== p.avatarUrl) {
          onUpdateUserRef.current?.({ avatar: p.avatarUrl });
        }
      }
    }
  }, [profileQuery.data]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onSaveError('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      onSaveError('Dung lượng ảnh tối đa là 5MB.');
      return;
    }

    revokePreviousObjectUrl();
    const objectUrl = URL.createObjectURL(file);
    objectUrlRef.current = objectUrl;
    setPendingFile(file);
    setPreviewAvatar(objectUrl);
  };

  const handleApplyCustomUrl = () => {
    const trimmed = customUrl.trim();
    if (!trimmed) return;
    revokePreviousObjectUrl();
    setPendingFile(null);
    setPreviewAvatar(trimmed);
    setShowUrlInput(false);
    setCustomUrl('');
  };

  const handleSelectPreset = (url: string) => {
    revokePreviousObjectUrl();
    setPendingFile(null);
    setPreviewAvatar(url);
  };

  const handleResetAvatar = () => {
    revokePreviousObjectUrl();
    setPendingFile(null);
    setPreviewAvatar(getDefaultAvatarUrl(profileForm.name));
  };

  const handleCancelAvatarPreview = () => {
    revokePreviousObjectUrl();
    setPendingFile(null);
    setPreviewAvatar(savedAvatar);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSaveAvatar = () => {
    updateAvatarMutation.mutate(
      pendingFile ? { file: pendingFile } : { avatarUrl: previewAvatar },
      {
        onSuccess: (res) => {
          if (res.success && res.data) {
            const newAvatarUrl = res.data.avatarUrl;
            revokePreviousObjectUrl();
            setSavedAvatar(newAvatarUrl);
            setPreviewAvatar(newAvatarUrl);
            setPendingFile(null);
            onUpdateUser?.({ avatar: newAvatarUrl });
            onSaveSuccess('Đã cập nhật ảnh đại diện thành công!');
          } else {
            onSaveError(res.message || 'Không thể cập nhật ảnh đại diện.');
          }
        },
        onError: (err: any) => {
          onSaveError(err.message || 'Lỗi khi lưu ảnh đại diện.');
        },
        onSettled: () => {
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        },
      }
    );
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate(
      {
        fullName: profileForm.name.trim(),
        phoneNumber: profileForm.phone.trim() || undefined,
        bio: profileForm.bio.trim() || undefined,
        gender: profileForm.gender || undefined,
        dateOfBirth: profileForm.dateOfBirth || undefined,
        experienceLevel: profileForm.experienceLevel || undefined,
        learningGoal: profileForm.learningGoal.trim() || undefined,
        preferredLanguage: profileForm.preferredLanguage || undefined,
      },
      {
        onSuccess: (res) => {
          if (res.success && res.data) {
            const p = res.data;
            onUpdateUser?.({
              name: p.fullName,
              email: p.email,
              avatar: p.avatarUrl || savedAvatar,
            });
            onSaveSuccess('Đã lưu thông tin cá nhân thành công!');
          } else {
            onSaveError(res.message || 'Không thể cập nhật thông tin cá nhân.');
          }
        },
        onError: (err: any) => {
          onSaveError(err.message || 'Lỗi khi lưu thông tin cá nhân.');
        },
      }
    );
  };

  const isUploadingAvatar = updateAvatarMutation.isPending;
  const isSavingProfile = updateProfileMutation.isPending;

  return (
    <form
      onSubmit={handleProfileSave}
      className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-8"
    >
      <div className="border-b border-slate-100 pb-5">
        <h2 className="text-lg font-bold text-slate-900">Thông tin cá nhân</h2>
        <p className="text-sm text-slate-500 mt-1">
          Quản lý ảnh đại diện, thông tin liên hệ và mục tiêu học tập của bạn.
        </p>
      </div>

      {/* Avatar Section */}
      <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-800">Ảnh đại diện</h3>
          </div>
          <span className="text-xs text-slate-500">Hỗ trợ PNG, JPG, WebP (tối đa 5MB)</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pt-1">
          <div className="relative group shrink-0">
            <div className="w-24 h-24 rounded-full ring-4 ring-white shadow-md overflow-hidden bg-slate-200 relative">
              <img
                src={previewAvatar}
                alt={profileForm.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getDefaultAvatarUrl(profileForm.name);
                }}
              />
              {isUploadingAvatar ? (
                <div className="absolute inset-0 bg-slate-900/60 flex flex-col items-center justify-center text-white">
                  <Loader2 className="w-5 h-5 animate-spin mb-1" />
                  <span className="text-[11px] font-semibold">Đang tải...</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity cursor-pointer"
                  title="Tải ảnh mới từ thiết bị"
                >
                  <Camera className="w-5 h-5 mb-0.5" />
                  <span className="text-[11px] font-semibold">Đổi ảnh</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 space-y-3.5 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Chọn ảnh từ máy</span>
              </button>

              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <LinkIcon className="w-3.5 h-3.5 text-slate-500" />
                <span>Dán URL ảnh</span>
              </button>

              <button
                type="button"
                onClick={handleResetAvatar}
                className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Đặt lại ảnh chữ cái mặc định"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
                <span>Mặc định</span>
              </button>
            </div>

            {showUrlInput && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="url"
                  placeholder="https://example.com/avatar.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCustomUrl();
                    }
                  }}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 bg-white"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomUrl}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Áp dụng
                </button>
              </div>
            )}

            <div>
              <div className="flex items-center gap-1.5 mb-2 text-xs font-medium text-slate-500">
                <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>Hoặc chọn ảnh mẫu có sẵn:</span>
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {PRESET_AVATARS.map((url, idx) => {
                  const isSelected = previewAvatar === url;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectPreset(url)}
                      aria-label={`Chọn ảnh mẫu ${idx + 1}`}
                      className={`relative w-10 h-10 rounded-full overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                        isSelected
                          ? 'border-blue-600 ring-2 ring-blue-500/30 scale-105'
                          : 'border-white hover:border-slate-300'
                      }`}
                    >
                      <img src={url} alt={`Ảnh mẫu ${idx + 1}`} className="w-full h-full object-cover" />
                      {isSelected && (
                        <div className="absolute inset-0 bg-blue-600/40 flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasPendingAvatarChange && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-amber-900 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Ảnh đại diện mới đang ở chế độ xem trước. Nhấn <strong>Lưu ảnh</strong> để áp dụng.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCancelAvatarPreview}
                    disabled={isUploadingAvatar}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAvatar}
                    disabled={isUploadingAvatar}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingAvatar ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Đang lưu...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>Lưu ảnh</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Personal Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <label htmlFor="profile-fullname" className="block text-xs font-semibold text-slate-700">
            Họ và tên <span className="text-rose-500">*</span>
          </label>
          <input
            id="profile-fullname"
            type="text"
            value={profileForm.name}
            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
            placeholder="Nhập họ và tên của bạn"
            className={inputClass}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-email" className="block text-xs font-semibold text-slate-700">
            Địa chỉ email
          </label>
          <input
            id="profile-email"
            type="email"
            value={profileForm.email}
            disabled
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-500 text-sm bg-slate-100 cursor-not-allowed"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-700">
            Số điện thoại
          </label>
          <input
            id="profile-phone"
            type="tel"
            value={profileForm.phone}
            placeholder="Ví dụ: 0901 234 567"
            onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-dob" className="block text-xs font-semibold text-slate-700">
            Ngày sinh
          </label>
          <input
            id="profile-dob"
            type="date"
            value={profileForm.dateOfBirth}
            onChange={(e) => setProfileForm({ ...profileForm, dateOfBirth: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-gender" className="block text-xs font-semibold text-slate-700">
            Giới tính
          </label>
          <select
            id="profile-gender"
            value={profileForm.gender}
            onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
            className={inputClass}
          >
            <option value="">Chọn giới tính</option>
            <option value="male">Nam</option>
            <option value="female">Nữ</option>
            <option value="other">Khác</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-level" className="block text-xs font-semibold text-slate-700">
            Trình độ hiện tại
          </label>
          <select
            id="profile-level"
            value={profileForm.experienceLevel}
            onChange={(e) => setProfileForm({ ...profileForm, experienceLevel: e.target.value })}
            className={inputClass}
          >
            <option value="">Chọn trình độ</option>
            <option value="beginner">Mới bắt đầu</option>
            <option value="intermediate">Đã có kinh nghiệm cơ bản</option>
            <option value="advanced">Chuyên nghiệp / Nâng cao</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-language" className="block text-xs font-semibold text-slate-700">
            Ngôn ngữ ưu tiên
          </label>
          <select
            id="profile-language"
            value={profileForm.preferredLanguage}
            onChange={(e) => setProfileForm({ ...profileForm, preferredLanguage: e.target.value })}
            className={inputClass}
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-goal" className="block text-xs font-semibold text-slate-700">
            Mục tiêu học tập
          </label>
          <input
            id="profile-goal"
            type="text"
            value={profileForm.learningGoal}
            placeholder="Ví dụ: Dẫn chương trình sự kiện doanh nghiệp, cải thiện giọng nói"
            onChange={(e) => setProfileForm({ ...profileForm, learningGoal: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="profile-bio" className="block text-xs font-semibold text-slate-700">
          Giới thiệu bản thân
        </label>
        <textarea
          id="profile-bio"
          rows={4}
          value={profileForm.bio}
          placeholder="Chia sẻ ngắn gọn về kinh nghiệm dẫn chương trình, sở thích hoặc định hướng nghề nghiệp của bạn..."
          onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="pt-5 border-t border-slate-100 flex items-center justify-end">
        <button
          type="submit"
          disabled={isSavingProfile}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
        >
          {isSavingProfile ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang lưu thay đổi...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Lưu thông tin</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
