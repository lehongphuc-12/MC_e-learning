import React from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { SpeakingSubmissionDto } from '../../courses/api/speakingApi';
import { formatRecordingTime } from './useSpeakingMediaRecorder';
import {
  SpeakingSubmitConfirmModal,
  type SpeakingMediaKind,
} from './SpeakingSubmitConfirmModal';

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
  const isResubmitting = Boolean(
    submission &&
      submission.score !== null &&
      submission.score !== undefined &&
      Number(submission.score) < 80
  );

  let mediaKind: SpeakingMediaKind | null = null;
  let fileName: string | null = null;

  if (activeMediaFormat === 'Video' && uploadedVideoFile) {
    mediaKind = 'video';
    fileName = uploadedVideoFile.name;
  } else if (submissionMode === 'MIC') {
    mediaKind = 'mic';
  } else if (uploadedFile) {
    mediaKind = 'file';
    fileName = uploadedFile.name;
  }

  return (
    <>
      <SpeakingSubmitConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={onCloseConfirmModal}
        onConfirm={onConfirmSubmit}
        fileName={fileName}
        isSubmitting={isSubmitting}
        isResubmitting={isResubmitting}
        mediaKind={mediaKind}
        recordingTimeLabel={formatRecordingTime(recordingTime)}
      />

      {cueCardModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
          onClick={onCloseCueCardModal}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 relative animate-in zoom-in-95 duration-200"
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
                <div className="flex w-full min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-sm">
                    <Plus className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 w-full flex-1 pt-0.5 pr-6">
                    <h3 className="text-lg font-black text-slate-900 leading-snug whitespace-normal break-words">
                      Chèn khung sườn mẫu
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 whitespace-normal break-words">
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
                <div className="flex w-full min-w-0 items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shadow-sm">
                    <Trash2 className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 w-full flex-1 pt-0.5 pr-6">
                    <h3 className="text-lg font-black text-slate-900 leading-snug whitespace-normal break-words">
                      Xác nhận xóa dàn ý nháp
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 whitespace-normal break-words">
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
