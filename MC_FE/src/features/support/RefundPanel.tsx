import React, { useEffect, useRef, useState } from 'react';
import { request } from '../../services/api';

const banks: Record<string, string> = {
  '970436': 'Vietcombank',
  '970422': 'MB Bank',
  '970418': 'BIDV',
  '970415': 'VietinBank',
  '970405': 'Agribank',
  '970407': 'Techcombank',
  '970423': 'TPBank',
  '970432': 'VPBank',
  '970416': 'ACB',
  '970403': 'Sacombank',
  '970437': 'HDBank',
  '970448': 'OCB',
  '970443': 'SHB',
  '970431': 'Eximbank',
  '970441': 'VIB',
  '970426': 'MSB',
  '970440': 'SeABank',
  '970454': 'VietCapital Bank (BVBank)',
  '970449': 'LPBank',
  '970425': 'ABBank',
  '970428': 'Nam A Bank',
  '970433': 'VietBank',
  '970424': 'Shinhan Bank',
  '970429': 'SCB',
  '970438': 'BaoViet Bank',
  '970414': 'OceanBank (MBV)',
  '970452': 'KienlongBank',
  '970419': 'NCB',
};

type Bank = {
  bin: string;
  account: string;
  holder: string;
};

type Refund = Bank & {
  amount: number;
  status: string;
  reference: string;
  reason: string;
};

type Payment = {
  paymentId: number;
  amount: number;
  status: string;
};

type Result = {
  data: Refund | null;
  enabled: boolean;
  payment?: Payment | null;
};

const labels: Record<string, string> = {
  WAITING_BANK_INFO: 'Chờ thông tin ngân hàng',
  BANK_INFO_SUBMITTED: 'Chờ Admin duyệt',
  MANUAL_PENDING: 'Đã duyệt, chờ Admin chuyển khoản',
  QUEUED: 'Đã duyệt, chờ gửi lệnh',
  PROCESSING: 'Đang đối soát lệnh chi',
  REQUIRES_REVIEW: 'Đang xác minh kết quả chuyển tiền',
  REFUNDED: 'Đã hoàn tiền',
  SUCCEEDED: 'Đã hoàn tiền',
  REJECTED: 'Từ chối hoàn tiền',
  FAILED: 'Hoàn tiền thất bại',
};

const reasonLabels: Record<string, string> = {
  DUPLICATE: 'Thu tiền trùng toàn bộ',
  ACCESS_FAILURE: 'Không thể cấp quyền học',
  POLICY: 'Đủ điều kiện theo chính sách',
  WRONG_COURSE: 'Mua nhầm khóa học (chưa học)',
  UNUSED: 'Chưa học, muốn hoàn tiền',
  REJECTED: 'Từ chối hoàn tiền',
};

const formatMoney = (amount: number) =>
  `${amount.toLocaleString('vi-VN')} đ`;

export function RefundPanel({
  id,
  admin = false,
}: {
  id: number;
  admin?: boolean;
}) {
  const [row, setRow] = useState<Refund | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [payment, setPayment] = useState<Payment | null>(null);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [loaded, setLoaded] = useState(false);

  const [bank, setBank] = useState<Bank>({
    bin: '',
    account: '',
    holder: '',
  });

  const revision = useRef(0);
  const pending = useRef(false);
  const path = `/support-requests/${id}/refund`;

  const run = async (
    action?: string,
    body?: (Bank & { note?: string; transactionCode?: string }) | { reason: string; note: string }
  ) => {
    if (pending.current) return;
    pending.current = true;
    revision.current++;
    setBusy(true);
    setError('');

    try {
      const result = await request<Result>(
        path + (action ? `/${action}` : ''),
        action
          ? {
              method: 'POST',
              body: JSON.stringify(body ?? {}),
            }
          : {}
      );

      setRow(result.data);
      setEnabled(result.enabled);
      setPayment(result.payment ?? null);
      setLoaded(true);

      if (result.data) {
        setBank({
          bin: result.data.bin ?? '',
          account: result.data.account ?? '',
          holder: result.data.holder ?? '',
        });
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Không thể xử lý yêu cầu hoàn tiền'
      );
    } finally {
      pending.current = false;
      revision.current++;
      setBusy(false);
    }
  };

  useEffect(() => {
    let active = true;

    let polling = false;
    const poll = async () => {
      if (pending.current || polling) return;
      polling = true;
      const version = revision.current;
      try {
        const result = await request<Result>(path);

        if (active && !pending.current && version === revision.current) {
          setRow(result.data);
          setEnabled(result.enabled);
          setPayment(result.payment ?? null);
          setLoaded(true);
        }
      } catch {
        // Giữ nguyên trạng thái đã xác nhận gần nhất.
      } finally {
        polling = false;
      }
    };

    void run();

    const timer = window.setInterval(poll, 10000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [id]);

  const btn =
    'min-h-11 w-full whitespace-normal rounded-lg bg-blue-600 px-3 py-3 text-sm font-medium @min-[600px]:w-auto text-white max-md:!w-full max-md:min-h-12 max-md:text-base max-md:leading-snug transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40';

  const inputClass =
    'mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-lg max-md:min-h-12 max-md:scroll-mt-4 border border-slate-400 bg-transparent px-3 py-2.5 text-base outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500';

  return (
    <section className="@container my-4 w-full min-w-0 max-w-full space-y-3 rounded-xl border border-blue-400/40 p-3 text-sm leading-relaxed [overflow-wrap:anywhere] max-md:space-y-4 max-md:p-3 max-md:text-[15px] max-md:leading-6">
      <h3 className="text-base font-bold">
        {admin ? 'Xử lý giao dịch' : 'Hoàn tiền chuyển khoản'}
      </h3>

      {/* Thông báo lỗi */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-red-500"
        >
          {error}
        </div>
      )}

      {/* Đang tải dữ liệu */}
      {!loaded && busy && (
        <p className="opacity-70">Đang tải thông tin giao dịch...</p>
      )}

      {/* Thông tin thanh toán phía Admin */}
      {admin && payment && (
        <div className="space-y-2 rounded-lg border border-slate-400/20 p-3 max-md:space-y-3 max-md:[&>p>strong]:break-words">
          <p>
            Mã giao dịch: <strong>#{payment.paymentId}</strong>
          </p>

          <p>
            Số tiền: <strong>{formatMoney(payment.amount)}</strong>
          </p>

          <p>
            Trạng thái thanh toán:{' '}
            <strong
              className={
                payment.status === 'SUCCESS'
                  ? 'text-green-500'
                  : payment.status === 'REFUNDED'
                  ? 'text-blue-500'
                  : 'text-amber-500'
              }
            >
              {payment.status}
            </strong>
          </p>
        </div>
      )}

      {/* Admin xử lý giao dịch chưa có yêu cầu hoàn tiền */}
      {admin &&
        loaded &&
        !row &&
        payment &&
        payment.status !== 'REFUNDED' && (
          <>
            {payment.status !== 'SUCCESS' && (
              <button
                className={btn}
                disabled={busy}
                onClick={() => void run('recover')}
              >
                {busy
                  ? 'Đang đối soát...'
                  : 'Đối soát và khôi phục'}
              </button>
            )}

            <label className="block">
              <span className="font-medium">Căn cứ hoàn tiền</span>

              <select
                className="mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-lg max-md:min-h-12 max-md:scroll-mt-4 border border-slate-400 bg-slate-900 px-3 py-2.5 text-base text-white"
                value={reason}
                disabled={busy}
                onChange={(e) => setReason(e.target.value)}
              >
                <option value="">Không yêu cầu hoàn tiền</option>

                <option value="DUPLICATE">
                  Thu tiền trùng toàn bộ
                </option>

                <option value="ACCESS_FAILURE">
                  Không thể cấp quyền học
                </option>

                <option value="WRONG_COURSE">Mua nhầm khóa học (chưa học)</option>
                <option value="UNUSED">Chưa học, muốn hoàn tiền</option>
                <option value="POLICY">
                  Đủ điều kiện theo chính sách
                </option>
              </select>
            </label>

            {reason && (
              <>
                <textarea
                  className={inputClass}
                  rows={3}
                  maxLength={900}
                  disabled={busy}
                  placeholder="Ghi rõ căn cứ đã kiểm tra"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />

                <button
                  className={btn}
                  disabled={busy || !note.trim()}
                  onClick={() =>
                    void run('request-bank', {
                      reason,
                      note: note.trim(),
                    })
                  }
                >
                  {busy
                    ? 'Đang xử lý...'
                    : 'Yêu cầu thông tin ngân hàng'}
                </button>
              </>
            )}
          </>
        )}

      {admin && loaded && !payment && !row && (
        <p>Yêu cầu chưa liên kết giao dịch hợp lệ.</p>
      )}

      {!admin && loaded && !row && (
        <p>Chưa có yêu cầu hoàn tiền được xét duyệt.</p>
      )}

      {/* Thông tin hoàn tiền */}
      {row && (
        <>
          {row.reason && (
            <p>
              Căn cứ:{' '}
              <strong>
                {reasonLabels[row.reason] ?? row.reason}
              </strong>
            </p>
          )}

          <div className="space-y-2 rounded-lg border border-slate-400/20 p-3 max-md:space-y-3 max-md:[&>p>strong]:break-words">
            <p>
              Trạng thái:{' '}
              <strong>{labels[row.status] ?? row.status}</strong>
            </p>

            <p>
              Số tiền hoàn:{' '}
              <strong className="block text-xl font-bold tabular-nums @min-[600px]:inline max-md:!block max-md:mt-1 max-md:text-2xl">
                {formatMoney(row.amount)}
              </strong>
            </p>
          </div>

          {/* Chỉ Admin nhìn thấy mã hoàn tiền */}
          {admin && (
            <p className="break-all text-xs opacity-60">
              Mã hoàn tiền: {row.reference}
            </p>
          )}

          {/* ====================================== */}
          {/* HỌC VIÊN: CHỜ THÔNG TIN NGÂN HÀNG       */}
          {/* ====================================== */}

          {!admin && row.status === 'WAITING_BANK_INFO' && (
            <div className="space-y-4">
              <p>
                Vui lòng cung cấp thông tin tài khoản ngân hàng
                để nhận tiền hoàn.
              </p>

              <label className="block">
                <span className="font-medium">
                  Ngân hàng nhận tiền
                </span>

                <select
                  className="mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-lg max-md:min-h-12 max-md:scroll-mt-4 border border-slate-400 bg-white px-3 py-2.5 text-base text-slate-900"
                  value={bank.bin || ''}
                  disabled={busy}
                  onChange={(e) =>
                    setBank((prev) => ({
                      ...prev,
                      bin: e.target.value,
                    }))
                  }
                >
                  <option value="">
                    -- Chọn ngân hàng --
                  </option>

                  {bank.bin && !banks[bank.bin] && (
                    <option value={bank.bin}>
                      Ngân hàng đã lưu ({bank.bin})
                    </option>
                  )}

                  {Object.entries(banks)
                    .sort((a, b) =>
                      a[1].localeCompare(b[1], 'vi')
                    )
                    .map(([bin, name]) => (
                      <option key={bin} value={bin}>
                        {name}
                      </option>
                    ))}
                </select>
              </label>

              <label className="block">
                <span className="font-medium">Số tài khoản</span>

                <input
                  className={inputClass}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Nhập số tài khoản ngân hàng"
                  value={bank.account}
                  disabled={busy}
                  onChange={(e) =>
                    setBank((prev) => ({
                      ...prev,
                      account: e.target.value.replace(/\D/g, ''),
                    }))
                  }
                />
              </label>

              <label className="block">
                <span className="font-medium">
                  Tên chủ tài khoản
                </span>

                <input
                  className={inputClass}
                  type="text"
                  placeholder="Nhập tên chủ tài khoản"
                  value={bank.holder}
                  disabled={busy}
                  onChange={(e) =>
                    setBank((prev) => ({
                      ...prev,
                      holder: e.target.value,
                    }))
                  }
                />
              </label>

              <p className="text-xs opacity-70 max-md:text-sm max-md:leading-5">
                Chỉ cung cấp tài khoản ngân hàng của bạn.
                Không cung cấp mật khẩu, mã PIN hoặc OTP.
              </p>

              <button
                className={btn}
                disabled={
                  busy ||
                  !bank.bin ||
                  !bank.account.trim() ||
                  !bank.holder.trim()
                }
                onClick={() => {
                  if (
                    window.confirm(
                      'Bạn xác nhận thông tin nhận tiền đã chính xác?'
                    )
                  ) {
                    void run('bank', {
                      bin: bank.bin,
                      account: bank.account.trim(),
                      holder: bank.holder.trim(),
                    });
                  }
                }}
              >
                {busy
                  ? 'Đang gửi thông tin...'
                  : 'Gửi thông tin nhận tiền'}
              </button>
            </div>
          )}

          {/* ====================================== */}
          {/* HỌC VIÊN: ĐÃ GỬI THÔNG TIN             */}
          {/* ====================================== */}

          {!admin && row.status === 'BANK_INFO_SUBMITTED' && (
            <div className="space-y-3 rounded-xl border border-green-500/30 bg-green-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-green-600">
                Đã gửi thông tin nhận tiền thành công
              </p>

              <div className="space-y-2">
                <p>
                  Ngân hàng:{' '}
                  <strong>{banks[row.bin] ?? row.bin}</strong>
                </p>

                <p>
                  Số tài khoản: <strong>{row.account}</strong>
                </p>

                <p>
                  Chủ tài khoản: <strong>{row.holder}</strong>
                </p>

                <p>
                  Số tiền hoàn:{' '}
                  <strong>{formatMoney(row.amount)}</strong>
                </p>
              </div>

              <p className="opacity-80">
                Thông tin nhận tiền của bạn đã được ghi nhận.
                Vui lòng chờ Admin xét duyệt.
                Bạn không cần thực hiện thêm thao tác nào.
              </p>
            </div>
          )}

          {/* ====================================== */}
          {/* HỌC VIÊN: ĐANG XỬ LÝ HOÀN TIỀN          */}
          {/* ====================================== */}

          {!admin &&
            ['QUEUED', 'PROCESSING', 'MANUAL_PENDING'].includes(row.status) && (
              <div className="space-y-2 rounded-xl border border-blue-500/30 bg-blue-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
                <div className="flex items-center gap-2 max-md:items-start">
                  <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />

                  <p className="font-semibold text-blue-600">
                    Đang xử lý hoàn tiền
                  </p>
                </div>

                <p>
                  Yêu cầu của bạn đã được duyệt.
                  Admin đang xử lý chuyển khoản.
                </p>

                <p className="opacity-70">
                  Trạng thái sẽ được cập nhật tự động.
                </p>
              </div>
            )}

          {/* Học viên: Đang xác minh kết quả */}

          {!admin && row.status === 'REQUIRES_REVIEW' && (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-amber-600">
                Đang kiểm tra giao dịch hoàn tiền
              </p>

              <p>
                Hệ thống cần thêm thời gian để xác minh kết quả
                chuyển tiền. Vui lòng chờ thông báo.
              </p>
            </div>
          )}

          {/* Học viên: Hoàn tiền thành công */}

          {!admin &&
            ['REFUNDED', 'SUCCEEDED'].includes(row.status) && (
              <div className="space-y-3 rounded-xl border border-green-500/30 bg-green-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
                <p className="text-base font-semibold text-green-600">
                  Hoàn tiền thành công
                </p>

                <p>
                  Số tiền đã hoàn:{' '}
                  <strong>{formatMoney(row.amount)}</strong>
                </p>

                <p>
                  Ngân hàng:{' '}
                  <strong>{banks[row.bin] ?? row.bin}</strong>
                </p>

                <p>
                  Số tài khoản: <strong>{row.account}</strong>
                </p>

                <p>
                  Vui lòng kiểm tra tài khoản ngân hàng nhận tiền.
                </p>
              </div>
            )}

          {/* Học viên: Bị từ chối */}

          {!admin && row.status === 'REJECTED' && (
            <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-red-500">
                Yêu cầu hoàn tiền đã bị từ chối
              </p>

              <p>
                Vui lòng xem phản hồi của Admin để biết thêm
                chi tiết.
              </p>
            </div>
          )}

          {/* Học viên: Lệnh chi thất bại */}

          {!admin && row.status === 'FAILED' && (
            <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-red-500">
                Chưa thể hoàn tiền
              </p>

              <p>
                Hệ thống chưa hoàn tất được giao dịch chuyển tiền.
                Vui lòng chờ Admin kiểm tra và xử lý.
              </p>
            </div>
          )}

          {/* ====================================== */}
          {/* ADMIN: CHỜ HỌC VIÊN CUNG CẤP STK        */}
          {/* ====================================== */}

          {admin && row.status === 'WAITING_BANK_INFO' && (
            <div className="space-y-2 rounded-xl border border-blue-500/30 bg-blue-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-blue-500">
                Đang chờ học viên cung cấp thông tin ngân hàng
              </p>

              <p>
                Nút duyệt hoàn tiền sẽ tự động xuất hiện sau
                khi học viên gửi thông tin nhận tiền.
              </p>
            </div>
          )}

          {/* Admin: Thông tin ngân hàng */}

          {admin && row.account && (
            <div className="space-y-2 rounded-xl border border-slate-400/30 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold">
                Thông tin tài khoản nhận tiền
              </p>

              <p>
                Ngân hàng:{' '}
                <strong>{banks[row.bin] ?? row.bin}</strong>
              </p>

              <p>
                Số tài khoản: <strong>{row.account}</strong>
              </p>

              <p>
                Chủ tài khoản: <strong>{row.holder}</strong>
              </p>
            </div>
          )}

          {/* ====================================== */}
          {/* ADMIN: DUYỆT HOÀN TIỀN                  */}
          {/* ====================================== */}

          {admin && row.status === 'BANK_INFO_SUBMITTED' && (
            <div className="space-y-3">
              <p className="font-semibold text-blue-500">
                Học viên đã cung cấp thông tin ngân hàng
              </p>

              <p>
                Kiểm tra chủ tài khoản, số tiền và chính sách
                hoàn tiền trước khi duyệt.
                Sau khi duyệt, Admin tự chuyển khoản bằng ứng dụng ngân hàng.
              </p>

              {!row.reason?.trim() && (
                <label className="block">
                  <span className="font-medium">Xác nhận căn cứ hoàn tiền theo chính sách (yêu cầu cũ)</span>
                  <textarea className={inputClass} rows={3} maxLength={900} value={note}
                    disabled={busy} onChange={e => setNote(e.target.value)}
                    placeholder="Ghi rõ chính sách và lý do chấp thuận hoàn tiền" />
                </label>
              )}
              {!enabled && (
                <p className="text-red-500">
                  Chức năng hoàn tiền chưa sẵn sàng.
                </p>
              )}

              <button
                className="min-h-11 w-full whitespace-normal rounded-lg bg-green-600 px-3 py-3 text-sm font-medium @min-[600px]:w-auto text-white max-md:!w-full max-md:min-h-12 max-md:text-base max-md:leading-snug transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
                disabled={busy || !enabled || (!row.reason?.trim() && !note.trim())}
                onClick={() => {
                  const confirmed = window.confirm(
                    `Xác nhận hoàn ${formatMoney(row.amount)}?\n\n` +
                      `Ngân hàng: ${banks[row.bin] ?? row.bin}\n` +
                      `Số tài khoản: ${row.account}\n` +
                      `Chủ tài khoản: ${row.holder}\n\n` +
                      'Chỉ duyệt hồ sơ, chưa chuyển tiền.'
                  );

                  if (confirmed) {
                    void run('approve', { bin: row.bin, account: row.account, holder: row.holder, note: note.trim() });
                  }
                }}
              >
                {busy
                  ? 'Đang xử lý...'
                  : 'Duyệt hoàn tiền thủ công'}
              </button>
            </div>
          )}

          {/* Admin: Từ chối hoàn tiền */}

          {admin &&
            ['WAITING_BANK_INFO', 'BANK_INFO_SUBMITTED'].includes(
              row.status
            ) && (
              <button
                className="min-h-11 w-full whitespace-normal rounded-lg bg-red-700 px-3 py-3 text-sm font-medium @min-[600px]:w-auto text-white max-md:!w-full max-md:min-h-12 max-md:text-base max-md:leading-snug transition hover:bg-red-800 disabled:opacity-40"
                disabled={busy}
                onClick={() => {
                  const rejectNote = window.prompt(
                    'Nhập lý do từ chối hoàn tiền'
                  );

                  if (rejectNote?.trim()) {
                    void run('reject', {
                      reason: 'REJECTED',
                      note: rejectNote.trim(),
                    });
                  }
                }}
              >
                Từ chối hoàn tiền
              </button>
            )}

          {admin && row.status === 'MANUAL_PENDING' && (
            <div className="space-y-3 rounded-xl border border-blue-500/30 p-3">
              <p>Kiểm tra lịch sử chuyển khoản trước khi chuyển. Chuyển đúng số tiền và tài khoản ở trên. Không chuyển lại nếu đã chuyển.</p>
              <button className={btn} disabled={busy} onClick={() => {
                const transactionCode = window.prompt('Nhập mã giao dịch ngân hàng đã chuyển thành công');
                if (transactionCode?.trim() && window.confirm('Xác nhận đã chuyển thành công đúng số tiền, đúng tài khoản và đã kiểm tra không trùng?')) {
                  void run('confirm-manual', { bin: row.bin, account: row.account, holder: row.holder, transactionCode: transactionCode.trim() });
                }
              }}>Xác nhận đã chuyển khoản</button>
            </div>
          )}

          {/* Admin: Đang chuyển tiền */}

          {admin &&
            ['QUEUED', 'PROCESSING'].includes(row.status) && (
              <div className="space-y-2 rounded-xl border border-blue-500/30 bg-blue-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
                <div className="flex items-center gap-2 max-md:items-start">
                  <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />

                  <p className="font-semibold text-blue-500">
                    Lệnh chi cũ cần đối soát
                  </p>
                </div>

                <p>
                  Kiểm tra lịch sử payOS và ngân hàng. Không chuyển lại khi chưa xác minh.
                </p>
              </div>
            )}

          {/* Admin: Cần xác minh */}

          {admin && row.status === 'REQUIRES_REVIEW' && (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-amber-500">
                Lệnh chi cần được xác minh
              </p>

              <p>
                Chưa xác định được kết quả cuối cùng từ payOS.
                Không tạo thêm lệnh chuyển tiền để tránh
                hoàn tiền trùng.
              </p>

            </div>
          )}

          {/* Admin: Hoàn tiền thành công */}

          {admin &&
            ['REFUNDED', 'SUCCEEDED'].includes(row.status) && (
              <div className="space-y-2 rounded-xl border border-green-500/30 bg-green-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
                <p className="font-semibold text-green-500">
                  Hoàn tiền thành công
                </p>

                <p>
                  Số tiền đã hoàn:{' '}
                  <strong>{formatMoney(row.amount)}</strong>
                </p>

                <p>Giao dịch hoàn tiền đã hoàn tất.</p>
              </div>
            )}

          {/* Admin: Đã từ chối */}

          {admin && row.status === 'REJECTED' && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-red-500">
                Đã từ chối yêu cầu hoàn tiền
              </p>
            </div>
          )}

          {/* Admin: Lệnh chi thất bại */}

          {admin && row.status === 'FAILED' && (
            <div className="space-y-2 rounded-xl border border-red-500/30 bg-red-500/5 p-3 @min-[600px]:p-4 max-md:!p-3 max-md:leading-6">
              <p className="font-semibold text-red-500">
                Lệnh chi chưa thành công
              </p>

              <p>
                Kiểm tra kết quả trên payOS trước khi thực hiện
                bất kỳ thao tác chuyển tiền nào khác.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
