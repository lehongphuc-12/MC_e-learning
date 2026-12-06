import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Archive,
  BookOpen,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  Gift,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Star,
  User,
  XCircle,
} from 'lucide-react';
import {
  AdminCourse,
  CourseDeletionRequest,
  CourseGiftCandidate,
  CourseGiftPolicy,
} from '../types/adminTypes';
import { adminApi } from '../services/adminApi';

interface AdminCoursesTabProps {
  courses: AdminCourse[];
  deletionRequests: CourseDeletionRequest[];
  onReviewDeletionRequest: (requestId: number, approve: boolean, note: string) => void;
  onReviewCourse: (course: AdminCourse) => void;
  onApproveCourse: (courseId: string) => void;
  onRejectCourse: (courseId: string, reason: string) => void;
  onToggleFeatured: (courseId: string, currentFeatured: boolean) => void;
  onRestoreCourse: (courseId: string) => void;
  onRefresh?: () => void;
}

export const AdminCoursesTab: React.FC<AdminCoursesTabProps> = ({
  courses,
  deletionRequests,
  onReviewDeletionRequest,
  onReviewCourse,
  onApproveCourse,
  onRejectCourse,
  onToggleFeatured,
  onRestoreCourse,
  onRefresh,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'pending' | 'approved' | 'archived' | 'gift-policy'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectingCourseId, setRejectingCourseId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deletionNotes, setDeletionNotes] = useState<Record<number, string>>({});

  const [giftPolicy, setGiftPolicy] = useState<CourseGiftPolicy>({
    giftCourseId: null,
    giftCourseTitle: null,
    isActive: false,
  });
  const [giftCandidates, setGiftCandidates] = useState<CourseGiftCandidate[]>([]);
  const [giftLoading, setGiftLoading] = useState(true);
  const [giftSaving, setGiftSaving] = useState(false);
  const [giftMessage, setGiftMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([
      adminApi.getCourseGiftPolicy(),
      adminApi.getCourseGiftCandidates(),
    ])
      .then(([policy, candidates]) => {
        if (!isCurrent) return;
        setGiftPolicy(policy);
        setGiftCandidates(candidates);
      })
      .catch((error) => {
        if (isCurrent) {
          setGiftMessage(
            error instanceof Error
              ? error.message
              : 'Không tải được cấu hình khóa tặng.'
          );
        }
      })
      .finally(() => {
        if (isCurrent) setGiftLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const handleSaveGiftPolicy = async () => {
    setGiftSaving(true);
    setGiftMessage(null);
    try {
      const saved = await adminApi.updateCourseGiftPolicy(giftPolicy);
      setGiftPolicy(saved);
      setGiftMessage(
        saved.isActive
          ? `Đã bật tặng kèm khóa “${saved.giftCourseTitle}” cho các khóa trả phí.`
          : 'Đã tắt cấp quyền tặng mới. Các quyền đã cấp vẫn được giữ đến khi hết hạn hoặc bị thu hồi theo chính sách.'
      );
    } catch (error) {
      setGiftMessage(
        error instanceof Error
          ? error.message
          : 'Không thể lưu cấu hình khóa tặng.'
      );
    } finally {
      setGiftSaving(false);
    }
  };

  const handleRemoveGiftCourse = async () => {
    if (!giftPolicy.giftCourseId) return;
    if (!window.confirm('Gỡ khóa học khỏi chính sách quà tặng? Quyền đã cấp cho học viên hiện tại vẫn được giữ.')) return;

    setGiftSaving(true);
    setGiftMessage(null);
    try {
      const saved = await adminApi.updateCourseGiftPolicy({ giftCourseId: null, isActive: false });
      setGiftPolicy(saved);
      setGiftMessage('Đã gỡ khóa khỏi chính sách tặng. Quyền đã cấp cho học viên hiện tại vẫn được giữ đến khi hết hạn hoặc bị thu hồi theo chính sách.');
    } catch (error) {
      setGiftMessage(error instanceof Error ? error.message : 'Không thể gỡ khóa khỏi chính sách tặng.');
    } finally {
      setGiftSaving(false);
    }
  };

  const handleRefreshClick = async () => {
    if (!onRefresh) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setIsRefreshing(false), 400);
    }
  };

  const pendingCourses = courses.filter((c) => c.status === 'pending');
  const approvedCourses = courses.filter((c) => c.status === 'published');
  const archivedCourses = courses.filter((c) => c.status === 'archived');

  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.instructorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.category.toLowerCase().includes(searchTerm.toLowerCase());

    if (activeSubTab === 'pending') return matchesSearch && c.status === 'pending';
    if (activeSubTab === 'approved') return matchesSearch && c.status === 'published';
    return matchesSearch && c.status === 'archived';
  });

  const formatDate = (iso?: string) => {
    if (!iso) return 'N/A';
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleConfirmReject = (courseId: string) => {
    if (!rejectReason.trim()) return;
    onRejectCourse(courseId, rejectReason.trim());
    setRejectingCourseId(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6 max-md:min-w-0 max-md:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 max-md:flex-col max-md:items-stretch max-md:gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight flex items-center gap-2.5 max-md:text-xl max-md:items-start max-md:leading-snug">
            <BookOpen className="w-6 h-6 text-purple-500 max-md:shrink-0" />
            <span>Quản lý & kiểm duyệt khóa học</span>
          </h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Xem xét khóa học mới, bản cập nhật từ giảng viên và các yêu cầu xóa khóa học.
          </p>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={handleRefreshClick}
            disabled={isRefreshing}
            aria-label="Làm mới danh sách khóa học"
            className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-xs font-semibold text-[var(--admin-text-primary)] border border-[var(--admin-border)] transition-colors cursor-pointer max-md:w-full max-md:min-h-11 max-md:justify-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-purple-500 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Đang làm mới...' : 'Làm mới danh sách'}</span>
          </button>
        )}
      </div>

      {/* Deletion Requests */}
      {deletionRequests.length > 0 && (
        <section
          style={{ backgroundColor: 'var(--admin-accent-rose-bg)' }}
          className="rounded-2xl border border-rose-500/30 p-5 space-y-4 max-md:p-3 max-md:min-w-0 max-md:[overflow-wrap:anywhere]"
        >
          <div>
            <h2
              style={{ color: 'var(--admin-accent-rose)' }}
              className="text-base font-bold"
            >
              Yêu cầu xóa khóa học ({deletionRequests.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
              Khóa học được lưu trữ ngay khi gửi yêu cầu. Chỉ xóa vĩnh viễn nếu chưa có học viên, giao dịch hoặc kết quả học tập.
            </p>
          </div>
          {deletionRequests.map((item) => {
            const hasHistory =
              item.enrollmentCount +
                item.paymentItemCount +
                item.speakingSubmissionCount +
                item.quizAttemptCount >
              0;
            return (
              <article
                key={item.requestId}
                className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-4 space-y-3 max-md:p-3 max-md:min-w-0"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-[var(--admin-text-primary)]">
                      {item.courseTitle}
                    </h3>
                    <p className="text-xs text-[var(--admin-text-secondary)]">
                      Giảng viên: {item.instructorName} · {formatDate(item.requestedAt)}
                    </p>
                  </div>
                  <p className="max-w-xl text-xs text-[var(--admin-text-secondary)]">
                    Lý do: {item.reason}
                  </p>
                </div>
                <p
                  style={{
                    color: hasHistory
                      ? 'var(--admin-accent-amber)'
                      : 'var(--admin-accent-emerald)',
                  }}
                  className="text-xs font-medium"
                >
                  Lịch sử: {item.enrollmentCount} lượt ghi danh, {item.paymentItemCount} mục thanh toán, {item.speakingSubmissionCount} bài nộp, {item.quizAttemptCount} lượt làm quiz.
                  {hasHistory
                    ? ' Không thể xóa vĩnh viễn; hãy từ chối để giữ khóa ở trạng thái lưu trữ.'
                    : ' Chưa phát hiện lịch sử; có thể duyệt xóa vĩnh viễn.'}
                </p>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={deletionNotes[item.requestId] ?? ''}
                  onChange={(event) =>
                    setDeletionNotes((current) => ({
                      ...current,
                      [item.requestId]: event.target.value,
                    }))
                  }
                  placeholder="Ghi chú cho giảng viên (bắt buộc nếu từ chối)..."
                  className="w-full rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-bg-canvas)] p-2.5 text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] max-md:text-base"
                />
                <div className="flex justify-end gap-2 max-md:grid max-md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      onReviewDeletionRequest(
                        item.requestId,
                        false,
                        deletionNotes[item.requestId] ?? ''
                      )
                    }
                    disabled={!(deletionNotes[item.requestId] ?? '').trim()}
                    className="rounded-lg bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-3 py-2 text-xs font-semibold text-[var(--admin-text-primary)] border border-[var(--admin-border)] disabled:opacity-40 max-md:min-h-11 cursor-pointer"
                  >
                    Từ chối, giữ lưu trữ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onReviewDeletionRequest(
                        item.requestId,
                        true,
                        deletionNotes[item.requestId] ?? ''
                      )
                    }
                    disabled={hasHistory}
                    className="rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 max-md:min-h-11 cursor-pointer"
                    title={
                      hasHistory
                        ? 'Có lịch sử học tập/thanh toán'
                        : 'Xóa khóa học và lên lịch dọn file R2'
                    }
                  >
                    Duyệt xóa vĩnh viễn
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Trạng thái khóa học"
        className="flex flex-wrap border-b border-[var(--admin-border)] gap-2 max-md:grid max-md:grid-cols-2 max-md:gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'pending'}
          onClick={() => setActiveSubTab('pending')}
          style={
            activeSubTab === 'pending'
              ? {
                  backgroundColor: 'var(--admin-accent-amber-bg)',
                  color: 'var(--admin-accent-amber)',
                }
              : undefined
          }
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors cursor-pointer ${
            activeSubTab === 'pending'
              ? 'border-amber-500 rounded-t-xl'
              : 'border-transparent text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
          } max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <Clock className="w-4 h-4" />
          <span>Chờ duyệt</span>
          <span
            style={{
              backgroundColor: 'var(--admin-accent-amber-bg)',
              color: 'var(--admin-accent-amber)',
            }}
            className="px-2 py-0.5 text-xs rounded-full font-bold tabular-nums"
          >
            {pendingCourses.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'approved'}
          onClick={() => setActiveSubTab('approved')}
          style={
            activeSubTab === 'approved'
              ? {
                  backgroundColor: 'var(--admin-accent-emerald-bg)',
                  color: 'var(--admin-accent-emerald)',
                }
              : undefined
          }
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors cursor-pointer ${
            activeSubTab === 'approved'
              ? 'border-emerald-500 rounded-t-xl'
              : 'border-transparent text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
          } max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <CheckCircle className="w-4 h-4" />
          <span>Đã duyệt</span>
          <span
            style={{
              backgroundColor: 'var(--admin-accent-emerald-bg)',
              color: 'var(--admin-accent-emerald)',
            }}
            className="px-2 py-0.5 text-xs rounded-full font-bold tabular-nums"
          >
            {approvedCourses.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'archived'}
          onClick={() => setActiveSubTab('archived')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors cursor-pointer ${
            activeSubTab === 'archived'
              ? 'border-[var(--admin-border-strong)] text-[var(--admin-text-primary)] bg-[var(--admin-bg-subtle)] rounded-t-xl'
              : 'border-transparent text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
          } max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <Archive className="w-4 h-4" />
          <span>Đã lưu trữ</span>
          <span className="px-2 py-0.5 text-xs rounded-full bg-[var(--admin-bg-control)] text-[var(--admin-text-primary)] font-bold tabular-nums">
            {archivedCourses.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'gift-policy'}
          onClick={() => setActiveSubTab('gift-policy')}
          style={
            activeSubTab === 'gift-policy'
              ? {
                  backgroundColor: 'var(--admin-accent-purple-bg)',
                  color: 'var(--admin-accent-purple)',
                }
              : undefined
          }
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-colors cursor-pointer ${
            activeSubTab === 'gift-policy'
              ? 'border-purple-500 rounded-t-xl'
              : 'border-transparent text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
          } max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <Gift className="w-4 h-4" />
          <span>Ưu đãi tặng khóa AI</span>
        </button>
      </div>

      {activeSubTab === 'gift-policy' ? (
        <section className="p-6 rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] space-y-4 max-w-4xl">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
              <Gift className="w-4 h-4 text-amber-500" />
              <span>Ưu đãi tặng khóa AI khi mua khóa trả phí</span>
            </h2>
            <p className="text-xs leading-relaxed text-[var(--admin-text-secondary)]">
              Chọn một khóa AI đã xuất bản và đang bán. Khi học viên thanh toán thành công một khóa trả phí khác, hệ thống sẽ tự động cấp quyền vào khóa AI này; quyền tặng gắn với khóa đã mua và được thu hồi khi chứng chỉ khóa đó được cấp.
            </p>
            <p className="text-xs leading-relaxed text-[var(--admin-text-secondary)]">
              Gỡ khóa tại đây chỉ dừng việc cấp quà cho giao dịch mới; quyền đã cấp cho học viên hiện tại vẫn được giữ.
            </p>
          </div>

          {giftLoading ? (
            <p className="text-sm text-[var(--admin-text-secondary)]">
              Đang tải cấu hình…
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end">
                <div>
                  <label
                    htmlFor="gift-ai-course"
                    className="block text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-1.5"
                  >
                    Khóa AI được tặng
                  </label>
                  <select
                    id="gift-ai-course"
                    value={giftPolicy.giftCourseId ?? ''}
                    onChange={(event) =>
                      setGiftPolicy({
                        ...giftPolicy,
                        giftCourseId: event.target.value
                          ? Number(event.target.value)
                          : null,
                      })
                    }
                    className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl px-4 py-2.5 text-sm text-[var(--admin-text-primary)] focus:outline-hidden focus:border-purple-500 transition-colors"
                  >
                    <option value="">Chọn khóa đã xuất bản và có phí</option>
                    {giftCandidates.map((candidate) => (
                      <option key={candidate.courseId} value={candidate.courseId}>
                        {candidate.title} —{' '}
                        {candidate.price.toLocaleString('vi-VN')} VNĐ
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-sm text-[var(--admin-text-primary)] pb-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={giftPolicy.isActive}
                    onChange={(event) =>
                      setGiftPolicy({
                        ...giftPolicy,
                        isActive: event.target.checked,
                      })
                    }
                  />
                  <span>Bật cấp quyền tặng</span>
                </label>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <Gift className="h-4 w-4 text-amber-600" />
                    <span>Khóa đang được cấu hình làm quà</span>
                  </div>
                  {giftPolicy.giftCourseId && (
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      giftPolicy.isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}>
                      {giftPolicy.isActive ? <CheckCircle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                      {giftPolicy.isActive ? 'Đang cấp quà' : 'Đang tạm dừng'}
                    </span>
                  )}
                </div>
                {giftPolicy.giftCourseId ? (
                  <div className="mt-3 rounded-xl border border-amber-100 bg-white px-4 py-3">
                    <p className="font-semibold text-slate-900">
                      {giftCandidates.find((course) => course.courseId === giftPolicy.giftCourseId)?.title ??
                        giftPolicy.giftCourseTitle ?? `Khóa học #${giftPolicy.giftCourseId}`}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {(() => {
                        const selected = giftCandidates.find((course) => course.courseId === giftPolicy.giftCourseId);
                        return selected
                          ? `${selected.price.toLocaleString('vi-VN')} VNĐ · Giảng viên: ${selected.instructorName}`
                          : 'Khóa hiện không nằm trong danh sách khóa đủ điều kiện mới; cấu hình quà hiện tại vẫn được giữ.';
                      })()}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-600">
                    Chưa có khóa nào được cấu hình làm quà tặng.
                  </p>
                )}
              </div>

              {giftMessage && (
                <p
                  role="status"
                  style={{ color: 'var(--admin-accent-blue)' }}
                  className="text-xs font-medium"
                >
                  {giftMessage}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {giftPolicy.giftCourseId && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveGiftCourse()}
                    disabled={giftSaving}
                    className="px-4 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 disabled:opacity-50 text-rose-700 font-semibold text-sm transition-colors cursor-pointer"
                  >
                    Gỡ khóa quà tặng
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleSaveGiftPolicy()}
                  disabled={
                    giftSaving || (giftPolicy.isActive && !giftPolicy.giftCourseId)
                  }
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
                >
                  {giftSaving ? 'Đang lưu…' : 'Lưu chính sách tặng'}
                </button>
              </div>
            </>
          )}
        </section>
      ) : (
        <>
          {/* Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between bg-[var(--admin-bg-surface)] p-4 rounded-2xl border border-[var(--admin-border)] max-md:p-3 max-md:min-w-0">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm tên khóa học, giảng viên hoặc thể loại..."
            aria-label="Tìm tên khóa học, giảng viên hoặc thể loại"
            className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl pl-9 pr-4 py-2 text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-purple-500 max-md:text-base max-md:min-h-11"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto max-md:overflow-x-visible">
          <table className="w-full text-left text-xs text-[var(--admin-text-secondary)] max-md:block max-md:min-w-0">
            <thead className="bg-[var(--admin-bg-subtle)] text-[var(--admin-text-secondary)] uppercase text-[11px] font-bold tracking-wider border-b border-[var(--admin-border)] max-md:hidden">
              <tr>
                <th className="px-6 py-3.5">Tên khóa học</th>
                <th className="px-6 py-3.5">Giảng viên</th>
                <th className="px-6 py-3.5">Ghi chú giảng viên</th>
                <th className="px-6 py-3.5">Mốc thời gian</th>
                {activeSubTab === 'approved' && <th className="px-6 py-3.5">Nổi bật</th>}
                <th className="px-6 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)] max-md:block max-md:space-y-3 max-md:divide-y-0 max-md:p-2">
              {filteredCourses.length === 0 ? (
                <tr className="max-md:block">
                  <td
                    colSpan={activeSubTab === 'approved' ? 6 : 5}
                    className="px-6 py-12 text-center text-[var(--admin-text-muted)] max-md:block max-md:px-3"
                  >
                    <BookOpen className="w-7 h-7 mx-auto mb-2 opacity-50" />
                    <p>
                      {activeSubTab === 'archived'
                        ? 'Chưa có khóa học nào được lưu trữ.'
                        : 'Chưa có khóa học nào trong danh mục này.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course) => (
                  <tr
                    key={course.id}
                    className="hover:bg-[var(--admin-bg-hover)] transition-colors max-md:block max-md:rounded-xl max-md:border max-md:border-[var(--admin-border)] max-md:p-3 max-md:[overflow-wrap:anywhere]"
                  >
                    <td className="px-6 py-4 max-w-xs max-md:block max-md:max-w-none max-md:px-0 max-md:py-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            style={{
                              backgroundColor: 'var(--admin-accent-purple-bg)',
                              color: 'var(--admin-accent-purple)',
                            }}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-purple-500/20"
                          >
                            {course.category}
                          </span>
                          {activeSubTab === 'archived' && (
                            <span className="text-[10px] font-bold text-[var(--admin-text-secondary)] bg-[var(--admin-bg-control)] px-2 py-0.5 rounded-md border border-[var(--admin-border)]">
                              Đã lưu trữ
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-[var(--admin-text-primary)] text-sm line-clamp-2 mt-1">
                          {course.title}
                        </p>
                        <p
                          style={{ color: 'var(--admin-accent-amber)' }}
                          className="text-xs font-bold mt-1 tabular-nums"
                        >
                          {course.price
                            ? `${course.price.toLocaleString('vi-VN')} VNĐ`
                            : 'Miễn phí'}
                        </p>
                      </div>
                    </td>

                    <td className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-[var(--admin-text-muted)] max-md:before:content-['Giảng_viên']">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                        <div>
                          <p className="font-medium text-[var(--admin-text-primary)]">
                            {course.instructorName}
                          </p>
                          <p className="text-[11px] text-[var(--admin-text-muted)]">
                            {course.instructorEmail}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 max-w-xs max-md:block max-md:max-w-none max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-[var(--admin-text-muted)] max-md:before:content-['Ghi_chú_giảng_viên']">
                      {course.submissionNote ? (
                        <div className="bg-[var(--admin-bg-canvas)] p-2.5 rounded-xl border border-[var(--admin-border)] text-[var(--admin-text-secondary)] text-xs flex items-start gap-2">
                          <FileText className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <span className="italic line-clamp-2">
                            {course.submissionNote}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[var(--admin-text-muted)] text-xs italic">
                          Không có ghi chú
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 space-y-1 tabular-nums max-md:block max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-[var(--admin-text-muted)] max-md:before:content-['Mốc_thời_gian']">
                      <div className="flex items-center gap-1.5 text-[var(--admin-text-secondary)]">
                        {activeSubTab === 'archived' ? (
                          <Archive className="w-3 h-3 text-[var(--admin-text-muted)]" />
                        ) : (
                          <Calendar className="w-3 h-3 text-[var(--admin-text-muted)]" />
                        )}
                        <span>
                          {activeSubTab === 'archived' ? 'Lưu trữ/cập nhật:' : 'Gửi:'}{' '}
                          {formatDate(
                            activeSubTab === 'archived'
                              ? course.updatedAt
                              : course.submittedAt || course.submittedDate
                          )}
                        </span>
                      </div>
                      {course.approvedAt && (
                        <div
                          style={{ color: 'var(--admin-accent-emerald)' }}
                          className="flex items-center gap-1.5 font-semibold"
                        >
                          <CheckCircle className="w-3 h-3" />
                          <span>Duyệt: {formatDate(course.approvedAt)}</span>
                        </div>
                      )}
                      {course.approvedByName && (
                        <p className="text-[11px] text-[var(--admin-text-muted)]">
                          Bởi Admin: {course.approvedByName}
                        </p>
                      )}
                    </td>

                    {activeSubTab === 'approved' && (
                      <td className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-[var(--admin-text-muted)] max-md:before:content-['Nổi_bật']">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleFeatured(course.id, !!course.featured)
                          }
                          aria-label={
                            course.featured
                              ? `Bỏ nổi bật khóa học ${course.title}`
                              : `Đánh dấu nổi bật khóa học ${course.title}`
                          }
                          aria-pressed={!!course.featured}
                          style={
                            course.featured
                              ? {
                                  backgroundColor: 'var(--admin-accent-amber-bg)',
                                  color: 'var(--admin-accent-amber)',
                                }
                              : undefined
                          }
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            course.featured
                              ? 'border-amber-500/30'
                              : 'bg-[var(--admin-bg-control)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text-primary)]'
                          } max-md:min-h-11 max-md:min-w-11`}
                          title="Đánh dấu khóa học nổi bật"
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      </td>
                    )}

                    <td className="px-6 py-4 text-right max-md:block max-md:px-0 max-md:py-2 max-md:text-left">
                      <div className="flex items-center justify-end gap-2 max-md:flex-wrap max-md:justify-start">
                        <button
                          type="button"
                          onClick={() => onReviewCourse(course)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] text-xs font-medium transition-colors cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-500" />
                          <span>Xem chi tiết</span>
                        </button>

                        {course.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onApproveCourse(course.id)}
                              style={{
                                backgroundColor: 'var(--admin-accent-emerald-bg)',
                                color: 'var(--admin-accent-emerald)',
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/30 text-xs font-bold transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Duyệt ngay</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setRejectingCourseId(course.id);
                                setRejectReason('');
                              }}
                              style={{
                                backgroundColor: 'var(--admin-accent-rose-bg)',
                                color: 'var(--admin-accent-rose)',
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-500/30 text-xs font-bold transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Từ chối</span>
                            </button>
                          </>
                        )}

                        {course.status === 'archived' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Khôi phục “${course.title}” về bản nháp? Khóa học sẽ chưa được hiển thị công khai; giảng viên cần cập nhật và gửi duyệt lại.`
                                )
                              ) {
                                onRestoreCourse(course.id);
                              }
                            }}
                            style={{
                              backgroundColor: 'var(--admin-accent-blue-bg)',
                              color: 'var(--admin-accent-blue)',
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-500/30 text-xs font-bold transition-opacity hover:opacity-85 cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                            title="Khôi phục về bản nháp để giảng viên chỉnh sửa và gửi duyệt lại"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Khôi phục bản nháp</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Reject Modal */}
      {rejectingCourseId && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 max-md:p-3 max-md:overflow-y-auto">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-course-title"
            className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl max-md:p-4 max-md:max-h-[calc(100dvh_-_24px)] max-md:overflow-y-auto"
          >
            <div
              id="reject-course-title"
              style={{ color: 'var(--admin-accent-rose)' }}
              className="flex items-center gap-2 font-bold text-base"
            >
              <AlertCircle className="w-5 h-5" />
              <span>Nhập lý do từ chối khóa học</span>
            </div>
            <p className="text-xs text-[var(--admin-text-secondary)]">
              Lý do này sẽ được gửi tới giảng viên để họ biết thông tin cụ thể và tiến hành chỉnh sửa lại.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Video bài 2 bị lỗi âm thanh, thông tin mô tả chưa đầy đủ..."
              className="w-full bg-[var(--admin-bg-canvas)] border border-[var(--admin-border-strong)] rounded-xl p-3 text-xs text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-none focus:border-rose-500 max-md:text-base"
            />
            <div className="flex justify-end gap-2 pt-2 max-md:flex-wrap">
              <button
                type="button"
                onClick={() => setRejectingCourseId(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] text-[var(--admin-text-primary)] border border-[var(--admin-border)] text-xs font-medium cursor-pointer max-md:min-h-11"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={!rejectReason.trim()}
                onClick={() => handleConfirmReject(rejectingCourseId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50 transition-colors cursor-pointer max-md:min-h-11"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi phản hồi từ chối</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
