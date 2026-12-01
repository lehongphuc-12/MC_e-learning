import React from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  RotateCcw,
  UploadCloud,
  Sparkles,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
} from 'lucide-react';
import { WaveformVisualizer } from '@/components/ui/waveform-visualizer';
import { BackgroundMusicControl } from '../../../features/courses/components/BackgroundMusicControl';
import { SpeakingSubmissionDto } from '../../../features/courses/api/speakingApi';
import { getSpeakingGradeInfo } from '../../../features/courses/types/speakingTypes';

export interface TeleprompterControlsProps {
  activeMediaFormat: 'Audio' | 'Video';
  submissionMode: 'MIC' | 'UPLOAD';
  isRecording: boolean;
  countdown: number | null;
  audioBlob: Blob | null;
  audioUrl: string | null;
  uploadedFile: File | null;
  uploadedAudioUrl: string | null;
  uploadedVideoFile: File | null;
  videoPracticeStatus: 'idle' | 'running' | 'paused';
  recordingTime: number;
  autoScrollOnRecord: boolean;
  setAutoScrollOnRecord: (value: boolean) => void;
  audioDevices: MediaDeviceInfo[];
  selectedDeviceId: string;
  setSelectedDeviceId: (id: string) => void;
  bgMusic: {
    musics: any[];
    selectedMusicId: number | null;
    setSelectedMusicId: (id: number | null) => void;
    volume: number;
    changeVolume: (v: number) => void;
    isLoading: boolean;
  };
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetUploadedFile: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onResetRecording: () => void;
  onStartVideoPractice: () => void;
  onPauseVideoPractice: () => void;
  onResumeVideoPractice: () => void;
  onResetVideoPractice: () => void;
  isPreparingAI: boolean;
  onGoToAIPractice: () => void;
  submission: SpeakingSubmissionDto | null;
  isSubmitting: boolean;
  onOpenConfirmSubmit: () => void;
  formatTime: (secs: number) => string;
}

export const TeleprompterControls: React.FC<TeleprompterControlsProps> = ({
  activeMediaFormat,
  submissionMode,
  isRecording,
  countdown,
  audioBlob,
  audioUrl,
  uploadedFile,
  uploadedAudioUrl,
  uploadedVideoFile,
  videoPracticeStatus,
  recordingTime,
  autoScrollOnRecord,
  setAutoScrollOnRecord,
  audioDevices,
  selectedDeviceId,
  setSelectedDeviceId,
  bgMusic,
  fileInputRef,
  onFileSelect,
  onResetUploadedFile,
  onStartRecording,
  onStopRecording,
  onResetRecording,
  onStartVideoPractice,
  onPauseVideoPractice,
  onResumeVideoPractice,
  onResetVideoPractice,
  isPreparingAI,
  onGoToAIPractice,
  submission,
  isSubmitting,
  onOpenConfirmSubmit,
  formatTime,
}) => {
  const hasReadySubmission =
    activeMediaFormat === 'Video'
      ? Boolean(uploadedVideoFile)
      : Boolean(audioBlob || uploadedFile);

  const isTimerActive =
    activeMediaFormat === 'Video' ? videoPracticeStatus === 'running' : isRecording;

  return (
    <div className="border-t border-slate-700/80 bg-slate-900/95 px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-start gap-2.5 sm:gap-3 z-10 backdrop-blur-md shrink-0 max-w-full overflow-x-auto scrollbar-none">
      {/* Left Group: Record / Teleprompter Controls + Timer & Waveform */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          {activeMediaFormat === 'Video' ? (
            <>
              {videoPracticeStatus === 'idle' && (
                <button
                  type="button"
                  onClick={onStartVideoPractice}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md shadow-blue-500/25 transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>BẮT ĐẦU</span>
                </button>
              )}

              {videoPracticeStatus === 'running' && (
                <button
                  type="button"
                  onClick={onPauseVideoPractice}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Pause className="w-4 h-4 fill-current shrink-0" />
                  <span>TẠM DỪNG</span>
                </button>
              )}

              {videoPracticeStatus === 'paused' && (
                <button
                  type="button"
                  onClick={onResumeVideoPractice}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>TIẾP TỤC</span>
                </button>
              )}

              {videoPracticeStatus !== 'idle' && (
                <button
                  type="button"
                  onClick={onResetVideoPractice}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>ĐẶT LẠI</span>
                </button>
              )}
            </>
          ) : submissionMode === 'MIC' ? (
            <>
              {!isRecording && !audioBlob && (
                <button
                  type="button"
                  onClick={onStartRecording}
                  disabled={countdown !== null}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-md shadow-rose-500/25 transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Mic className="w-4 h-4 fill-current shrink-0" />
                  <span>{countdown !== null ? `BẮT ĐẦU TRONG ${countdown}S...` : 'BẮT ĐẦU THU ÂM'}</span>
                </button>
              )}

              {isRecording && (
                <button
                  type="button"
                  onClick={onStopRecording}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-950/90 hover:bg-rose-900 text-rose-200 border border-rose-500/60 text-xs font-black shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                >
                  <Square className="w-4 h-4 fill-current text-rose-500 shrink-0" />
                  <span>DỪNG THU ÂM</span>
                </button>
              )}

              {audioBlob && !isRecording && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <audio src={audioUrl || ''} controls preload="metadata" className="h-8 w-28 sm:w-36 md:w-44 shrink-0" />
                  <button
                    type="button"
                    onClick={onResetRecording}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white transition-all cursor-pointer shrink-0 whitespace-nowrap"
                    title="Thu lại từ đầu"
                  >
                    Thu lại
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.wav,.m4a,.ogg,.webm,.aac"
                onChange={onFileSelect}
                className="hidden"
              />
              {uploadedFile ? (
                <div className="flex items-center gap-2">
                  <audio src={uploadedAudioUrl || ''} controls className="h-8 w-28 sm:w-36 md:w-44" />
                  <button
                    type="button"
                    onClick={onResetUploadedFile}
                    className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 cursor-pointer"
                    title="Bỏ chọn file"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all cursor-pointer shrink-0"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-blue-400" />
                  <span>Chọn file MP3/Audio</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Fixed Tabular Timer & Waveform */}
        <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-950/70 px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-700/60 shrink-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isTimerActive
                ? activeMediaFormat === 'Video'
                  ? 'bg-blue-500 shadow-sm shadow-blue-500/80 ring-2 ring-blue-500/30'
                  : 'bg-rose-500 shadow-sm shadow-rose-500/80 ring-2 ring-rose-500/30'
                : 'bg-slate-600'
            }`}
          />
          <span className="tabular-nums font-mono w-12 sm:w-14 text-center text-xs font-black text-slate-200 shrink-0">
            {formatTime(recordingTime)}
          </span>
          <div className="w-16 sm:w-24 md:w-32 h-6 flex items-center justify-center overflow-hidden shrink-0">
            <WaveformVisualizer
              isPlaying={isTimerActive}
              barCount={16}
              barColor={
                isTimerActive
                  ? activeMediaFormat === 'Video'
                    ? 'bg-blue-500'
                    : 'bg-rose-500'
                  : 'bg-slate-600'
              }
              size="sm"
            />
          </div>
        </div>
      </div>

      {/* Right Group: Background Music, Auto Scroll, Mic selector, AI Practice, Submit */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <BackgroundMusicControl
          musics={bgMusic.musics}
          selectedMusicId={bgMusic.selectedMusicId}
          setSelectedMusicId={bgMusic.setSelectedMusicId}
          volume={bgMusic.volume}
          changeVolume={bgMusic.changeVolume}
          isLoading={bgMusic.isLoading}
        />

        <label className="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400 select-none cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={autoScrollOnRecord}
            onChange={(e) => setAutoScrollOnRecord(e.target.checked)}
            className="rounded accent-blue-500"
          />
          <span>{activeMediaFormat === 'Video' ? 'Tự cuộn' : 'Tự cuộn khi thu'}</span>
        </label>

        {activeMediaFormat === 'Audio' && submissionMode === 'MIC' && audioDevices.length > 1 && (
          <select
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="px-2 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-medium text-slate-300 max-w-[100px] sm:max-w-[120px] truncate focus:outline-none shrink-0"
          >
            {audioDevices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Micro ${i + 1}`}
              </option>
            ))}
          </select>
        )}

        {/* Nút Luyện tập với AI */}
        <button
          type="button"
          onClick={onGoToAIPractice}
          disabled={isPreparingAI || !hasReadySubmission}
          title={
            !hasReadySubmission
              ? activeMediaFormat === 'Video'
                ? 'Vui lòng tải lên video để tách âm thanh và luyện tập với AI'
                : 'Vui lòng thu âm hoặc chọn file để luyện tập với AI'
              : 'Luyện tập phát âm với AI'
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white text-xs font-black shadow-md shadow-purple-500/25 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0"
        >
          {isPreparingAI ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
              <span>{activeMediaFormat === 'Video' ? 'Đang tách âm...' : 'Đang nạp AI...'}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Luyện tập với AI</span>
            </>
          )}
        </button>

        {/* Submission button or status pill */}
        {(() => {
          const hasScore = submission?.score !== null && submission?.score !== undefined;
          const numScore = hasScore ? Number(submission!.score) : null;
          const isWaitingForGrading = submission !== null && (!hasScore || submission.status === 'SUBMITTED');
          const hasZeroCriterion =
            submission?.criterionScores && submission.criterionScores.length > 0
              ? submission.criterionScores.some((c) => Number(c.score) <= 0)
              : false;
          const isPassed =
            submission !== null &&
            !isWaitingForGrading &&
            (submission.isPassed !== undefined && submission.isPassed !== null
              ? submission.isPassed
              : numScore !== null &&
                numScore >= 80 &&
                !hasZeroCriterion &&
                submission.status !== 'NEEDS_RESUBMISSION');
          const isFailed = submission !== null && !isWaitingForGrading && !isPassed;

          if (isPassed) {
            return (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-950/70 text-emerald-300 border border-emerald-600/50 text-xs font-bold whitespace-nowrap shrink-0 shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  Đã đạt ({submission!.score}/100 • {getSpeakingGradeInfo(submission!.score).tier})
                </span>
              </div>
            );
          }

          if (isWaitingForGrading) {
            return (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-950/70 text-amber-300 border border-amber-600/50 text-xs font-bold whitespace-nowrap shrink-0 shadow-xs">
                <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Đã nộp bài • Chờ Giảng viên chấm</span>
              </div>
            );
          }

          return (
            <>
              {isFailed && (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/70 text-rose-300 border border-rose-600/50 text-xs font-bold whitespace-nowrap shrink-0 shadow-xs">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>
                    Chưa đạt ({submission!.score}/100 •{' '}
                    {hasZeroCriterion ? 'Điểm liệt 0đ' : getSpeakingGradeInfo(submission!.score).tier}) — Có thể nộp lại
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenConfirmSubmit}
                disabled={isSubmitting || !hasReadySubmission}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/25 transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                    <span>Đang nộp...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 shrink-0" />
                    <span>NỘP BÀI THI NÓI</span>
                  </>
                )}
              </button>
            </>
          );
        })()}
      </div>
    </div>
  );
};
