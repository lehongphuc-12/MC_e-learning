import { RefundPanel } from './RefundPanel';
import React, { useEffect, useState } from 'react';
import { ArrowLeft, Headset, Plus, RefreshCw, Send } from 'lucide-react';
import { paymentApi } from '../payment/api/paymentApi';
import type { PaymentDetailsDto } from '../payment/types/paymentTypes';
import { request } from '../../services/api';

type Message = { id: number; senderName: string; body: string; createdAt: string };
type Ticket = { id: number; relatedPaymentId?: number | null; publicCode: string; category: string; subject: string; description: string; status: string; createdAt: string; messages: Message[] };
type PageData = { items: Ticket[]; totalPages: number };
const labels: Record<string, string> = { OPEN: 'Mới', IN_PROGRESS: 'Đang xử lý', WAITING_FOR_USER: 'Chờ bạn phản hồi', RESOLVED: 'Đã giải quyết', CLOSED: 'Đã đóng' };
const field = 'min-h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base max-md:min-h-12 max-md:max-w-full outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const secondary = 'min-h-11 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold max-md:min-h-12 max-md:whitespace-normal disabled:opacity-40';

export const MySupportRequestsPage: React.FC = () => {
  const [items, setItems] = useState<Ticket[]>([]); const [selected, setSelected] = useState<Ticket | null>(null);
  const [subject, setSubject] = useState(''); const [description, setDescription] = useState(''); const [category, setCategory] = useState('OTHER');
  const [reply, setReply] = useState(''); const [creating, setCreating] = useState(false); const [error, setError] = useState(''); const [showForm, setShowForm] = useState(false);
  const [payments, setPayments] = useState<PaymentDetailsDto[]>([]);
  const [paymentId, setPaymentId] = useState('');
  const [paymentPage, setPaymentPage] = useState(1);
  const [paymentPages, setPaymentPages] = useState(1);
  useEffect(() => {
    if (category !== 'PAYMENT') return;
    let active = true;
    paymentApi.getMyPaymentHistory({ page: paymentPage, pageSize: 20 }).then(r => {
      if (active) { setPayments(r.data?.items ?? []); setPaymentPages(r.data?.totalPages ?? 1); }
    }).catch(e => { if (active) setError(String(e)); });
    return () => { active = false; };
  }, [category, paymentPage]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('paymentId');
    if (!id || !/^\d+$/.test(id)) return;
    setCategory('PAYMENT'); setPaymentId(id);
    if (params.get('intent') === 'refund') {
      setSubject(`Yêu cầu hoàn tiền #${id}`);
      setDescription('Tôi muốn hoàn tiền vì mua nhầm khóa học hoặc chưa bắt đầu học. Vui lòng kiểm tra điều kiện hoàn tiền.');
      setShowForm(true);
      return;
    }
    setSubject(`Đối soát thanh toán #${id}`);
    setDescription(`Tôi đã chuyển tiền nhưng chưa nhận khóa học. Payment ID: ${id}. Mã đơn hàng: ${(params.get('orderCode') || '').slice(0, 100)}. Vui lòng kiểm tra giao dịch.`);
    setShowForm(true);
  }, []);
  const load = async () => { const response = await request<{ success: boolean; data: PageData }>('/support-requests/mine?page=1&pageSize=50'); const list = response.data?.items ?? []; setItems(list); if (selected) setSelected(list.find(x => x.id === selected.id) ?? null); };
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : 'Không tải được yêu cầu hỗ trợ.')); }, []);
  const create = async (e: React.FormEvent) => { e.preventDefault(); setCreating(true); setError(''); try { const response = await request<{ success: boolean; data: Ticket }>('/support-requests', { method: 'POST', body: JSON.stringify({ category, subject, description, relatedPaymentId: category === 'PAYMENT' && paymentId ? Number(paymentId) : null }) }); await load(); setSelected(response.data); setShowForm(false); setSubject(''); setDescription(''); setPaymentId(''); } catch (e) { setError(e instanceof Error ? e.message : 'Không gửi được yêu cầu.'); } finally { setCreating(false); } };
  const send = async () => { if (!selected || !reply.trim()) return; try { await request(`/support-requests/${selected.id}/messages`, { method: 'POST', body: JSON.stringify({ body: reply.trim() }) }); setReply(''); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'Không gửi được phản hồi.'); } };
  return (
    <main className="@container mx-auto w-full min-w-0 max-w-6xl px-3 py-4 max-md:px-2 sm:px-6 sm:py-8">
      <header className="mb-4 flex min-w-0 flex-col gap-3 rounded-2xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-4 text-white shadow-xl max-md:p-3 @min-[760px]:flex-row @min-[760px]:items-end @min-[760px]:justify-between @min-[760px]:p-6">
        <div className="min-w-0"><div className="flex items-center gap-2 text-blue-300"><Headset className="h-5 w-5 shrink-0"/><span className="text-xs font-bold uppercase tracking-widest">MSEEK Support</span></div><h1 className="mt-2 break-words text-xl font-black sm:text-2xl">Yêu cầu hỗ trợ của tôi</h1><p className="mt-1 text-sm leading-5 text-blue-100/75">Gửi câu hỏi và theo dõi phản hồi từ đội ngũ hỗ trợ.</p></div>
        <div className="flex shrink-0 gap-2 max-md:w-full"><button type="button" onClick={() => void load().catch(e => setError(e instanceof Error ? e.message : 'Không tải được yêu cầu hỗ trợ.'))} className="flex h-11 w-11 max-md:h-12 max-md:w-12 shrink-0 items-center justify-center rounded-xl border border-white/20 hover:bg-white/10" title="Tải lại" aria-label="Tải lại"><RefreshCw className="h-5 w-5"/></button><button type="button" onClick={() => setShowForm(v => !v)} aria-expanded={showForm} className="inline-flex min-h-11 max-md:min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 py-2.5 text-sm font-bold text-slate-950"><Plus className="h-4 w-4 shrink-0"/>Gửi yêu cầu</button></div>
      </header>
      {error && <div role="alert" className="mb-4 break-words rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {showForm && <form onSubmit={e => void create(e)} className="mb-4 grid min-w-0 gap-3 rounded-2xl border border-blue-100 bg-white p-3 shadow-sm max-md:gap-4 @min-[700px]:grid-cols-2 @min-[700px]:p-5">
        <h2 className="font-bold @min-[700px]:col-span-2">Tạo yêu cầu hỗ trợ mới</h2>
        <label className="min-w-0 space-y-1 text-sm font-medium">Danh mục<select value={category} onChange={e => setCategory(e.target.value)} className={field}><option value="OTHER">Khác</option><option value="COURSE">Khóa học</option><option value="PAYMENT">Thanh toán</option><option value="ACCOUNT">Tài khoản</option><option value="TECHNICAL">Lỗi kỹ thuật</option></select></label>
        <label className="min-w-0 space-y-1 text-sm font-medium">Tiêu đề<input required minLength={4} maxLength={160} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Tiêu đề" className={field}/></label>
        {category === 'PAYMENT' && <div className="min-w-0 space-y-2 @min-[700px]:col-span-2"><label className="block space-y-1 text-sm font-medium">Giao dịch cần hỗ trợ<select value={paymentId} onChange={e => setPaymentId(e.target.value)} className={field}><option value="">Chưa xác định giao dịch</option>{paymentId && !payments.some(p => String(p.paymentId) === paymentId) && <option value={paymentId}>Giao dịch #{paymentId}</option>}{payments.map(p => <option key={p.paymentId} value={p.paymentId}>#{p.paymentId} · {p.courseTitle} · {p.amount.toLocaleString('vi-VN')} đ · {p.paymentStatus}</option>)}</select></label><div className="flex items-center justify-between gap-2 text-sm max-md:flex-wrap"><button className={secondary} type="button" disabled={paymentPage <= 1} onClick={() => setPaymentPage(p => p-1)}>Trang trước</button><span>{paymentPage}/{paymentPages}</span><button className={secondary} type="button" disabled={paymentPage >= paymentPages} onClick={() => setPaymentPage(p => p+1)}>Trang sau</button></div></div>}
        <label className="min-w-0 space-y-1 text-sm font-medium @min-[700px]:col-span-2">Mô tả vấn đề<textarea required minLength={10} maxLength={4000} value={description} onChange={e => setDescription(e.target.value)} placeholder="Mô tả chi tiết vấn đề…" className={`${field} min-h-28 resize-y max-md:min-h-36`}/></label>
        <div className="grid grid-cols-2 gap-2 @min-[700px]:col-span-2 @min-[700px]:flex @min-[700px]:justify-end"><button type="button" onClick={() => setShowForm(false)} className={secondary}>Hủy</button><button disabled={creating} className="min-h-11 max-md:min-h-12 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{creating ? 'Đang gửi…' : 'Gửi hỗ trợ'}</button></div>
      </form>}
      <div className="grid min-w-0 items-start gap-4 @min-[900px]:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
        <section className={`${selected ? 'hidden @min-[900px]:block' : ''} min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm`}>
          <h2 className="border-b p-4 font-bold">Lịch sử yêu cầu</h2>
          {items.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Bạn chưa gửi yêu cầu hỗ trợ nào.</p> : items.map(item => <button key={item.id} type="button" onClick={() => setSelected(item)} className={`w-full min-w-0 border-b p-3 max-md:py-4 text-left last:border-b-0 hover:bg-blue-50 sm:p-4 ${selected?.id === item.id ? 'bg-blue-50' : ''}`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="break-all text-xs font-bold text-blue-600">{item.publicCode}</span><span className="max-w-full break-words rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">{labels[item.status] ?? item.status}</span></div><p className="mt-2 break-words max-md:[overflow-wrap:anywhere] font-semibold text-slate-900">{item.subject}</p><p className="mt-1 text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString('vi-VN')}</p></button>)}
        </section>
        <section className={`${!selected ? 'hidden @min-[900px]:block' : ''} min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm @min-[900px]:min-h-[380px] @min-[900px]:p-5`}>
          {!selected ? <div className="grid min-h-[330px] place-items-center text-center text-sm text-slate-500">Chọn một yêu cầu để xem trao đổi.</div> : <>
            <button type="button" onClick={() => setSelected(null)} className="mb-3 inline-flex min-h-11 max-md:min-h-12 max-md:w-full max-md:justify-center items-center gap-2 rounded-xl bg-blue-50 px-3 text-sm font-bold text-blue-700 @min-[900px]:hidden"><ArrowLeft size={18}/>Danh sách yêu cầu</button>
            <p className="break-words text-xs font-bold text-blue-600">{selected.publicCode} · {labels[selected.status] ?? selected.status}</p>{selected.relatedPaymentId && <p className="mt-1 text-sm">Giao dịch #{selected.relatedPaymentId}</p>}
            <h2 className="mt-2 break-words max-md:[overflow-wrap:anywhere] text-lg font-black text-slate-900 sm:text-xl">{selected.subject}</h2>
            <p className="mt-3 whitespace-pre-wrap break-words max-md:[overflow-wrap:anywhere] rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-700">{selected.description}</p>
            {selected.relatedPaymentId && <div className="mt-3 min-w-0 max-w-full overflow-x-auto"><RefundPanel key={selected.id} id={selected.id}/></div>}
            <h3 className="mt-4 text-sm font-bold text-slate-800">Trao đổi</h3>
            <div className="my-3 max-h-[45dvh] max-md:space-y-3 space-y-2 overflow-y-auto overscroll-contain @min-[900px]:max-h-64">{selected.messages?.map(m => <article key={m.id} className="min-w-0 rounded-xl bg-blue-50 p-3 text-sm leading-6"><p className="mb-1 break-words text-xs text-slate-500">{m.senderName} · {new Date(m.createdAt).toLocaleString('vi-VN')}</p><p className="whitespace-pre-wrap break-words max-md:[overflow-wrap:anywhere]">{m.body}</p></article>)}</div>
            <div className="flex min-w-0 items-end gap-2 max-md:flex-col max-md:items-stretch"><textarea rows={2} aria-label="Phản hồi yêu cầu" value={reply} onChange={e => setReply(e.target.value)} maxLength={4000} placeholder="Phản hồi yêu cầu…" className={`${field} flex-1 resize-y max-md:min-h-24`}/><button type="button" onClick={() => void send()} disabled={!reply.trim()} className="inline-flex min-h-11 max-md:min-h-12 max-md:w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"><Send className="h-4 w-4"/>Gửi</button></div>
          </>}
        </section>
      </div>
    </main>
  );
};
