import React from 'react';
import {
  AlertTriangle,
  Calendar,
  Eye,
  Filter,
  MessageSquare,
  RefreshCw,
  Trash2,
  User,
} from 'lucide-react';
import { ForumPostModeration } from '../../forum/types/forumTypes';

interface ForumAppealListProps {
  appeals: ForumPostModeration[];
  loading: boolean;
  statusFilter: string;
  page: number;
  totalPages: number;
  totalItems: number;
  onStatusFilterChange: (status: string) => void;
  onPageChange: (page: number) => void;
  onRefresh: () => void;
  onSelectAppeal: (appeal: ForumPostModeration) => void;
}

export const ForumAppealList: React.FC<ForumAppealListProps> = ({
  appeals,
  loading,
  statusFilter,
  page,
  totalPages,
  totalItems,
  onStatusFilterChange,
  onPageChange,
  onRefresh,
  onSelectAppeal,
}) => {
  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-300">Trạng thái giải trình:</span>
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
          >
            <option value="PENDING">Chờ giải trình (Pending)</option>
            <option value="APPROVED">Đã chấp nhận (Approved)</option>
            <option value="REJECTED">Đã từ chối (Rejected)</option>
            <option value="ALL">Tất cả giải trình</option>
          </select>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
          title="Làm mới"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-12 text-center text-slate-400 text-xs">
          Đang tải danh sách giải trình...
        </div>
      ) : appeals.length === 0 ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-12 text-center text-slate-400 text-xs">
          Không có giải trình nào trong mục này.
        </div>
      ) : (
        <div className="space-y-3">
          {appeals.map((a) => {
            const isDeleted = a.actionType === 'DELETED';
            return (
              <div
                key={a.moderationId}
                className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 hover:border-slate-700/80 transition-all space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                      Giải trình #{a.moderationId}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        isDeleted
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}
                    >
                      {isDeleted ? <Trash2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                      {isDeleted ? 'Đã xóa vĩnh viễn' : 'Đã ẩn'}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      a.appealStatus === 'PENDING'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : a.appealStatus === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    {a.appealStatus === 'PENDING'
                      ? 'Chờ xét duyệt'
                      : a.appealStatus === 'APPROVED'
                      ? 'Đã chấp nhận'
                      : 'Đã từ chối'}
                  </span>
                </div>

                {/* Snapshot Post Title & Content */}
                <div className="rounded-xl bg-slate-950/80 p-3.5 border border-slate-800/80 space-y-1.5">
                  <h3 className="text-sm font-bold text-white line-clamp-1 break-words">
                    {a.postTitle}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 break-words">
                    {a.postContentSnapshot}
                  </p>
                  <div className="text-[11px] text-amber-300/90 pt-1">
                    <span className="font-semibold text-slate-400">Lý do phạt ban đầu: </span>
                    {a.reason}
                  </div>
                </div>

                {/* User Appeal Message */}
                <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/20 p-3.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-indigo-300 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5" />
                      Nội dung giải trình của User
                    </span>
                    {a.appealedAt && (
                      <span className="text-slate-400 font-normal flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(a.appealedAt).toLocaleString('vi-VN')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 line-clamp-2 italic">
                    "{a.appealMessage}"
                  </p>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-slate-500" />
                    <span>
                      Tác giả: <strong className="text-slate-200">{a.authorName}</strong>
                      {a.authorEmail && (
                        <span className="text-cyan-400/90 font-mono text-[11px]"> ({a.authorEmail})</span>
                      )}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectAppeal(a)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 border border-indigo-500/30 transition-all"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Xem giải trình</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-400">
            Hiển thị {appeals.length} / {totalItems} giải trình (Trang {page}/{totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(Math.max(1, page - 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 disabled:opacity-40 hover:bg-slate-800 transition-colors"
            >
              Trang trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(Math.min(totalPages, page + 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 disabled:opacity-40 hover:bg-slate-800 transition-colors"
            >
              Trang sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
