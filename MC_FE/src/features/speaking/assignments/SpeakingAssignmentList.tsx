import React from 'react';
import { ChevronLeft, ChevronRight, Loader2, Mic2, Plus } from 'lucide-react';
import { SpeakingScriptDto, SpeakingScope, getSpeakingScopeInfo } from '../../courses/types/speakingTypes';

interface SpeakingAssignmentListProps {
  cardClass: string;
  loading: boolean;
  filteredCount: number;
  paginatedScripts: SpeakingScriptDto[];
  selectedScriptId?: number | null;
  page: number;
  totalPages: number;
  onSelectScript: (scriptId: number) => void;
  onPageChange: (page: number) => void;
  onCreateDefault: (scope: SpeakingScope) => void;
}

export const SpeakingAssignmentList: React.FC<SpeakingAssignmentListProps> = ({
  cardClass,
  loading,
  filteredCount,
  paginatedScripts,
  selectedScriptId,
  page,
  totalPages,
  onSelectScript,
  onPageChange,
  onCreateDefault,
}) => {
  if (loading) {
    return (
      <div className={`${cardClass} p-8 text-center text-slate-400 space-y-3`}>
        <Loader2 className="h-7 w-7 animate-spin mx-auto text-blue-500" />
        <p className="text-xs font-medium">Đang tải danh sách bài tập nói...</p>
      </div>
    );
  }

  if (filteredCount === 0) {
    return (
      <div className={`${cardClass} p-8 text-center text-slate-400 space-y-3`}>
        <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
          <Mic2 className="h-6 w-6" />
        </div>
        <p className="text-xs font-bold text-slate-700">Chưa có bài tập nói nào phù hợp</p>
        <p className="text-[11px] text-slate-500">Hãy thử thay đổi bộ lọc hoặc tạo bài tập nói mới.</p>
        <button
          type="button"
          onClick={() => onCreateDefault('FINAL')}
          className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> Tạo bài tập nói ngay
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2.5">
        {paginatedScripts.map((script) => {
          const isSelected = selectedScriptId === script.scriptId;
          const scopeInfo = getSpeakingScopeInfo(script.scope);

          return (
            <div
              key={script.scriptId}
              onClick={() => onSelectScript(script.scriptId)}
              className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                isSelected
                  ? 'border-blue-500 bg-white shadow-md shadow-blue-600/10 ring-2 ring-blue-500/10'
                  : 'border-slate-200/90 bg-white hover:border-blue-300 hover:shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${scopeInfo.badgeClass}`}>
                      {scopeInfo.shortLabel}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">#{script.scriptId}</span>
                  </div>
                  <h3 className="text-xs font-black text-slate-900 leading-snug line-clamp-2">
                    {script.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium truncate mt-1">
                    {script.courseTitle}
                  </p>
                  {(script.moduleTitle || script.lessonTitle) && (
                    <p className="text-[10px] text-slate-400 truncate mt-0.5">
                      {script.moduleTitle ? `Chương: ${script.moduleTitle}` : ''}
                      {script.moduleTitle && script.lessonTitle ? ' • ' : ''}
                      {script.lessonTitle ? `Bài: ${script.lessonTitle}` : ''}
                    </p>
                  )}
                </div>
                <ChevronRight
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    isSelected ? 'text-blue-600 translate-x-0.5' : 'text-slate-300'
                  }`}
                />
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 font-bold">
                    Dễ
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-blue-50 text-blue-700 font-bold">
                    TB
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-purple-50 text-purple-700 font-bold">
                    Pro
                  </span>
                </div>
                <span>{script.updatedAt ? new Date(script.updatedAt).toLocaleDateString('vi-VN') : ''}</span>
              </div>
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 px-1 text-xs text-slate-500">
          <span>
            Trang {page} / {totalPages} ({filteredCount} bài)
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
