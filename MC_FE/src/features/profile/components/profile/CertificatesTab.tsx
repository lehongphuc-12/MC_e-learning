import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Calendar, ExternalLink, ShieldCheck } from 'lucide-react';
import { useMyCertificates } from '../../../courses/hooks/useCertificateQueries';

export const CertificatesTab: React.FC = () => {
  const { data: myCertificates = [], isLoading } = useMyCertificates();

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-500" />
            <span>Chứng chỉ của tôi</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Danh sách các chứng chỉ hoàn thành khóa học chính thức từ MSEEK.
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200/80 tabular-nums">
          {myCertificates.length} chứng chỉ
        </span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-100 p-5 space-y-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/3" />
                </div>
              </div>
              <div className="h-10 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : myCertificates.length === 0 ? (
        <div className="py-12 px-4 text-center space-y-3 rounded-2xl bg-slate-50/70 border border-dashed border-slate-200">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200/70">
            <Award className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Chưa có chứng chỉ nào</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Hoàn thành 100% nội dung và bài kiểm tra của khóa học đã đăng ký để nhận chứng chỉ chính thức.
          </p>
          <div className="pt-2">
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              Khám phá khóa học
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myCertificates.map((cert) => (
            <article
              key={cert.certificateId}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 hover:border-slate-300 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Award className="w-5 h-5 text-amber-500 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm line-clamp-1" title={cert.courseTitle}>
                        {cert.courseTitle}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono mt-0.5 truncate">
                        {cert.certificateCode}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-semibold shrink-0">
                    <ShieldCheck className="w-3 h-3" />
                    Đã xác thực
                  </span>
                </div>

                <div className="text-xs text-slate-600 space-y-1.5 pt-3 border-t border-slate-100">
                  <p>
                    Học viên: <strong className="text-slate-900 font-semibold">{cert.learnerName}</strong>
                  </p>
                  {cert.instructorName && (
                    <p>
                      Giảng viên: <strong className="text-slate-800 font-semibold">{cert.instructorName}</strong>
                    </p>
                  )}
                  <p className="flex items-center gap-1.5 text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Ngày cấp: {new Date(cert.issuedAt).toLocaleDateString('vi-VN')}</span>
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  to={`/certificates/${cert.certificateId}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                  <span>Xem chứng chỉ</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
