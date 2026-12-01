import React from 'react';
import { Plus, Send, Trash2, X } from 'lucide-react';
import type { SpeakingSubmissionDto } from '../../courses/api/speakingApi';
import { formatRecordingTime } from './useSpeakingMediaRecorder';

interface SpeakingConfirmModalsProps {
  isConfirmModalOpen: boolean;
  onCloseConfirmModal: () => void;
  onConfirmSubmit: () => void;
  isSubmitting: boolean;
  submission: SpeakingSubmissionDto | null;
  activeMediaFormat: 'Audio' | 'Video';
  submissionMode: 'MIC' | 'UPLOAD';
  uploadedVideoFile: File | null;
  uploadedFile: File | null;
  recordingTime: number;
  cueCardModal: 'INSERT' | 'CLEAR' | null;
  onCloseCueCardModal: () => void;
  onExecuteInsertTemplate: () => void;
  onExecuteClearDraft: () => void;
}

export const SpeakingConfirmModals: React.FC<SpeakingConfirmModalsProps> = ({
  isConfirmModalOpen,
  onCloseConfirmModal,
  onConfirmSubmit,
  isSubmitting,
  submission,
  activeMediaFormat,
  submissionMode,
  uploadedVideoFile,
  uploadedFile,
  recordingTime,
  cueCardModal,
  onCloseCueCardModal,
  onExecuteInsertTemplate,
  onExecuteClearDraft,
}) => {
  return (
    <>
      {isConfirmModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={() => {
            if (!isSubmitting) onCloseConfirmModal();
          }}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={onCloseConfirmModal}
              disabled={isSubmitting}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 shadow-sm">
                <Send className="h-5 w-5" />
              </div>
              <div className="pt-0.5 pr-6">
                <h3 className="text-lg font-black text-slate-900 leading-snug">
                  Xác nhận nộp bài thi nói
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {submission &&
                  submission.score !== null &&
                  submission.score !== undefined &&
                  Number(submission.score) < 80
                    ? 'Bạn đang nộp lại bài thi nói để cải thiện điểm số. Bản ghi âm mới sẽ thay thế bản ghi âm cũ và gửi tới giảng viên chấm lại.'
                    : 'Bạn có chắc chắn muốn nộp bài ghi âm này không? Sau khi nộp sẽ không thể chỉnh sửa trong lúc chờ giảng viên chấm.'}
                </p>
                {activeMediaFormat === 'Video' && uploadedVideoFile ? (
                  <p className="mt-2 text-[11px] font-semibold text-indigo-600 bg-indigo-50/70 px-2.5 py-1 rounded-lg inline-block truncate max-w-full">
                    🎬 Video bài nói: {uploadedVideoFile.name}
                  </p>
                ) : submissionMode === 'MIC' ? (
                  <p className="mt-2 text-[11px] font-semibold text-blue-600 bg-blue-50/70 px-2.5 py-1 rounded-lg inline-block">
                    🎙 Bản thu trực tiếp: {formatRecordingTime(recordingTime)}
                  </p>
                ) : uploadedFile ? (
                  <p className="mt-2 text-[11px] font-semibold text-blue-600 bg-blue-50/70 px-2.5 py-1 rounded-lg inline-block truncate max-w-full">
                    📁 Tệp đính kèm: {uploadedFile.name}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onCloseConfirmModal}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={onConfirmSubmit}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/25 active:scale-95 disabled:opacity-50 transition-all cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                    <span>Đang nộp bài...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>Xác nhận nộp bài</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {cueCardModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={onCloseCueCardModal}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 relative animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={onCloseCueCardModal}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {cueCardModal === 'INSERT' ? (
              <>
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-sm">
                    <Plus className="h-6 w-6" />
                  </div>
                  <div className="pt-0.5 pr-6">
                    <h3 className="text-lg font-black text-slate-900 leading-snug">
                      Chèn khung sườn mẫu
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      Ô nháp của bạn đang có nội dung. Bạn có muốn chèn thêm khung sườn mẫu gồm 3 phần (<b>Mở đầu</b>, <b>Thân bài</b>, <b>Kết thúc</b>) vào cuối dàn ý hiện tại không?
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={onCloseCueCardModal}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                  >
                    Hủy bỏ
                  </button>

                  <button
                    type="button"
                    onClick={onExecuteInsertTemplate}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white text-xs font-black shadow-md shadow-indigo-500/25 active:scale-95 transition-all cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Chèn vào cuối</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-sm">
                    <Trash2 className="h-6 w-6" />
                  </div>
                  <div className="pt-0.5 pr-6">
                    <h3 className="text-lg font-black text-slate-900 leading-snug">
                      Xác nhận xóa dàn ý nháp
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      Bạn có chắc chắn muốn xóa toàn bộ nội dung trong ô Cue Card này không? Nội dung nháp sẽ bị xóa và không thể khôi phục.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={onCloseCueCardModal}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                  >
                    Hủy bỏ
                  </button>

                  <button
                    type="button"
                    onClick={onExecuteClearDraft}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/25 active:scale-95 transition-all cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Xóa toàn bộ</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
