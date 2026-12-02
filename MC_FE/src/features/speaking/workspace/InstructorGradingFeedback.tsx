import React from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Clock,
  FileText,
  Video,
} from 'lucide-react';
import { SpeakingSubmissionDto } from '../../courses/api/speakingApi';
import {
  getSpeakingGradeInfo,
  isVideoMediaUrl,
  SpeakingScriptDto,
} from '../../courses/types/speakingTypes';

interface InstructorGradingFeedbackProps {
  submission: SpeakingSubmissionDto;
  activeScript: SpeakingScriptDto | null;
}

export const InstructorGradingFeedback: React.FC<InstructorGradingFeedbackProps> = ({
  submission,
  activeScript,
}) => {
  const hasScore = submission.score !== null && submission.score !== undefined;
  const hasZeroCriterion =
    submission.criterionScores && submission.criterionScores.length > 0
      ? submission.criterionScores.some((c) => Number(c.score) <= 0)
      : false;
  const isPassedActual =
    submission.isPassed !== undefined && submission.isPassed !== null
      ? submission.isPassed
      : hasScore &&
        Number(submission.score) >= 80 &&
        !hasZeroCriterion &&
        submission.status !== 'NEEDS_RESUBMISSION';
  const gradeInfo = hasScore
    ? getSpeakingGradeInfo(submission.score, isPassedActual, hasZeroCriterion)
    : null;

  return (
    <div className="mx-5 md:mx-8 mt-4 p-5 rounded-3xl bg-white border border-slate-200 shadow-lg space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          {!hasScore ? (
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black flex items-center gap-1.5 shadow-2xs">
              <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
              ĐÃ NỘP - CHỜ GIẢNG VIÊN ĐÁNH GIÁ
            </span>
          ) : isPassedActual ? (
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black flex items-center gap-1.5 shadow-2xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ĐÃ ĐẠT • {gradeInfo?.tier.toUpperCase()} ({submission.score}/100)
            </span>
          ) : (
            <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black flex items-center gap-1.5 shadow-2xs">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              {hasZeroCriterion || Number(submission.score) >= 80
                ? `CHƯA ĐẠT (${submission.score}/100) — CÓ TIÊU CHÍ 0 ĐIỂM (ĐIỂM LIỆT)`
                : `CHƯA ĐẠT (${submission.score}/100) — YÊU CẦU ≥ 80`}
            </span>
          )}
        </div>

        {hasScore && !isPassedActual && (
          <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            {hasZeroCriterion || Number(submission.score) >= 80
              ? '⚠️ Chưa đạt do có tiêu chí bị 0 điểm (Điểm liệt). Bạn có thể thu âm và nộp lại ở khung bên dưới.'
              : '⚠️ Chưa đạt yêu cầu (≥ 80). Bạn có thể thu âm và nộp lại ở khung bên dưới.'}
          </span>
        )}
      </div>

      {hasScore && gradeInfo && (
        <div
          className={`p-5 rounded-2xl border flex flex-wrap items-center justify-between gap-4 transition-all ${
            isPassedActual
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : 'bg-rose-50/70 border-rose-200 text-rose-950'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5 uppercase tracking-wider">
                <Award className="w-4 h-4" />
                Điểm số đạt được:
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                  isPassedActual
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                Xếp loại:{' '}
                {isPassedActual
                  ? gradeInfo.tier
                  : hasZeroCriterion || Number(submission.score) >= 80
                  ? 'Chưa đạt (Điểm liệt tiêu chí)'
                  : gradeInfo.tier}
              </span>
            </div>

            <p
              className={`text-3xl font-black ${
                isPassedActual ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {submission.score}{' '}
              <span className="text-sm font-semibold opacity-70">/ 100</span>
            </p>

            {submission.feedback && (
              <div className="mt-2 bg-white/70 p-3 rounded-xl border border-slate-200/60 max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                  Lời nhận xét từ Giảng viên:
                </p>
                <p className="text-xs font-medium italic text-slate-800">
                  "{submission.feedback}"
                </p>
              </div>
            )}
          </div>

          <div className="text-right text-xs space-y-1">
            {submission.gradedByName && (
              <p className="text-slate-600">
                Giảng viên chấm: <b className="text-slate-900">{submission.gradedByName}</b>
              </p>
            )}
            {submission.gradedAt && (
              <p className="text-[11px] text-slate-400">
                Thời gian:{' '}
                {new Date(submission.gradedAt).toLocaleDateString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            )}
          </div>
        </div>
      )}

      {submission.audioUrl && (
        <div>
          {isVideoMediaUrl(submission.audioUrl, activeScript?.submissionFormat) ? (
            <>
              <p className="text-xs font-bold text-slate-500 mb-1.5 flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-indigo-600" />
                <span>Video bài nói đã nộp:</span>
              </p>
              <video
                src={submission.audioUrl}
                controls
                className="w-full max-h-80 rounded-xl bg-black border border-slate-200"
              />
            </>
          ) : (
            <>
              <p className="text-xs font-bold text-slate-500 mb-1">Bản ghi âm đã nộp:</p>
              <audio src={submission.audioUrl} controls className="w-full h-10" />
            </>
          )}
        </div>
      )}

      {submission.studentNote && (
        <div className="mt-3 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100">
          <p className="text-xs font-bold text-indigo-900 flex items-center gap-1.5 mb-1">
            <FileText className="w-3.5 h-3.5 text-indigo-600" />
            Dàn ý Cue Card bạn đã chuẩn bị khi nói:
          </p>
          <p className="text-xs font-mono text-indigo-950 whitespace-pre-line bg-white/90 p-3 rounded-xl border border-indigo-200/60 leading-relaxed">
            {submission.studentNote}
          </p>
        </div>
      )}
    </div>
  );
};
