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
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ThumbsUp,
  Trash2,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { forumApi } from '../../forum/services/forumApi';
import { ForumPost, ForumPostModeration, ForumReport, ForumTopic } from '../../forum/types/forumTypes';
import { ForumAppealList } from './ForumAppealList';
import { ForumAppealReviewModal } from './modals/ForumAppealReviewModal';
import { ModerationActionModal, ModerationModalAction } from './modals/ModerationActionModal';

type ModerationTarget =
  | { kind: 'POST_STATUS'; postId: number; postTitle: string; action: 'HIDE' | 'DELETE' }
  | { kind: 'REPORT_RESOLVE'; reportId: number; targetTitle: string; targetLabel: string; action: 'HIDE' | 'DELETE' }
  | { kind: 'RESTORE_POST'; postId: number; postTitle: string; action: 'RESTORE' }
  | { kind: 'RESTORE_COMMENT'; commentId: number; commentSnippet: string; action: 'RESTORE' }
  | { kind: 'REJECT_APPEAL'; moderationId: number; postTitle: string; action: 'REJECT_APPEAL' };

interface AdminForumTabProps {
  onToast?: (
    title: string,
    desc?: string,
    type?: 'success' | 'error' | 'info'
  ) => void;
}

export const AdminForumTab: React.FC<AdminForumTabProps> = ({ onToast }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSubTab, setActiveSubTab] = useState<'reports' | 'posts' | 'appeals'>(() =>
    searchParams.get('filter') === 'appeals' ? 'appeals' : 'reports'
  );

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

  // --- APPEALS TAB STATES ---
  const [appeals, setAppeals] = useState<ForumPostModeration[]>([]);
  const [loadingAppeals, setLoadingAppeals] = useState<boolean>(false);
  const [appealStatusFilter, setAppealStatusFilter] = useState<string>('PENDING');
  const [appealPage, setAppealPage] = useState<number>(1);
  const [appealTotalItems, setAppealTotalItems] = useState<number>(0);
  const [appealTotalPages, setAppealTotalPages] = useState<number>(1);
  const [pendingAppealsCount, setPendingAppealsCount] = useState<number>(0);

  // --- MODAL STATES ---
  const [detailReport, setDetailReport] = useState<ForumReport | null>(null);
  const [detailPost, setDetailPost] = useState<ForumPost | null>(null);
  const [selectedAppeal, setSelectedAppeal] = useState<ForumPostModeration | null>(null);
  const [isAppealSubmitting, setIsAppealSubmitting] = useState<boolean>(false);
  const [moderationTarget, setModerationTarget] = useState<ModerationTarget | null>(null);
  const [isModerationSubmitting, setIsModerationSubmitting] = useState<boolean>(false);

  // Load Topics & Pending Appeals Count once
  useEffect(() => {
    forumApi.getTopics().then(setTopics);
    forumApi.getPendingAppealsCount().then(setPendingAppealsCount);
  }, []);

  // Sync URL query params (e.g. from notification bell: /admin?tab=forum&filter=appeals&violationId=123)
  useEffect(() => {
    const filterParam = searchParams.get('filter');
    const violationIdParam = searchParams.get('violationId');

    if (filterParam === 'appeals') {
      setActiveSubTab('appeals');
    }

    if (violationIdParam) {
      const moderationId = Number(violationIdParam);
      if (moderationId && !Number.isNaN(moderationId)) {
        forumApi.getModerationDetail(moderationId).then((res) => {
          if (res.success && res.data) {
            setSelectedAppeal(res.data);
          } else {
            onToast?.('Không tìm thấy', res.message || 'Không thể mở chi tiết giải trình.', 'error');
          }
        });
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('violationId');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams]);

  // Fetch Reports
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

  // Fetch Appeals
  const fetchAppeals = async () => {
    setLoadingAppeals(true);
    try {
      const [res, count] = await Promise.all([
        forumApi.getAppeals(appealPage, 10, appealStatusFilter),
        forumApi.getPendingAppealsCount(),
      ]);
      setAppeals(res.items);
      setAppealTotalItems(res.totalItems);
      setAppealTotalPages(res.totalPages);
      setPendingAppealsCount(count);
    } finally {
      setLoadingAppeals(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'appeals') {
      fetchAppeals();
    }
  }, [appealPage, appealStatusFilter, activeSubTab]);

  const handleApproveAppeal = async (moderationId: number) => {
    setIsAppealSubmitting(true);
    try {
      const success = await forumApi.approvePostAppeal(moderationId);
      if (success) {
        onToast?.('Thành công', 'Đã chấp nhận giải trình và khôi phục bài viết.', 'success');
        setSelectedAppeal(null);
        fetchAppeals();
        if (activeSubTab === 'posts') fetchPosts();
        if (activeSubTab === 'reports') fetchReports();
      } else {
        onToast?.('Lỗi', 'Không thể chấp nhận giải trình.', 'error');
      }
    } finally {
      setIsAppealSubmitting(false);
    }
  };

  const handleRejectAppeal = async (moderationId: number, reviewNote?: string) => {
    setIsAppealSubmitting(true);
    try {
      const success = await forumApi.rejectPostAppeal(moderationId, reviewNote);
      if (success) {
        onToast?.('Đã từ chối', 'Đã từ chối giải trình và giữ nguyên trạng thái bài viết.', 'info');
        setSelectedAppeal(null);
        fetchAppeals();
        if (activeSubTab === 'posts') fetchPosts();
        if (activeSubTab === 'reports') fetchReports();
      } else {
        onToast?.('Lỗi', 'Không thể từ chối giải trình.', 'error');
      }
    } finally {
      setIsAppealSubmitting(false);
    }
  };

  // --- REPORT ACTIONS ---
  const handleDismissReport = async (reportId: number) => {
    setActionId(reportId);
    try {
      const success = await forumApi.resolveReport(reportId, 'DISMISS');
      if (success) {
        if (onToast) onToast('Thành công', `Đã bỏ qua báo cáo #${reportId}`, 'success');
        fetchReports();
        if (detailReport?.reportId === reportId) setDetailReport(null);
      } else {
        onToast?.('Lỗi', 'Không thể xử lý báo cáo.', 'error');
      }
    } finally {
      setActionId(null);
    }
  };

  const handleConfirmModerationAction = async (reason?: string) => {
    if (!moderationTarget) return;
    setIsModerationSubmitting(true);
    try {
      let success = false;

      if (moderationTarget.kind === 'POST_STATUS') {
        const newStatus = moderationTarget.action === 'DELETE' ? 'DELETED' : 'HIDDEN_BY_ADMIN';
        success = await forumApi.updatePostStatus(moderationTarget.postId, newStatus, reason);
        if (success) {
          onToast?.(
            'Thành công',
            moderationTarget.action === 'DELETE'
              ? `Đã xóa vĩnh viễn bài viết #${moderationTarget.postId}`
              : `Đã ẩn bài viết #${moderationTarget.postId} và gửi thông báo cho tác giả`,
            'success'
          );
          fetchPosts();
          setDetailPost(null);
        }
      } else if (moderationTarget.kind === 'REPORT_RESOLVE') {
        success = await forumApi.resolveReport(moderationTarget.reportId, moderationTarget.action, reason);
        if (success) {
          onToast?.('Thành công', `Đã xử lý báo cáo #${moderationTarget.reportId}`, 'success');
          fetchReports();
          setDetailReport(null);
        }
      } else if (moderationTarget.kind === 'RESTORE_POST') {
        success = await forumApi.restorePost(moderationTarget.postId);
        if (success) {
          onToast?.('Thành công', 'Đã khôi phục bài viết thành công.', 'success');
          if (activeSubTab === 'reports') fetchReports();
          if (activeSubTab === 'posts') fetchPosts();
          setDetailReport(null);
          setDetailPost(null);
        }
      } else if (moderationTarget.kind === 'RESTORE_COMMENT') {
        success = await forumApi.restoreComment(moderationTarget.commentId);
        if (success) {
          onToast?.('Thành công', 'Đã khôi phục bình luận thành công.', 'success');
          if (activeSubTab === 'reports') fetchReports();
          setDetailReport(null);
        }
      } else if (moderationTarget.kind === 'REJECT_APPEAL') {
        success = await forumApi.rejectPostAppeal(moderationTarget.moderationId);
        if (success) {
          onToast?.('Đã cập nhật', 'Đã từ chối giải trình và giữ nguyên trạng thái ẩn bài viết.', 'info');
          if (activeSubTab === 'reports') fetchReports();
          if (activeSubTab === 'posts') fetchPosts();
          setDetailReport(null);
          setDetailPost(null);
        }
      }

      if (success) {
        setModerationTarget(null);
      } else {
        onToast?.('Lỗi', 'Không thể thực hiện thao tác kiểm duyệt.', 'error');
      }
    } finally {
      setIsModerationSubmitting(false);
    }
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
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">{status || 'N/A'}</span>;
    }
  };

  const renderModerationBox = (mod?: ForumPostModeration | null) => {
    if (!mod) return null;
    return (
      <div className="rounded-2xl bg-slate-950/90 border border-amber-500/30 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <ShieldAlert className="h-4 w-4" />
            <span>
              Lịch sử xử lý ({mod.actionType === 'DELETED' ? 'Đã xóa vĩnh viễn' : 'Đã ẩn bài viết'})
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            {new Date(mod.actionAt).toLocaleString('vi-VN')} • bởi {mod.adminName}
          </span>
        </div>

        <div className="text-xs text-slate-300 bg-slate-900/80 rounded-xl p-3 border border-slate-800">
          <span className="font-semibold text-slate-400">Lý do xử lý: </span>
          <span className="text-slate-100">{mod.reason}</span>
        </div>

        {mod.appealMessage && (
          <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/30 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5" />
                Giải trình từ tác giả
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  mod.appealStatus === 'PENDING'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    : mod.appealStatus === 'APPROVED'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}
              >
                {mod.appealStatus === 'PENDING'
                  ? 'Chờ xem xét'
                  : mod.appealStatus === 'APPROVED'
                  ? 'Đã chấp nhận khôi phục'
                  : 'Đã từ chối (Giữ nguyên ẩn)'}
              </span>
            </div>

            <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
              "{mod.appealMessage}"
            </p>

            {mod.appealedAt && (
              <div className="text-[11px] text-slate-400">
                Gửi lúc: {new Date(mod.appealedAt).toLocaleString('vi-VN')}
              </div>
            )}

            {mod.appealStatus === 'PENDING' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setModerationTarget({
                      kind: 'RESTORE_POST',
                      postId: mod.postId,
                      postTitle: mod.postTitle,
                      action: 'RESTORE',
                    })
                  }
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all flex items-center gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Khôi phục bài viết</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setModerationTarget({
                      kind: 'REJECT_APPEAL',
                      moderationId: mod.moderationId,
                      postTitle: mod.postTitle,
                      action: 'REJECT_APPEAL',
                    })
                  }
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition-all"
                >
                  Giữ nguyên trạng thái ẩn
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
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

            <button
              type="button"
              onClick={() => setActiveSubTab('appeals')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all  max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2 max-md:gap-1 max-md:text-center${
                activeSubTab === 'appeals'
                  ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <MessageSquare className="h-4 w-4 text-indigo-400" />
              <span>Chờ giải trình</span>
              {pendingAppealsCount > 0 && (
                <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                  {pendingAppealsCount > 99 ? '99+' : pendingAppealsCount}
                </span>
              )}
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
                        {r.latestModeration?.appealStatus === 'PENDING' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            Có giải trình mới
                          </span>
                        )}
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

                      {/* Khôi phục button ONLY shown if target is currently hidden or deleted! */}
                      {isTargetHiddenOrDeleted && r.targetType === 'POST' && r.postId && (
                        <button
                          type="button"
                          onClick={() =>
                            setModerationTarget({
                              kind: 'RESTORE_POST',
                              postId: r.postId!,
                              postTitle: r.postTitle || `Bài viết #${r.postId}`,
                              action: 'RESTORE',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Khôi phục Bài viết</span>
                        </button>
                      )}

                      {isTargetHiddenOrDeleted && r.targetType === 'COMMENT' && r.commentId && (
                        <button
                          type="button"
                          onClick={() =>
                            setModerationTarget({
                              kind: 'RESTORE_COMMENT',
                              commentId: r.commentId!,
                              commentSnippet: r.commentSnippet || `Bình luận #${r.commentId}`,
                              action: 'RESTORE',
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Khôi phục Bình luận</span>
                        </button>
                      )}

                      {r.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleDismissReport(r.reportId)}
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
                                setModerationTarget({
                                  kind: 'REPORT_RESOLVE',
                                  reportId: r.reportId,
                                  targetTitle: (r.targetType === 'POST' ? r.postTitle : r.commentSnippet) || `Báo cáo #${r.reportId}`,
                                  targetLabel: r.targetType === 'POST' ? 'bài viết' : 'bình luận',
                                  action: 'HIDE',
                                })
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
                              setModerationTarget({
                                kind: 'REPORT_RESOLVE',
                                reportId: r.reportId,
                                targetTitle: (r.targetType === 'POST' ? r.postTitle : r.commentSnippet) || `Báo cáo #${r.reportId}`,
                                targetLabel: r.targetType === 'POST' ? 'bài viết' : 'bình luận',
                                action: 'DELETE',
                              })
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
                      {p.latestModeration?.appealStatus === 'PENDING' && (
                        <span className="text-[10px] font-bold text-indigo-300 bg-indigo-500/20 px-2.5 py-0.5 rounded-full border border-indigo-500/30">
                          Có giải trình mới
                        </span>
                      )}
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
                              setModerationTarget({
                                kind: 'POST_STATUS',
                                postId: p.postId,
                                postTitle: p.title,
                                action: 'HIDE',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 transition-all text-xs font-semibold flex items-center gap-1 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            <span>Ẩn</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setModerationTarget({
                                kind: 'RESTORE_POST',
                                postId: p.postId,
                                postTitle: p.title,
                                action: 'RESTORE',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all text-xs font-semibold flex items-center gap-1 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Khôi phục</span>
                          </button>
                        )}

                        {p.status !== 'DELETED' && (
                          <button
                            type="button"
                            onClick={() =>
                              setModerationTarget({
                                kind: 'POST_STATUS',
                                postId: p.postId,
                                postTitle: p.title,
                                action: 'DELETE',
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/30 transition-all text-xs font-semibold flex items-center gap-1 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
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

      {/* ========================================================================= */}
      {/* SUB-TAB 3: CHỜ GIẢI TRÌNH (APPEALS MANAGEMENT)                           */}
      {/* ========================================================================= */}
      {activeSubTab === 'appeals' && (
        <ForumAppealList
          appeals={appeals}
          loading={loadingAppeals}
          statusFilter={appealStatusFilter}
          page={appealPage}
          totalPages={appealTotalPages}
          totalItems={appealTotalItems}
          onStatusFilterChange={(status) => {
            setAppealStatusFilter(status);
            setAppealPage(1);
          }}
          onPageChange={setAppealPage}
          onRefresh={fetchAppeals}
          onSelectAppeal={(appeal) => setSelectedAppeal(appeal)}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: REPORT DETAIL MODAL                                             */}
      {/* ========================================================================= */}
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

              {renderModerationBox(detailReport.latestModeration)}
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

              <div className="flex flex-wrap items-center gap-2 max-md:min-w-0 max-md:flex-wrap max-md:max-w-full max-md:grid max-md:grid-cols-2 max-md:w-full">
                {(detailReport.targetStatus === 'HIDDEN_BY_ADMIN' || detailReport.targetStatus === 'HIDDEN_BY_REPORTS' || detailReport.targetStatus === 'DELETED') && detailReport.postId && (
                  <button
                    type="button"
                    onClick={() =>
                      setModerationTarget({
                        kind: 'RESTORE_POST',
                        postId: detailReport.postId!,
                        postTitle: detailReport.postTitle || `Bài viết #${detailReport.postId}`,
                        action: 'RESTORE',
                      })
                    }
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Khôi phục Bài viết</span>
                  </button>
                )}

                {detailReport.status === 'PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleDismissReport(detailReport.reportId)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      <span>Bỏ qua báo cáo</span>
                    </button>

                    {detailReport.targetStatus !== 'HIDDEN_BY_ADMIN' && detailReport.targetStatus !== 'HIDDEN_BY_REPORTS' && (
                      <button
                        type="button"
                        onClick={() =>
                          setModerationTarget({
                            kind: 'REPORT_RESOLVE',
                            reportId: detailReport.reportId,
                            targetTitle: (detailReport.targetType === 'POST' ? detailReport.postTitle : detailReport.commentSnippet) || `Báo cáo #${detailReport.reportId}`,
                            targetLabel: detailReport.targetType === 'POST' ? 'bài viết' : 'bình luận',
                            action: 'HIDE',
                          })
                        }
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                      >
                        <AlertTriangle className="h-4 w-4" />
                        <span>Ẩn nội dung</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setModerationTarget({
                          kind: 'REPORT_RESOLVE',
                          reportId: detailReport.reportId,
                          targetTitle: (detailReport.targetType === 'POST' ? detailReport.postTitle : detailReport.commentSnippet) || `Báo cáo #${detailReport.reportId}`,
                          targetLabel: detailReport.targetType === 'POST' ? 'bài viết' : 'bình luận',
                          action: 'DELETE',
                        })
                      }
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/30 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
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

              {renderModerationBox(detailPost.latestModeration)}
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
                      setModerationTarget({
                        kind: 'POST_STATUS',
                        postId: detailPost.postId,
                        postTitle: detailPost.title,
                        action: 'HIDE',
                      })
                    }
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                  >
                    <AlertTriangle className="h-4 w-4" />
                    <span>Ẩn bài viết</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setModerationTarget({
                        kind: 'RESTORE_POST',
                        postId: detailPost.postId,
                        postTitle: detailPost.title,
                        action: 'RESTORE',
                      })
                    }
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Khôi phục bài viết</span>
                  </button>
                )}

                {detailPost.status !== 'DELETED' && (
                  <button
                    type="button"
                    onClick={() =>
                      setModerationTarget({
                        kind: 'POST_STATUS',
                        postId: detailPost.postId,
                        postTitle: detailPost.title,
                        action: 'DELETE',
                      })
                    }
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/30 transition-all flex items-center gap-1.5 max-md:min-w-0 max-md:flex-wrap max-md:min-h-[44px] max-md:justify-center max-md:px-2"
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

      {/* ========================================================================= */}
      {/* MODAL 3: CUSTOM MODERATION CONFIRMATION & REASON MODAL                    */}
      {/* ========================================================================= */}
      <ModerationActionModal
        isOpen={Boolean(moderationTarget)}
        action={(moderationTarget?.action || 'HIDE') as ModerationModalAction}
        targetTitle={
          moderationTarget
            ? moderationTarget.kind === 'REPORT_RESOLVE'
              ? moderationTarget.targetTitle
              : moderationTarget.kind === 'RESTORE_COMMENT'
              ? moderationTarget.commentSnippet
              : moderationTarget.postTitle
            : undefined
        }
        targetLabel={
          moderationTarget?.kind === 'REPORT_RESOLVE'
            ? moderationTarget.targetLabel
            : moderationTarget?.kind === 'RESTORE_COMMENT'
            ? 'bình luận'
            : 'bài viết'
        }
        isLoading={isModerationSubmitting}
        onConfirm={handleConfirmModerationAction}
        onClose={() => {
          if (!isModerationSubmitting) setModerationTarget(null);
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL 4: APPEAL REVIEW MODAL (XÉT DUYỆT GIẢI TRÌNH)                      */}
      {/* ========================================================================= */}
      <ForumAppealReviewModal
        isOpen={Boolean(selectedAppeal)}
        appeal={selectedAppeal}
        isSubmitting={isAppealSubmitting}
        onApprove={handleApproveAppeal}
        onReject={handleRejectAppeal}
        onClose={() => {
          if (!isAppealSubmitting) setSelectedAppeal(null);
        }}
      />
    </div>
  );
};
