import React from 'react';
import {
  Award,
  Check,
  FileText,
  ListChecks,
  Sparkles,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import type { InstructorAIPracticeHistoryItem } from '@/features/voiceAI/api/aiPracticeApi';
import type { AIPracticeResult } from '@/features/voiceAI/types/aiPracticeTypes';
import { SpeakingSubmissionDto } from '../../../api/speakingApi';
import {
  getSpeakingScopeInfo,
  isVideoMediaUrl,
  SpeakingRubricCriterionDto,
} from '../../../types/speakingTypes';
import { SpeakingRubricPanel } from './SpeakingRubricPanel';

interface SpeakingGradingModalProps {
  submission: SpeakingSubmissionDto;
  scoreInput: number | '';
  onScoreInputChange: (val: number | '') => void;
  feedbackInput: string;
  onFeedbackInputChange: (val: string) => void;
  rubricCriteria: SpeakingRubricCriterionDto[];
  criterionScores: Record<string, number>;
  isLoadingRubric: boolean;
  hasZeroCriterion: boolean;
  isSubmittingGrade: boolean;
  aiHistory: InstructorAIPracticeHistoryItem[];
  aiHistoryLoading: boolean;
  aiHistoryError: string | null;
  selectedAIResult: AIPracticeResult | null;
  onClearSelectedAIResult: () => void;
  aiDetailLoadingId: number | null;
  onViewAIFeedback: (practiceSessionId: number) => void;
  onCriterionScoreChange: (code: string, newScore: number) => void;
  onTotalScoreChange: (newTotalScore: number) => void;
  onSetScorePreset: (val: number, defaultRemark: string) => void;
  onAppendRubricToFeedback: () => void;
  onSubmitGrade: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const SpeakingGradingModal: React.FC<SpeakingGradingModalProps> = ({
  submission,
  scoreInput,
  onScoreInputChange,
  feedbackInput,
  onFeedbackInputChange,
  rubricCriteria,
  criterionScores,
  isLoadingRubric,
  hasZeroCriterion,
  isSubmittingGrade,
  aiHistory,
  aiHistoryLoading,
  aiHistoryError,
  selectedAIResult,
  onClearSelectedAIResult,
  aiDetailLoadingId,
  onViewAIFeedback,
  onCriterionScoreChange,
  onTotalScoreChange,
  onSetScorePreset,
  onAppendRubricToFeedback,
  onSubmitGrade,
  onClose,
}) => {
  const isVideo = isVideoMediaUrl(submission.audioUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-5xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-5 sm:p-6 flex items-center justify-between border-b border-blue-900/40">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-blue-600/30 border border-blue-400/40 text-blue-300 flex items-center justify-center font-black shadow-inner">
              <Award className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white leading-tight">Chấm điểm Bài nói Speaking</h3>
                <span
                  className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border shadow-2xs ${
                    getSpeakingScopeInfo(submission.scope).badgeClass
                  }`}
                >
                  {getSpeakingScopeInfo(submission.scope).shortLabel}
                </span>
              </div>
              <p className="text-xs text-blue-200/90 font-medium mt-0.5">
                {submission.scriptTitle || submission.lessonTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/10"
            title="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={onSubmitGrade} className="p-5 sm:p-6 overflow-y-auto flex-1 bg-[#f8fafc]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* CỘT TRÁI: Học viên, Audio/Video, Lịch sử AI, Nhận xét */}
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-2xl p-4 border border-blue-100 shadow-2xs flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
                    {submission.learnerName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{submission.learnerName}</div>
                    <div className="text-xs text-slate-500 font-medium">{submission.learnerEmail}</div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Nộp bài lúc</span>
                  <span className="text-xs font-bold text-slate-700">
                    {new Date(submission.submittedAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    - {new Date(submission.submittedAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
              </div>

              {/* Audio / Video Playback Player */}
              <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white rounded-2xl p-4 shadow-md border border-blue-900/50">
                <div className="text-xs font-bold text-blue-300 flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1.5 font-bold">
                    {isVideo ? (
                      <>
                        <Video className="w-4 h-4 text-blue-400" />
                        Video bài nói của học viên
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-blue-400" />
                        Bản thu âm của học viên
                      </>
                    )}
                  </span>
                  <span className="text-[11px] text-blue-200/80 font-mono bg-blue-500/20 px-2 py-0.5 rounded-full border border-blue-400/30">
                    {isVideo ? '.MP4 / VIDEO' : '.MP3 / .WAV / .M4A'}
                  </span>
                </div>

                {isVideo ? (
                  <video
                    key={submission.audioUrl}
                    controls
                    src={submission.audioUrl}
                    className="w-full max-h-80 rounded-xl bg-black mt-1"
                  />
                ) : (
                  <audio
                    key={submission.audioUrl}
                    controls
                    preload="metadata"
                    src={submission.audioUrl}
                    className="w-full h-10 rounded-lg mt-1"
                  />
                )}

                {submission.note && (
                  <div className="mt-3 p-3 rounded-xl bg-blue-950/70 border border-blue-400/20 text-xs text-slate-200">
                    <span className="font-bold text-blue-300">Ghi chú của học viên: </span>
                    <span className="italic">"{submission.note}"</span>
                  </div>
                )}

                {submission.studentNote && (
                  <div className="mt-3 p-3.5 rounded-xl bg-indigo-950/80 border border-indigo-400/30 text-xs text-slate-100">
                    <div className="font-bold text-indigo-300 flex items-center gap-1.5 mb-1.5">
                      <FileText className="w-4 h-4 text-indigo-400" />
                      <span>Dàn ý chuẩn bị (Cue Card) của học viên:</span>
                    </div>
                    <p className="font-mono text-xs whitespace-pre-line bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/60 leading-relaxed text-indigo-100">
                      {submission.studentNote}
                    </p>
                  </div>
                )}
              </div>

              {/* AI Practice History */}
              <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      Lịch sử feedback AI
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Các lần luyện tập AI của học viên trong bài học này
                    </p>
                  </div>

                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 border border-indigo-200">
                    {aiHistory.length} lần
                  </span>
                </div>

                {aiHistoryLoading ? (
                  <div className="py-4 text-center text-xs text-indigo-600 font-medium">
                    Đang tải lịch sử feedback AI...
                  </div>
                ) : aiHistoryError ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                    {aiHistoryError}
                  </div>
                ) : aiHistory.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center text-xs text-slate-500">
                    Học viên chưa có lịch sử luyện tập AI trong bài học này.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {aiHistory.map((item, index) => (
                      <div
                        key={item.practiceSessionId}
                        className="rounded-xl bg-slate-50/70 hover:bg-indigo-50/40 border border-indigo-100 p-2.5 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-800">
                            Lần luyện #{aiHistory.length - index}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={aiDetailLoadingId === item.practiceSessionId}
                          onClick={() => onViewAIFeedback(item.practiceSessionId)}
                          className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 text-white text-xs font-bold disabled:opacity-50 cursor-pointer transition-colors shadow-2xs"
                        >
                          {aiDetailLoadingId === item.practiceSessionId ? 'Đang tải...' : 'Xem feedback'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedAIResult && (
                  <div className="mt-3 rounded-xl bg-indigo-50/60 border border-indigo-200 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="text-xs font-bold text-slate-900">Chi tiết feedback AI</h5>
                      <button
                        type="button"
                        onClick={onClearSelectedAIResult}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <pre className="text-[11px] text-slate-700 whitespace-pre-wrap break-words max-h-48 overflow-y-auto font-mono bg-white p-2.5 rounded-lg border border-indigo-100">
                      {JSON.stringify(selectedAIResult, null, 2)}
                    </pre>
                  </div>
                )}
              </div>

              {/* Feedback Textarea */}
              <div className="bg-white rounded-2xl p-4 border border-blue-100 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-slate-700 tracking-wider">
                    Lời nhận xét của Giảng viên
                  </label>
                  <button
                    type="button"
                    onClick={onAppendRubricToFeedback}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    title="Chèn bảng điểm Rubric vào ô nhận xét"
                  >
                    <ListChecks className="w-3.5 h-3.5 text-blue-500" />
                    <span>Chèn bảng điểm Rubric</span>
                  </button>
                </div>

                <textarea
                  rows={4}
                  placeholder="Ghi nhận xét chi tiết về phát âm, cột hơi, ngữ điệu, phong thái để giúp học viên tiến bộ..."
                  value={feedbackInput}
                  onChange={(e) => onFeedbackInputChange(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition-all leading-relaxed"
                />
              </div>
            </div>

            {/* CỘT PHẢI: Rubric & Điểm số */}
            <SpeakingRubricPanel
              scoreInput={scoreInput}
              onScoreInputChange={onScoreInputChange}
              rubricCriteria={rubricCriteria}
              criterionScores={criterionScores}
              isLoadingRubric={isLoadingRubric}
              hasZeroCriterion={hasZeroCriterion}
              onCriterionScoreChange={onCriterionScoreChange}
              onTotalScoreChange={onTotalScoreChange}
              onSetScorePreset={onSetScorePreset}
            />
          </div>

          {/* Modal Actions Footer */}
          <div className="mt-6 pt-4 flex items-center justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-all cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmittingGrade}
              className="px-7 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white text-xs font-bold shadow-lg shadow-blue-500/25 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmittingGrade ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang lưu kết quả...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Lưu kết quả & Đánh giá</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
