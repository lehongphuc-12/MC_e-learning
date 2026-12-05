import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  CheckCircle,
  Clock,
  Loader2,
  Lock,
  PlayCircle,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { EnrolledCourse } from '../../../../data/mockData';
import { ToastType } from '../../../../components/common/Toast';
import { useCertificateAction } from '../../../speaking/certificate/useCertificateAction';

const FALLBACK_COURSE_THUMBNAIL =
  'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80';

export interface MyCourseCardProps {
  item: EnrolledCourse;
  clockNow: number;
  isPendingExtension: boolean;
  onNavigateToCourse: (courseId: string) => void;
  onNavigateToLearn: (courseId: string) => void;
  onNavigateToSummary: (courseId: string) => void;
  onRequestExtension: (item: EnrolledCourse) => void;
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

export const MyCourseCard: React.FC<MyCourseCardProps> = ({
  item,
  clockNow,
  isPendingExtension,
  onNavigateToCourse,
  onNavigateToLearn,
  onNavigateToSummary,
  onRequestExtension,
  onToast,
}) => {
  const navigate = useNavigate();
  const [imgSrc, setImgSrc] = useState<string>(item.course.thumbnail || FALLBACK_COURSE_THUMBNAIL);

  const numericCourseId = Number(item.course.id) || 0;
  const { isIssuing, issueOrGetCertificate } = useCertificateAction({
    courseId: numericCourseId,
    autoFetch: false,
    onIssued: (cert) => {
      if (cert?.certificateId) {
        navigate(`/certificates/${cert.certificateId}`);
      } else {
        onToast?.('Không thể mở chứng chỉ', 'Không tìm thấy mã chứng chỉ hợp lệ.', 'error');
      }
    },
    onError: (message) => {
      onToast?.('Không thể mở chứng chỉ', message, 'error');
    },
  });

  const handleOpenCertificate = async () => {
    const knownCertId = item.certificateId ? Number(item.certificateId) : 0;
    if (knownCertId > 0) {
      navigate(`/certificates/${knownCertId}`);
      return;
    }

    await issueOrGetCertificate();
  };

  const totalCount = item.totalLecturesCount || 9;
  const displayCompletedCount = item.completedLecturesCount || 0;
  const displayProgressPercent = Math.round(item.progressPercent ?? 0);
  const isItemCompleted = item.status === 'completed' && displayProgressPercent >= 100;

  const expiresAt = item.expiresAt ? new Date(item.expiresAt) : null;
  const daysUntilExpiry = expiresAt ? Math.ceil((expiresAt.getTime() - clockNow) / 86400000) : null;
  const hasCourseAccess = item.isAccessGranted !== false && !item.isExpired;
  const canRequestExtension =
    expiresAt !== null &&
    ((item.isExpired === true && daysUntilExpiry! >= -30) ||
      (item.isAccessGranted !== false && daysUntilExpiry! <= 14 && daysUntilExpiry! >= 0));

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col sm:flex-row group hover:border-blue-200">
      {/* ── Section 1: Thumbnail (Kích thước cố định đồng nhất mọi card) ── */}
      <div
        onClick={() => onNavigateToCourse(item.course.id)}
        className="relative w-full aspect-video sm:w-[272px] sm:h-[176px] sm:aspect-auto sm:my-3 sm:ml-3 shrink-0 bg-slate-100 overflow-hidden rounded-t-2xl sm:rounded-xl cursor-pointer"
        title="Xem chi tiết khóa học"
      >
        <img
          src={imgSrc}
          alt={item.course.title}
          onError={() => {
            if (imgSrc !== FALLBACK_COURSE_THUMBNAIL) {
              setImgSrc(FALLBACK_COURSE_THUMBNAIL);
            }
          }}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent sm:bg-none pointer-events-none" />

        {/* Status Badge */}
        <div className="absolute top-3 left-3">
          {!hasCourseAccess ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500 text-white shadow-md">
              <Lock className="w-3.5 h-3.5" />
              {item.isExpired ? 'Hết hạn' : 'Đã khóa'}
            </span>
          ) : isItemCompleted ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-md">
              <CheckCircle className="w-3.5 h-3.5" />
              Hoàn thành
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-600 text-white shadow-md">
              <Clock className="w-3.5 h-3.5" />
              Đang học
            </span>
          )}
        </div>
      </div>

      {/* ── Section 2: Info & Progress ─────────────────────────────────── */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between overflow-hidden">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
              {item.course.category}
            </span>
            <span className="flex items-center gap-1 text-slate-400">
              <Clock className="w-3.5 h-3.5" />
              Vừa học: {item.lastAccessed}
            </span>
          </div>

          <h3
            onClick={() => onNavigateToCourse(item.course.id)}
            className="font-bold text-slate-900 text-base sm:text-lg leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors cursor-pointer"
            title="Xem chi tiết khóa học"
          >
            {item.course.title}
          </h3>

          {/* Instructor */}
          <div className="flex items-center gap-2 pt-0.5">
            <img
              src={item.course.instructor.avatar}
              alt={item.course.instructor.name}
              className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover border border-slate-200"
            />
            <span className="text-xs font-medium text-slate-600">
              {item.course.instructor.name}
            </span>
          </div>
        </div>

        {/* Progress section */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              Tiến độ bài học ({displayCompletedCount}/{totalCount})
            </span>
            <span className="font-bold text-blue-600">{displayProgressPercent}%</span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isItemCompleted
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600'
              }`}
              style={{ width: `${displayProgressPercent}%` }}
            />
          </div>

          {/* Last accessed lecture subtitle */}
          {item.lastLectureTitle && (
            <p className="text-[11px] text-slate-500 line-clamp-1 italic">
              Bài tiếp theo: <span className="text-slate-700 font-medium">{item.lastLectureTitle}</span>
            </p>
          )}
          {expiresAt ? (
            <p
              className={`text-[11px] font-semibold ${
                !hasCourseAccess
                  ? 'text-rose-700'
                  : daysUntilExpiry! <= 14
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {!hasCourseAccess
                ? item.isExpired
                  ? `Quyền học đã hết hạn ${expiresAt.toLocaleDateString('vi-VN')}`
                  : 'Quyền truy cập quà tặng hiện không hoạt động'
                : `${daysUntilExpiry! <= 0 ? 'Còn dưới 1 ngày' : `Còn ${daysUntilExpiry} ngày`} · hết hạn ${expiresAt.toLocaleDateString('vi-VN')}`}
            </p>
          ) : (
            <p className="text-[11px] font-semibold text-slate-500">Quyền học không giới hạn thời gian</p>
          )}
        </div>
      </div>

      {/* ── Section 3: Action Buttons ──────────────────────────────────── */}
      <div className="p-4 sm:p-5 border-t sm:border-t-0 sm:border-l border-slate-100 flex sm:flex-col justify-center items-center gap-2.5 shrink-0 sm:w-52 bg-slate-50/50">
        <button
          onClick={() => hasCourseAccess && onNavigateToLearn(item.course.id)}
          disabled={!hasCourseAccess}
          className={`w-full inline-flex h-10 ${
            hasCourseAccess ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'
          } items-center justify-center gap-2 rounded-xl text-xs font-bold text-white transition active:scale-[0.98] ${
            isItemCompleted ? 'bg-[#0B1437] hover:bg-[#16308f]' : 'bg-blue-600 hover:bg-blue-700'
          }`}
        >
          {isItemCompleted ? <RotateCcw className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
          {!hasCourseAccess ? 'Đã khóa quyền học' : isItemCompleted ? 'Học lại' : 'Tiếp tục học'}
        </button>

        {item.isExpired === true && (
          <button
            onClick={() => onNavigateToCourse(item.course.id)}
            className="w-full rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] font-bold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
          >
            Mua lại để gia hạn 3 tháng
          </button>
        )}

        {canRequestExtension && (
          <button
            onClick={() => onRequestExtension(item)}
            disabled={isPendingExtension}
            className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPendingExtension ? 'Đang chờ gia hạn' : 'Yêu cầu gia hạn'}
          </button>
        )}

        {/* Nút Xem tổng kết hành trình */}
        {isItemCompleted || displayProgressPercent >= 100 || item.certificateId ? (
          <button
            onClick={() => onNavigateToSummary(item.course.id)}
            className="w-full inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98]"
          >
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>Xem tổng kết hành trình</span>
          </button>
        ) : (
          <div className="w-full group/summary relative">
            <button
              disabled
              className="w-full inline-flex h-10 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100/90 text-xs font-semibold text-slate-400 opacity-75"
            >
              <Lock className="h-3.5 w-3.5 text-slate-400" />
              <span>Xem tổng kết hành trình</span>
            </button>
            <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/summary:flex w-44 flex-col items-center z-20">
              <div className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-[10px] font-medium text-white shadow-lg leading-tight">
                Hoàn thành 100% khóa học để mở khóa Báo cáo tổng kết
              </div>
              <div className="h-1.5 w-1.5 -mt-0.5 rotate-45 bg-slate-900" />
            </div>
          </div>
        )}

        {item.certificateId || isItemCompleted ? (
          <button
            type="button"
            onClick={() => void handleOpenCertificate()}
            disabled={isIssuing}
            className="w-full inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-50 text-xs font-bold text-violet-700 transition hover:bg-violet-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isIssuing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang mở...</span>
              </>
            ) : (
              <>
                <Award className="h-4 w-4" />
                <span>Chứng chỉ</span>
              </>
            )}
          </button>
        ) : (
          <button
            onClick={() => onNavigateToCourse(item.course.id)}
            className="w-full inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            Chi tiết
            <ArrowUpRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
