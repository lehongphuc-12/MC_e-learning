import React from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Edit2,
  FileText,
  FolderTree,
  Heart,
  Mic,
  Plus,
  Radio,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  XCircle,
  Zap,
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
    case 'Mic':
      return <Mic className="w-5 h-5 text-purple-500" />;
    case 'Volume2':
    case 'Volume':
      return <Volume2 className="w-5 h-5 text-cyan-500" />;
    case 'Sparkles':
      return <Sparkles className="w-5 h-5 text-amber-500" />;
    case 'FileText':
      return <FileText className="w-5 h-5 text-indigo-500" />;
    case 'Zap':
      return <Zap className="w-5 h-5 text-yellow-500" />;
    case 'Award':
      return <Award className="w-5 h-5 text-emerald-500" />;
    case 'Users':
      return <Users className="w-5 h-5 text-blue-500" />;
    case 'Heart':
      return <Heart className="w-5 h-5 text-rose-500" />;
    case 'Radio':
      return <Radio className="w-5 h-5 text-pink-500" />;
    default:
      return <Mic className="w-5 h-5 text-purple-500" />;
  }
};

export const AdminCategoriesTab: React.FC<AdminCategoriesTabProps> = ({
  categories,
  onAddCategory,
  onEditCategory,
  onToggleStatus,
  onDeleteCategory,
  onRefresh,
  isLoading,
}) => {
  return (
    <div className="space-y-6 max-md:w-full max-md:min-w-0 max-md:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-md:flex-col max-md:items-stretch max-md:gap-3 max-md:min-w-0">
        <div className="max-md:min-w-0">
          <h1 className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight flex items-center gap-2.5 max-md:text-xl max-md:items-start max-md:leading-snug">
            <FolderTree className="w-6 h-6 text-purple-500 max-md:w-5 max-md:h-5 max-md:shrink-0 max-md:mt-0.5" />
            <span className="max-md:min-w-0 max-md:break-words">
              Quản lý danh mục khóa học
            </span>
          </h1>

          <p className="text-sm text-[var(--admin-text-secondary)] mt-1 max-md:mt-2 max-md:text-xs max-md:leading-relaxed max-md:break-words">
            Cấu hình phân loại các nhóm chủ đề bài học trong hệ thống.
          </p>
        </div>

        {/* Header actions */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto max-md:w-full max-md:min-w-0 max-md:gap-2 max-md:self-stretch">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Làm mới danh sách danh mục"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] text-xs font-semibold rounded-xl border border-[var(--admin-border)] transition-colors cursor-pointer disabled:opacity-50 max-md:flex-1 max-md:min-w-0 max-md:min-h-[44px] max-md:justify-center max-md:px-2"
              title="Làm mới dữ liệu"
            >
              <RefreshCw
                className={`w-4 h-4 max-md:shrink-0 ${
                  isLoading ? 'animate-spin text-purple-500' : ''
                }`}
              />
              <span>Làm mới</span>
            </button>
          )}

          <button
            type="button"
            onClick={onAddCategory}
            className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer max-md:flex-1 max-md:min-w-0 max-md:min-h-[44px] max-md:justify-center max-md:px-2 max-md:gap-1.5"
          >
            <Plus className="w-4 h-4 max-md:shrink-0" />
            <span>Thêm danh mục</span>
          </button>
        </div>
      </div>

      {/* Empty state */}
      {categories.length === 0 ? (
        <div className="p-12 text-center bg-[var(--admin-bg-surface)] border border-dashed border-[var(--admin-border-strong)] rounded-2xl max-md:p-6 max-md:min-w-0">
          <FolderTree className="w-12 h-12 text-[var(--admin-text-muted)] mx-auto mb-3 max-md:w-10 max-md:h-10" />
          <p className="text-[var(--admin-text-secondary)] font-medium max-md:text-sm max-md:break-words">
            Chưa có danh mục nào trong hệ thống.
          </p>
          <button
            type="button"
            onClick={onAddCategory}
            className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors max-md:min-h-[44px] max-md:w-full"
          >
            Thêm danh mục đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-md:min-w-0 max-md:gap-3">
          {categories.map((cat) => {
            const isActive = cat.status === 'active';

            return (
              <div
                key={cat.id}
                className={`p-5 rounded-2xl bg-[var(--admin-bg-surface)] border flex flex-col justify-between transition-colors max-md:p-3.5 max-md:min-w-0 ${
                  isActive
                    ? 'border-[var(--admin-border)] hover:border-purple-500/40'
                    : 'border-[var(--admin-border)] opacity-75 hover:opacity-100'
                }`}
              >
                <div className="space-y-3 max-md:min-w-0">
                  <div className="flex items-center justify-between max-md:flex-wrap max-md:gap-2 max-md:min-w-0">
                    <div className="flex items-center gap-2.5 max-md:min-w-0">
                      <div className="p-2.5 rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] max-md:shrink-0">
                        {getCategoryIcon(cat.iconName)}
                      </div>

                      <span
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--admin-accent-emerald-bg)',
                                color: 'var(--admin-accent-emerald)',
                              }
                            : undefined
                        }
                        className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full border max-md:whitespace-nowrap max-md:px-2 ${
                          isActive
                            ? 'border-emerald-500/20'
                            : 'bg-[var(--admin-bg-control)] text-[var(--admin-text-secondary)] border-[var(--admin-border)]'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Hoạt động</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 shrink-0" />
                            <span>Tạm ngưng</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 max-md:ml-auto max-md:shrink-0">
                      {onToggleStatus && (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(cat.id)}
                          aria-label={
                            isActive
                              ? `Tạm ngưng danh mục ${cat.name}`
                              : `Kích hoạt danh mục ${cat.name}`
                          }
                          className={`p-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer max-md:min-h-[44px] max-md:min-w-[44px] max-md:inline-flex max-md:items-center max-md:justify-center ${
                            isActive
                              ? 'text-[var(--admin-text-secondary)] hover:text-amber-500 hover:bg-[var(--admin-bg-hover)]'
                              : 'text-emerald-500 hover:bg-[var(--admin-bg-hover)]'
                          }`}
                          title={
                            isActive
                              ? 'Tạm ngưng danh mục'
                              : 'Kích hoạt danh mục'
                          }
                        >
                          {isActive ? 'Khóa' : 'Mở'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        aria-label={`Chỉnh sửa danh mục ${cat.name}`}
                        className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer max-md:min-h-[44px] max-md:min-w-[44px] max-md:inline-flex max-md:items-center max-md:justify-center"
                        title="Chỉnh sửa danh mục"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      {onDeleteCategory && (
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`Xóa danh mục ${cat.name}`}
                          className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-rose-500 hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer max-md:min-h-[44px] max-md:min-w-[44px] max-md:inline-flex max-md:items-center max-md:justify-center"
                          title="Xóa danh mục"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-md:min-w-0">
                    <h3 className="text-lg font-bold text-[var(--admin-text-primary)] max-md:text-base max-md:leading-snug max-md:[overflow-wrap:anywhere]">
                      {cat.name}
                    </h3>

                    <p className="text-xs text-[var(--admin-text-secondary)] mt-1 line-clamp-2 max-md:leading-relaxed max-md:[overflow-wrap:anywhere]">
                      {cat.description || 'Chưa có mô tả'}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[var(--admin-border)] flex items-center justify-between text-xs text-[var(--admin-text-secondary)] max-md:mt-4 max-md:pt-3 max-md:flex-wrap max-md:gap-2 max-md:min-w-0">
                  <span className="flex items-center gap-1.5 text-[var(--admin-text-primary)] font-semibold tabular-nums max-md:shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-purple-500 max-md:shrink-0" />
                    <span>{cat.coursesCount} khóa học</span>
                  </span>

                  <span className="text-[11px] bg-[var(--admin-bg-canvas)] px-2 py-0.5 rounded-md border border-[var(--admin-border)] font-mono text-[var(--admin-text-muted)] tabular-nums max-md:min-w-0 max-md:max-w-full max-md:[overflow-wrap:anywhere]">
                    ID: {cat.id}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
