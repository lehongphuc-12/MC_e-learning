import React from 'react';
import { Mic, UploadCloud, Video, X, Send, Sparkles } from 'lucide-react';
import { SpeakingSubmissionFormat } from '../../../features/courses/types/speakingTypes';

export interface SpeakingSubmissionPanelProps {
  allowedSubmissionFormat: SpeakingSubmissionFormat;
  activeMediaFormat: 'Audio' | 'Video';
  onSwitchMediaFormat: (format: 'Audio' | 'Video') => void;
  submissionMode: 'MIC' | 'UPLOAD';
  setSubmissionMode: (mode: 'MIC' | 'UPLOAD') => void;
  learnerNote: string;
  setLearnerNote: (note: string) => void;
  uploadedVideoFile: File | null;
  uploadedVideoUrl: string | null;
  videoInputRef: React.RefObject<HTMLInputElement | null>;
  onVideoFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetVideoFile: () => void;
  isSubmitting: boolean;
  isPreparingAI: boolean;
  hasReadySubmission: boolean;
  onOpenConfirmSubmit: () => void;
  onGoToAIPractice: () => void;
}

export const SpeakingSubmissionPanel: React.FC<SpeakingSubmissionPanelProps> = ({
  allowedSubmissionFormat,
  activeMediaFormat,
  onSwitchMediaFormat,
  submissionMode,
  setSubmissionMode,
  learnerNote,
  setLearnerNote,
  uploadedVideoFile,
  uploadedVideoUrl,
  videoInputRef,
  onVideoFileSelect,
  onResetVideoFile,
  isSubmitting,
  isPreparingAI,
  hasReadySubmission,
  onOpenConfirmSubmit,
  onGoToAIPractice,
}) => {
  return (
    <div className="space-y-3">
      {/* Toggle Audio vs Video when Both is enabled */}
      {allowedSubmissionFormat === 'Both' && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-3 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-indigo-950">Phương thức nộp bài:</span>
          <div className="flex flex-wrap bg-white p-1 rounded-xl border border-indigo-200 gap-1">
            <button
              type="button"
              onClick={() => onSwitchMediaFormat('Audio')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                activeMediaFormat === 'Audio'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>Nộp bằng Audio (Thu âm / MP3)</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchMediaFormat('Video')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                activeMediaFormat === 'Video'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Nộp bằng Video (Cuộn chữ & Tải MP4)</span>
            </button>
          </div>
        </div>
      )}

      {/* Video Upload & Preview Panel */}
      {activeMediaFormat === 'Video' && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Video className="w-4 h-4 text-indigo-600" />
                <span>Tải lên Video bài nói</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Hỗ trợ định dạng MP4, MOV, WebM (Tối đa 150MB)
              </p>
            </div>

            {uploadedVideoFile && (
              <button
                type="button"
                onClick={onResetVideoFile}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Xóa video</span>
              </button>
            )}
          </div>

          <input
            ref={videoInputRef}
            type="file"
            accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm"
            onChange={onVideoFileSelect}
            className="hidden"
          />

          {!uploadedVideoFile ? (
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="w-full rounded-2xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 hover:bg-indigo-50 hover:border-indigo-400 px-4 py-8 text-center transition-all cursor-pointer"
            >
              <UploadCloud className="w-9 h-9 mx-auto text-indigo-600 mb-2" />
              <p className="text-sm font-bold text-slate-800">Nhấn để chọn file Video bài nói</p>
              <p className="text-xs text-slate-500 mt-1">
                Hỗ trợ định dạng MP4, MOV, WebM (Tối đa 150MB)
              </p>
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-indigo-50/70 border border-indigo-200 px-3.5 py-2.5 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-indigo-950 truncate">{uploadedVideoFile.name}</p>
                  <p className="text-[11px] text-indigo-700">
                    {(uploadedVideoFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  Đổi video khác
                </button>
              </div>

              {uploadedVideoUrl && (
                <video
                  src={uploadedVideoUrl}
                  controls
                  className="w-full max-h-[360px] rounded-xl bg-black border border-slate-200"
                />
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onGoToAIPractice}
                  disabled={isPreparingAI || !hasReadySubmission}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isPreparingAI ? 'Đang tách âm thanh...' : 'Luyện với AI'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenConfirmSubmit}
                  disabled={isSubmitting || !hasReadySubmission}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Đang nộp...' : 'Nộp bài Video'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sub-bar: Input Mode (Mic vs MP3 when Audio) & Note to Instructor */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        {activeMediaFormat === 'Audio' && (
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500 shrink-0">Nguồn thu:</span>
            <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 shrink-0">
              <button
                type="button"
                onClick={() => setSubmissionMode('MIC')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  submissionMode === 'MIC'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Micro trực tiếp
              </button>
              <button
                type="button"
                onClick={() => setSubmissionMode('UPLOAD')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  submissionMode === 'UPLOAD'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tải file MP3 / Audio
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 flex items-center gap-2 min-w-[200px]">
          <span className="font-bold text-slate-500 shrink-0">Ghi chú gửi giảng viên:</span>
          <input
            type="text"
            value={learnerNote}
            onChange={(e) => setLearnerNote(e.target.value)}
            placeholder="Nhập ghi chú cho bài nộp (không bắt buộc)..."
            className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>
    </div>
  );
};
