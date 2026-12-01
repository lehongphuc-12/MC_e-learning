import React, { useEffect, useState } from 'react';
import { Activity, RefreshCw, ChevronLeft, ChevronRight, History, Search, BookOpen, Users, CreditCard, ShieldAlert, LifeBuoy, Settings2, CheckCircle2, XCircle, CircleHelp } from 'lucide-react';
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
  COURSE_APPROVED: 'Duyệt khóa học', COURSE_REJECTED: 'Từ chối khóa học', COURSE_RESTORED: 'Khôi phục khóa học',
  COURSE_DELETE_APPROVED: 'Chấp nhận xóa khóa học', COURSE_DELETE_REJECTED: 'Từ chối yêu cầu xóa khóa học',
  GIFT_POLICY_UPDATED: 'Cập nhật chính sách khóa học tặng', USER_STATUS_UPDATED: 'Cập nhật trạng thái tài khoản',
  USER_UPDATED: 'Cập nhật tài khoản', SETTINGS_UPDATED: 'Cập nhật cấu hình hệ thống',
  FORUM_REPORT_RESOLVED: 'Xử lý báo cáo diễn đàn', FORUM_POST_RESTORED: 'Khôi phục bài viết',
  FORUM_POST_STATUS_UPDATED: 'Cập nhật trạng thái bài viết', FORUM_COMMENT_RESTORED: 'Khôi phục bình luận',
  FORUM_COMMENT_STATUS_UPDATED: 'Cập nhật trạng thái bình luận', COURSE_REVIEW_REPORT_RESOLVED: 'Xử lý báo cáo đánh giá',
  COURSE_REVIEW_REPORT_STARTED: 'Bắt đầu xử lý báo cáo đánh giá', COURSE_REVIEW_MODERATED: 'Kiểm duyệt đánh giá',
  COURSE_REVIEWER_BLOCKED: 'Chặn quyền đánh giá', COURSE_REVIEWER_UNBLOCKED: 'Mở lại quyền đánh giá',
  ACCESS_EXTENSION_APPROVED: 'Duyệt gia hạn quyền học', ACCESS_EXTENSION_REJECTED: 'Từ chối gia hạn quyền học',
  PAYMENT_VERIFIED: 'Xác nhận thanh toán', SUPPORT_CREATED: 'Tạo yêu cầu hỗ trợ',
  SUPPORT_INTERNAL_NOTE: 'Thêm ghi chú nội bộ', SUPPORT_REPLY: 'Phản hồi yêu cầu hỗ trợ', SUPPORT_UPDATED: 'Cập nhật yêu cầu hỗ trợ',
};
const entityLabels: Record<string, string> = {
  COURSE: 'Khóa học', COURSE_DELETION_REQUEST: 'Yêu cầu xóa khóa học', USER: 'Tài khoản', PAYMENT: 'Giao dịch',
  ACCESS_EXTENSION_REQUEST: 'Yêu cầu gia hạn', FORUM_REPORT: 'Báo cáo diễn đàn', FORUM_POST: 'Bài viết',
  FORUM_COMMENT: 'Bình luận', COURSE_REVIEW_REPORT: 'Báo cáo đánh giá', COURSE_REVIEW: 'Đánh giá khóa học',
  COURSE_REVIEW_RESTRICTION: 'Quyền đánh giá', SUPPORT_REQUEST: 'Yêu cầu hỗ trợ', PLATFORM_SETTINGS: 'Cấu hình hệ thống',
  COURSE_GIFT_POLICY: 'Chính sách khóa học tặng',
};
const resultStyles: Record<string, { label: string; className: string }> = {
  SUCCESS: { label: 'Thành công', className: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/20' },
  FAILED: { label: 'Thất bại', className: 'bg-rose-400/10 text-rose-300 ring-rose-400/20' },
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
    const timer = window.setTimeout(() => { setPage(1); setSearch(searchInput.trim()); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    adminApi.getActivityLogs(page, 25, category || undefined, search || undefined)
      .then(result => {
        if (!active) return;
        const pages = Math.max(1, result?.totalPages ?? 1);
        setTotalPages(pages);
        setTotalItems(result?.totalItems ?? 0);
        if (page > pages) { setPage(pages); return; }
        setItems(result?.items ?? []);
      })
      .catch(e => {
        console.error('Không tải được nhật ký hoạt động', e);
        if (active) { setError(true); setItems([]); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, category, search, refresh]);

  const changeCategory = (value: string) => { setPage(1); setCategory(value); };
  const labelForAction = (action: string) => actionLabels[action] ?? action.replaceAll('_', ' ').toLowerCase();
  const labelForEntity = (entity: string) => entityLabels[entity] ?? entity.replaceAll('_', ' ');
  const reload = () => setRefresh(v => v + 1);

  return (
    <section className="@container w-full min-w-0 max-w-full space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-blue-400">
            <Activity className="h-5 w-5 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider">Quản trị & minh bạch</span>
          </div>
          <h1 className="mt-2 text-xl font-black text-white sm:text-2xl">Nhật ký hoạt động</h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-400">Lọc theo nghiệp vụ hoặc tìm theo người dùng, nội dung và mã đối tượng.</p>
        </div>
        <button type="button" onClick={reload} disabled={loading} className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-50 sm:w-auto">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Tải lại
        </button>
      </div>

      <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-4 lg:p-5">
        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <label className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 focus-within:border-blue-500 @3xl:max-w-lg lg:@3xl:max-w-none lg:@3xl:flex-1">
            <Search className="h-4 w-4 shrink-0 text-slate-500" />
            <input value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Tìm nhật ký hoạt động..." className="min-w-0 flex-1 bg-transparent py-2 text-base text-white outline-none placeholder:text-slate-500" aria-label="Tìm nhật ký hoạt động" />
            {searchInput && <button type="button" onClick={() => setSearchInput('')} aria-label="Xóa tìm kiếm" className="flex h-11 w-11 shrink-0 items-center justify-center text-slate-400"><XCircle className="h-5 w-5" /></button>}
          </label>
          <span className="shrink-0 text-sm text-slate-400" aria-live="polite">{totalItems.toLocaleString('vi-VN')} hoạt động</span>
        </div>
        <label className="mt-3 block @3xl:hidden">
          <span className="mb-1.5 block text-xs font-semibold text-slate-400">Nhóm nghiệp vụ</span>
          <select value={category} onChange={e => changeCategory(e.target.value)} className="min-h-11 w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-3 text-base text-slate-200 [color-scheme:dark]">
            {categories.map(c => <option key={c.value || 'all'} value={c.value}>{c.label}</option>)}
          </select>
        </label>
        <div className="mt-4 hidden flex-wrap gap-2 @3xl:flex lg:@3xl:grid lg:@3xl:grid-cols-4" aria-label="Nhóm nhật ký">
          {categories.map(({ value, label, icon: Icon }) => (
            <button key={value || 'all'} type="button" aria-pressed={category === value} onClick={() => changeCategory(value)} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition lg:@3xl:min-w-0 lg:@3xl:justify-center lg:@3xl:text-center lg:@3xl:py-2 ${category === value ? 'bg-blue-600 text-white' : 'border border-slate-700 text-slate-300 hover:bg-slate-800'}`}>
              <Icon className="h-4 w-4 shrink-0" />{label}
            </button>
          ))}
        </div>
      </div>

      <div aria-busy={loading} className="min-w-0">
        {loading ? (
          <div role="status" className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400"><RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin text-blue-400" />Đang tải nhật ký…</div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center"><p className="text-rose-300">Không tải được nhật ký hoạt động.</p><button type="button" onClick={reload} className="mt-3 min-h-11 rounded-xl bg-slate-800 px-4 text-sm text-white">Thử lại</button></div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center"><History className="mx-auto h-9 w-9 text-slate-600" /><p className="mt-3 font-semibold text-slate-300">Không tìm thấy hoạt động</p><p className="mt-1 text-sm text-slate-500">Thử đổi nhóm hoặc từ khóa tìm kiếm.</p></div>
        ) : (
          <div className="space-y-3 @5xl:space-y-0 lg:@4xl:space-y-0 @5xl:divide-y lg:@4xl:divide-y @5xl:divide-slate-800 lg:@4xl:divide-slate-800 @5xl:overflow-hidden lg:@4xl:overflow-hidden @5xl:rounded-2xl lg:@4xl:rounded-2xl @5xl:border lg:@4xl:border @5xl:border-slate-800 lg:@4xl:border-slate-800 @5xl:bg-slate-900 lg:@4xl:bg-slate-900">
            <div className="hidden grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.7fr)] gap-4 bg-slate-800/60 px-4 py-3 text-xs font-semibold text-slate-400 @5xl:grid lg:@4xl:grid lg:@4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1.35fr)_minmax(0,1.8fr)] lg:@4xl:px-5"><span>Thời gian</span><span>Người thực hiện</span><span>Nghiệp vụ</span><span>Nội dung & kết quả</span></div>
            {items.map(item => {
              const result = item.result?.toUpperCase() ?? '';
              const style = resultStyles[result] ?? { label: item.result || 'Đã ghi nhận', className: 'bg-slate-700/50 text-slate-300 ring-slate-600' };
              const Icon = result === 'FAILED' ? XCircle : result === 'SUCCESS' ? CheckCircle2 : CircleHelp;
              const group = categories.find(c => c.value === item.category)?.label ?? 'Hệ thống';
              const badge = <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${style.className}`}><Icon className="h-3.5 w-3.5 shrink-0" /><span className="[overflow-wrap:anywhere]">{style.label}</span></span>;
              return (
                <article key={item.id} className="grid min-w-0 grid-cols-1 gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-3.5 [overflow-wrap:anywhere] @2xl:grid-cols-2 @2xl:p-4 @5xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.7fr)] lg:@4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1.35fr)_minmax(0,1.8fr)] @5xl:gap-4 lg:@4xl:gap-4 @5xl:rounded-none lg:@4xl:rounded-none @5xl:border-0 lg:@4xl:border-0 lg:@4xl:px-5 lg:@4xl:py-4 lg:@4xl:items-start">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 @2xl:col-span-2 @5xl:col-span-1 lg:@4xl:col-span-1 @5xl:block lg:@4xl:block @5xl:border-0 lg:@4xl:border-0 @5xl:pb-0 lg:@4xl:pb-0">
                    <time className="text-xs leading-5 text-slate-400">{new Date(item.occurredAt).toLocaleString('vi-VN')}</time>
                    <div className="@5xl:hidden lg:@4xl:hidden">{badge}</div>
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-xs text-slate-500 @5xl:hidden lg:@4xl:hidden">Người thực hiện</p>
                    <p className="text-sm font-semibold text-slate-200">{item.actorName || 'Hệ thống'}</p>
                    <p className="mt-1 text-xs text-slate-400">{item.actorUserId ? `ID ${item.actorUserId}` : 'Tác vụ hệ thống'}</p>
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block max-w-full rounded-lg bg-blue-400/10 px-2.5 py-1 text-xs font-bold text-blue-300">{group}</span>
                    <p className="mt-2 text-sm font-bold leading-relaxed text-slate-100">{labelForAction(item.action)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{labelForEntity(item.entityType)}{item.entityId ? ` · ${item.entityId}` : ''}</p>
                  </div>
                  <div className="min-w-0 rounded-xl bg-slate-950/50 p-3 @2xl:col-span-2 @5xl:col-span-1 lg:@4xl:col-span-1 @5xl:rounded-none lg:@4xl:rounded-none @5xl:bg-transparent lg:@4xl:bg-transparent @5xl:p-0 lg:@4xl:p-0">
                    <p className="mb-1 text-xs font-medium text-slate-500 @5xl:hidden lg:@4xl:hidden">Nội dung hoạt động</p>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{item.summary}</p>
                    <div className="mt-2 hidden @5xl:block lg:@4xl:block">{badge}</div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 lg:px-5">
          <span className="text-sm text-slate-400">Trang <strong className="text-white">{page}</strong> / {totalPages}</span>
          <div className="flex gap-2">
            <button type="button" aria-label="Trang trước" disabled={loading || error || page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-slate-700 px-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-40"><ChevronLeft className="h-5 w-5" /><span className="hidden sm:inline">Trước</span></button>
            <button type="button" aria-label="Trang sau" disabled={loading || error || page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-lg border border-slate-700 px-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-40"><span className="hidden sm:inline">Sau</span><ChevronRight className="h-5 w-5" /></button>
          </div>
        </div>
      </div>
    </section>
  );
};
