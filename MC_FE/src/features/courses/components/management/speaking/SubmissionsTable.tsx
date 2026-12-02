import React from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Mic,
  Play,
  Search,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { SpeakingSubmissionDto } from '../../../api/speakingApi';
import { Course } from '../../../types/courseTypes';
import {
  getSpeakingGradeInfo,
  getSpeakingScopeInfo,
  getSpeakingSubmissionCategory,
  isVideoMediaUrl,
} from '../../../types/speakingTypes';
import { SpeakingStatusFilter } from './types';

interface SubmissionsTableProps {
  submissions: SpeakingSubmissionDto[];
  filteredSubmissions: SpeakingSubmissionDto[];
  courses: Course[];
  selectedCourseId: string;
  onSelectCourseId: (courseId: string) => void;
  statusFilter: SpeakingStatusFilter;
  onStatusFilterChange: (filter: SpeakingStatusFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  pendingCount: number;
  passedCount: number;
  failedCount: number;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenGradingModal: (submission: SpeakingSubmissionDto) => void;
}

export const SubmissionsTable: React.FC<SubmissionsTableProps> = ({
  submissions,
  filteredSubmissions,
  courses,
  selectedCourseId,
  onSelectCourseId,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  pendingCount,
  passedCount,
  failedCount,
  isLoading,
  error,
  onRetry,
  onOpenGradingModal,
}) => {
  return (
    <>
      {/* Filter Controls Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => onStatusFilterChange('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả ({submissions.length})
          </button>

          <button
            type="button"
            onClick={() => onStatusFilterChange('SUBMITTED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'SUBMITTED'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-amber-700 hover:bg-amber-50'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Chờ chấm ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onStatusFilterChange('PASSED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'PASSED'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-emerald-700 hover:bg-emerald-50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Đạt ≥ 80 ({passedCount})</span>
          </button>

          <button
            type="button"
            onClick={() => onStatusFilterChange('FAILED')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              statusFilter === 'FAILED'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-rose-700 hover:bg-rose-50'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Chưa đạt &lt; 80 ({failedCount})</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-64">
            <select
              value={selectedCourseId}
              onChange={(e) => onSelectCourseId(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all cursor-pointer"
            >
              <option value="ALL">Tất cả khóa học</option>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.title}
                </option>
              ))}
            </select>
            <BookOpen className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Tìm tên học viên, bài học..."
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Submissions Table / States */}
      {isLoading ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200 text-center shadow-sm">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm font-semibold text-slate-600">Đang tải danh sách bài thu âm...</p>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h3 className="text-base font-bold text-rose-900">{error}</h3>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 transition-all cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 border border-slate-200 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <Mic className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Không tìm thấy bài nộp nào</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
            Chưa có học viên nào gửi bài thu âm nói phù hợp với bộ lọc hiện tại.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-4 px-6">Học viên</th>
                  <th className="py-4 px-4">Bài học / Khóa học</th>
                  <th className="py-4 px-4 min-w-[215px]">File bài nộp</th>
                  <th className="py-4 px-4">Trạng thái / Điểm</th>
                  <th className="py-4 px-4">Thời gian nộp</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredSubmissions.map((sub) => {
                  const category = getSpeakingSubmissionCategory(sub);
                  const isGraded = category !== 'SUBMITTED';
                  const hasZeroCriterionInSub =
                    sub.criterionScores?.some((c) => Number(c.score) <= 0) ||
                    sub.status === 'NEEDS_RESUBMISSION';
                  const isPassedActual =
                    sub.isPassed !== undefined && sub.isPassed !== null
                      ? sub.isPassed
                      : sub.status === 'GRADED' && (sub.score ?? 0) >= 80 && !hasZeroCriterionInSub;
                  const gradeInfo =
                    isGraded && sub.score !== null && sub.score !== undefined
                      ? getSpeakingGradeInfo(sub.score, isPassedActual, hasZeroCriterionInSub)
                      : null;
                  const isVideo = isVideoMediaUrl(sub.audioUrl);

                  return (
                    <tr key={sub.submissionId} className="hover:bg-slate-50/80 transition-colors">
                      {/* Student Info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center shadow-sm">
                            {sub.learnerName.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{sub.learnerName}</div>
                            <div className="text-slate-500 text-[11px] font-medium">{sub.learnerEmail}</div>
                          </div>
                        </div>
                      </td>

                      {/* Course & Lesson */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-800">
                            {sub.scriptTitle || sub.lessonTitle || 'Bài tập nói'}
                          </span>
                          <span
                            className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${
                              getSpeakingScopeInfo(sub.scope).badgeClass
                            }`}
                          >
                            {getSpeakingScopeInfo(sub.scope).shortLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                          <BookOpen className="w-3 h-3 text-blue-500" />
                          <span>{sub.courseTitle}</span>
                          {sub.moduleTitle && <span>• Chương: {sub.moduleTitle}</span>}
                        </div>
                      </td>

                      {/* File bài nộp (Video / Audio đều mở Modal chấm điểm) */}
                      <td className="py-4 px-4 align-middle">
                        <div className="flex items-center">
                          {isVideo ? (
                            <button
                              type="button"
                              onClick={() => onOpenGradingModal(sub)}
                              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-100 px-3 py-2 text-xs font-bold text-indigo-800 transition-all cursor-pointer shadow-2xs"
                              title="Bấm để xem video bài nói trong khung chấm điểm"
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-white shrink-0 shadow-xs">
                                <Play className="w-3 h-3 fill-current ml-0.5" />
                              </span>
                              <span className="flex items-center gap-1.5 whitespace-nowrap">
                                <Video className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>Video bài nói</span>
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenGradingModal(sub)}
                              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100 px-3 py-2 text-xs font-bold text-blue-800 transition-all cursor-pointer shadow-2xs"
                              title="Bấm để nghe audio bài nói trong khung chấm điểm"
                            >
                              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 text-white shrink-0 shadow-xs">
                                <Play className="w-3 h-3 fill-current ml-0.5" />
                              </span>
                              <span className="flex items-center gap-1.5 whitespace-nowrap">
                                <Volume2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                <span>Audio bài nói</span>
                              </span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Status & Score */}
                      <td className="py-4 px-4">
                        {isGraded && gradeInfo ? (
                          <div className="space-y-1">
                            <span
                              className={`px-2.5 py-1 rounded-full border font-black text-[11px] inline-flex items-center gap-1.5 shadow-2xs ${
                                gradeInfo.isPassed
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : 'bg-rose-50 text-rose-800 border-rose-300'
                              }`}
                            >
                              {gradeInfo.isPassed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                              )}
                              <span>{sub.score} / 100</span>
                            </span>
                            <div
                              className={`text-[10px] font-extrabold flex items-center gap-1 ${
                                gradeInfo.isPassed ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              <span>{gradeInfo.tier}</span>
                              <span>•</span>
                              <span>{gradeInfo.isPassed ? 'Đạt' : 'Chưa đạt (Cần ≥ 80)'}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-bold text-[11px] inline-flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                            Chờ chấm
                          </span>
                        )}
                      </td>

                      {/* Submitted Date */}
                      <td className="py-4 px-4 text-slate-500 font-medium">
                        {new Date(sub.submittedAt).toLocaleDateString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      {/* Action Button */}
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenGradingModal(sub)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm ${
                            isGraded
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/20'
                          }`}
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>{isGraded ? 'Sửa điểm' : 'Chấm điểm'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
};
