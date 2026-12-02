import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  Mail,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ThumbsUp,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { ForumPost, ForumReport, ForumTopic } from '../../forum/types/forumTypes';
import { forumApi } from '../../forum/services/forumApi';

interface AdminForumTabProps {
  onToast?: (
    title: string,
    desc?: string,
    type?: 'success' | 'error' | 'info'
  ) => void;
}

export const AdminForumTab: React.FC<AdminForumTabProps> = ({ onToast }) => {
  const [activeSubTab, setActiveSubTab] = useState<'reports' | 'posts'>('reports');

  // --- REPORT TAB STATES ---
  const [reports, setReports] = useState<ForumReport[]>([]);
  const [loadingReports, setLoadingReports] = useState<boolean>(true);
  const [reportStatusFilter, setReportStatusFilter] = useState<string>('PENDING');
  const [reportPage, setReportPage] = useState<number>(1);
  const [, setReportTotalItems] = useState<number>(0);
  const [actionId, setActionId] = useState<number | null>(null);

  // --- ALL POSTS TAB STATES ---
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [topics, setTopics] = useState<ForumTopic[]>([]);
  const [loadingPosts, setLoadingPosts] = useState<boolean>(true);
  const [postPage, setPostPage] = useState<number>(1);
  const [postTotalItems, setPostTotalItems] = useState<number>(0);
  const [postTotalPages, setPostTotalPages] = useState<number>(1);
  const [postTopicFilter, setPostTopicFilter] = useState<number | undefined>(undefined);
  const [postStatusFilter, setPostStatusFilter] = useState<string>('');
  const [postSearchQuery, setPostSearchQuery] = useState<string>('');

  // --- MODAL STATES ---
  const [detailReport, setDetailReport] = useState<ForumReport | null>(null);
  const [detailPost, setDetailPost] = useState<ForumPost | null>(null);

  useEffect(() => {
    forumApi.getTopics().then(setTopics);
  }, []);

  const fetchReports = async () => {
    setLoadingReports(true);
    try {
      const res = await forumApi.getReports(reportPage, 10, reportStatusFilter);
      setReports(res.items);
      setReportTotalItems(res.totalItems);
    } finally {
      setLoadingReports(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'reports') {
      fetchReports();
    }
  }, [reportPage, reportStatusFilter, activeSubTab]);

  const fetchPosts = async () => {
    setLoadingPosts(true);
    try {
      const res = await forumApi.getAdminPosts(
        postPage,
        10,
        postTopicFilter,
        postStatusFilter,
        postSearchQuery
      );
      setPosts(res.items);
      setPostTotalItems(res.totalItems);
      setPostTotalPages(res.totalPages);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'posts') {
      fetchPosts();
    }
  }, [postPage, postTopicFilter, postStatusFilter, activeSubTab]);

  const handleResolveReport = async (
    reportId: number,
    action: 'DISMISS' | 'HIDE' | 'DELETE'
  ) => {
    setActionId(reportId);
    try {
      const success = await forumApi.resolveReport(reportId, action);
      if (success) {
        onToast?.('Thành công', `Đã xử lý báo cáo #${reportId}`, 'success');
        fetchReports();
        if (detailReport?.reportId === reportId) setDetailReport(null);
      } else {
        onToast?.('Lỗi', 'Không thể xử lý báo cáo.', 'error');
      }
    } finally {
      setActionId(null);
    }
  };

  const handleRestorePost = async (postId: number) => {
    if (
      !window.confirm(
        'Khôi phục bài viết này? Bài viết sẽ hiển thị công khai trở lại và các báo cáo cũ sẽ được giải quyết.'
      )
    )
      return;
    try {
      const success = await forumApi.restorePost(postId);
      if (success) {
        onToast?.('Thành công', 'Đã khôi phục bài viết thành công.', 'success');
        if (activeSubTab === 'reports') fetchReports();
        if (activeSubTab === 'posts') fetchPosts();
        setDetailReport(null);
        setDetailPost(null);
      }
    } catch (_) {}
  };

  const handleRestoreComment = async (commentId: number) => {
    if (!window.confirm('Khôi phục bình luận này? Báo cáo cũ sẽ được dọn dẹp.'))
      return;
    try {
      const success = await forumApi.restoreComment(commentId);
      if (success) {
        onToast?.('Thành công', 'Đã khôi phục bình luận thành công.', 'success');
        if (activeSubTab === 'reports') fetchReports();
        setDetailReport(null);
      }
    } catch (_) {}
  };

  const handleUpdatePostStatus = async (
    postId: number,
    newStatus: string,
    actionLabel: string
  ) => {
    if (!window.confirm(`Xác nhận ${actionLabel} bài viết #${postId}?`)) return;
    try {
      const success = await forumApi.updatePostStatus(postId, newStatus);
      if (success) {
        onToast?.(
          'Thành công',
          `Đã ${actionLabel.toLowerCase()} bài viết #${postId}`,
          'success'
        );
        fetchPosts();
        setDetailPost(null);
      } else {
        onToast?.('Lỗi', 'Không thể cập nhật trạng thái bài viết.', 'error');
      }
    } catch (_) {}
  };

  const renderStatusBadge = (status?: string) => {
    switch (status) {
      case 'PUBLISHED':
      case 'ACTIVE':
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-emerald-bg)',
              color: 'var(--admin-accent-emerald)',
            }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-emerald-500/20"
          >
            Công khai
          </span>
        );
      case 'HIDDEN_BY_REPORTS':
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-amber-bg)',
              color: 'var(--admin-accent-amber)',
            }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-amber-500/20"
          >
            Tự động ẩn (Reports)
          </span>
        );
      case 'HIDDEN_BY_ADMIN':
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-amber-bg)',
              color: 'var(--admin-accent-amber)',
            }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-amber-500/20"
          >
            Đã ẩn bởi Admin
          </span>
        );
      case 'DELETED':
        return (
          <span
            style={{
              backgroundColor: 'var(--admin-accent-rose-bg)',
              color: 'var(--admin-accent-rose)',
            }}
            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-rose-500/20"
          >
            Đã xóa
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--admin-bg-control)] text-[var(--admin-text-secondary)] border border-[var(--admin-border)]">
            {status || 'N/A'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 max-md:min-w-0 max-md:w-full max-md:space-y-4">
      {/* Top Header & Tab Navigation */}
      <div className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 max-md:p-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[var(--admin-text-primary)] flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:break-words max-md:[overflow-wrap:anywhere]">
              <ShieldAlert className="h-5 w-5 text-amber-500 max-md:shrink-0" />
              <span>Quản lý diễn đàn & kiểm duyệt bài viết</span>
            </h1>
            <p className="text-xs text-[var(--admin-text-secondary)] mt-1">
              Kiểm duyệt các nội dung bị báo cáo hoặc quản lý toàn bộ bài viết trên diễn đàn.
            </p>
          </div>

          {/* Sub-tab pills */}
          <div className="flex items-center gap-1.5 bg-[var(--admin-bg-canvas)] p-1.5 rounded-xl border border-[var(--admin-border)] self-start md:self-auto max-md:min-w-0 max-md:grid max-md:grid-cols-2 max-md:w-full max-md:gap-1">
            <button
              type="button"
              onClick={() => setActiveSubTab('reports')}
              style={
                activeSubTab === 'reports'
                  ? {
                      backgroundColor: 'var(--admin-accent-amber-bg)',
                      color: 'var(--admin-accent-amber)',
                    }
                  : undefined
              }
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer max-md:min-w-0 max-md:min-h-[44px] max-md:justify-center max-md:px-2 max-md:gap-1 max-md:text-center ${
                activeSubTab === 'reports'
                  ? 'border border-amber-500/30'
                  : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] border border-transparent'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Báo cáo vi phạm</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('posts')}
              style={
                activeSubTab === 'posts'
                  ? {
                      backgroundColor: 'var(--admin-accent-blue-bg)',
                      color: 'var(--admin-accent-blue)',
                    }
                  : undefined
              }
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer max-md:min-w-0 max-md:min-h-[44px] max-md:justify-center max-md:px-2 max-md:gap-1 max-md:text-center ${
                activeSubTab === 'posts'
                  ? 'border border-blue-500/30'
                  : 'text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] border border-transparent'
              }`}
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span>Tất cả bài viết</span>
            </button>
          </div>
        </div>
      </div>

      {/* SUB-TAB 1: REPORTS */}
      {activeSubTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-xl p-4 max-md:min-w-0">
            <div className="flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
              <Filter className="h-4 w-4 text-[var(--admin-text-muted)]" />
              <span className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                Trạng thái báo cáo:
              </span>
              <select
                value={reportStatusFilter}
                onChange={(e) => {
                  setReportStatusFilter(e.target.value);
                  setReportPage(1);
                }}
                aria-label="Lọc theo trạng thái báo cáo"
                className="rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--admin-text-primary)] focus:outline-none focus:border-amber-500 cursor-pointer max-md:min-h-[44px] max-md:text-base max-md:min-w-0 max-md:max-w-full max-md:w-full"
              >
                <option value="PENDING">Đang chờ xử lý</option>
                <option value="RESOLVED">Đã giải quyết</option>
                <option value="DISMISSED">Đã bỏ qua</option>
                <option value="">Tất cả trạng thái</option>
              </select>
            </div>

            <button
              type="button"
              onClick={fetchReports}
              className="px-3 py-2 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer max-md:min-h-[44px] max-md:justify-center"
              title="Làm mới"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingReports ? 'animate-spin' : ''}`}
              />
              <span>Làm mới</span>
            </button>
          </div>

          {loadingReports ? (
            <div className="rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] p-12 text-center text-[var(--admin-text-secondary)] text-xs max-md:p-6">
              Đang tải danh sách báo cáo...
            </div>
          ) : reports.length === 0 ? (
            <div className="rounded-2xl bg-[var(--admin-bg-surface)] border border-dashed border-[var(--admin-border-strong)] p-12 text-center text-[var(--admin-text-secondary)] text-xs max-md:p-6">
              Không tìm thấy báo cáo vi phạm nào.
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => {
                const isTargetHiddenOrDeleted =
                  r.targetStatus === 'HIDDEN_BY_ADMIN' ||
                  r.targetStatus === 'HIDDEN_BY_REPORTS' ||
                  r.targetStatus === 'DELETED';

                return (
                  <div
                    key={r.reportId}
                    className="rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] p-5 space-y-3 max-md:p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 max-md:min-w-0">
                      <div className="flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
                        <span
                          style={{
                            backgroundColor: 'var(--admin-accent-amber-bg)',
                            color: 'var(--admin-accent-amber)',
                          }}
                          className="text-xs font-bold px-2.5 py-1 rounded-lg border border-amber-500/20 tabular-nums"
                        >
                          #{r.reportId} ·{' '}
                          {r.targetType === 'POST' ? 'Bài viết' : 'Bình luận'}
                        </span>
                        <span className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                          Lý do:{' '}
                          <strong style={{ color: 'var(--admin-accent-rose)' }}>
                            {r.reason}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
                        {renderStatusBadge(r.targetStatus)}
                        <span
                          style={
                            r.status === 'PENDING'
                              ? {
                                  backgroundColor: 'var(--admin-accent-amber-bg)',
                                  color: 'var(--admin-accent-amber)',
                                }
                              : r.status === 'RESOLVED'
                              ? {
                                  backgroundColor: 'var(--admin-accent-emerald-bg)',
                                  color: 'var(--admin-accent-emerald)',
                                }
                              : undefined
                          }
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                            r.status === 'PENDING'
                              ? 'border-amber-500/25'
                              : r.status === 'RESOLVED'
                              ? 'border-emerald-500/25'
                              : 'bg-[var(--admin-bg-control)] text-[var(--admin-text-secondary)] border-[var(--admin-border)]'
                          }`}
                        >
                          Báo cáo:{' '}
                          {r.status === 'PENDING'
                            ? 'Chờ duyệt'
                            : r.status === 'RESOLVED'
                            ? 'Đã xử lý'
                            : 'Đã bỏ qua'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--admin-bg-canvas)] p-3.5 border border-[var(--admin-border)] space-y-1">
                      <div className="text-xs font-semibold text-[var(--admin-text-secondary)] flex items-center justify-between max-md:min-w-0 max-md:flex-wrap max-md:gap-2">
                        <span>Nội dung bị báo cáo:</span>
                        {r.postTopicName && (
                          <span
                            style={{
                              backgroundColor: 'var(--admin-accent-blue-bg)',
                              color: 'var(--admin-accent-blue)',
                            }}
                            className="text-[11px] font-bold px-2 py-0.5 rounded"
                          >
                            Chủ đề: {r.postTopicName}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-[var(--admin-text-primary)] line-clamp-2 max-md:break-words max-md:[overflow-wrap:anywhere]">
                        {r.targetType === 'POST' ? r.postTitle : r.commentSnippet}
                      </div>
                      <div className="text-xs text-[var(--admin-text-secondary)]">
                        Tác giả gốc:{' '}
                        <strong className="text-[var(--admin-text-primary)]">
                          {r.authorName}
                        </strong>
                        {r.authorEmail ? (
                          <span
                            style={{ color: 'var(--admin-accent-blue)' }}
                            className="font-mono max-md:break-words max-md:[overflow-wrap:anywhere]"
                          >
                            {' '}
                            ({r.authorEmail})
                          </span>
                        ) : (
                          ''
                        )}{' '}
                        (ID: {r.authorId})
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-xs text-[var(--admin-text-secondary)] gap-2 max-md:min-w-0">
                      <div className="tabular-nums">
                        Người báo cáo:{' '}
                        <strong className="text-[var(--admin-text-primary)]">
                          {r.reporterName}
                        </strong>{' '}
                        · {new Date(r.createdAt).toLocaleString('vi-VN')}
                      </div>

                      {r.details && (
                        <div
                          style={{ color: 'var(--admin-accent-amber)' }}
                          className="text-xs italic"
                        >
                          Chi tiết: "{r.details}"
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)] max-md:min-w-0 max-md:grid max-md:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setDetailReport(r)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-500" />
                        <span>Xem chi tiết</span>
                      </button>

                      {isTargetHiddenOrDeleted &&
                        r.targetType === 'POST' &&
                        r.postId && (
                          <button
                            type="button"
                            onClick={() => handleRestorePost(r.postId!)}
                            style={{
                              backgroundColor: 'var(--admin-accent-emerald-bg)',
                              color: 'var(--admin-accent-emerald)',
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-500/30 transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Khôi phục bài viết</span>
                          </button>
                        )}

                      {isTargetHiddenOrDeleted &&
                        r.targetType === 'COMMENT' &&
                        r.commentId && (
                          <button
                            type="button"
                            onClick={() => handleRestoreComment(r.commentId!)}
                            style={{
                              backgroundColor: 'var(--admin-accent-emerald-bg)',
                              color: 'var(--admin-accent-emerald)',
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-500/30 transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Khôi phục bình luận</span>
                          </button>
                        )}

                      {r.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleResolveReport(r.reportId, 'DISMISS')
                            }
                            disabled={actionId === r.reportId}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            <span>Bỏ qua</span>
                          </button>

                          {!isTargetHiddenOrDeleted && (
                            <button
                              type="button"
                              onClick={() =>
                                handleResolveReport(r.reportId, 'HIDE')
                              }
                              disabled={actionId === r.reportId}
                              style={{
                                backgroundColor: 'var(--admin-accent-amber-bg)',
                                color: 'var(--admin-accent-amber)',
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-amber-500/30 transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>Ẩn nội dung</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              handleResolveReport(r.reportId, 'DELETE')
                            }
                            disabled={actionId === r.reportId}
                            style={{
                              backgroundColor: 'var(--admin-accent-rose-bg)',
                              color: 'var(--admin-accent-rose)',
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-500/30 transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Xóa vĩnh viễn</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: ALL POSTS */}
      {activeSubTab === 'posts' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-xl p-4 max-md:grid-cols-1 max-md:gap-2 max-md:p-3">
            <div className="sm:col-span-5 relative max-md:min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--admin-text-muted)]" />
              <input
                type="text"
                placeholder="Tìm tiêu đề, nội dung, tác giả..."
                aria-label="Tìm tiêu đề, nội dung, tác giả"
                value={postSearchQuery}
                onChange={(e) => {
                  setPostSearchQuery(e.target.value);
                  setPostPage(1);
                }}
                className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-blue-500 max-md:min-h-[44px] max-md:text-base max-md:min-w-0 max-md:max-w-full max-md:w-full"
              />
            </div>

            <div className="sm:col-span-3 max-md:min-w-0">
              <select
                value={postTopicFilter || ''}
                onChange={(e) => {
                  setPostTopicFilter(
                    e.target.value ? Number(e.target.value) : undefined
                  );
                  setPostPage(1);
                }}
                aria-label="Lọc theo chủ đề"
                className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:border-blue-500 cursor-pointer max-md:min-h-[44px] max-md:text-base max-md:min-w-0 max-md:max-w-full max-md:w-full"
              >
                <option value="">Tất cả chủ đề</option>
                {topics.map((t) => (
                  <option key={t.topicId} value={t.topicId}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 max-md:min-w-0">
              <select
                value={postStatusFilter}
                onChange={(e) => {
                  setPostStatusFilter(e.target.value);
                  setPostPage(1);
                }}
                aria-label="Lọc theo trạng thái bài viết"
                className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text-primary)] focus:outline-none focus:border-blue-500 cursor-pointer max-md:min-h-[44px] max-md:text-base max-md:min-w-0 max-md:max-w-full max-md:w-full"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="PUBLISHED">Công khai</option>
                <option value="HIDDEN_BY_ADMIN">Đã ẩn bởi Admin</option>
                <option value="HIDDEN_BY_REPORTS">Ẩn do vi phạm</option>
                <option value="DELETED">Đã xóa</option>
              </select>
            </div>

            <div className="sm:col-span-1 flex items-center justify-end max-md:min-w-0">
              <button
                type="button"
                onClick={fetchPosts}
                aria-label="Làm mới danh sách bài viết"
                className="p-2 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors w-full sm:w-auto flex items-center justify-center cursor-pointer max-md:min-h-[44px] max-md:px-2"
                title="Làm mới"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingPosts ? 'animate-spin' : ''}`}
                />
              </button>
            </div>
          </div>

          {loadingPosts ? (
            <div className="rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] p-12 text-center text-[var(--admin-text-secondary)] text-xs max-md:p-6">
              Đang tải danh sách bài viết...
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl bg-[var(--admin-bg-surface)] border border-dashed border-[var(--admin-border-strong)] p-12 text-center text-[var(--admin-text-secondary)] text-xs max-md:p-6">
              Không tìm thấy bài viết nào phù hợp.
            </div>
          ) : (
            <div className="space-y-3">
              {posts.map((p) => (
                <div
                  key={p.postId}
                  className="rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] p-5 space-y-3 max-md:p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 max-md:min-w-0">
                    <div className="flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
                      <span
                        style={{
                          backgroundColor: 'var(--admin-accent-blue-bg)',
                          color: 'var(--admin-accent-blue)',
                        }}
                        className="text-xs font-bold px-2.5 py-1 rounded-lg border border-blue-500/20 tabular-nums"
                      >
                        #{p.postId} · {p.topicName}
                      </span>
                      {p.isAnonymous && (
                        <span className="text-[11px] font-semibold text-[var(--admin-text-secondary)] bg-[var(--admin-bg-control)] px-2 py-0.5 rounded">
                          Ẩn danh
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
                      {p.reportsCount > 0 && (
                        <span
                          style={{
                            backgroundColor: 'var(--admin-accent-rose-bg)',
                            color: 'var(--admin-accent-rose)',
                          }}
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-rose-500/25 flex items-center gap-1 tabular-nums"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {p.reportsCount} báo cáo
                        </span>
                      )}
                      {renderStatusBadge(p.status)}
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setDetailPost(p)}
                      className="text-left text-base font-bold text-[var(--admin-text-primary)] mb-1 hover:text-blue-500 transition-colors cursor-pointer max-md:break-words max-md:[overflow-wrap:anywhere]"
                    >
                      {p.title}
                    </button>
                    <p className="text-xs text-[var(--admin-text-secondary)] line-clamp-2 max-md:break-words max-md:[overflow-wrap:anywhere]">
                      {p.content}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between text-xs text-[var(--admin-text-secondary)] gap-2 pt-2 border-t border-[var(--admin-border)] max-md:min-w-0">
                    <div className="flex items-center gap-3 max-md:min-w-0 max-md:flex-wrap">
                      <span className="flex items-center gap-1 max-md:min-w-0 max-md:flex-wrap">
                        <User className="h-3.5 w-3.5 text-[var(--admin-text-muted)]" />
                        <strong className="text-[var(--admin-text-primary)]">
                          {p.authorName}
                        </strong>
                        {p.authorEmail && (
                          <span
                            style={{ color: 'var(--admin-accent-blue)' }}
                            className="font-mono text-[11px] max-md:break-words max-md:[overflow-wrap:anywhere]"
                          >
                            {' '}
                            ({p.authorEmail})
                          </span>
                        )}
                      </span>

                      <span className="text-[var(--admin-text-muted)]">·</span>

                      <span className="flex items-center gap-1 text-[11px] tabular-nums">
                        <Calendar className="h-3 w-3 text-[var(--admin-text-muted)]" />
                        {new Date(p.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-semibold text-[var(--admin-text-secondary)] max-md:min-w-0 max-md:flex-wrap">
                      <span className="flex items-center gap-1 tabular-nums">
                        <ThumbsUp className="h-3.5 w-3.5 text-[var(--admin-text-muted)]" />
                        {p.reactionsCount}
                      </span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <MessageCircle className="h-3.5 w-3.5 text-[var(--admin-text-muted)]" />
                        {p.commentsCount}
                      </span>

                      <div className="flex items-center gap-1.5 ml-2 max-md:min-w-0 max-md:ml-0 max-md:grid max-md:grid-cols-2 max-md:w-full">
                        <button
                          type="button"
                          onClick={() => setDetailPost(p)}
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors text-xs font-semibold flex items-center gap-1 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                        >
                          <Eye className="h-3.5 w-3.5 text-blue-500" />
                          <span>Chi tiết</span>
                        </button>

                        {p.status === 'PUBLISHED' ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdatePostStatus(
                                p.postId,
                                'HIDDEN_BY_ADMIN',
                                'Ẩn'
                              )
                            }
                            style={{
                              backgroundColor: 'var(--admin-accent-amber-bg)',
                              color: 'var(--admin-accent-amber)',
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-500/30 transition-opacity hover:opacity-85 text-xs font-semibold flex items-center gap-1 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Ẩn</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRestorePost(p.postId)}
                            style={{
                              backgroundColor: 'var(--admin-accent-emerald-bg)',
                              color: 'var(--admin-accent-emerald)',
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 transition-opacity hover:opacity-85 text-xs font-semibold flex items-center gap-1 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Khôi phục</span>
                          </button>
                        )}

                        {p.status !== 'DELETED' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdatePostStatus(
                                p.postId,
                                'DELETED',
                                'Xóa vĩnh viễn'
                              )
                            }
                            style={{
                              backgroundColor: 'var(--admin-accent-rose-bg)',
                              color: 'var(--admin-accent-rose)',
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-rose-500/30 transition-opacity hover:opacity-85 text-xs font-semibold flex items-center gap-1 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {postTotalPages > 1 && (
            <div className="flex items-center justify-between pt-4 max-md:min-w-0 max-md:flex-col max-md:gap-3">
              <span className="text-xs text-[var(--admin-text-secondary)] tabular-nums">
                Hiển thị {posts.length} / {postTotalItems} bài viết (Trang{' '}
                {postPage}/{postTotalPages})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={postPage <= 1}
                  onClick={() => setPostPage((prev) => Math.max(1, prev - 1))}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-primary)] disabled:opacity-40 cursor-pointer transition-colors max-md:min-h-[44px]"
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  disabled={postPage >= postTotalPages}
                  onClick={() =>
                    setPostPage((prev) => Math.min(postTotalPages, prev + 1))
                  }
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text-primary)] disabled:opacity-40 cursor-pointer transition-colors max-md:min-h-[44px]"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: REPORT DETAIL MODAL */}
      {detailReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs max-md:p-2">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="forum-report-modal-title"
            className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl max-md:max-h-[calc(100dvh_-_16px)] max-md:min-w-0"
          >
            <div className="p-6 border-b border-[var(--admin-border)] flex items-center justify-between max-md:p-3 max-md:items-start max-md:shrink-0 max-md:gap-2">
              <div>
                <div className="flex items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:gap-1.5">
                  <span
                    style={{
                      backgroundColor: 'var(--admin-accent-amber-bg)',
                      color: 'var(--admin-accent-amber)',
                    }}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg border border-amber-500/20 tabular-nums"
                  >
                    Báo cáo #{detailReport.reportId}
                  </span>
                  <span
                    style={{
                      backgroundColor: 'var(--admin-accent-blue-bg)',
                      color: 'var(--admin-accent-blue)',
                    }}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg border border-blue-500/20"
                  >
                    {detailReport.targetType === 'POST'
                      ? 'Bài viết'
                      : 'Bình luận'}
                  </span>
                  {renderStatusBadge(detailReport.targetStatus)}
                </div>
                <h3
                  id="forum-report-modal-title"
                  className="text-base font-bold text-[var(--admin-text-primary)] mt-2 max-md:break-words max-md:[overflow-wrap:anywhere]"
                >
                  Chi tiết vi phạm:{' '}
                  <span style={{ color: 'var(--admin-accent-rose)' }}>
                    {detailReport.reason}
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setDetailReport(null)}
                aria-label="Đóng hộp thoại"
                className="p-2 rounded-xl text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer max-md:w-11 max-md:h-11 max-md:shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 max-md:p-3 max-md:min-h-0 max-md:overscroll-contain max-md:overflow-x-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] space-y-1">
                  <div className="font-semibold text-[var(--admin-text-secondary)] flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-blue-500" />
                    <span>Tác giả bài viết / bình luận:</span>
                  </div>
                  <div className="text-sm font-bold text-[var(--admin-text-primary)] max-md:break-words max-md:[overflow-wrap:anywhere]">
                    {detailReport.authorName}
                  </div>
                  <div
                    style={{ color: 'var(--admin-accent-blue)' }}
                    className="font-mono flex items-center gap-1 max-md:break-words max-md:[overflow-wrap:anywhere]"
                  >
                    <Mail className="h-3 w-3" />
                    {detailReport.authorEmail || 'N/A'}
                  </div>
                  <div className="text-[var(--admin-text-muted)] text-[11px] tabular-nums">
                    User ID: {detailReport.authorId}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] space-y-1">
                  <div className="font-semibold text-[var(--admin-text-secondary)] flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                    <span>Người gửi báo cáo:</span>
                  </div>
                  <div className="text-sm font-bold text-[var(--admin-text-primary)] max-md:break-words max-md:[overflow-wrap:anywhere]">
                    {detailReport.reporterName}
                  </div>
                  <div className="text-[var(--admin-text-secondary)] flex items-center gap-1 text-[11px] tabular-nums">
                    <Calendar className="h-3 w-3 text-[var(--admin-text-muted)]" />
                    {new Date(detailReport.createdAt).toLocaleString('vi-VN')}
                  </div>
                  {detailReport.details && (
                    <div
                      style={{ color: 'var(--admin-accent-amber)' }}
                      className="italic text-[11px]"
                    >
                      "{detailReport.details}"
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-[var(--admin-bg-canvas)] p-4 border border-[var(--admin-border)] space-y-3">
                <div className="text-xs font-bold text-[var(--admin-text-secondary)] uppercase tracking-wider flex items-center justify-between flex-wrap gap-2">
                  <span>Nội dung bị báo cáo chi tiết</span>
                  {detailReport.postTopicName && (
                    <span
                      style={{ color: 'var(--admin-accent-blue)' }}
                      className="font-normal"
                    >
                      Chủ đề: {detailReport.postTopicName}
                    </span>
                  )}
                </div>

                {detailReport.targetType === 'POST' ? (
                  <>
                    <h4 className="text-base font-bold text-[var(--admin-text-primary)] max-md:break-words max-md:[overflow-wrap:anywhere]">
                      {detailReport.postTitle}
                    </h4>
                    <p className="text-sm text-[var(--admin-text-secondary)] whitespace-pre-line leading-relaxed max-md:break-words max-md:[overflow-wrap:anywhere]">
                      {detailReport.postContent || detailReport.postTitle}
                    </p>
                    {detailReport.postImageUrl && (
                      <div className="mt-3 rounded-xl overflow-hidden max-h-72 border border-[var(--admin-border)]">
                        <img
                          src={detailReport.postImageUrl}
                          alt="Báo cáo"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-sm text-[var(--admin-text-secondary)] whitespace-pre-line leading-relaxed max-md:break-words max-md:[overflow-wrap:anywhere]">
                      {detailReport.commentContent || detailReport.commentSnippet}
                    </p>
                    {detailReport.commentImageUrl && (
                      <div className="mt-3 rounded-xl overflow-hidden max-h-72 border border-[var(--admin-border)]">
                        <img
                          src={detailReport.commentImageUrl}
                          alt="Bình luận"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 max-md:p-3 max-md:shrink-0 max-md:gap-2 max-md:pb-[max(12px,env(safe-area-inset-bottom))]">
              <div>
                {detailReport.postId && (
                  <a
                    href={`/forum?post=${detailReport.postId}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--admin-accent-blue)' }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline max-md:min-h-[44px]"
                  >
                    <span>Xem trên Diễn đàn</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 max-md:grid max-md:grid-cols-2 max-md:w-full">
                {(detailReport.targetStatus === 'HIDDEN_BY_ADMIN' ||
                  detailReport.targetStatus === 'HIDDEN_BY_REPORTS' ||
                  detailReport.targetStatus === 'DELETED') &&
                  detailReport.postId && (
                    <button
                      type="button"
                      onClick={() => handleRestorePost(detailReport.postId!)}
                      style={{
                        backgroundColor: 'var(--admin-accent-emerald-bg)',
                        color: 'var(--admin-accent-emerald)',
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-500/30 transition-opacity hover:opacity-85 flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Khôi phục bài viết</span>
                    </button>
                  )}

                {detailReport.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleResolveReport(detailReport.reportId, 'DISMISS')
                      }
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      <span>Bỏ qua báo cáo</span>
                    </button>

                    {detailReport.targetStatus !== 'HIDDEN_BY_ADMIN' &&
                      detailReport.targetStatus !== 'HIDDEN_BY_REPORTS' && (
                        <button
                          type="button"
                          onClick={() =>
                            handleResolveReport(detailReport.reportId, 'HIDE')
                          }
                          style={{
                            backgroundColor: 'var(--admin-accent-amber-bg)',
                            color: 'var(--admin-accent-amber)',
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-bold border border-amber-500/30 transition-opacity hover:opacity-85 flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                        >
                          <AlertTriangle className="h-4 w-4" />
                          <span>Ẩn nội dung</span>
                        </button>
                      )}

                    <button
                      type="button"
                      onClick={() =>
                        handleResolveReport(detailReport.reportId, 'DELETE')
                      }
                      style={{
                        backgroundColor: 'var(--admin-accent-rose-bg)',
                        color: 'var(--admin-accent-rose)',
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold border border-rose-500/30 transition-opacity hover:opacity-85 flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Xóa vĩnh viễn</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: POST DETAIL MODAL */}
      {detailPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs max-md:p-2">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="forum-post-modal-title"
            className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl max-md:max-h-[calc(100dvh_-_16px)] max-md:min-w-0"
          >
            <div className="p-6 border-b border-[var(--admin-border)] flex items-center justify-between max-md:p-3 max-md:items-start max-md:shrink-0 max-md:gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  style={{
                    backgroundColor: 'var(--admin-accent-blue-bg)',
                    color: 'var(--admin-accent-blue)',
                  }}
                  className="text-xs font-bold px-2.5 py-1 rounded-lg border border-blue-500/20 tabular-nums"
                >
                  Bài viết #{detailPost.postId} · {detailPost.topicName}
                </span>
                {renderStatusBadge(detailPost.status)}
              </div>

              <button
                type="button"
                onClick={() => setDetailPost(null)}
                aria-label="Đóng hộp thoại"
                className="p-2 rounded-xl text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer max-md:w-11 max-md:h-11 max-md:shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 max-md:p-3 max-md:min-h-0 max-md:overscroll-contain max-md:overflow-x-hidden">
              <div className="p-4 rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-3">
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      backgroundColor: 'var(--admin-accent-blue-bg)',
                      color: 'var(--admin-accent-blue)',
                    }}
                    className="w-10 h-10 rounded-full border border-blue-500/25 flex items-center justify-center font-bold text-sm shrink-0"
                  >
                    {detailPost.authorName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--admin-text-primary)] flex items-center gap-2 flex-wrap">
                      {detailPost.authorName}
                      {detailPost.isAnonymous && (
                        <span className="text-[11px] text-[var(--admin-text-muted)] font-normal">
                          (Đăng ẩn danh)
                        </span>
                      )}
                    </div>
                    <div
                      style={{ color: 'var(--admin-accent-blue)' }}
                      className="text-xs font-mono max-md:break-words max-md:[overflow-wrap:anywhere]"
                    >
                      {detailPost.authorEmail || 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="text-right text-xs text-[var(--admin-text-secondary)] tabular-nums max-md:text-left">
                  <div>
                    Tạo ngày:{' '}
                    {new Date(detailPost.createdAt).toLocaleDateString('vi-VN')}
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    ID Tác giả: {detailPost.authorId}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3
                  id="forum-post-modal-title"
                  className="text-lg font-bold text-[var(--admin-text-primary)] max-md:break-words max-md:[overflow-wrap:anywhere]"
                >
                  {detailPost.title}
                </h3>
                <div className="p-4 rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] text-sm text-[var(--admin-text-secondary)] whitespace-pre-line leading-relaxed max-md:break-words max-md:[overflow-wrap:anywhere]">
                  {detailPost.content}
                </div>

                {detailPost.imageUrl && (
                  <div className="rounded-xl overflow-hidden border border-[var(--admin-border)] max-h-80">
                    <img
                      src={detailPost.imageUrl}
                      alt={detailPost.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-secondary)] font-medium flex-wrap gap-2">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <ThumbsUp className="h-4 w-4 text-blue-500" />
                    {detailPost.reactionsCount} Lượt thích
                  </span>
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <MessageCircle className="h-4 w-4 text-blue-500" />
                    {detailPost.commentsCount} Bình luận
                  </span>
                </div>

                {detailPost.reportsCount > 0 && (
                  <span
                    style={{ color: 'var(--admin-accent-rose)' }}
                    className="font-bold flex items-center gap-1 tabular-nums"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    {detailPost.reportsCount} Lượt báo cáo vi phạm
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 border-t border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 max-md:p-3 max-md:shrink-0 max-md:gap-2 max-md:pb-[max(12px,env(safe-area-inset-bottom))]">
              <a
                href={`/forum?post=${detailPost.postId}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--admin-accent-blue)' }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline max-md:min-h-[44px]"
              >
                <span>Xem trên Diễn đàn</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <div className="flex items-center gap-2 flex-wrap">
                {detailPost.status === 'PUBLISHED' ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdatePostStatus(
                        detailPost.postId,
                        'HIDDEN_BY_ADMIN',
                        'Ẩn'
                      )
                    }
                    style={{
                      backgroundColor: 'var(--admin-accent-amber-bg)',
                      color: 'var(--admin-accent-amber)',
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-amber-500/30 transition-opacity hover:opacity-85 flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px]"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <span>Ẩn bài viết</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleRestorePost(detailPost.postId)}
                    style={{
                      backgroundColor: 'var(--admin-accent-emerald-bg)',
                      color: 'var(--admin-accent-emerald)',
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-emerald-500/30 transition-opacity hover:opacity-85 flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Khôi phục bài viết</span>
                  </button>
                )}

                {detailPost.status !== 'DELETED' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdatePostStatus(
                        detailPost.postId,
                        'DELETED',
                        'Xóa vĩnh viễn'
                      )
                    }
                    style={{
                      backgroundColor: 'var(--admin-accent-rose-bg)',
                      color: 'var(--admin-accent-rose)',
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-rose-500/30 transition-opacity hover:opacity-85 flex items-center gap-1.5 cursor-pointer max-md:min-h-[44px]"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Xóa vĩnh viễn</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
