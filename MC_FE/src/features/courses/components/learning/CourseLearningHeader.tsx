import React from 'react';
import { ArrowLeft, Menu, MessageSquare, Sparkles, Star, X } from 'lucide-react';
import { CourseProgressHeader } from '../../../speaking/progress/CourseProgressHeader';
import type { RemedialAssignmentDto } from '../../api/remedialAssignmentApi';

export interface CourseLearningHeaderProps {
  courseTitle?: string;
  modulesCount: number;
  totalLessonCount: number;
  totalDuration: number;
  currentLessonNumber: number;
  completionPercentage: number;
  isStaffView: boolean;
  onBack: () => void;
  onNavigateSummary: () => void;
  showSummaryButton: boolean;
  showReviewButton: boolean;
  hasReviewed: boolean;
  onOpenReview: () => void;
  isAiChatOpen: boolean;
  onToggleAiChat: () => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  learnerRemedialAssignments: RemedialAssignmentDto[];
  remedialAssignmentsError: string | null;
  isRemedialPanelOpen: boolean;
  onToggleRemedialPanel: () => void;
  onRetryRemedialAssignments: () => void;
  onSelectRemedialTask: (task: RemedialAssignmentDto) => void;
}

export const CourseLearningHeader: React.FC<CourseLearningHeaderProps> = ({
  courseTitle,
  modulesCount,
  totalLessonCount,
  totalDuration,
  currentLessonNumber,
  completionPercentage,
  isStaffView,
  onBack,
  onNavigateSummary,
  showSummaryButton,
  showReviewButton,
  hasReviewed,
  onOpenReview,
  isAiChatOpen,
  onToggleAiChat,
  isSidebarOpen,
  onToggleSidebar,
  learnerRemedialAssignments,
  remedialAssignmentsError,
  isRemedialPanelOpen,
  onToggleRemedialPanel,
  onRetryRemedialAssignments,
  onSelectRemedialTask,
}) => {
  const backLabel = isStaffView ? 'Thoát / Về quản lý bài học' : 'Thoát / Về khóa học của tôi';
  const backTitle = isStaffView ? 'Quay lại quản lý bài học' : 'Quay lại Khóa học của tôi';

  return (
    <header className="mseek-topbar flex w-full max-w-full shrink-0 flex-col gap-3 border-b border-blue-100 bg-white/95 px-3 py-3 shadow-sm z-30 sm:px-4 md:px-6 xl:min-h-16 xl:flex-row xl:items-center xl:justify-between xl:gap-4 xl:py-2">
      {/* ── Hàng 1 (mobile/tablet) | Bên trái (xl+): Điều hướng & Thông tin khóa học ── */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onBack}
          title={backTitle}
          className="flex shrink-0 whitespace-nowrap items-center gap-1.5 sm:gap-2 rounded-xl bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-violet-600 border border-slate-200 px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-all cursor-pointer shadow-2xs"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-slate-500" />
          <span className="sm:hidden">Thoát</span>
          <span className="hidden sm:inline">{backLabel}</span>
        </button>

        <div className="h-5 w-[1px] shrink-0 bg-slate-200" />

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-black text-slate-900 tracking-tight">
            {courseTitle ?? 'Chi tiết khóa học'}
          </h1>

          <p className="truncate text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
            <span>{modulesCount} Chương</span>
            <span>•</span>
            <span>{totalLessonCount} bài học</span>
            <span>•</span>
            <span>{totalDuration} phút</span>
          </p>
        </div>
      </div>

      {/* ── Hàng 2 (mobile/tablet) | Bên phải (xl+): Tiến độ & Cụm nút chức năng ── */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5 xl:border-t-0 xl:pt-0 xl:justify-end xl:shrink-0">
        {/* Cụm tiến độ (80% và Bài X/Y) */}
        <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          <CourseProgressHeader completionPercentage={completionPercentage} />

          <div className="flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-violet-50 border border-violet-200 px-3 py-1 text-xs text-violet-700 font-bold">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-600" />
            <span>
              Bài {currentLessonNumber} / {totalLessonCount}
            </span>
          </div>
        </div>

        {/* Cụm nút chức năng (tự rớt dòng khi thiếu chỗ, không bao giờ bẻ chữ dọc) */}
        <div className="flex flex-wrap items-center gap-2">
          {(learnerRemedialAssignments.length > 0 || remedialAssignmentsError) && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={onToggleRemedialPanel}
                className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold hover:bg-amber-100 cursor-pointer ${
                  remedialAssignmentsError
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>{remedialAssignmentsError ? 'Lỗi tải bài bổ trợ' : 'Bài bổ trợ'}</span>
                {learnerRemedialAssignments.length > 0 && (
                  <span className="rounded-full bg-amber-200 px-1.5 py-0.5 text-[10px]">
                    {learnerRemedialAssignments.filter((x) => x.status !== 'COMPLETED').length}
                  </span>
                )}
              </button>

              {isRemedialPanelOpen && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-[calc(100%+10px)] z-[60] w-[min(90vw,380px)] overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-xl">
                  <div className="border-b border-amber-100 bg-amber-50 px-4 py-3">
                    <p className="text-sm font-extrabold text-amber-950">Lộ trình bổ trợ riêng</p>
                    <p className="mt-0.5 text-[11px] text-amber-800">
                      Không ảnh hưởng điều kiện hoàn thành hoặc chứng chỉ.
                    </p>
                  </div>
                  <div className="max-h-[55vh] space-y-2 overflow-y-auto p-3">
                    {remedialAssignmentsError && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                        <p>Không tải được danh sách bài bổ trợ: {remedialAssignmentsError}</p>
                        <button
                          type="button"
                          onClick={onRetryRemedialAssignments}
                          className="mt-2 font-bold underline"
                        >
                          Thử tải lại
                        </button>
                      </div>
                    )}
                    {learnerRemedialAssignments.map((task) => (
                      <button
                        key={`${task.remedialAssignmentId}-${task.studentId}`}
                        type="button"
                        onClick={() => onSelectRemedialTask(task)}
                        className="block w-full rounded-xl border border-slate-200 p-3 text-left hover:border-amber-300 hover:bg-amber-50/60"
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0">
                            <b className="block truncate text-xs text-slate-900">{task.title}</b>
                            <span className="mt-1 block truncate text-[11px] text-slate-600">
                              {task.contentTitle}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${
                              task.status === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {task.hasActiveRetakeGrant
                              ? `${task.retakeAttemptsRemaining} lượt làm lại`
                              : task.status === 'COMPLETED'
                              ? 'Hoàn thành'
                              : task.hasUnlimitedAttempts
                              ? `${task.attemptsUsed} lượt · Không giới hạn`
                              : `${task.attemptsUsed}/${task.maxAttempts} lượt`}
                          </span>
                        </span>
                        <span className="mt-2 block text-[10px] text-slate-500">
                          {task.reason}
                          {task.retakeExpiresAt && task.hasActiveRetakeGrant
                            ? ` · Làm lại quiz trước ${new Date(task.retakeExpiresAt).toLocaleString('vi-VN')}`
                            : ''}
                        </span>
                        {!task.hasUnlimitedAttempts &&
                          task.attemptsUsed >= task.maxAttempts &&
                          task.status !== 'COMPLETED' && (
                            <span className="mt-2 block text-[10px] font-semibold text-rose-700">
                              Bạn đã hết lượt bài bổ trợ. Hãy liên hệ giảng viên qua khung chat để yêu cầu thêm lượt.
                            </span>
                          )}
                        {task.retakeExpiresAt && !task.hasActiveRetakeGrant && task.status === 'COMPLETED' && (
                          <span className="mt-2 block text-[10px] font-semibold text-rose-700">
                            Lượt làm lại đã hết hạn. Hãy liên hệ giảng viên để được giao bài bổ trợ mới.
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {showSummaryButton && (
            <button
              type="button"
              onClick={onNavigateSummary}
              className="flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:from-blue-500 hover:to-indigo-500 transition-all cursor-pointer shadow-md shadow-blue-500/20"
              title="Xem Báo cáo Tổng kết Hành trình Khóa học"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Tổng kết hành trình</span>
            </button>
          )}

          {showReviewButton && (
            <button
              type="button"
              onClick={onOpenReview}
              className="flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 cursor-pointer"
            >
              <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
              <span>{hasReviewed ? 'Sửa đánh giá' : 'Đánh giá khóa học'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAiChat}
            className={`flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer border shadow-xs ${
              isAiChatOpen
                ? 'bg-violet-700 text-white border-violet-700 shadow-violet-500/20'
                : 'bg-white text-violet-700 hover:bg-violet-50 border-violet-200'
            }`}
            title="Hỏi đáp nội dung bài giảng"
          >
            <MessageSquare
              className={`h-4 w-4 shrink-0 ${isAiChatOpen ? 'text-white' : 'text-violet-600'}`}
            />
            <span>Hỏi đáp bài học</span>
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            className="flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl bg-violet-600 text-white hover:bg-violet-700 px-3 py-1.5 text-xs font-bold transition-all cursor-pointer shadow-sm shadow-violet-500/20"
          >
            {isSidebarOpen ? <X className="h-4 w-4 shrink-0" /> : <Menu className="h-4 w-4 shrink-0" />}
            <span>{isSidebarOpen ? 'Ẩn danh sách' : 'Danh sách bài học'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
