import React from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { InstructorCourseOption } from './useInstructorSpeakingAssignments';

interface SpeakingAssignmentFiltersProps {
  cardClass: string;
  search: string;
  courseFilter: string;
  scopeFilter: string;
  courses: InstructorCourseOption[];
  onSearchChange: (value: string) => void;
  onCourseFilterChange: (value: string) => void;
  onScopeFilterChange: (value: string) => void;
  onRefresh: () => void;
}

const SCOPE_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'LESSON', label: 'Bài học' },
  { key: 'CHAPTER', label: 'Theo chương' },
  { key: 'FINAL', label: 'Cuối khóa' },
] as const;

export const SpeakingAssignmentFilters: React.FC<SpeakingAssignmentFiltersProps> = ({
  cardClass,
  search,
  courseFilter,
  scopeFilter,
  courses,
  onSearchChange,
  onCourseFilterChange,
  onScopeFilterChange,
  onRefresh,
}) => {
  return (
    <div className={`${cardClass} p-3.5 flex flex-wrap items-center justify-between gap-3`}>
      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[280px]">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo tên bài nói, khóa học..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs font-medium text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <select
          value={courseFilter}
          onChange={(e) => onCourseFilterChange(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="ALL">Tất cả khóa học</option>
          {courses.map((c) => (
            <option key={c.courseId} value={c.courseId}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
        {SCOPE_TABS.map((s) => {
          const active = scopeFilter === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onScopeFilterChange(s.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                active ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onRefresh}
          title="Tải lại danh sách"
          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
