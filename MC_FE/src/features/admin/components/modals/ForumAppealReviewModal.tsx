import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { ForumPostModeration } from '../../../forum/types/forumTypes';

interface ForumAppealReviewModalProps {
  isOpen: boolean;
  appeal: ForumPostModeration | null;
  isSubmitting?: boolean;
  onApprove: (moderationId: number) => void | Promise<void>;
  onReject: (moderationId: number, reviewNote?: string) => void | Promise<void>;
  onClose: () => void;
}

export const ForumAppealReviewModal: React.FC<ForumAppealReviewModalProps> = ({
  isOpen,
  appeal,
  isSubmitting = false,
  onApprove,
  onReject,
  onClose,
}) => {
  const [reviewNote, setReviewNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReviewNote('');
    }
  }, [isOpen, appeal?.moderationId]);

  if (!isOpen || !appeal) return null;

  const isDeleted = appeal.actionType === 'DELETED';
  const isPending = appeal.appealStatus === 'PENDING';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
      onClick={isSubmitting ? undefined : onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[90vh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden text-slate-900"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                <MessageSquare className="h-3.5 w-3.5" />
                Giải trình #{appeal.moderationId}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                  isDeleted
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {isDeleted ? <Trash2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                {isDeleted ? 'Đã xóa vĩnh viễn' : 'Đã bị ẩn'}
              </span>
              {appeal.appealStatus && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    appeal.appealStatus === 'PENDING'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : appeal.appealStatus === 'APPROVED'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {appeal.appealStatus === 'PENDING'
                    ? 'Chờ xét duyệt'
                    : appeal.appealStatus === 'APPROVED'
                    ? 'Đã chấp nhận'
                    : 'Đã từ chối'}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-base font-bold text-slate-900">
              Đối chiếu & Xét duyệt giải trình bài viết
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors disabled:opacity-50"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Author bar */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                {appeal.authorName.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  {appeal.authorName}
                  <span className="font-normal text-slate-500">(ID: {appeal.authorId})</span>
                </div>
                {appeal.authorEmail && (
                  <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                    <Mail className="h-3 w-3" />
                    {appeal.authorEmail}
                  </div>
                )}
              </div>
            </div>

            <div className="text-slate-500 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Bài đăng: {new Date(appeal.postCreatedAtSnapshot).toLocaleString('vi-VN')}
            </div>
          </div>

          {/* 1. Original Post Content (Snapshot) */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-blue-600" />
              Nội dung bài viết gốc (Snapshot)
            </div>
            <h4 className="text-base font-bold text-slate-900 break-words">
              {appeal.postTitle}
            </h4>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed break-words">
              {appeal.postContentSnapshot}
            </p>
            {appeal.postImageUrlSnapshot && (
              <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 max-h-64">
                <img
                  src={appeal.postImageUrlSnapshot}
                  alt={appeal.postTitle}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {/* 2. Original Moderation Reason */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-amber-800 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                Lý do vi phạm ban đầu
              </span>
              <span className="text-amber-700 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {new Date(appeal.actionAt).toLocaleString('vi-VN')} • bởi {appeal.adminName}
              </span>
            </div>
            <p className="text-sm font-medium text-slate-900 whitespace-pre-line">
              {appeal.reason}
            </p>
          </div>

          {/* 3. User Appeal */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-indigo-800 flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4" />
                Lời giải trình của tác giả
              </span>
              {appeal.appealedAt && (
                <span className="text-indigo-700 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Gửi lúc: {new Date(appeal.appealedAt).toLocaleString('vi-VN')}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-900 whitespace-pre-line leading-relaxed bg-white rounded-lg border border-indigo-100 p-3">
              "{appeal.appealMessage}"
            </p>
          </div>

          {/* Review Note input if PENDING */}
          {isPending ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Ghi chú phản hồi (tùy chọn khi từ chối giải trình)
              </label>
              <textarea
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                disabled={isSubmitting}
                placeholder="Nhập ghi chú ngắn gửi tới tác giả nếu từ chối..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                {appeal.appealStatus === 'APPROVED' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-600" />
                )}
                <span>
                  {appeal.appealStatus === 'APPROVED'
                    ? 'Đã chấp nhận giải trình & khôi phục bài viết'
                    : 'Đã từ chối giải trình'}
                </span>
              </div>
              {appeal.appealReviewedByAdminName && appeal.appealReviewedAt && (
                <div className="text-slate-500">
                  Xử lý bởi {appeal.appealReviewedByAdminName} lúc{' '}
                  {new Date(appeal.appealReviewedAt).toLocaleString('vi-VN')}
                </div>
              )}
              {appeal.appealReviewNote && (
                <div className="text-slate-800 pt-1">
                  <span className="font-semibold">Ghi chú: </span>
                  {appeal.appealReviewNote}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            Đóng
          </button>

          {isPending && (
            <>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onReject(appeal.moderationId, reviewNote.trim() || undefined)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition-colors disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" />
                Từ chối giải trình
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onApprove(appeal.moderationId)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                {isSubmitting ? 'Đang xử lý...' : 'Chấp nhận & Khôi phục bài viết'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
