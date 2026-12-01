import React from 'react';
import {
  FolderTree, Plus, Edit2, BookOpen, Mic, Volume2, Sparkles,
  FileText, Zap, Award, Users, Heart, Radio, Trash2,
  CheckCircle2, XCircle, RefreshCw,
} from 'lucide-react';
import { AdminCategory } from '../types/adminTypes';

interface AdminCategoriesTabProps {
  categories: AdminCategory[];
  onAddCategory: () => void;
  onEditCategory: (category: AdminCategory) => void;
  onToggleStatus?: (categoryId: string) => void;
  onDeleteCategory?: (categoryId: string) => void;
  onRefresh?: () => void;
  isLoading?: boolean;
}

const getCategoryIcon = (iconName: string) => {
  switch (iconName) {
    case 'Volume2':
    case 'Volume': return <Volume2 className="h-5 w-5 text-cyan-400" />;
    case 'Sparkles': return <Sparkles className="h-5 w-5 text-amber-400" />;
    case 'FileText': return <FileText className="h-5 w-5 text-indigo-400" />;
    case 'Zap': return <Zap className="h-5 w-5 text-yellow-400" />;
    case 'Award': return <Award className="h-5 w-5 text-emerald-400" />;
    case 'Users': return <Users className="h-5 w-5 text-blue-400" />;
    case 'Heart': return <Heart className="h-5 w-5 text-rose-400" />;
    case 'Radio': return <Radio className="h-5 w-5 text-pink-400" />;
    case 'Mic':
    default: return <Mic className="h-5 w-5 text-purple-400" />;
  }
};

const actionClass = 'inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 px-2 py-2 text-xs font-semibold transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400 disabled:opacity-50 disabled:cursor-not-allowed';

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({
  categories, onAddCategory, onEditCategory, onToggleStatus,
  onDeleteCategory, onRefresh, isLoading = false,
}) => {
  return (
    <section className="@container min-w-0 w-full space-y-4 sm:space-y-6 animate-in fade-in duration-300" aria-busy={isLoading}>
      <header className="flex min-w-0 flex-col gap-4 @min-[760px]:flex-row @min-[760px]:items-center @min-[760px]:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-start gap-2 text-xl font-bold tracking-tight text-white sm:text-2xl">
            <FolderTree className="mt-0.5 h-6 w-6 shrink-0 text-purple-400" />
            <span className="min-w-0 break-words">Quản Lý Danh Mục Khóa Học</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">Cấu hình phân loại các nhóm chủ đề bài học thực tế kết nối với Backend database.</p>
        </div>
        <div className="flex flex-wrap gap-2 @min-[760px]:shrink-0">
          {onRefresh && (
            <button type="button" onClick={onRefresh} disabled={isLoading} className={`${actionClass} text-slate-300 bg-slate-800`}>
              <RefreshCw className={`h-4 w-4 shrink-0 ${isLoading ? 'animate-spin text-purple-400' : ''}`} />
              <span>Làm mới</span>
            </button>
          )}
          <button type="button" onClick={onAddCategory} className="inline-flex min-h-[44px] flex-[2] items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-purple-600/20 transition hover:bg-purple-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400">
            <Plus className="h-4 w-4 shrink-0" /> Thêm danh mục
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
        <span>{categories.length.toLocaleString('vi-VN')} danh mục</span>
        {isLoading && <span role="status" className="inline-flex items-center gap-2"><RefreshCw className="h-4 w-4 animate-spin" /> Đang tải...</span>}
      </div>

      {categories.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 px-4 py-10 text-center">
          {isLoading ? <p className="text-slate-400">Đang tải danh mục...</p> : <>
            <FolderTree className="mx-auto mb-3 h-12 w-12 text-slate-600" />
            <p className="font-medium text-slate-400">Chưa có danh mục nào trong hệ thống.</p>
            <button type="button" onClick={onAddCategory} className="mt-4 min-h-[44px] rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-500">Thêm danh mục đầu tiên</button>
          </>}
        </div>
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-3 @min-[600px]:grid-cols-2 @min-[960px]:grid-cols-3 sm:gap-4">
          {categories.map(cat => {
            const isActive = cat.status === 'active';
            return (
              <article key={cat.id} className={`group flex min-w-0 flex-col rounded-2xl border bg-slate-900/70 p-4 shadow-lg transition ${isActive ? 'border-slate-800 hover:border-purple-500/40' : 'border-slate-800 hover:border-amber-500/40'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-950">{getCategoryIcon(cat.iconName)}</div>
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${isActive ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400' : 'border-slate-700 bg-slate-800 text-slate-400'}`}>
                    {isActive ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <XCircle className="h-3.5 w-3.5 shrink-0" />}
                    {isActive ? 'Hoạt động' : 'Tạm ngưng'}
                  </span>
                </div>
                <div className="mt-3 flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-white [overflow-wrap:anywhere] group-hover:text-purple-300">{cat.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400 [overflow-wrap:anywhere]">{cat.description || 'Chưa có mô tả'}</p>
                </div>
                <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300"><BookOpen className="h-4 w-4 shrink-0 text-purple-400" />{cat.coursesCount} khóa học</span>
                  <span className="min-w-0 max-w-full rounded-md border border-slate-800 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-400 [overflow-wrap:anywhere]">ID: {cat.id}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                  {onToggleStatus && <button type="button" onClick={() => onToggleStatus(cat.id)} disabled={isLoading} className={`${actionClass} ${isActive ? 'text-amber-400' : 'text-emerald-400'}`} aria-label={`${isActive ? 'Tạm ngưng' : 'Kích hoạt'} ${cat.name}`}>{isActive ? <XCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}{isActive ? 'Khóa' : 'Mở'}</button>}
                  <button type="button" onClick={() => onEditCategory(cat)} disabled={isLoading} className={`${actionClass} text-purple-300`} aria-label={`Chỉnh sửa ${cat.name}`}><Edit2 className="h-4 w-4 shrink-0" /> Sửa</button>
                  {onDeleteCategory && <button type="button" onClick={() => onDeleteCategory(cat.id)} disabled={isLoading} className={`${actionClass} text-rose-400`} aria-label={`Xóa ${cat.name}`}><Trash2 className="h-4 w-4 shrink-0" /> Xóa</button>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
