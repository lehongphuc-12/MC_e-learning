import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CreditCard,
  History,
  LifeBuoy,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { ActivityLogItem } from '../types/adminTypes';

const categories = [
  { value: '', label: 'Tất cả', icon: Activity },
  { value: 'COURSES', label: 'Khóa học', icon: BookOpen },
  { value: 'USERS', label: 'Tài khoản', icon: Users },
  { value: 'PAYMENTS_ACCESS', label: 'Thanh toán & quyền học', icon: CreditCard },
  { value: 'MODERATION', label: 'Kiểm duyệt', icon: ShieldAlert },
  { value: 'SUPPORT', label: 'Hỗ trợ', icon: LifeBuoy },
  { value: 'SYSTEM_SETTINGS', label: 'Cấu hình hệ thống', icon: Settings2 },
  { value: 'SYSTEM', label: 'Khác', icon: CircleHelp },
];

const actionLabels: Record<string, string> = {
  COURSE_INSTRUCTOR_ASSIGNED: 'Phân công giảng viên',
  COURSE_SUBMITTED_FOR_APPROVAL: 'Gửi khóa học chờ duyệt',
  COURSE_APPROVED: 'Duyệt khóa học',
  COURSE_REJECTED: 'Từ chối khóa học',
  COURSE_RESTORED: 'Khôi phục khóa học',
  COURSE_DELETE_APPROVED: 'Chấp nhận xóa khóa học',
  COURSE_DELETE_REJECTED: 'Từ chối yêu cầu xóa khóa học',
  GIFT_POLICY_UPDATED: 'Cập nhật chính sách khóa học tặng',
  USER_STATUS_UPDATED: 'Cập nhật trạng thái tài khoản',
  USER_UPDATED: 'Cập nhật tài khoản',
  SETTINGS_UPDATED: 'Cập nhật cấu hình hệ thống',
  FORUM_REPORT_RESOLVED: 'Xử lý báo cáo diễn đàn',
  FORUM_POST_RESTORED: 'Khôi phục bài viết',
  FORUM_POST_STATUS_UPDATED: 'Cập nhật trạng thái bài viết',
  FORUM_COMMENT_RESTORED: 'Khôi phục bình luận',
  FORUM_COMMENT_STATUS_UPDATED: 'Cập nhật trạng thái bình luận',
  COURSE_REVIEW_REPORT_RESOLVED: 'Xử lý báo cáo đánh giá',
  COURSE_REVIEW_REPORT_STARTED: 'Bắt đầu xử lý báo cáo đánh giá',
  COURSE_REVIEW_MODERATED: 'Kiểm duyệt đánh giá',
  COURSE_REVIEWER_BLOCKED: 'Chặn quyền đánh giá',
  COURSE_REVIEWER_UNBLOCKED: 'Mở lại quyền đánh giá',
  ACCESS_EXTENSION_APPROVED: 'Duyệt gia hạn quyền học',
  ACCESS_EXTENSION_REJECTED: 'Từ chối gia hạn quyền học',
  PAYMENT_VERIFIED: 'Xác nhận thanh toán',
  SUPPORT_CREATED: 'Tạo yêu cầu hỗ trợ',
  SUPPORT_INTERNAL_NOTE: 'Thêm ghi chú nội bộ',
  SUPPORT_REPLY: 'Phản hồi yêu cầu hỗ trợ',
  SUPPORT_UPDATED: 'Cập nhật yêu cầu hỗ trợ',
};

const entityLabels: Record<string, string> = {
  COURSE: 'Khóa học',
  COURSE_DELETION_REQUEST: 'Yêu cầu xóa khóa học',
  USER: 'Tài khoản',
  PAYMENT: 'Giao dịch',
  ACCESS_EXTENSION_REQUEST: 'Yêu cầu gia hạn',
  FORUM_REPORT: 'Báo cáo diễn đàn',
  FORUM_POST: 'Bài viết',
  FORUM_COMMENT: 'Bình luận',
  COURSE_REVIEW_REPORT: 'Báo cáo đánh giá',
  COURSE_REVIEW: 'Đánh giá khóa học',
  COURSE_REVIEW_RESTRICTION: 'Quyền đánh giá',
  SUPPORT_REQUEST: 'Yêu cầu hỗ trợ',
  PLATFORM_SETTINGS: 'Cấu hình hệ thống',
  COURSE_GIFT_POLICY: 'Chính sách khóa học tặng',
};

const resultStyles: Record<
  string,
  { label: string; bgVar: string; colorVar: string; borderClass: string }
> = {
  SUCCESS: {
    label: 'Thành công',
    bgVar: 'var(--admin-accent-emerald-bg)',
    colorVar: 'var(--admin-accent-emerald)',
    borderClass: 'border-emerald-500/25',
  },
  FAILED: {
    label: 'Thất bại',
    bgVar: 'var(--admin-accent-rose-bg)',
    colorVar: 'var(--admin-accent-rose)',
    borderClass: 'border-rose-500/25',
  },
};

export const AdminActivityLogsTab: React.FC = () => {
  const [items, setItems] = useState<ActivityLogItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [category, setCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    adminApi
      .getActivityLogs(page, 25, category || undefined, search || undefined)
      .then((result) => {
        if (!active) return;
        const pages = Math.max(1, result?.totalPages ?? 1);
        setTotalPages(pages);
        setTotalItems(result?.totalItems ?? 0);
        if (page > pages) {
          setPage(pages);
          return;
        }
        setItems(result?.items ?? []);
      })
      .catch((e) => {
        console.error('Không tải được nhật ký hoạt động', e);
        if (active) {
          setError(true);
          setItems([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, category, search, refresh]);

  const changeCategory = (value: string) => {
    setPage(1);
    setCategory(value);
  };
  const labelForAction = (action: string) =>
    actionLabels[action] ?? action.replaceAll('_', ' ').toLowerCase();
  const labelForEntity = (entity: string) =>
    entityLabels[entity] ?? entity.replaceAll('_', ' ');
  const reload = () => setRefresh((v) => v + 1);

  return (
    <section className="@container w-full min-w-0 max-w-full space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-[var(--admin-text-primary)] sm:text-2xl flex items-center gap-2.5">
            <Activity className="h-5 w-5 text-blue-500 shrink-0" />
            <span>Nhật ký hoạt động</span>
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-[var(--admin-text-secondary)]">
            Lọc theo nghiệp vụ hoặc tìm theo người dùng, nội dung và mã đối tượng.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-4 text-sm font-semibold text-[var(--admin-text-primary)] disabled:opacity-50 sm:w-auto cursor-pointer transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Tải lại</span>
        </button>
      </div>

      <div className="min-w-0 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-3 sm:p-4 lg:p-5">
        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <label className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl border border-[var(--admin-border-strong)] bg-[var(--admin-bg-canvas)] px-3 focus-within:border-blue-500 @3xl:max-w-lg lg:@3xl:max-w-none lg:@3xl:flex-1">
            <Search className="h-4 w-4 shrink-0 text-[var(--admin-text-muted)]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm nhật ký hoạt động..."
              className="min-w-0 flex-1 bg-transparent py-2 text-base text-[var(--admin-text-primary)] outline-none placeholder:text-[var(--admin-text-muted)]"
              aria-label="Tìm nhật ký hoạt động"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Xóa tìm kiếm"
                className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] cursor-pointer"
              >
                <XCircle className="h-5 w-5" />
              </button>
            )}
          </label>
          <span
            className="shrink-0 text-sm text-[var(--admin-text-secondary)] tabular-nums"
            aria-live="polite"
          >
            {totalItems.toLocaleString('vi-VN')} hoạt động
          </span>
        </div>

        <label className="mt-3 block @3xl:hidden">
          <span className="mb-1.5 block text-xs font-semibold text-[var(--admin-text-secondary)]">
            Nhóm nghiệp vụ
          </span>
          <select
            value={category}
            onChange={(e) => changeCategory(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--admin-border-strong)] bg-[var(--admin-bg-canvas)] px-3 text-base text-[var(--admin-text-primary)]"
          >
            {categories.map((c) => (
              <option key={c.value || 'all'} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <div
          className="mt-4 hidden flex-wrap gap-2 @3xl:flex lg:@3xl:grid lg:@3xl:grid-cols-4"
          aria-label="Nhóm nhật ký"
        >
          {categories.map(({ value, label, icon: Icon }) => (
            <button
              key={value || 'all'}
              type="button"
              aria-pressed={category === value}
              onClick={() => changeCategory(value)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors cursor-pointer lg:@3xl:min-w-0 lg:@3xl:justify-center lg:@3xl:text-center lg:@3xl:py-2 ${
                category === value
                  ? 'bg-blue-600 text-white'
                  : 'border border-[var(--admin-border)] bg-[var(--admin-bg-canvas)] text-[var(--admin-text-secondary)] hover:bg-[var(--admin-bg-hover)] hover:text-[var(--admin-text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <div
            role="status"
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-8 text-center text-[var(--admin-text-secondary)]"
          >
            <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-blue-500" />
            Đang tải nhật ký…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-6 text-center"
          >
            <p style={{ color: 'var(--admin-accent-rose)' }}>
              Không tải được nhật ký hoạt động.
            </p>
            <button
              type="button"
              onClick={reload}
              className="mt-3 min-h-11 rounded-xl bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] border border-[var(--admin-border)] px-4 text-sm font-semibold text-[var(--admin-text-primary)] cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-8 text-center">
            <History className="mx-auto h-9 w-9 text-[var(--admin-text-muted)]" />
            <p className="mt-3 font-semibold text-[var(--admin-text-primary)]">
              Không tìm thấy hoạt động
            </p>
            <p className="mt-1 text-sm text-[var(--admin-text-secondary)]">
              Thử đổi nhóm hoặc từ khóa tìm kiếm.
            </p>
          </div>
        ) : (
          <div className="space-y-3 @5xl:space-y-0 lg:@4xl:space-y-0 @5xl:divide-y lg:@4xl:divide-y @5xl:divide-[var(--admin-border)] lg:@4xl:divide-[var(--admin-border)] @5xl:overflow-hidden lg:@4xl:overflow-hidden @5xl:rounded-2xl lg:@4xl:rounded-2xl @5xl:border lg:@4xl:border @5xl:border-[var(--admin-border)] lg:@4xl:border-[var(--admin-border)] @5xl:bg-[var(--admin-bg-surface)] lg:@4xl:bg-[var(--admin-bg-surface)]">
            <div className="hidden grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.7fr)] gap-4 bg-[var(--admin-bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--admin-text-secondary)] @5xl:grid lg:@4xl:grid lg:@4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1.35fr)_minmax(0,1.8fr)] lg:@4xl:px-5">
              <span>Thời gian</span>
              <span>Người thực hiện</span>
              <span>Nghiệp vụ</span>
              <span>Nội dung & kết quả</span>
            </div>
            {items.map((item) => {
              const result = item.result?.toUpperCase() ?? '';
              const style = resultStyles[result] ?? {
                label: item.result || 'Đã ghi nhận',
                bgVar: 'var(--admin-bg-control)',
                colorVar: 'var(--admin-text-secondary)',
                borderClass: 'border-[var(--admin-border)]',
              };
              const Icon =
                result === 'FAILED'
                  ? XCircle
                  : result === 'SUCCESS'
                  ? CheckCircle2
                  : CircleHelp;
              const group =
                categories.find((c) => c.value === item.category)?.label ??
                'Hệ thống';
              const badge = (
                <span
                  style={{
                    backgroundColor: style.bgVar,
                    color: style.colorVar,
                  }}
                  className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold border ${style.borderClass}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="[overflow-wrap:anywhere]">{style.label}</span>
                </span>
              );

              return (
                <article
                  key={item.id}
                  className="grid min-w-0 grid-cols-1 gap-3 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-3.5 [overflow-wrap:anywhere] @2xl:grid-cols-2 @2xl:p-4 @5xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.7fr)] lg:@4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1.35fr)_minmax(0,1.8fr)] @5xl:gap-4 lg:@4xl:gap-4 @5xl:rounded-none lg:@4xl:rounded-none @5xl:border-0 lg:@4xl:border-0 lg:@4xl:px-5 lg:@4xl:py-4 lg:@4xl:items-start"
                >
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-3 @2xl:col-span-2 @5xl:col-span-1 lg:@4xl:col-span-1 @5xl:block lg:@4xl:block @5xl:border-0 lg:@4xl:border-0 @5xl:pb-0 lg:@4xl:pb-0">
                    <time className="text-xs leading-5 text-[var(--admin-text-secondary)] tabular-nums">
                      {new Date(item.occurredAt).toLocaleString('vi-VN')}
                    </time>
                    <div className="@5xl:hidden lg:@4xl:hidden">{badge}</div>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-xs text-[var(--admin-text-muted)] @5xl:hidden lg:@4xl:hidden">
                      Người thực hiện
                    </p>
                    <p className="text-sm font-semibold text-[var(--admin-text-primary)]">
                      {item.actorName || 'Hệ thống'}
                    </p>
                    <p className="mt-1 text-xs text-[var(--admin-text-secondary)] tabular-nums">
                      {item.actorUserId
                        ? `ID ${item.actorUserId}`
                        : 'Tác vụ hệ thống'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <span
                      style={{
                        backgroundColor: 'var(--admin-accent-blue-bg)',
                        color: 'var(--admin-accent-blue)',
                      }}
                      className="inline-block max-w-full rounded-lg px-2.5 py-1 text-xs font-bold"
                    >
                      {group}
                    </span>
                    <p className="mt-2 text-sm font-bold leading-relaxed text-[var(--admin-text-primary)]">
                      {labelForAction(item.action)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--admin-text-secondary)]">
                      {labelForEntity(item.entityType)}
                      {item.entityId ? ` · ${item.entityId}` : ''}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-[var(--admin-bg-canvas)] p-3 @2xl:col-span-2 @5xl:col-span-1 lg:@4xl:col-span-1 @5xl:rounded-none lg:@4xl:rounded-none @5xl:bg-transparent lg:@4xl:bg-transparent @5xl:p-0 lg:@4xl:p-0">
                    <p className="mb-1 text-xs font-medium text-[var(--admin-text-muted)] @5xl:hidden lg:@4xl:hidden">
                      Nội dung hoạt động
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--admin-text-secondary)]">
                      {item.summary}
                    </p>
                    <div className="mt-2 hidden @5xl:block lg:@4xl:block">
                      {badge}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-3 lg:px-5">
          <span className="text-sm text-[var(--admin-text-secondary)] tabular-nums">
            Trang{' '}
            <strong className="text-[var(--admin-text-primary)]">{page}</strong> /{' '}
            {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Trang trước"
              disabled={loading || error || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-2 text-sm text-[var(--admin-text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
              <span className="hidden sm:inline">Trước</span>
            </button>
            <button
              type="button"
              aria-label="Trang sau"
              disabled={loading || error || page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-2 text-sm text-[var(--admin-text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <span className="hidden sm:inline">Sau</span>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
