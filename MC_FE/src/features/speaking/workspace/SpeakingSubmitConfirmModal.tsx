import React from 'react';
import { Send, X } from 'lucide-react';

export type SpeakingMediaKind = 'video' | 'mic' | 'file';

export interface SpeakingSubmitConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  fileName?: string | null;
  isSubmitting: boolean;
  isResubmitting?: boolean;
  mediaKind?: SpeakingMediaKind | null;
  recordingTimeLabel?: string;
}

const DEFAULT_CONFIRM_MESSAGE =
  'Bạn có chắc chắn muốn nộp bài ghi âm này không? Sau khi nộp sẽ không thể chỉnh sửa trong lúc chờ giảng viên chấm.';

const RESUBMIT_CONFIRM_MESSAGE =
  'Bạn đang nộp lại bài thi nói để cải thiện điểm số. Bản ghi âm mới sẽ thay thế bản ghi âm cũ và gửi tới giảng viên chấm lại.';

export const SpeakingSubmitConfirmModal: React.FC<SpeakingSubmitConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  fileName,
  isSubmitting,
  isResubmitting = false,
  mediaKind = null,
  recordingTimeLabel,
}) => {
  if (!isOpen) {
    return null;
  }

  const handleBackdropClick = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const renderMediaBadge = () => {
    if (mediaKind === 'video' && fileName) {
      return (
        <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 overflow-hidden rounded-lg bg-indigo-50/70 px-2.5 py-1 text-[11px] font-semibold text-indigo-600">
          <span className="shrink-0" aria-hidden="true">
            🎬
          </span>
          <span className="min-w-0 truncate" title={fileName}>
            Video bài nói: {fileName}
          </span>
        </div>
      );
    }

    if (mediaKind === 'mic' && recordingTimeLabel) {
      return (
        <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 overflow-hidden rounded-lg bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
          <span className="shrink-0" aria-hidden="true">
            🎙
          </span>
          <span className="min-w-0 truncate">
            Bản thu trực tiếp: {recordingTimeLabel}
          </span>
        </div>
      );
    }

    if (fileName) {
      return (
        <div className="mt-2.5 inline-flex max-w-full items-center gap-1.5 overflow-hidden rounded-lg bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-600">
          <span className="shrink-0" aria-hidden="true">
            📁
          </span>
          <span className="min-w-0 truncate" title={fileName}>
            Tệp đính kèm: {fileName}
          </span>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={handleBackdropClick}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="speaking-submit-confirm-title"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Đóng hộp thoại"
          className="absolute top-4 right-4 cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex w-full min-w-0 items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-600 shadow-sm">
            <Send className="h-5 w-5" />
          </div>

          <div className="min-w-0 w-full flex-1 pt-0.5 pr-6">
            <h3
              id="speaking-submit-confirm-title"
              className="text-lg font-black leading-snug text-slate-900 whitespace-normal break-words"
            >
              Xác nhận nộp bài thi nói
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-600 whitespace-normal break-words">
              {isResubmitting ? RESUBMIT_CONFIRM_MESSAGE : DEFAULT_CONFIRM_MESSAGE}
            </p>

            {renderMediaBadge()}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-all hover:bg-slate-100 active:scale-95 disabled:opacity-50"
          >
            Hủy
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-xs font-black text-white shadow-md shadow-blue-500/25 transition-all hover:from-blue-700 hover:to-indigo-700 active:scale-95 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <div className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Đang nộp bài...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5 shrink-0" />
                <span>Xác nhận nộp bài</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
