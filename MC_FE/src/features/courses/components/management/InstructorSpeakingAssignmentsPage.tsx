import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  Mic2,
  Plus,
  FolderOpen,
  FileText,
  Sparkles,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { SpeakingScope } from '../../types/speakingTypes';
import { ToastType } from '../../../../components/common/Toast';
import { useInstructorSpeakingAssignments } from '../../../speaking/assignments/useInstructorSpeakingAssignments';
import { SpeakingAssignmentStats } from '../../../speaking/assignments/SpeakingAssignmentStats';
import { SpeakingAssignmentFilters } from '../../../speaking/assignments/SpeakingAssignmentFilters';
import { SpeakingAssignmentList } from '../../../speaking/assignments/SpeakingAssignmentList';
import { SpeakingAssignmentDetailPanel } from '../../../speaking/assignments/SpeakingAssignmentDetailPanel';
import { DeleteSpeakingAssignmentModal } from '../../../speaking/assignments/DeleteSpeakingAssignmentModal';

interface InstructorSpeakingAssignmentsPageProps {
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

const cardClass = 'rounded-[20px] border border-[#e2eaf5] bg-white shadow-[0_5px_22px_rgba(18,55,112,0.045)]';

export const InstructorSpeakingAssignmentsPage: React.FC<InstructorSpeakingAssignmentsPageProps> = ({
  onToast,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [createMenuOpen, setCreateMenuOpen] = useState(false);

  const {
    courses,
    loading,
    error,
    search,
    courseFilter,
    scopeFilter,
    page,
    totalPages,
    filteredScripts,
    paginatedScripts,
    selectedScript,
    previewLevel,
    stats,
    deleteTarget,
    isDeleting,
    setPage,
    setSelectedScriptId,
    setPreviewLevel,
    setDeleteTarget,
    handleSearchChange,
    handleCourseFilterChange,
    handleScopeFilterChange,
    handleDeleteScript,
    refresh,
  } = useInstructorSpeakingAssignments({ onToast });

  useEffect(() => {
    const locState = location.state as { courseId?: number; scope?: SpeakingScope; autoOpenCreate?: boolean } | null;
    const queryCourse = searchParams.get('courseId');
    const queryScope = searchParams.get('scope') as SpeakingScope | null;

    if (locState?.autoOpenCreate) {
      const query = new URLSearchParams();
      if (locState.scope || queryScope) query.set('scope', locState.scope || queryScope || 'FINAL');
      if (locState.courseId || queryCourse) query.set('courseId', (locState.courseId || queryCourse)!.toString());
      navigate(`/instructor/speaking-assignments/create?${query.toString()}`, { replace: true });
    }
  }, [location.state, searchParams, navigate]);

  const handleOpenCreate = (scope: SpeakingScope) => {
    setCreateMenuOpen(false);
    const query = new URLSearchParams();
    query.set('scope', scope);
    if (courseFilter !== 'ALL') query.set('courseId', courseFilter);
    navigate(`/instructor/speaking-assignments/create?${query.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#f4f8fc] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-600">
              <Mic2 className="h-3.5 w-3.5" />
              <span>INSTRUCTOR STUDIO • QUẢN LÝ BÀI TẬP NÓI</span>
            </div>
            <h1 className="mt-1 text-2xl font-black text-slate-900 tracking-tight">
              Quản lý bài luyện nói (Speaking Assignments)
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Cấu hình đề bài thu âm 3 cấp độ (Dễ, Trung bình, Chuyên nghiệp) theo bài học, theo chương hoặc thi cuối khóa.
            </p>
          </div>

          <div className="relative">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const query = new URLSearchParams();
                  if (courseFilter !== 'ALL') query.set('courseId', courseFilter);
                  if (scopeFilter !== 'ALL') query.set('scope', scopeFilter);
                  const qs = query.toString();
                  navigate(`/instructor/speaking-assignments/create${qs ? `?${qs}` : ''}`);
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-500/25 transition-all hover:brightness-105 active:scale-95 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo bài tập nói mới</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateMenuOpen(!createMenuOpen)}
                className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer shadow-xs"
                title="Tùy chọn nhanh phạm vi"
              >
                <ChevronDown className={`h-4 w-4 transition-transform ${createMenuOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>

            {createMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl z-30 animate-fadeIn">
                <button
                  type="button"
                  onClick={() => handleOpenCreate('LESSON')}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50 text-slate-700 hover:text-sky-900 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold flex items-center gap-1.5 text-sky-800">
                    <FileText className="h-3.5 w-3.5 text-sky-600" /> Bài học hằng ngày
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Gắn trực tiếp vào bài học cụ thể</p>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCreate('CHAPTER')}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-amber-50 text-slate-700 hover:text-amber-900 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold flex items-center gap-1.5 text-amber-800">
                    <FolderOpen className="h-3.5 w-3.5 text-amber-600" /> Theo chương (Chapter)
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Đánh giá kỹ năng sau khi học xong chương</p>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCreate('FINAL')}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-purple-50 text-slate-700 hover:text-purple-900 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-bold flex items-center gap-1.5 text-purple-800">
                    <Sparkles className="h-3.5 w-3.5 text-purple-600" /> Tổng cuối khóa (Final)
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">Bài thi nói tổng kết cấp chứng chỉ</p>
                </button>
              </div>
            )}
          </div>
        </div>

        <SpeakingAssignmentStats stats={stats} cardClass={cardClass} />

        <SpeakingAssignmentFilters
          cardClass={cardClass}
          search={search}
          courseFilter={courseFilter}
          scopeFilter={scopeFilter}
          courses={courses}
          onSearchChange={handleSearchChange}
          onCourseFilterChange={handleCourseFilterChange}
          onScopeFilterChange={handleScopeFilterChange}
          onRefresh={refresh}
        />

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <SpeakingAssignmentList
              cardClass={cardClass}
              loading={loading}
              filteredCount={filteredScripts.length}
              paginatedScripts={paginatedScripts}
              selectedScriptId={selectedScript?.scriptId}
              page={page}
              totalPages={totalPages}
              onSelectScript={setSelectedScriptId}
              onPageChange={setPage}
              onCreateDefault={handleOpenCreate}
            />
          </div>

          <div className="lg:col-span-7">
            <SpeakingAssignmentDetailPanel
              cardClass={cardClass}
              selectedScript={selectedScript}
              previewLevel={previewLevel}
              onPreviewLevelChange={setPreviewLevel}
              onEdit={(script) => navigate(`/instructor/speaking-assignments/edit/${script.scriptId}`)}
              onRequestDelete={setDeleteTarget}
              onNavigateSubmissions={(courseId) => navigate(`/instructor/speaking-submissions?courseId=${courseId}`)}
            />
          </div>
        </div>
      </div>

      <DeleteSpeakingAssignmentModal
        target={deleteTarget}
        isDeleting={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteScript}
      />
    </div>
  );
};
