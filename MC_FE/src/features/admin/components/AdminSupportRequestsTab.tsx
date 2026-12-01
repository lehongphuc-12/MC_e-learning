import { RefundPanel } from '../../support/RefundPanel';
import React, { useEffect, useState } from 'react';
import {
  Headset,
  RefreshCw,
  Search,
  Send,
  CheckCheck,
} from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { SupportRequest } from '../types/adminTypes';

interface Props {
  onToast?: (
    title: string,
    desc?: string,
    type?: 'success' | 'error' | 'info'
  ) => void;
  currentAdminId: number;
}

const statuses = [
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
  'RESOLVED',
  'CLOSED',
];

const statusLabels: Record<string, string> = {
  OPEN: 'Mới',
  IN_PROGRESS: 'Đang xử lý',
  WAITING_FOR_USER: 'Chờ người gửi',
  RESOLVED: 'Đã giải quyết',
  CLOSED: 'Đã đóng',
};

export const AdminSupportRequestsTab: React.FC<Props> = ({
  onToast,
}) => {
  const [items, setItems] = useState<SupportRequest[]>([]);
  const [selected, setSelected] = useState<SupportRequest | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState('OPEN');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reply, setReply] = useState('');
  const [internal, setInternal] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');

  const load = async () => {
    setLoading(true);

    try {
      const result = await adminApi.getSupportRequests(
        page,
        status,
        search
      );

      setItems(result?.items ?? []);
      setTotalPages(result?.totalPages ?? 1);
    } catch (e) {
      console.error(e);

      onToast?.(
        'Không tải được yêu cầu',
        'Vui lòng thử lại.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [page, status]);

  const open = async (id: number) => {
    try {
      const item = await adminApi.getSupportRequest(id);

      setSelected(item);
      setResolutionNote(item.resolutionNote ?? '');
    } catch (e) {
      onToast?.(
        'Không mở được yêu cầu',
        e instanceof Error ? e.message : 'Vui lòng thử lại.',
        'error'
      );
    }
  };

  const save = async (nextStatus = selected?.status) => {
    if (!selected || !nextStatus) return;

    setSaving(true);

    try {
      await adminApi.updateSupportRequest(selected.id, {
        status: nextStatus,
        resolutionNote,
        assignedAdminId: selected.assignedAdminId ?? null,
      });

      await load();
      await open(selected.id);

      onToast?.(
        'Đã cập nhật yêu cầu',
        selected.publicCode,
        'success'
      );
    } catch (e) {
      onToast?.(
        'Không cập nhật được',
        e instanceof Error ? e.message : 'Vui lòng thử lại.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async () => {
    if (!selected || !reply.trim()) return;

    setSaving(true);

    try {
      await adminApi.replySupportRequest(
        selected.id,
        reply.trim(),
        internal
      );

      setReply('');

      await open(selected.id);
      await load();

      onToast?.(
        internal
          ? 'Đã thêm ghi chú nội bộ'
          : 'Đã gửi phản hồi',
        selected.publicCode,
        'success'
      );
    } catch (e) {
      onToast?.(
        'Không gửi được phản hồi',
        e instanceof Error ? e.message : 'Vui lòng thử lại.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="
        p-4 md:p-7
        max-md:p-3
        max-md:w-full
        max-md:min-w-0
      "
    >
      {/* Page header */}
      <div
        className="
          mb-6 flex flex-wrap items-end justify-between gap-3
          max-md:mb-4
          max-md:flex-col
          max-md:items-stretch
          max-md:min-w-0
        "
      >
        <div className="max-md:min-w-0">
          <div className="flex items-center gap-2 text-violet-300">
            <Headset className="h-5 w-5 max-md:shrink-0" />

            <span
              className="
                text-xs font-bold uppercase tracking-widest
                max-md:text-[10px]
                max-md:tracking-wide
              "
            >
              Chăm sóc người học
            </span>
          </div>

          <h1
            className="
              mt-2 text-2xl font-black text-white
              max-md:text-xl
              max-md:leading-snug
            "
          >
            Yêu cầu hỗ trợ
          </h1>

          <p
            className="
              mt-1 text-sm text-slate-400
              max-md:text-xs
              max-md:leading-relaxed
            "
          >
            Theo dõi, xử lý và trao đổi với người gửi yêu cầu.
          </p>
        </div>

        <button
          onClick={() => void load()}
          className="
            inline-flex items-center gap-2 rounded-xl
            border border-slate-700 px-3 py-2
            text-sm font-semibold text-slate-200
            hover:bg-slate-800
            max-md:min-h-[44px]
            max-md:w-full
            max-md:justify-center
          "
        >
          <RefreshCw className="h-4 w-4" />
          Tải lại
        </button>
      </div>

      {/* Search and status filter */}
      <div
        className="
          mb-4 grid gap-3 rounded-2xl
          border border-slate-800 bg-slate-900
          p-4 md:grid-cols-[1fr_220px]
          max-md:p-3
          max-md:gap-2
          max-md:min-w-0
          max-md:grid-cols-1
        "
      >
        <label className="relative max-md:min-w-0">
          <Search
            className="
              absolute left-3 top-2.5 h-4 w-4 text-slate-500
              max-md:top-1/2
              max-md:-translate-y-1/2
              max-md:pointer-events-none
            "
          />

          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e =>
              e.key === 'Enter' && (setPage(1), void load())
            }
            placeholder="Tìm mã ticket, tiêu đề, người gửi…"
            className="
              w-full rounded-xl border border-slate-700
              bg-slate-950 py-2 pl-9 pr-3
              text-sm text-white
              max-md:min-w-0
              max-md:min-h-[44px]
              max-md:text-base
            "
          />
        </label>

        <select
          value={status}
          onChange={e => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="
            rounded-xl border border-slate-700
            bg-slate-950 px-3 py-2 text-sm text-white
            max-md:w-full
            max-md:min-w-0
            max-md:min-h-[44px]
            max-md:text-base
          "
        >
          <option value="">Tất cả trạng thái</option>

          {statuses.map(s => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
      </div>

      {/* Main layout */}
      <div
        className="
          grid gap-4
          xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]
          max-md:grid-cols-1
          max-md:gap-3
          max-md:min-w-0
        "
      >
        {/* Support request list */}
        <div
          className="
            overflow-hidden rounded-2xl
            border border-slate-800 bg-slate-900
            max-md:min-w-0
            max-md:w-full
          "
        >
          {loading ? (
            <p
              className="
                p-8 text-center text-slate-400
                max-md:p-6
                max-md:text-sm
              "
            >
              Đang tải…
            </p>
          ) : items.length === 0 ? (
            <div
              className="
                p-10 text-center text-slate-400
                max-md:p-6
                max-md:text-sm
              "
            >
              Không có yêu cầu phù hợp.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {items.map(item => (
                <button
                  key={item.id}
                  onClick={() => void open(item.id)}
                  className={`
                    w-full p-4 text-left
                    hover:bg-slate-800/60
                    max-md:p-3
                    max-md:min-w-0
                    max-md:min-h-[44px]
                    ${
                      selected?.id === item.id
                        ? 'bg-blue-500/10'
                        : ''
                    }
                  `}
                >
                  <div
                    className="
                      flex items-start justify-between gap-3
                      max-md:flex-wrap
                      max-md:gap-2
                      max-md:min-w-0
                    "
                  >
                    <div className="min-w-0 max-md:w-full">
                      <p
                        className="
                          text-[11px] font-bold text-blue-300
                          max-md:[overflow-wrap:anywhere]
                        "
                      >
                        {item.publicCode} · {item.category}
                      </p>

                      <h2
                        className="
                          mt-1 truncate font-bold text-white
                          max-md:whitespace-normal
                          max-md:text-sm
                          max-md:leading-snug
                          max-md:[overflow-wrap:anywhere]
                        "
                      >
                        {item.subject}
                      </h2>

                      <p
                        className="
                          mt-1 text-xs text-slate-400
                          max-md:leading-relaxed
                          max-md:[overflow-wrap:anywhere]
                        "
                      >
                        {item.requesterName} · {item.requesterEmail}
                      </p>
                    </div>

                    <span
                      className="
                        shrink-0 rounded-full bg-slate-800
                        px-2.5 py-1 text-[10px]
                        font-bold text-slate-300
                        max-md:max-w-full
                        max-md:whitespace-normal
                        max-md:[overflow-wrap:anywhere]
                      "
                    >
                      {statusLabels[item.status] ?? item.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Pagination */}
          <div
            className="
              flex justify-between border-t border-slate-800
              p-3 text-xs text-slate-500
              max-md:items-center
              max-md:flex-wrap
              max-md:gap-2
            "
          >
            <span>
              Trang {page} / {totalPages}
            </span>

            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                className="
                  rounded border border-slate-700 px-2
                  disabled:opacity-40
                  max-md:min-h-[44px]
                  max-md:min-w-[64px]
                  max-md:px-3
                "
              >
                Trước
              </button>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                className="
                  rounded border border-slate-700 px-2
                  disabled:opacity-40
                  max-md:min-h-[44px]
                  max-md:min-w-[64px]
                  max-md:px-3
                "
              >
                Sau
              </button>
            </div>
          </div>
        </div>

        {/* Support request detail */}
        <div
          className="
            min-h-[400px] rounded-2xl
            border border-slate-800 bg-slate-900 p-4
            max-md:min-h-0
            max-md:min-w-0
            max-md:w-full
            max-md:p-3
          "
        >
          {!selected ? (
            <div
              className="
                grid h-full place-items-center
                text-center text-sm text-slate-500
                max-md:min-h-[120px]
                max-md:px-3
              "
            >
              Chọn một yêu cầu để xem chi tiết và xử lý.
            </div>
          ) : (
            <>
              {/* Request information */}
              <div
                className="
                  border-b border-slate-800 pb-4
                  max-md:pb-3
                  max-md:min-w-0
                "
              >
                <p
                  className="
                    text-xs font-bold text-blue-300
                    max-md:[overflow-wrap:anywhere]
                  "
                >
                  {selected.publicCode} · {selected.category}
                </p>

                <h2
                  className="
                    mt-1 text-lg font-black text-white
                    max-md:text-base
                    max-md:leading-snug
                    max-md:[overflow-wrap:anywhere]
                  "
                >
                  {selected.subject}
                </h2>

                <p
                  className="
                    mt-1 text-xs text-slate-400
                    max-md:leading-relaxed
                    max-md:[overflow-wrap:anywhere]
                  "
                >
                  {selected.requesterName} ({selected.requesterEmail}) ·{' '}
                  {new Date(selected.createdAt).toLocaleString('vi-VN')}
                </p>

                <div
                  className="
                    mt-3 rounded-xl bg-slate-950 p-3
                    text-sm leading-6 text-slate-300
                    max-md:p-2.5
                    max-md:[overflow-wrap:anywhere]
                  "
                >
                  {selected.description}
                </div>
              </div>

              {/* Refund panel */}
              {selected.category === 'PAYMENT' && (
                <RefundPanel
                  key={`refund-${selected.id}`}
                  id={selected.id}
                  admin
                />
              )}

              {/* Conversation messages */}
              <div
                className="
                  my-4 max-h-56 space-y-2 overflow-y-auto
                  max-md:my-3
                  max-md:max-h-[40dvh]
                  max-md:min-w-0
                  max-md:overflow-x-hidden
                  max-md:overscroll-contain
                "
              >
                {selected.messages.map(m => (
                  <div
                    key={m.id}
                    className={`
                      rounded-xl p-3 text-sm
                      max-md:p-2.5
                      max-md:min-w-0
                      ${
                        m.isInternalNote
                          ? 'border border-amber-700/40 bg-amber-950/30 text-amber-100'
                          : 'bg-slate-800 text-slate-200'
                      }
                    `}
                  >
                    <p
                      className="
                        mb-1 text-[10px] text-slate-400
                        max-md:leading-relaxed
                        max-md:[overflow-wrap:anywhere]
                      "
                    >
                      {m.senderName} ·{' '}
                      {new Date(m.createdAt).toLocaleString('vi-VN')}
                      {m.isInternalNote ? ' · GHI CHÚ NỘI BỘ' : ''}
                    </p>

                    <p
                      className="
                        whitespace-pre-wrap
                        max-md:leading-relaxed
                        max-md:[overflow-wrap:anywhere]
                      "
                    >
                      {m.body}
                    </p>
                  </div>
                ))}
              </div>

              {/* Reply input */}
              <textarea
                value={reply}
                onChange={e => setReply(e.target.value)}
                maxLength={4000}
                placeholder={
                  internal
                    ? 'Ghi chú này chỉ Admin nhìn thấy…'
                    : 'Soạn phản hồi cho người gửi…'
                }
                className="
                  min-h-24 w-full rounded-xl
                  border border-slate-700 bg-slate-950
                  p-3 text-sm text-white
                  max-md:min-w-0
                  max-md:min-h-[112px]
                  max-md:text-base
                  max-md:resize-y
                "
              />

              {/* Reply actions */}
              <div
                className="
                  mt-2 flex flex-wrap items-center
                  justify-between gap-2
                  max-md:flex-col
                  max-md:items-stretch
                "
              >
                <label
                  className="
                    flex items-center gap-2
                    text-xs text-slate-400
                    max-md:min-h-[44px]
                    max-md:text-sm
                  "
                >
                  <input
                    type="checkbox"
                    checked={internal}
                    onChange={e => setInternal(e.target.checked)}
                    className="max-md:h-5 max-md:w-5 max-md:shrink-0"
                  />

                  Ghi chú nội bộ
                </label>

                <button
                  disabled={saving || !reply.trim()}
                  onClick={() => void sendReply()}
                  className="
                    inline-flex items-center gap-2
                    rounded-lg bg-blue-600 px-3 py-2
                    text-xs font-bold text-white
                    disabled:opacity-50
                    max-md:min-h-[44px]
                    max-md:w-full
                    max-md:justify-center
                    max-md:text-sm
                  "
                >
                  <Send className="h-3.5 w-3.5 max-md:shrink-0" />

                  {internal ? 'Thêm ghi chú' : 'Gửi phản hồi'}
                </button>
              </div>

              {/* Request status */}
              <div
                className="
                  mt-4 grid gap-2 sm:grid-cols-2
                  max-md:grid-cols-1
                  max-md:min-w-0
                "
              >
                <label className="text-xs text-slate-400 max-md:min-w-0">
                  Trạng thái

                  <select
                    value={selected.status}
                    onChange={e =>
                      setSelected({
                        ...selected,
                        status: e.target.value,
                      })
                    }
                    className="
                      mt-1 w-full rounded-lg
                      border border-slate-700 bg-slate-950
                      px-2 py-2 text-sm text-white
                      max-md:min-h-[44px]
                      max-md:min-w-0
                      max-md:px-3
                      max-md:text-base
                    "
                  >
                    {statuses.map(s => (
                      <option key={s} value={s}>
                        {statusLabels[s]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Resolution note */}
              <label
                className="
                  mt-3 block text-xs text-slate-400
                  max-md:min-w-0
                "
              >
                Ghi chú giải quyết

                <textarea
                  value={resolutionNote}
                  onChange={e => setResolutionNote(e.target.value)}
                  maxLength={1000}
                  className="
                    mt-1 min-h-16 w-full rounded-lg
                    border border-slate-700 bg-slate-950
                    p-2 text-sm text-white
                    max-md:min-w-0
                    max-md:min-h-[88px]
                    max-md:p-3
                    max-md:text-base
                    max-md:resize-y
                  "
                />
              </label>

              {/* Save resolution */}
              <button
                disabled={saving}
                onClick={() => void save()}
                className="
                  mt-3 inline-flex items-center gap-2
                  rounded-lg bg-emerald-600 px-4 py-2
                  text-sm font-bold text-white
                  disabled:opacity-50
                  max-md:min-h-[44px]
                  max-md:w-full
                  max-md:justify-center
                "
              >
                <CheckCheck className="h-4 w-4" />
                Lưu xử lý
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};