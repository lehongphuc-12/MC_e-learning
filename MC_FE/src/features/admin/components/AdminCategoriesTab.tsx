import React from 'react';
import {
  FolderTree,
  Plus,
  Edit2,
  BookOpen,
  Mic,
  Volume2,
  Sparkles,
  FileText,
  Zap,
  Award,
  Users,
  Heart,
  Radio,
  Trash2,
  CheckCircle2,
  XCircle,
  RefreshCw,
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
      return <Mic className="w-5 h-5 text-purple-400" />;
    case 'Volume2':
    case 'Volume':
      return <Volume2 className="w-5 h-5 text-cyan-400" />;
    case 'Sparkles':
      return <Sparkles className="w-5 h-5 text-amber-400" />;
    case 'FileText':
      return <FileText className="w-5 h-5 text-indigo-400" />;
    case 'Zap':
      return <Zap className="w-5 h-5 text-yellow-400" />;
    case 'Award':
      return <Award className="w-5 h-5 text-emerald-400" />;
    case 'Users':
      return <Users className="w-5 h-5 text-blue-400" />;
    case 'Heart':
      return <Heart className="w-5 h-5 text-rose-400" />;
    case 'Radio':
      return <Radio className="w-5 h-5 text-pink-400" />;
    default:
      return <Mic className="w-5 h-5 text-purple-400" />;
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
    <div
      className="
        space-y-6 animate-in fade-in duration-300
        max-md:w-full
        max-md:min-w-0
        max-md:space-y-4
      "
    >
      {/* Header */}
      <div
        className="
          flex flex-col sm:flex-row sm:items-center
          justify-between gap-4
          max-md:flex-col
          max-md:items-stretch
          max-md:gap-3
          max-md:min-w-0
        "
      >
        <div className="max-md:min-w-0">
          <h1
            className="
              text-2xl font-bold text-white tracking-tight
              flex items-center space-x-2
              max-md:text-xl
              max-md:items-start
              max-md:leading-snug
            "
          >
            <FolderTree
              className="
                w-6 h-6 text-purple-400
                max-md:w-5
                max-md:h-5
                max-md:shrink-0
                max-md:mt-0.5
              "
            />

            <span className="max-md:min-w-0 max-md:break-words">
              Quản Lý Danh Mục Khóa Học
            </span>
          </h1>

          <p
            className="
              text-sm text-slate-400
              max-md:mt-2
              max-md:text-xs
              max-md:leading-relaxed
              max-md:break-words
            "
          >
            Cấu hình phân loại các nhóm chủ đề bài học thực tế kết nối với Backend database.
          </p>
        </div>

        {/* Header actions */}
        <div
          className="
            flex items-center space-x-3
            self-start sm:self-auto
            max-md:w-full
            max-md:min-w-0
            max-md:space-x-0
            max-md:gap-2
            max-md:self-stretch
          "
        >
          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="
                flex items-center space-x-1.5
                px-3 py-2
                bg-slate-800 hover:bg-slate-700
                text-slate-300 text-xs font-semibold
                rounded-xl border border-slate-700
                transition cursor-pointer disabled:opacity-50
                max-md:flex-1
                max-md:min-w-0
                max-md:min-h-[44px]
                max-md:justify-center
                max-md:px-2
              "
              title="Làm mới dữ liệu"
            >
              <RefreshCw
                className={`w-4 h-4 max-md:shrink-0 ${
                  isLoading ? 'animate-spin text-purple-400' : ''
                }`}
              />

              <span>Làm mới</span>
            </button>
          )}

          <button
            onClick={onAddCategory}
            className="
              flex items-center space-x-2
              px-4 py-2
              bg-purple-600 hover:bg-purple-500
              text-white text-xs font-semibold
              rounded-xl shadow-lg shadow-purple-600/20
              transition cursor-pointer
              max-md:flex-1
              max-md:min-w-0
              max-md:min-h-[44px]
              max-md:justify-center
              max-md:px-2
              max-md:space-x-1.5
            "
          >
            <Plus className="w-4 h-4 max-md:shrink-0" />

            <span>Thêm Danh Mục</span>
          </button>
        </div>
      </div>

      {/* Empty state */}
      {categories.length === 0 ? (
        <div
          className="
            p-12 text-center
            bg-slate-900/50 border border-slate-800
            rounded-2xl
            max-md:p-6
            max-md:min-w-0
          "
        >
          <FolderTree
            className="
              w-12 h-12 text-slate-600 mx-auto mb-3
              max-md:w-10
              max-md:h-10
            "
          />

          <p
            className="
              text-slate-400 font-medium
              max-md:text-sm
              max-md:break-words
            "
          >
            Chưa có danh mục nào trong hệ thống.
          </p>

          <button
            onClick={onAddCategory}
            className="
              mt-4 px-4 py-2
              bg-purple-600 hover:bg-purple-500
              text-white text-xs font-semibold
              rounded-xl cursor-pointer
              max-md:min-h-[44px]
              max-md:w-full
            "
          >
            Thêm danh mục đầu tiên
          </button>
        </div>
      ) : (
        /* Category grid */
        <div
          className="
            grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5
            max-md:min-w-0
            max-md:gap-3
          "
        >
          {categories.map((cat) => {
            const isActive = cat.status === 'active';

            return (
              <div
                key={cat.id}
                className={`
                  p-5 rounded-2xl bg-slate-900/70 border
                  flex flex-col justify-between
                  transition group shadow-lg
                  max-md:p-3.5
                  max-md:min-w-0
                  ${
                    isActive
                      ? 'border-slate-800 hover:border-purple-500/40'
                      : 'border-slate-800/50 opacity-75 hover:opacity-100 hover:border-amber-500/40'
                  }
                `}
              >
                <div className="space-y-3 max-md:min-w-0">
                  {/* Icon, status and actions */}
                  <div
                    className="
                      flex items-center justify-between
                      max-md:flex-wrap
                      max-md:gap-2
                      max-md:min-w-0
                    "
                  >
                    <div
                      className="
                        flex items-center space-x-3
                        max-md:min-w-0
                        max-md:space-x-2
                      "
                    >
                      <div
                        className="
                          p-3 rounded-xl bg-slate-950
                          border border-slate-800
                          group-hover:scale-105
                          transition-transform
                          max-md:p-2.5
                          max-md:shrink-0
                        "
                      >
                        {getCategoryIcon(cat.iconName)}
                      </div>

                      <span
                        className={`
                          inline-flex items-center space-x-1
                          text-[11px] font-medium
                          px-2.5 py-0.5 rounded-full border
                          max-md:whitespace-nowrap
                          max-md:px-2
                          ${
                            isActive
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }
                        `}
                      >
                        {isActive ? (
                          <>
                            <CheckCircle2
                              className="
                                w-3 h-3 text-emerald-400
                                max-md:shrink-0
                              "
                            />

                            <span>Hoạt động</span>
                          </>
                        ) : (
                          <>
                            <XCircle
                              className="
                                w-3 h-3 text-slate-400
                                max-md:shrink-0
                              "
                            />

                            <span>Tạm ngưng</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Category actions */}
                    <div
                      className="
                        flex items-center space-x-1
                        max-md:ml-auto
                        max-md:shrink-0
                        max-md:space-x-0
                      "
                    >
                      {onToggleStatus && (
                        <button
                          onClick={() => onToggleStatus(cat.id)}
                          className={`
                            p-1.5 rounded-lg text-xs
                            font-medium transition cursor-pointer
                            max-md:min-h-[44px]
                            max-md:min-w-[44px]
                            max-md:inline-flex
                            max-md:items-center
                            max-md:justify-center
                            ${
                              isActive
                                ? 'text-slate-400 hover:text-amber-400 hover:bg-slate-800'
                                : 'text-emerald-400 hover:bg-slate-800'
                            }
                          `}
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
                        onClick={() => onEditCategory(cat)}
                        className="
                          p-1.5 rounded-lg
                          text-slate-400 hover:text-white
                          hover:bg-slate-800
                          transition cursor-pointer
                          max-md:min-h-[44px]
                          max-md:min-w-[44px]
                          max-md:inline-flex
                          max-md:items-center
                          max-md:justify-center
                        "
                        title="Chỉnh sửa danh mục"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      {onDeleteCategory && (
                        <button
                          onClick={() => onDeleteCategory(cat.id)}
                          className="
                            p-1.5 rounded-lg
                            text-slate-400 hover:text-rose-400
                            hover:bg-slate-800
                            transition cursor-pointer
                            max-md:min-h-[44px]
                            max-md:min-w-[44px]
                            max-md:inline-flex
                            max-md:items-center
                            max-md:justify-center
                          "
                          title="Xóa danh mục"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Category information */}
                  <div className="max-md:min-w-0">
                    <h3
                      className="
                        text-lg font-bold text-white
                        group-hover:text-purple-300 transition
                        max-md:text-base
                        max-md:leading-snug
                        max-md:[overflow-wrap:anywhere]
                      "
                    >
                      {cat.name}
                    </h3>

                    <p
                      className="
                        text-xs text-slate-400 mt-1 line-clamp-2
                        max-md:leading-relaxed
                        max-md:[overflow-wrap:anywhere]
                      "
                    >
                      {cat.description || 'Chưa có mô tả'}
                    </p>
                  </div>
                </div>

                {/* Category footer */}
                <div
                  className="
                    mt-6 pt-4 border-t border-slate-800/80
                    flex items-center justify-between
                    text-xs text-slate-400
                    max-md:mt-4
                    max-md:pt-3
                    max-md:flex-wrap
                    max-md:gap-2
                    max-md:min-w-0
                  "
                >
                  <span
                    className="
                      flex items-center space-x-1.5
                      text-slate-300 font-semibold
                      max-md:shrink-0
                    "
                  >
                    <BookOpen
                      className="
                        w-3.5 h-3.5 text-purple-400
                        max-md:shrink-0
                      "
                    />

                    <span>{cat.coursesCount} khóa học</span>
                  </span>

                  <span
                    className="
                      text-[10px] bg-slate-950
                      px-2 py-0.5 rounded-md
                      border border-slate-800
                      font-mono text-slate-400
                      max-md:min-w-0
                      max-md:max-w-full
                      max-md:[overflow-wrap:anywhere]
                    "
                  >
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