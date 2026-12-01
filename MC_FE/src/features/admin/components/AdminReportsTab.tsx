import React, { useEffect, useState } from 'react';
import { request } from '../../../services/api';

type Option = { id: number; name: string; instructor?: string; instructorId?: number };
type Options = { courses: Option[]; instructors: Option[]; learners: Option[] };
type Report = { rows: Record<string, string | number | null>[]; metrics: Record<string, number> };
type Kind = 'revenue' | 'courses' | 'learners';
const titles = { revenue: 'Báo cáo doanh thu', courses: 'Báo cáo khóa học', learners: 'Báo cáo tiến độ học viên' };
const labels: Record<string,string> = { revenue:'Doanh thu (VNĐ)', successful:'Thành công', pending:'Đang chờ', failed:'Thất bại', cancelled:'Đã hủy', expired:'Hết hạn', refunded:'Hoàn tiền', courses:'Khóa học', enrollments:'Lượt ghi danh', completed:'Hoàn thành', averageProgress:'Tiến độ trung bình (%)', paymentId:'Mã giao dịch', createdAt:'Ngày tạo (UTC)', learner:'Học viên', status:'Trạng thái', amount:'Giá trị (VNĐ)', courseId:'Mã khóa học', title:'Tên khóa học', instructor:'Giảng viên', completionRate:'Tỷ lệ hoàn thành (%)', enrollmentId:'Mã ghi danh', course:'Khóa học', enrolledAt:'Ngày ghi danh (UTC)', progress:'Tiến độ (%)', completedLessons:'Bài đã hoàn thành' };
const field = 'rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-100 w-full';
const button = 'rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white disabled:opacity-50';
const date = (d: Date) => d.toISOString().slice(0,10);
const loadOptions = async () => (await request<{data: Options}>('/admin/reports/options')).data;
const errorText = (e: unknown) => e instanceof Error ? e.message : String(e);
const format = (v: string | number | null) => typeof v === 'number' ? v.toLocaleString('vi-VN',{maximumFractionDigits:2}) : v ?? '—';

export function AdminReportsTab() {
  const [kind,setKind] = useState<Kind>('revenue');
  const [from,setFrom] = useState(date(new Date(Date.now()-30*86400000)));
  const [to,setTo] = useState(date(new Date()));
  const [course,setCourse] = useState(''); const [learner,setLearner] = useState('');
  const [options,setOptions] = useState<Options>(); const [report,setReport] = useState<Report>();
  const [error,setError] = useState(''); const [busy,setBusy] = useState(false); const [page,setPage] = useState(0);
  useEffect(()=>{ loadOptions().then(setOptions).catch(e=>setError(errorText(e))); },[]);
  const reset = () => {setReport(undefined);setPage(0);setError('');};
  const generate = async () => {
    reset(); if (!from || !to || from>to) {setError('Khoảng thời gian không hợp lệ.');return;}
    setBusy(true);
    try { const q = new URLSearchParams({from,to}); if(course) q.set('courseId',course); if(kind==='learners' && learner) q.set('learnerId',learner);
      setReport((await request<{data:Report}>(`/admin/reports/${kind}?${q}`)).data);
    } catch(e) {setError(errorText(e));} finally {setBusy(false);}
  };
  const columns = Object.keys(report?.rows[0] ?? {});
  const exportCsv = () => {
    if(!report) return;
    const cell = (v: unknown) => {let s=String(v??''); if(typeof v==='string' && /^[\s]*[=+@\-]/.test(s)) s="'"+s; return '"'+s.replaceAll('"','""')+'"';};
    const csv = [columns.map(k=>cell(labels[k]??k)).join(','), ...report.rows.map(r=>columns.map(k=>cell(r[k])).join(','))].join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a'); a.href=url;a.download=`${kind}-${from}-${to}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <section className="space-y-5 p-4 md:p-7"><h1 className="text-2xl font-black">Báo cáo & Thống kê</h1>
    <div className="flex flex-wrap gap-2">{(Object.keys(titles) as Kind[]).map(k=><button key={k} disabled={busy} onClick={()=>{setKind(k);reset();}} className={`rounded-lg px-4 py-2 ${kind===k?'bg-blue-600':'bg-slate-800'}`}>{titles[k]}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();void generate();}} className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-4"><h2 className="font-bold">{titles[kind]}</h2><fieldset disabled={busy} className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <label>Từ ngày<input type="date" required className={field} value={from} onChange={e=>{setFrom(e.target.value);reset();}}/></label>
      <label>Đến ngày<input type="date" required className={field} value={to} onChange={e=>{setTo(e.target.value);reset();}}/></label>
      <label>Khóa học<select className={field} value={course} onChange={e=>{setCourse(e.target.value);reset();}}><option value="">Tất cả</option>{options?.courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {kind==='learners'&&<label>Học viên<select className={field} value={learner} onChange={e=>{setLearner(e.target.value);reset();}}><option value="">Tất cả</option>{options?.learners.map(c=><option key={c.id} value={c.id}>{c.name} (#{c.id})</option>)}</select></label>}
    </fieldset><p className="text-sm text-slate-400">{kind==='revenue'?'Theo ngày tạo giao dịch (UTC), chỉ SUCCESS được tính doanh thu.': 'Theo ngày ghi danh (UTC); tiến độ và trạng thái hiện tại, không phải ảnh chụp lịch sử.'}</p><button className={button} disabled={busy}>{busy?'Đang tạo báo cáo…':'Tạo báo cáo'}</button></form>
    {error&&<p role="alert" className="text-rose-300">{error}</p>}
    {report&&<><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(report.metrics).map(([k,v])=><div key={k} className="rounded-xl border border-slate-800 bg-slate-900 p-4"><p className="text-sm text-slate-400">{labels[k]??k}</p><strong className="text-2xl text-blue-300">{format(v)}</strong></div>)}</div>
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4"><h2 className="font-bold mb-3">Biểu đồ thống kê</h2>{Object.entries(report.metrics).filter(([k])=>k!=='revenue' && k!=='averageProgress').map(([k,v])=><div key={k} className="grid grid-cols-[minmax(110px,1fr)_3fr_70px] items-center gap-3 mb-2 text-sm"><span>{labels[k]??k}</span><div className="h-3 rounded bg-slate-800"><div className="h-3 rounded bg-blue-500" style={{width:`${Math.max(0,v)/Math.max(1,...Object.entries(report.metrics).filter(([key])=>key!=='revenue' && key!=='averageProgress').map(([,n])=>n))*100}%`}}/></div><span>{format(v)}</span></div>)}</div>
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4"><div className="flex justify-between items-center mb-4"><h2 className="font-bold">Kết quả ({report.rows.length})</h2><button disabled={!report.rows.length} className={button} onClick={exportCsv}>Xuất CSV (Excel)</button></div>
    {report.rows.length===0?<p>Không có dữ liệu phù hợp.</p>:<div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr>{columns.map(k=><th key={k} className="p-3 text-slate-400">{labels[k]??k}</th>)}</tr></thead><tbody>{report.rows.slice(page*25,page*25+25).map((r,i)=><tr key={i} className="border-t border-slate-800">{columns.map(k=><td key={k} className="p-3">{format(r[k])}</td>)}</tr>)}</tbody></table></div>}
    <div className="flex gap-3 items-center mt-4"><button disabled={page===0} className={button} onClick={()=>setPage(p=>p-1)}>Trước</button><span>Trang {page+1} / {Math.max(1,Math.ceil(report.rows.length/25))}</span><button disabled={(page+1)*25>=report.rows.length} className={button} onClick={()=>setPage(p=>p+1)}>Sau</button></div></div></>}
  </section>;
}

export function InstructorAssignment({onSaved}:{onSaved:()=>void}) {
  const [options,setOptions]=useState<Options>(); const [course,setCourse]=useState(''); const [instructor,setInstructor]=useState(''); const [message,setMessage]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false); const [open,setOpen]=useState(false);
  useEffect(()=>{if(open) loadOptions().then(setOptions).catch(e=>setError(errorText(e)));},[open]);
  const selected=options?.courses.find(c=>String(c.id)===course);
  const save=async()=>{setBusy(true);setError('');setMessage('');try{const r=await request<{data:{instructor:string}}>(`/admin/reports/courses/${course}/instructor`,{method:'PUT',body:JSON.stringify({instructorId:Number(instructor)})});setMessage(`Đã phân công: ${r.data.instructor}`);setOptions(old=>old?{...old,courses:old.courses.map(c=>String(c.id)===course?{...c,instructor:r.data.instructor,instructorId:Number(instructor)}:c)}:old);onSaved();}catch(e){setError(errorText(e));}finally{setBusy(false);}};
  return <section className="mx-4 my-4 rounded-xl border border-slate-800 bg-slate-900 p-4"><button className={button} onClick={()=>setOpen(v=>!v)} disabled={busy}>{open?'Đóng phân công':'Phân công giảng viên'}</button>{open&&<form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();if(window.confirm('Xác nhận chuyển giảng viên phụ trách khóa học?'))void save();}}><fieldset disabled={busy} className="grid gap-3 md:grid-cols-2"><label>Khóa học<select required className={field} value={course} onChange={e=>{setCourse(e.target.value);setInstructor('');setMessage('');}}><option value="">Chọn khóa học</option>{options?.courses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Giảng viên mới<select required className={field} value={instructor} onChange={e=>setInstructor(e.target.value)}><option value="">Chọn giảng viên</option>{options?.instructors.map(i=><option key={i.id} value={i.id}>{i.name} (#{i.id})</option>)}</select></label></fieldset><p>Giảng viên hiện tại: {selected?.instructor??'—'}</p><button className={button} disabled={busy||!course||!instructor}>{busy?'Đang lưu…':'Lưu phân công'}</button>{message&&<p role="status" className="text-emerald-300">{message}</p>}{error&&<p role="alert" className="text-rose-300">{error}</p>}</form>}</section>;
}
