import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';

export type ModerationModalAction = 'HIDE' | 'DELETE' | 'RESTORE' | 'REJECT_APPEAL';

interface ModerationActionModalProps {
  isOpen: boolean;
  action: ModerationModalAction;
  targetTitle?: string;
  targetLabel?: string;
  isLoading?: boolean;
  onConfirm: (reason?: string) => void | Promise<void>;
  onClose: () => void;
}

const REASON_CHIPS = [
  'Nội dung spam / quảng cáo',
  'Ngôn từ không phù hợp',
  'Sai chủ đề diễn đàn',
  'Vi phạm quy tắc cộng đồng',
];

export const ModerationActionModal: React.FC<ModerationActionModalProps> = ({
  isOpen,
  action,
  targetTitle,
  targetLabel = 'bài viết',
  isLoading = false,
  onConfirm,
  onClose,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
    }
  }, [isOpen, action, targetTitle]);

  if (!isOpen) return null;

  const requiresReason = action === 'HIDE' || action === 'DELETE';
  const canConfirm = !isLoading && (!requiresReason || reason.trim().length > 0);

  const handleChipClick = (chip: string) => {
    setReason((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.includes(chip)) return prev;
      return `${trimmed}; ${chip}`;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    onConfirm(requiresReason ? reason.trim() : undefined);
  };

  const config = {
    HIDE: {
      title: `Xác nhận ẩn ${targetLabel}`,
      description: `${targetLabel.charAt(0).toUpperCase() + targetLabel.slice(1)} sẽ bị ẩn khỏi diễn đàn và hệ thống sẽ gửi thông báo kèm lý do tới tác giả.`,
      confirmText: 'Xác nhận ẩn bài',
      icon: <AlertTriangle className="h-5 w-5" />,
      iconBoxClass: 'bg-amber-50 text-amber-600 border border-amber-200',
      buttonClass: 'bg-amber-500 hover:bg-amber-600 shadow-amber-500/20 text-white',
    },
    DELETE: {
      title: `Xác nhận xóa vĩnh viễn ${targetLabel}`,
      description: `${targetLabel.charAt(0).toUpperCase() + targetLabel.slice(1)} sẽ bị xóa vĩnh viễn khỏi diễn đàn. Hệ thống sẽ lưu bản sao nội dung và gửi thông báo tới tác giả.`,
      confirmText: 'Xác nhận xóa vĩnh viễn',
      icon: <Trash2 className="h-5 w-5" />,
      iconBoxClass: 'bg-rose-50 text-rose-600 border border-rose-200',
      buttonClass: 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20 text-white',
    },
    RESTORE: {
      title: `Khôi phục ${targetLabel}`,
      description: `${targetLabel.charAt(0).toUpperCase() + targetLabel.slice(1)} sẽ hiển thị công khai trở lại trên diễn đàn, các báo cáo cũ sẽ được giải quyết và tác giả sẽ nhận được thông báo.`,
      confirmText: 'Xác nhận khôi phục',
      icon: <RotateCcw className="h-5 w-5" />,
      iconBoxClass: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
      buttonClass: 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20 text-white',
    },
    REJECT_APPEAL: {
      title: 'Giữ nguyên trạng thái ẩn',
      description: 'Từ chối yêu cầu xem xét lại của tác giả và giữ nguyên trạng thái ẩn đối với bài viết này.',
      confirmText: 'Giữ nguyên trạng thái ẩn',
      icon: <ShieldAlert className="h-5 w-5" />,
      iconBoxClass: 'bg-slate-100 text-slate-700 border border-slate-200',
      buttonClass: 'bg-slate-800 hover:bg-slate-900 shadow-slate-500/20 text-white',
    },
  }[action];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onClick={isLoading ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 relative text-slate-900"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-start gap-3.5 pr-8">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${config.iconBoxClass}`}>
            {config.icon}
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {config.title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              {config.description}
            </p>
          </div>
        </div>

        {targetTitle && (
          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Đối tượng xử lý
            </div>
            <div className="mt-0.5 text-sm font-semibold text-slate-800 line-clamp-2 break-words">
              {targetTitle}
            </div>
          </div>
        )}

        {requiresReason && (
          <div className="mt-4 space-y-2.5">
            <label className="block text-sm font-semibold text-slate-800">
              Lý do xử lý <span className="text-rose-500">*</span>
            </label>

            <div className="flex flex-wrap gap-1.5">
              {REASON_CHIPS.map((chip) => {
                const isSelected = reason.includes(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleChipClick(chip)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                      isSelected
                        ? 'bg-blue-50 border-blue-300 text-blue-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    + {chip}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isLoading}
              placeholder="Nhập lý do chi tiết gửi tới tác giả bài viết..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {reason.trim().length === 0 && (
              <p className="text-xs text-slate-500">
                Vui lòng chọn gợi ý hoặc nhập lý do để kích hoạt nút xác nhận.
              </p>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={!canConfirm}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-50 ${config.buttonClass}`}
          >
            {isLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              config.confirmText
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
