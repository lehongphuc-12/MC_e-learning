import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { User } from '../../../types';
import { ToastType } from '../../../components/common/Toast';
import { forumApi } from '../services/forumApi';
import { ForumPostModeration } from '../types/forumTypes';

interface ForumViolationDetailPageProps {
  user: User | null;
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

export const ForumViolationDetailPage: React.FC<ForumViolationDetailPageProps> = ({
  user,
  onToast,
}) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<ForumPostModeration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAppealForm, setShowAppealForm] = useState(false);
  const [appealMessage, setAppealMessage] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);

  useEffect(() => {
    const moderationId = Number(id);
    if (!moderationId || Number.isNaN(moderationId)) {
      setError('Mã thông báo xử lý vi phạm không hợp lệ.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    forumApi.getModerationDetail(moderationId).then((res) => {
      if (!active) return;
      if (res.success && res.data) {
        setDetail(res.data);
      } else {
        setError(res.message || 'Không thể tải thông tin xử lý vi phạm.');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const trimmed = appealMessage.trim();
    if (trimmed.length < 5) {
      onToast?.('Chưa đủ thông tin', 'Vui lòng nhập nội dung giải trình tối thiểu 5 ký tự.', 'info');
      return;
    }

    setSubmittingAppeal(true);
    try {
      const res = await forumApi.submitModerationAppeal(detail.moderationId, trimmed);
      if (res.success && res.data) {
        setDetail(res.data);
        setShowAppealForm(false);
        setAppealMessage('');
        onToast?.('Đã gửi giải trình', 'Yêu cầu xem xét lại của bạn đã được gửi tới quản trị viên.', 'success');
      } else {
        onToast?.('Không thể gửi giải trình', res.message || 'Vui lòng thử lại sau.', 'error');
      }
    } finally {
      setSubmittingAppeal(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center shadow-sm">
          <ShieldAlert className="h-10 w-10 text-amber-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Vui lòng đăng nhập</h2>
          <p className="text-sm text-slate-600 mt-1">
            Bạn cần đăng nhập để xem chi tiết thông báo kiểm duyệt bài viết.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Đăng nhập ngay
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500 shadow-sm">
          Đang tải chi tiết thông báo vi phạm...
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center shadow-sm">
          <AlertTriangle className="h-10 w-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900">Không tìm thấy thông tin</h2>
          <p className="text-sm text-slate-600 mt-1">
            {error || 'Thông báo kiểm duyệt không tồn tại hoặc bạn không có quyền truy cập.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/forum')}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại Diễn đàn
          </button>
        </div>
      </div>
    );
  }

  const isDeleted = detail.actionType === 'DELETED' || detail.currentPostStatus === 'DELETED';
  const isRestored = detail.currentPostStatus === 'PUBLISHED';
  const canAppeal = !isRestored && !detail.appealStatus;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate('/forum')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại Diễn đàn
      </button>

      {/* Main Card */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        {/* Header Status Banner */}
        <div
          className={`px-6 py-5 border-b flex flex-wrap items-start justify-between gap-4 ${
            isRestored
              ? 'bg-emerald-50/70 border-emerald-100'
              : isDeleted
              ? 'bg-rose-50/70 border-rose-100'
              : 'bg-amber-50/70 border-amber-100'
          }`}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
                isRestored
                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                  : isDeleted
                  ? 'bg-rose-100 text-rose-700 border-rose-200'
                  : 'bg-amber-100 text-amber-700 border-amber-200'
              }`}
            >
              {isRestored ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : isDeleted ? (
                <Trash2 className="h-5 w-5" />
              ) : (
                <AlertTriangle className="h-5 w-5" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    isRestored
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : isDeleted
                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                      : 'bg-amber-100 text-amber-800 border-amber-200'
                  }`}
                >
                  {isRestored
                    ? 'Đã được khôi phục'
                    : isDeleted
                    ? 'Đã xóa vĩnh viễn'
                    : 'Đã bị ẩn'}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Xử lý lúc: {new Date(detail.actionAt).toLocaleString('vi-VN')}
                </span>
              </div>

              <h1 className="mt-2 text-lg font-bold text-slate-900">
                {isRestored
                  ? 'Bài viết của bạn đã được khôi phục hiển thị'
                  : isDeleted
                  ? 'Bài viết của bạn đã bị xóa vĩnh viễn'
                  : 'Bài viết của bạn đã bị tạm ẩn bởi quản trị viên'}
              </h1>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Reason Box */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Lý do xử lý từ quản trị viên ({detail.adminName})
            </div>
            <p className="text-sm font-medium text-slate-900 leading-relaxed whitespace-pre-line">
              {detail.reason}
            </p>
          </div>

          {/* Original Post Snapshot */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileText className="h-4 w-4 text-blue-600" />
                Nội dung bài viết gốc
              </h2>
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Đăng ngày: {new Date(detail.postCreatedAtSnapshot).toLocaleString('vi-VN')}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-base font-bold text-slate-900 break-words">
                {detail.postTitle}
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed break-words">
                {detail.postContentSnapshot}
              </p>
              {detail.postImageUrlSnapshot && (
                <div className="rounded-xl overflow-hidden border border-slate-200 max-h-80">
                  <img
                    src={detail.postImageUrlSnapshot}
                    alt={detail.postTitle}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Appeal Section */}
          {isRestored && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-emerald-900 font-medium">
                Bài viết này đã được khôi phục và đang hiển thị công khai trên diễn đàn.
              </div>
              <button
                type="button"
                onClick={() => navigate(`/forum/posts/${detail.postId}`)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
              >
                Xem bài viết
              </button>
            </div>
          )}

          {detail.appealStatus && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-900">
                  Giải trình của bạn
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                    detail.appealStatus === 'PENDING'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : detail.appealStatus === 'APPROVED'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      : 'bg-rose-100 text-rose-800 border-rose-200'
                  }`}
                >
                  {detail.appealStatus === 'PENDING'
                    ? 'Đang chờ xem xét'
                    : detail.appealStatus === 'APPROVED'
                    ? 'Đã chấp nhận'
                    : 'Không được chấp nhận'}
                </span>
              </div>
              <p className="text-sm text-slate-800 whitespace-pre-line">
                "{detail.appealMessage}"
              </p>
              {detail.appealStatus === 'REJECTED' && detail.appealReviewNote && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800">
                  <span className="font-bold">Phản hồi từ quản trị viên: </span>
                  {detail.appealReviewNote}
                </div>
              )}
              {detail.appealedAt && (
                <div className="text-xs text-slate-500">
                  Gửi lúc: {new Date(detail.appealedAt).toLocaleString('vi-VN')}
                </div>
              )}
            </div>
          )}

          {canAppeal && (
            <div className="border-t border-slate-100 pt-5">
              {!showAppealForm ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50/70 border border-blue-100 p-4">
                  <div className="text-sm text-slate-700">
                    Nếu bạn cho rằng bài viết không vi phạm tiêu chuẩn cộng đồng, bạn có thể gửi giải trình để quản trị viên xem xét mở lại.
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAppealForm(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    Gửi giải trình / Yêu cầu xem xét lại
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitAppeal} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block text-sm font-bold text-slate-800">
                    Nội dung giải trình gửi quản trị viên
                  </label>
                  <textarea
                    rows={4}
                    value={appealMessage}
                    onChange={(e) => setAppealMessage(e.target.value)}
                    disabled={submittingAppeal}
                    placeholder="Trình bày ngắn gọn lý do bài viết của bạn phù hợp với quy tắc cộng đồng..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={submittingAppeal}
                      onClick={() => {
                        setShowAppealForm(false);
                        setAppealMessage('');
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={submittingAppeal || appealMessage.trim().length < 5}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      <Send className="h-4 w-4" />
                      {submittingAppeal ? 'Đang gửi...' : 'Gửi giải trình'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
