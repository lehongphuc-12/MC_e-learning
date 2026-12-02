import React, { useEffect, useState } from 'react';
import { request } from '../../../services/api';

type Option = {
  id: number;
  name: string;
  instructor?: string;
  instructorId?: number;
};
type Options = {
  courses: Option[];
  instructors: Option[];
  learners: Option[];
};
type Report = {
  rows: Record<string, string | number | null>[];
  metrics: Record<string, number>;
};
type Kind = 'revenue' | 'courses' | 'learners';

const titles = {
  revenue: 'Báo cáo doanh thu',
  courses: 'Báo cáo khóa học',
  learners: 'Báo cáo tiến độ học viên',
};

const labels: Record<string, string> = {
  revenue: 'Doanh thu (VNĐ)',
  successful: 'Thành công',
  pending: 'Đang chờ',
  failed: 'Thất bại',
  cancelled: 'Đã hủy',
  expired: 'Hết hạn',
  refunded: 'Hoàn tiền',
  courses: 'Khóa học',
  enrollments: 'Lượt ghi danh',
  completed: 'Hoàn thành',
  averageProgress: 'Tiến độ trung bình (%)',
  paymentId: 'Mã giao dịch',
  createdAt: 'Ngày tạo (UTC)',
  learner: 'Học viên',
  status: 'Trạng thái',
  amount: 'Giá trị (VNĐ)',
  courseId: 'Mã khóa học',
  title: 'Tên khóa học',
  instructor: 'Giảng viên',
  completionRate: 'Tỷ lệ hoàn thành (%)',
  enrollmentId: 'Mã ghi danh',
  course: 'Khóa học',
  enrolledAt: 'Ngày ghi danh (UTC)',
  progress: 'Tiến độ (%)',
  completedLessons: 'Bài đã hoàn thành',
};

const field =
  'mt-1 rounded-xl border border-[var(--admin-border-strong)] bg-[var(--admin-bg-canvas)] px-3 py-2 text-sm text-[var(--admin-text-primary)] w-full focus:outline-hidden focus:border-blue-500';
const primaryBtn =
  'rounded-xl bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors';
const date = (d: Date) => d.toISOString().slice(0, 10);
const loadOptions = async () =>
  (await request<{ data: Options }>('/admin/reports/options')).data;
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
const format = (v: string | number | null) =>
  typeof v === 'number'
    ? v.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
    : v ?? '—';

export function AdminReportsTab() {
  const [kind, setKind] = useState<Kind>('revenue');
  const [from, setFrom] = useState(date(new Date(Date.now() - 30 * 86400000)));
  const [to, setTo] = useState(date(new Date()));
  const [course, setCourse] = useState('');
  const [learner, setLearner] = useState('');
  const [options, setOptions] = useState<Options>();
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    loadOptions()
      .then(setOptions)
      .catch((e) => setError(errorText(e)));
  }, []);

  const reset = () => {
    setReport(undefined);
    setPage(0);
    setError('');
  };

  const generate = async () => {
    reset();
    if (!from || !to || from > to) {
      setError('Khoảng thời gian không hợp lệ.');
      return;
    }
    setBusy(true);
    try {
      const q = new URLSearchParams({ from, to });
      if (course) q.set('courseId', course);
      if (kind === 'learners' && learner) q.set('learnerId', learner);
      setReport(
        (await request<{ data: Report }>(`/admin/reports/${kind}?${q}`)).data
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const columns = Object.keys(report?.rows[0] ?? {});
  const exportCsv = () => {
    if (!report) return;
    const cell = (v: unknown) => {
      let s = String(v ?? '');
      if (typeof v === 'string' && /^[\s]*[=+@\-]/.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    };
    const csv = [
      columns.map((k) => cell(labels[k] ?? k)).join(','),
      ...report.rows.map((r) => columns.map((k) => cell(r[k])).join(',')),
    ].join('\r\n');
    const url = URL.createObjectURL(
      new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `${kind}-${from}-${to}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="space-y-5 text-[var(--admin-text-primary)]">
      <h1 className="text-2xl font-bold tracking-tight">Báo cáo & Thống kê</h1>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(titles) as Kind[]).map((k) => (
          <button
            key={k}
            type="button"
            disabled={busy}
            onClick={() => {
              setKind(k);
              reset();
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              kind === k
                ? 'bg-blue-600 text-white'
                : 'bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)]'
            }`}
          >
            {titles[k]}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void generate();
        }}
        className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 space-y-4"
      >
        <h2 className="font-bold text-base">{titles[kind]}</h2>
        <fieldset
          disabled={busy}
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 text-xs font-semibold text-[var(--admin-text-secondary)]"
        >
          <label>
            Từ ngày
            <input
              type="date"
              required
              className={field}
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                reset();
              }}
            />
          </label>
          <label>
            Đến ngày
            <input
              type="date"
              required
              className={field}
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                reset();
              }}
            />
          </label>
          <label>
            Khóa học
            <select
              className={field}
              value={course}
              onChange={(e) => {
                setCourse(e.target.value);
                reset();
              }}
            >
              <option value="">Tất cả</option>
              {options?.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {kind === 'learners' && (
            <label>
              Học viên
              <select
                className={field}
                value={learner}
                onChange={(e) => {
                  setLearner(e.target.value);
                  reset();
                }}
              >
                <option value="">Tất cả</option>
                {options?.learners.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (#{c.id})
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>

        <p className="text-xs text-[var(--admin-text-secondary)]">
          {kind === 'revenue'
            ? 'Theo ngày tạo giao dịch (UTC), chỉ giao dịch thành công được tính doanh thu.'
            : 'Theo ngày ghi danh (UTC); tiến độ và trạng thái hiện tại.'}
        </p>

        <button type="submit" className={primaryBtn} disabled={busy}>
          {busy ? 'Đang tạo báo cáo…' : 'Tạo báo cáo'}
        </button>
      </form>

      {error && (
        <p role="alert" style={{ color: 'var(--admin-accent-rose)' }} className="text-sm">
          {error}
        </p>
      )}

      {report && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(report.metrics).map(([k, v]) => (
              <div
                key={k}
                className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-4"
              >
                <p className="text-xs font-medium text-[var(--admin-text-secondary)]">
                  {labels[k] ?? k}
                </p>
                <strong
                  style={{ color: 'var(--admin-accent-blue)' }}
                  className="mt-1 block text-2xl font-bold tabular-nums"
                >
                  {format(v)}
                </strong>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5">
            <h2 className="font-bold mb-3 text-sm">Biểu đồ thống kê</h2>
            {Object.entries(report.metrics)
              .filter(([k]) => k !== 'revenue' && k !== 'averageProgress')
              .map(([k, v]) => (
                <div
                  key={k}
                  className="grid grid-cols-[minmax(110px,1fr)_3fr_70px] items-center gap-3 mb-2 text-xs"
                >
                  <span className="text-[var(--admin-text-secondary)]">
                    {labels[k] ?? k}
                  </span>
                  <div className="h-2.5 rounded-full bg-[var(--admin-bg-control)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-500"
                      style={{
                        width: `${
                          (Math.max(0, v) /
                            Math.max(
                              1,
                              ...Object.entries(report.metrics)
                                .filter(
                                  ([key]) =>
                                    key !== 'revenue' && key !== 'averageProgress'
                                )
                                .map(([, n]) => n)
                            )) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-right font-semibold tabular-nums">
                    {format(v)}
                  </span>
                </div>
              ))}
          </div>

          <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5">
            <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
              <h2 className="font-bold text-base tabular-nums">
                Kết quả ({report.rows.length})
              </h2>
              <button
                type="button"
                disabled={!report.rows.length}
                className={primaryBtn}
                onClick={exportCsv}
              >
                Xuất CSV (Excel)
              </button>
            </div>

            {report.rows.length === 0 ? (
              <p className="text-sm text-[var(--admin-text-secondary)]">
                Không có dữ liệu phù hợp.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[var(--admin-bg-subtle)] text-[var(--admin-text-secondary)] uppercase font-bold">
                    <tr>
                      {columns.map((k) => (
                        <th key={k} className="p-3">
                          {labels[k] ?? k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {report.rows
                      .slice(page * 25, page * 25 + 25)
                      .map((r, i) => (
                        <tr
                          key={i}
                          className="hover:bg-[var(--admin-bg-hover)] transition-colors"
                        >
                          {columns.map((k) => (
                            <td key={k} className="p-3 tabular-nums">
                              {format(r[k])}
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex gap-3 items-center mt-4 text-sm">
              <button
                type="button"
                disabled={page === 0}
                className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                onClick={() => setPage((p) => p - 1)}
              >
                Trước
              </button>
              <span className="text-xs text-[var(--admin-text-secondary)] tabular-nums">
                Trang {page + 1} /{' '}
                {Math.max(1, Math.ceil(report.rows.length / 25))}
              </span>
              <button
                type="button"
                disabled={(page + 1) * 25 >= report.rows.length}
                className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                onClick={() => setPage((p) => p + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export function InstructorAssignment({ onSaved }: { onSaved: () => void }) {
  const [options, setOptions] = useState<Options>();
  const [course, setCourse] = useState('');
  const [instructor, setInstructor] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (open)
      loadOptions()
        .then(setOptions)
        .catch((e) => setError(errorText(e)));
  }, [open]);

  const selected = options?.courses.find((c) => String(c.id) === course);

  const save = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const r = await request<{ data: { instructor: string } }>(
        `/admin/reports/courses/${course}/instructor`,
        {
          method: 'PUT',
          body: JSON.stringify({ instructorId: Number(instructor) }),
        }
      );
      setMessage(`Đã phân công: ${r.data.instructor}`);
      setOptions((old) =>
        old
          ? {
              ...old,
              courses: old.courses.map((c) =>
                String(c.id) === course
                  ? {
                      ...c,
                      instructor: r.data.instructor,
                      instructorId: Number(instructor),
                    }
                  : c
              ),
            }
          : old
      );
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-4 my-4 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-4 text-[var(--admin-text-primary)]">
      <button
        type="button"
        className={primaryBtn}
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
      >
        {open ? 'Đóng phân công' : 'Phân công giảng viên'}
      </button>
      {open && (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (window.confirm('Xác nhận chuyển giảng viên phụ trách khóa học?'))
              void save();
          }}
        >
          <fieldset
            disabled={busy}
            className="grid gap-3 md:grid-cols-2 text-xs font-semibold text-[var(--admin-text-secondary)]"
          >
            <label>
              Khóa học
              <select
                required
                className={field}
                value={course}
                onChange={(e) => {
                  setCourse(e.target.value);
                  setInstructor('');
                  setMessage('');
                }}
              >
                <option value="">Chọn khóa học</option>
                {options?.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giảng viên mới
              <select
                required
                className={field}
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
              >
                <option value="">Chọn giảng viên</option>
                {options?.instructors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} (#{i.id})
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
          <p className="text-xs text-[var(--admin-text-secondary)]">
            Giảng viên hiện tại:{' '}
            <strong className="text-[var(--admin-text-primary)]">
              {selected?.instructor ?? '—'}
            </strong>
          </p>
          <button
            type="submit"
            className={primaryBtn}
            disabled={busy || !course || !instructor}
          >
            {busy ? 'Đang lưu…' : 'Lưu phân công'}
          </button>
          {message && (
            <p
              role="status"
              style={{ color: 'var(--admin-accent-emerald)' }}
              className="text-xs font-medium"
            >
              {message}
            </p>
          )}
          {error && (
            <p
              role="alert"
              style={{ color: 'var(--admin-accent-rose)' }}
              className="text-xs font-medium"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
