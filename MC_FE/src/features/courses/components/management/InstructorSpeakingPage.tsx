import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronRight,
  Clock,
  FileText,
  Mic2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { ToastType } from '../../../../components/common/Toast';
import { courseApi } from '../../api/courseApi';
import { lessonApi } from '../../api/lessonApi';
import { Course } from '../../types/courseTypes';
import { SpeakingScriptUploadModal } from './SpeakingScriptUploadModal';
import { CreateSpeakingAssignmentModal } from './speaking/CreateSpeakingAssignmentModal';
import { SpeakingGradingModal } from './speaking/SpeakingGradingModal';
import { SubmissionsTable } from './speaking/SubmissionsTable';
import { SubmissionStatsCards } from './speaking/SubmissionStatsCards';
import { SpeakingAssignmentItem } from './speaking/types';
import { useSpeakingGrading } from './speaking/useSpeakingGrading';

export type { SpeakingAssignmentItem };

interface InstructorSpeakingPageProps {
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

export const InstructorSpeakingPage: React.FC<InstructorSpeakingPageProps> = ({ onToast }) => {
  const { courseId: courseIdParam } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSubmissionId = Number(searchParams.get('submissionId'));
  const autoOpenedSubmissionRef = useRef<number | null>(null);

  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courseIdParam || 'ALL');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [createCourseId, setCreateCourseId] = useState<number | ''>('');
  const [createTitle, setCreateTitle] = useState<string>('');
  const [createDescription, setCreateDescription] = useState<string>('');
  const [createDuration, setCreateDuration] = useState<number>(15);
  const [isCreatingAssignment, setIsCreatingAssignment] = useState<boolean>(false);
  const createAssignmentLockRef = useRef(false);

  const [speakingAssignments, setSpeakingAssignments] = useState<SpeakingAssignmentItem[]>([]);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState<boolean>(false);
  const [scriptModalAssignment, setScriptModalAssignment] = useState<SpeakingAssignmentItem | null>(null);

  const grading = useSpeakingGrading({ selectedCourseId, onToast });

  const loadAssignments = useCallback(async (courseList: Course[]) => {
    if (!courseList || courseList.length === 0) return;
    setIsLoadingAssignments(true);
    try {
      const items: SpeakingAssignmentItem[] = [];
      for (const course of courseList) {
        try {
          const lessons = await lessonApi.getLessonsByCourseId(course.courseId);
          const assignmentLessons = lessons.filter((l) => l.lessonType === 'ASSIGNMENT');
          for (const al of assignmentLessons) {
            items.push({
              lessonId: al.lessonId,
              courseId: course.courseId,
              courseTitle: course.title,
              title: al.title,
              description: al.description,
              durationMinutes: al.durationMinutes,
              videoUrl: al.videoUrl,
            });
          }
        } catch {
          // Ignore single course error
        }
      }
      setSpeakingAssignments(items);
    } catch (err) {
      console.warn('Failed to load speaking assignments', err);
    } finally {
      setIsLoadingAssignments(false);
    }
  }, []);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const res = await courseApi.getInstructorCourses();
        if (res && Array.isArray(res.data)) {
          setCourses(res.data);
          void loadAssignments(res.data);
        }
      } catch (err) {
        console.warn('Failed to load instructor courses', err);
      }
    };
    void loadCourses();
  }, [loadAssignments]);

  const handleDeleteAssignment = async (lessonId: number) => {
    try {
      await lessonApi.deleteLesson(lessonId);
      onToast?.('Đã xóa bài tập nói', '', 'success');
      setSpeakingAssignments((prev) => prev.filter((a) => a.lessonId !== lessonId));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Không thể xóa bài tập nói.';
      console.error('Failed to delete speaking assignment', err);
      onToast?.('Thất bại', message, 'error');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createAssignmentLockRef.current || isCreatingAssignment) return;
    if (!createCourseId) {
      onToast?.('Vui lòng chọn khóa học', 'Khóa học là bắt buộc.', 'error');
      return;
    }
    if (!createTitle.trim()) {
      onToast?.('Vui lòng nhập tên bài tập nói', '', 'error');
      return;
    }

    createAssignmentLockRef.current = true;
    setIsCreatingAssignment(true);
    try {
      await lessonApi.createLesson(Number(createCourseId), {
        title: createTitle.trim(),
        description: createDescription.trim(),
        durationMinutes: createDuration || 15,
        moduleId: undefined,
        lessonType: 'ASSIGNMENT',
        status: 'ACTIVE',
        isPreview: false,
      });

      onToast?.(
        'Tạo bài tập nói thành công!',
        'Bài tập nói tổng khóa học đã được khởi tạo.',
        'success'
      );
      setIsCreateModalOpen(false);
      setCreateTitle('');
      setCreateDescription('');
      setCreateDuration(15);
      setCreateCourseId('');
      void grading.loadSubmissions(true);
      void loadAssignments(courses);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo bài tập nói.';
      console.error('Failed to create speaking assignment:', err);
      onToast?.('Thất bại', message, 'error');
    } finally {
      createAssignmentLockRef.current = false;
      setIsCreatingAssignment(false);
    }
  };

  const filteredAssignments = useMemo(() => {
    if (selectedCourseId !== 'ALL' && !isNaN(Number(selectedCourseId))) {
      return speakingAssignments.filter((a) => a.courseId === Number(selectedCourseId));
    }
    return speakingAssignments;
  }, [speakingAssignments, selectedCourseId]);

  useEffect(() => {
    if (!Number.isSafeInteger(requestedSubmissionId) || requestedSubmissionId <= 0 || grading.isLoading) {
      return;
    }
    if (autoOpenedSubmissionRef.current === requestedSubmissionId) return;
    const target = grading.submissions.find((sub) => sub.submissionId === requestedSubmissionId);
    if (!target) return;
    autoOpenedSubmissionRef.current = requestedSubmissionId;
    void grading.handleOpenGradingModal(target);
  }, [requestedSubmissionId, grading]);

  return (
    <div className="min-h-screen bg-slate-50 pb-20 text-slate-900">
      {/* Top Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white shadow-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-blue-400 tracking-wider uppercase mb-1">
                <Mic2 className="w-4 h-4 text-blue-400 animate-pulse" />
                <span>Instructor Portal</span>
                <span className="text-slate-500">•</span>
                <span>Chấm bài nói (Speaking)</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
                Quản lý Bài nói Cuối khóa
                <span className="text-xs px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-bold border border-blue-400/30">
                  {grading.stats.pending} Bài chờ chấm
                </span>
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                Nghe file thu âm trực tiếp (.mp3, .wav, .m4a), đánh giá kỹ năng phát âm & lưu lời nhận xét chi tiết cho học viên.
              </p>
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold border border-blue-400/30 flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-blue-600/25"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo Bài tập nói mới</span>
              </button>

              <button
                type="button"
                onClick={() => void grading.loadSubmissions(true)}
                disabled={grading.isRefreshing}
                className="px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-blue-400 ${grading.isRefreshing ? 'animate-spin' : ''}`} />
                <span>Làm mới</span>
              </button>
            </div>
          </div>

          <SubmissionStatsCards stats={grading.stats} />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Created Speaking Assignments List */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Mic2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Bài tập nói Tổng khóa học đã khởi tạo ({filteredAssignments.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Danh sách đề bài thu âm giọng nói tổng khóa mà bạn đã tạo cho các khóa học
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-blue-500/20 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo Bài tập nói mới</span>
            </button>
          </div>

          {isLoadingAssignments ? (
            <div className="py-8 text-center text-xs font-semibold text-blue-600">
              Đang tải danh sách bài tập nói...
            </div>
          ) : filteredAssignments.length === 0 ? (
            <div className="p-8 text-center bg-slate-50/50 rounded-2xl border border-slate-200">
              <Mic2 className="w-8 h-8 text-blue-500 mx-auto mb-2" />
              <h3 className="text-sm font-bold text-slate-800">Chưa có Bài tập nói nào</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Bạn chưa khởi tạo Bài tập nói tổng khóa nào. Bấm nút "Tạo Bài tập nói mới" ở trên để khởi tạo bài tập thu âm cho học viên.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredAssignments.map((assignment) => (
                <div
                  key={assignment.lessonId}
                  className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-3 hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-extrabold text-[11px] flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-blue-600" />
                        {assignment.courseTitle}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {assignment.durationMinutes} phút dự kiến
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{assignment.title}</h4>

                    {assignment.description && (
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                        {assignment.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setScriptModalAssignment(assignment)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-xs transition-all cursor-pointer border border-blue-200 shadow-sm"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Kịch bản 3 Level</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/instructor/courses/${assignment.courseId}/lessons`)}
                        className="text-xs font-semibold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
                      >
                        <span>Quản lý trong Khóa học</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeleteAssignment(assignment.lessonId)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                      title="Xóa bài tập nói này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submissions Table */}
        <SubmissionsTable
          submissions={grading.submissions}
          filteredSubmissions={grading.filteredSubmissions}
          courses={courses}
          selectedCourseId={selectedCourseId}
          onSelectCourseId={setSelectedCourseId}
          statusFilter={grading.statusFilter}
          onStatusFilterChange={grading.setStatusFilter}
          searchQuery={grading.searchQuery}
          onSearchQueryChange={grading.setSearchQuery}
          pendingCount={grading.stats.pending}
          passedCount={grading.stats.passed}
          failedCount={grading.stats.failed}
          isLoading={grading.isLoading}
          error={grading.error}
          onRetry={() => void grading.loadSubmissions()}
          onOpenGradingModal={(sub) => void grading.handleOpenGradingModal(sub)}
        />
      </div>

      {grading.activeSubmission && (
        <SpeakingGradingModal
          submission={grading.activeSubmission}
          scoreInput={grading.scoreInput}
          onScoreInputChange={grading.setScoreInput}
          feedbackInput={grading.feedbackInput}
          onFeedbackInputChange={grading.setFeedbackInput}
          rubricCriteria={grading.activeRubricCriteria}
          criterionScores={grading.criterionScores}
          isLoadingRubric={grading.isLoadingRubric}
          hasZeroCriterion={grading.hasZeroCriterion}
          isSubmittingGrade={grading.isSubmittingGrade}
          aiHistory={grading.aiHistory}
          aiHistoryLoading={grading.aiHistoryLoading}
          aiHistoryError={grading.aiHistoryError}
          selectedAIResult={grading.selectedAIResult}
          onClearSelectedAIResult={() => grading.setSelectedAIResult(null)}
          aiDetailLoadingId={grading.aiDetailLoadingId}
          onViewAIFeedback={(id) => void grading.handleViewAIFeedback(id)}
          onCriterionScoreChange={grading.handleCriterionScoreChange}
          onTotalScoreChange={grading.handleTotalScoreChange}
          onSetScorePreset={grading.setScorePreset}
          onAppendRubricToFeedback={grading.handleAppendRubricToFeedback}
          onSubmitGrade={(e) => void grading.handleSaveGrade(e)}
          onClose={() => grading.setActiveSubmission(null)}
        />
      )}

      {isCreateModalOpen && (
        <CreateSpeakingAssignmentModal
          courses={courses}
          courseId={createCourseId}
          onCourseIdChange={setCreateCourseId}
          title={createTitle}
          onTitleChange={setCreateTitle}
          duration={createDuration}
          onDurationChange={setCreateDuration}
          description={createDescription}
          onDescriptionChange={setCreateDescription}
          isSubmitting={isCreatingAssignment}
          onSubmit={(e) => void handleCreateAssignment(e)}
          onClose={() => setIsCreateModalOpen(false)}
        />
      )}

      {scriptModalAssignment && (
        <SpeakingScriptUploadModal
          isOpen={Boolean(scriptModalAssignment)}
          onClose={() => setScriptModalAssignment(null)}
          lessonId={scriptModalAssignment.lessonId}
          lessonTitle={scriptModalAssignment.title}
          courseTitle={scriptModalAssignment.courseTitle}
          onSuccess={() => {
            onToast?.('Kịch bản đã được lưu!', 'Học viên đã có thể luyện nói theo 3 cấp độ.', 'success');
          }}
          onToast={onToast}
        />
      )}
    </div>
  );
};
