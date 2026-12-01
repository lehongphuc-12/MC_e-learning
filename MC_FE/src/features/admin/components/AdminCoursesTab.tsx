import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  CheckCircle,
  XCircle,
  Star,
  Eye,
  User,
  Clock,
  FileText,
  Calendar,
  AlertCircle,
  Send,
  RefreshCw,
  Archive,
  RotateCcw,
} from 'lucide-react';
import { AdminCourse, CourseDeletionRequest, CourseModerationStatus } from '../types/adminTypes';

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
  const [activeSubTab, setActiveSubTab] = useState<'pending' | 'approved' | 'archived'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [rejectingCourseId, setRejectingCourseId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deletionNotes, setDeletionNotes] = useState<Record<number, string>>({});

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

    if (activeSubTab === 'pending') {
      return matchesSearch && c.status === 'pending';
    }
    if (activeSubTab === 'approved') {
      return matchesSearch && c.status === 'published';
    }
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
    <div className="space-y-6 animate-in fade-in duration-300 max-md:min-w-0 max-md:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 max-md:flex-col max-md:items-stretch max-md:gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center space-x-2 max-md:text-xl max-md:items-start max-md:leading-snug">
            <BookOpen className="w-6 h-6 text-purple-400 max-md:shrink-0" />
            <span>Kiểm Duyệt & Quản Lý Khóa Học</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Hệ thống duyệt 2 tầng dành riêng cho Admin: Xem xét khóa học mới/cập nhật từ Giảng viên, đọc ghi chú và mốc thời gian trước khi phê duyệt.
          </p>
        </div>

        {onRefresh && (
          <button
            onClick={handleRefreshClick}
            disabled={isRefreshing}
            className="self-start sm:self-auto flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-xs font-semibold text-slate-200 border border-slate-700 transition cursor-pointer max-md:w-full max-md:min-h-11 max-md:justify-center"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-purple-400 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Đang làm mới...' : 'Làm mới danh sách'}</span>
          </button>
        )}
      </div>

      {deletionRequests.length > 0 && (
        <section className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 space-y-4 max-md:p-3 max-md:min-w-0 max-md:[overflow-wrap:anywhere]">
          <div>
            <h2 className="text-base font-bold text-rose-200">Yêu cầu xóa khóa học ({deletionRequests.length})</h2>
            <p className="mt-1 text-xs text-slate-400">Khóa học được lưu trữ ngay khi gửi yêu cầu. Chỉ xóa vĩnh viễn nếu chưa có học viên, giao dịch hoặc kết quả học tập.</p>
          </div>
          {deletionRequests.map((item) => {
            const hasHistory = item.enrollmentCount + item.paymentItemCount + item.speakingSubmissionCount + item.quizAttemptCount > 0;
            return (
              <article key={item.requestId} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3 max-md:p-3 max-md:min-w-0">
                <div className="flex flex-col gap-1 sm:flex-row sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-white">{item.courseTitle}</h3>
                    <p className="text-xs text-slate-400">Giảng viên: {item.instructorName} · {formatDate(item.requestedAt)}</p>
                  </div>
                  <p className="max-w-xl text-xs text-slate-300">Lý do: {item.reason}</p>
                </div>
                <p className={`text-xs ${hasHistory ? 'text-amber-300' : 'text-emerald-300'}`}>
                  Lịch sử: {item.enrollmentCount} lượt ghi danh, {item.paymentItemCount} mục thanh toán, {item.speakingSubmissionCount} bài nộp, {item.quizAttemptCount} lượt làm quiz.
                  {hasHistory ? ' Không thể xóa vĩnh viễn; hãy từ chối để giữ khóa ở trạng thái lưu trữ.' : ' Chưa phát hiện lịch sử; có thể duyệt xóa vĩnh viễn.'}
                </p>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={deletionNotes[item.requestId] ?? ''}
                  onChange={(event) => setDeletionNotes((current) => ({ ...current, [item.requestId]: event.target.value }))}
                  placeholder="Ghi chú cho giảng viên (bắt buộc nếu từ chối)..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 p-2.5 text-xs text-white max-md:text-base"
                />
                <div className="flex justify-end gap-2 max-md:grid max-md:grid-cols-2">
                  <button onClick={() => onReviewDeletionRequest(item.requestId, false, deletionNotes[item.requestId] ?? '')} disabled={!(deletionNotes[item.requestId] ?? '').trim()} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-40 max-md:min-h-11">Từ chối, giữ lưu trữ</button>
                  <button onClick={() => onReviewDeletionRequest(item.requestId, true, deletionNotes[item.requestId] ?? '')} disabled={hasHistory} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 max-md:min-h-11" title={hasHistory ? 'Có lịch sử học tập/thanh toán' : 'Xóa khóa học và lên lịch dọn file R2'}>Duyệt xóa vĩnh viễn</button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* 2 Main View Sub-Tabs */}
      <div className="flex border-b border-slate-800 space-x-2 max-md:grid max-md:grid-cols-3 max-md:space-x-0 max-md:gap-1">
        <button
          onClick={() => setActiveSubTab('pending')}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition cursor-pointer ${
            activeSubTab === 'pending'
              ? 'border-amber-400 text-amber-400 bg-amber-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          } max-md:flex-col max-md:space-x-0 max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <Clock className="w-4 h-4" />
          <span>Khóa học Chưa Duyệt</span>
          <span className="px-2 py-0.5 text-xs rounded-full bg-amber-500/20 text-amber-300 font-bold">
            {pendingCourses.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('approved')}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition cursor-pointer ${
            activeSubTab === 'approved'
              ? 'border-emerald-400 text-emerald-400 bg-emerald-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          } max-md:flex-col max-md:space-x-0 max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <CheckCircle className="w-4 h-4" />
          <span>Khóa học Đã Duyệt</span>
          <span className="px-2 py-0.5 text-xs rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
            {approvedCourses.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('archived')}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition cursor-pointer ${
            activeSubTab === 'archived'
              ? 'border-slate-400 text-slate-200 bg-slate-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          } max-md:flex-col max-md:space-x-0 max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-[11px] max-md:text-center max-md:leading-tight max-md:min-w-0`}
        >
          <Archive className="w-4 h-4" />
          <span>Khóa học Đã Lưu trữ</span>
          <span className="px-2 py-0.5 text-xs rounded-full bg-slate-700 text-slate-200 font-bold">
            {archivedCourses.length}
          </span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 justify-between bg-slate-900/70 p-4 rounded-2xl border border-slate-800 max-md:p-3 max-md:min-w-0">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm tên khóa học, giảng viên hoặc thể loại..."
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-purple-500 max-md:text-base max-md:min-h-11"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto max-md:overflow-x-visible">
          <table className="w-full text-left text-xs text-slate-300 max-md:block max-md:min-w-0">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800 max-md:hidden">
              <tr>
                <th className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2">Tên Khóa Học</th>
                <th className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2">Giảng Viên</th>
                <th className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2">Ghi Chú Giảng Viên</th>
                <th className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2">Mốc Thời Gian</th>
                {activeSubTab === 'approved' && <th className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2">Nổi Bật</th>}
                <th className="px-6 py-4 text-right max-md:block max-md:px-0 max-md:py-2 max-md:text-left">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 max-md:block max-md:space-y-3 max-md:divide-y-0 max-md:p-2">
              {filteredCourses.length === 0 ? (
                <tr className="max-md:block">
                  <td colSpan={activeSubTab === 'approved' ? 6 : 5} className="px-6 py-12 text-center text-slate-500 max-md:block max-md:px-3">
                    {activeSubTab === 'archived'
                      ? 'Chưa có khóa học nào được lưu trữ.'
                      : 'Chưa có khóa học nào trong danh mục này.'}
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-800/40 transition max-md:block max-md:rounded-xl max-md:border max-md:border-slate-800 max-md:p-3 max-md:[overflow-wrap:anywhere]">
                    {/* Course Title & Category */}
                    <td className="px-6 py-4 max-w-xs max-md:block max-md:max-w-none max-md:px-0 max-md:py-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md border border-purple-500/20">
                            {course.category}
                          </span>
                          {activeSubTab === 'archived' && (
                            <span className="text-[10px] font-bold text-slate-300 bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
                              Đã lưu trữ
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-white text-sm line-clamp-2 mt-1">
                          {course.title}
                        </p>
                        <p className="text-xs font-bold text-amber-400 mt-1">
                          {course.price ? `${course.price.toLocaleString('vi-VN')} VNĐ` : 'Miễn phí'}
                        </p>
                      </div>
                    </td>

                    {/* Instructor Info */}
                    <td className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-slate-500 max-md:before:content-['Giảng_viên']">
                      <div className="flex items-center space-x-2">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <div>
                          <p className="font-medium text-slate-200">{course.instructorName}</p>
                          <p className="text-[11px] text-slate-500">{course.instructorEmail}</p>
                        </div>
                      </div>
                    </td>

                    {/* Submission Note */}
                    <td className="px-6 py-4 max-w-xs max-md:block max-md:max-w-none max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-slate-500 max-md:before:content-['Ghi_chú_giảng_viên']">
                      {course.submissionNote ? (
                        <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-slate-300 text-xs flex items-start space-x-2">
                          <FileText className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <span className="italic line-clamp-2">{course.submissionNote}</span>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-xs italic">Không có ghi chú</span>
                      )}
                    </td>

                    {/* Timestamps */}
                    <td className="px-6 py-4 space-y-1 max-md:block max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-slate-500 max-md:before:content-['Mốc_thời_gian']">
                      <div className="flex items-center space-x-1 text-slate-400">
                        {activeSubTab === 'archived' ? <Archive className="w-3 h-3 text-slate-500" /> : <Calendar className="w-3 h-3 text-slate-500" />}
                        <span>{activeSubTab === 'archived' ? 'Lưu trữ/cập nhật:' : 'Gửi:'} {formatDate(activeSubTab === 'archived' ? course.updatedAt : course.submittedAt || course.submittedDate)}</span>
                      </div>
                      {course.approvedAt && (
                        <div className="flex items-center space-x-1 text-emerald-400 font-semibold">
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          <span>Duyệt: {formatDate(course.approvedAt)}</span>
                        </div>
                      )}
                      {course.approvedByName && (
                        <p className="text-[10px] text-slate-500">Bởi Admin: {course.approvedByName}</p>
                      )}
                    </td>

                    {/* Featured toggle for approved courses */}
                    {activeSubTab === 'approved' && (
                      <td className="px-6 py-4 max-md:block max-md:px-0 max-md:py-2 max-md:before:block max-md:before:mb-1 max-md:before:text-slate-500 max-md:before:content-['Nổi_bật']">
                        <button
                          onClick={() => onToggleFeatured(course.id, !!course.featured)}
                          className={`p-1.5 rounded-lg border transition cursor-pointer ${
                            course.featured
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                              : 'bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300'
                          } max-md:min-h-11 max-md:min-w-11`}
                          title="Đánh dấu Khóa học Nổi bật"
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                      </td>
                    )}

                    {/* Actions */}
                    <td className="px-6 py-4 text-right max-md:block max-md:px-0 max-md:py-2 max-md:text-left">
                      <div className="flex items-center justify-end space-x-2 max-md:flex-wrap max-md:justify-start max-md:space-x-0 max-md:gap-2">
                        <button
                          onClick={() => onReviewCourse(course)}
                          className="flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-400" />
                          <span>Xem chi tiết</span>
                        </button>

                        {course.status === 'pending' && (
                          <>
                            <button
                              onClick={() => onApproveCourse(course.id)}
                              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-xs font-bold transition cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Duyệt ngay</span>
                            </button>

                            <button
                              onClick={() => {
                                setRejectingCourseId(course.id);
                                setRejectReason('');
                              }}
                              className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-rose-300 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-xs font-bold transition cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Từ chối</span>
                            </button>
                          </>
                        )}

                        {course.status === 'archived' && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Khôi phục “${course.title}” về bản nháp? Khóa học sẽ chưa được hiển thị công khai; giảng viên cần cập nhật và gửi duyệt lại.`)) {
                                onRestoreCourse(course.id);
                              }
                            }}
                            className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-blue-200 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-xs font-bold transition cursor-pointer max-md:min-h-11 max-md:flex-1 max-md:justify-center max-md:whitespace-normal"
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

      {/* Reject Modal with Reason Input */}
      {rejectingCourseId && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 max-md:p-3 max-md:overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl max-md:p-4 max-md:max-h-[calc(100dvh_-_24px)] max-md:overflow-y-auto">
            <div className="flex items-center space-x-2 text-rose-400 font-bold text-base">
              <AlertCircle className="w-5 h-5" />
              <span>Nhập lý do từ chối khóa học</span>
            </div>
            <p className="text-xs text-slate-400">
              Lý do này sẽ được gửi tới Giảng viên để họ biết thông tin cụ thể và tiến hành chỉnh sửa lại.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Video bài 2 bị lỗi âm thanh, thông tin mô tả chưa đầy đủ..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 max-md:text-base"
            />
            <div className="flex justify-end space-x-2 pt-2 max-md:flex-wrap max-md:space-x-0 max-md:gap-2">
              <button
                onClick={() => setRejectingCourseId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-medium cursor-pointer max-md:min-h-11"
              >
                Hủy
              </button>
              <button
                disabled={!rejectReason.trim()}
                onClick={() => handleConfirmReject(rejectingCourseId)}
                className="flex items-center space-x-1 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-50 transition cursor-pointer max-md:min-h-11"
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
