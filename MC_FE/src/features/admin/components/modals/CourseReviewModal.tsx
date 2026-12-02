import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle,
  DollarSign,
  FileText,
  Layers,
  Loader2,
  Play,
  Tag,
  User,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { AdminCourse } from '../../types/adminTypes';
import { useCourseModules } from '../../../courses/hooks/useModuleQueries';
import {
  courseSyllabusApi,
  type SyllabusVersion,
} from '../../../courses/api/courseSyllabusApi';
import { CourseSyllabusDocumentViewer } from '../../../courses/components/CourseSyllabusDocumentViewer';

interface CourseReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: AdminCourse | null;
  onApprove: (courseId: string) => void;
  onReject: (courseId: string, reason: string) => void;
}

export const CourseReviewModal: React.FC<CourseReviewModalProps> = ({
  isOpen,
  onClose,
  course,
  onApprove,
  onReject,
}) => {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [submittedSyllabus, setSubmittedSyllabus] =
    useState<SyllabusVersion | null>(null);
  const [syllabusError, setSyllabusError] = useState<string | null>(null);

  const numericCourseId = course ? Number(course.id) : 0;
  const { data: modules, isLoading: isModulesLoading } =
    useCourseModules(numericCourseId);

  useEffect(() => {
    let active = true;
    setSubmittedSyllabus(null);
    setSyllabusError(null);
    if (!isOpen || !numericCourseId) return;
    courseSyllabusApi
      .getSubmitted(numericCourseId)
      .then((version) => {
        if (active) setSubmittedSyllabus(version);
      })
      .catch((error: unknown) => {
        if (active)
          setSyllabusError(
            error instanceof Error
              ? error.message
              : 'Không tải được syllabus gửi duyệt.'
          );
      });
    return () => {
      active = false;
    };
  }, [isOpen, numericCourseId]);

  if (!isOpen || !course) return null;

  const handleConfirmReject = () => {
    if (!rejectReason.trim()) return;
    onReject(course.id, rejectReason.trim());
    setShowRejectForm(false);
    setRejectReason('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-review-modal-title"
        className="bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden text-[var(--admin-text-primary)] flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--admin-border)]">
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--admin-accent-blue-bg)',
                color: 'var(--admin-accent-blue)',
              }}
              className="p-2 rounded-lg"
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="course-review-modal-title"
                className="font-semibold text-lg text-[var(--admin-text-primary)]"
              >
                Kiểm duyệt khóa học
              </h3>
              <p className="text-xs text-[var(--admin-text-secondary)] tabular-nums">
                ID: {course.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="p-1.5 rounded-lg text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          <div>
            <span
              style={{
                backgroundColor: 'var(--admin-accent-blue-bg)',
                color: 'var(--admin-accent-blue)',
              }}
              className="inline-block px-2.5 py-1 text-xs font-medium border border-blue-500/20 rounded-md mb-2"
            >
              {course.category}
            </span>
            <h2 className="text-xl font-bold text-[var(--admin-text-primary)]">
              {course.title}
            </h2>
          </div>

          {course.submissionNote && (
            <div
              style={{ backgroundColor: 'var(--admin-accent-amber-bg)' }}
              className="p-4 border border-amber-500/30 rounded-xl space-y-1 text-xs"
            >
              <div
                style={{ color: 'var(--admin-accent-amber)' }}
                className="flex items-center gap-2 font-bold text-sm"
              >
                <BookOpen className="w-4 h-4" />
                <span>Ghi chú thay đổi từ giảng viên:</span>
              </div>
              <p className="italic text-[var(--admin-text-primary)] leading-relaxed bg-[var(--admin-bg-surface)] p-2.5 rounded-lg border border-amber-500/20 mt-1">
                "{course.submissionNote}"
              </p>
            </div>
          )}

          <section
            style={{ backgroundColor: 'var(--admin-accent-blue-bg)' }}
            className="space-y-3 rounded-xl border border-indigo-500/20 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4
                  style={{ color: 'var(--admin-accent-blue)' }}
                  className="flex items-center gap-2 text-sm font-semibold"
                >
                  <FileText className="h-4 w-4" />
                  <span>Đề cương được gửi duyệt</span>
                </h4>
                <p className="mt-1 text-xs text-[var(--admin-text-secondary)]">
                  {submittedSyllabus
                    ? `Phiên bản v${submittedSyllabus.versionNumber} · ${submittedSyllabus.originalFileName}`
                    : syllabusError ||
                      'Đang tải đúng phiên bản syllabus của lần gửi này…'}
                </p>
              </div>
              {submittedSyllabus && (
                <span
                  style={{
                    backgroundColor: 'var(--admin-accent-amber-bg)',
                    color: 'var(--admin-accent-amber)',
                  }}
                  className="shrink-0 rounded-full px-2 py-1 text-[11px] font-bold"
                >
                  {submittedSyllabus.reviewStatus}
                </span>
              )}
            </div>
            {submittedSyllabus && (
              <CourseSyllabusDocumentViewer
                courseId={numericCourseId}
                version={submittedSyllabus}
              />
            )}
            {submittedSyllabus && (
              <div className="space-y-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-4">
                <h4 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                  Thông tin xem trước học viên sẽ thấy nếu được duyệt
                </h4>
                {submittedSyllabus.previewDescription && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--admin-text-secondary)]">
                    {submittedSyllabus.previewDescription}
                  </p>
                )}
                {submittedSyllabus.previewTargetAudience && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--admin-text-secondary)]">
                    <strong style={{ color: 'var(--admin-accent-blue)' }}>
                      Đối tượng:
                    </strong>{' '}
                    {submittedSyllabus.previewTargetAudience}
                  </p>
                )}
                {submittedSyllabus.previewPrerequisites && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--admin-text-secondary)]">
                    <strong style={{ color: 'var(--admin-accent-blue)' }}>
                      Yêu cầu đầu vào:
                    </strong>{' '}
                    {submittedSyllabus.previewPrerequisites}
                  </p>
                )}
                {submittedSyllabus.previewLearningOutcomes && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--admin-text-secondary)]">
                    <strong style={{ color: 'var(--admin-accent-blue)' }}>
                      Chuẩn đầu ra:
                    </strong>
                    {'\n'}
                    {submittedSyllabus.previewLearningOutcomes}
                  </p>
                )}
                {submittedSyllabus.previewAssessmentOverview && (
                  <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--admin-text-secondary)]">
                    <strong style={{ color: 'var(--admin-accent-blue)' }}>
                      Đánh giá:
                    </strong>
                    {'\n'}
                    {submittedSyllabus.previewAssessmentOverview}
                  </p>
                )}
                {!submittedSyllabus.previewDescription &&
                  !submittedSyllabus.previewTargetAudience &&
                  !submittedSyllabus.previewPrerequisites &&
                  !submittedSyllabus.previewLearningOutcomes &&
                  !submittedSyllabus.previewAssessmentOverview && (
                    <p className="text-xs text-[var(--admin-text-muted)]">
                      Giảng viên chưa nhập thông tin xem trước riêng.
                    </p>
                  )}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] rounded-xl text-sm">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-[var(--admin-text-muted)] shrink-0" />
              <div>
                <p className="text-xs text-[var(--admin-text-secondary)]">Giảng viên</p>
                <p className="font-medium text-[var(--admin-text-primary)]">
                  {course.instructorName}
                </p>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  {course.instructorEmail}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <DollarSign className="w-4 h-4 text-emerald-500 shrink-0" />
              <div>
                <p className="text-xs text-[var(--admin-text-secondary)]">
                  Học phí niêm yết
                </p>
                <p
                  style={{ color: 'var(--admin-accent-emerald)' }}
                  className="font-semibold tabular-nums"
                >
                  {course.price
                    ? `${course.price.toLocaleString('vi-VN')} VNĐ`
                    : 'Miễn phí'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Layers className="w-4 h-4 text-purple-500 shrink-0" />
              <div>
                <p className="text-xs text-[var(--admin-text-secondary)]">
                  Cấu trúc bài học
                </p>
                <p className="font-medium text-[var(--admin-text-primary)] tabular-nums">
                  {modules
                    ? `${modules.length} Chương`
                    : course.sectionsCount
                    ? `${course.sectionsCount} Chương`
                    : 'Chưa cập nhật'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Tag className="w-4 h-4 text-amber-500 shrink-0" />
              <div>
                <p className="text-xs text-[var(--admin-text-secondary)]">
                  Mốc thời gian gửi duyệt
                </p>
                <p
                  style={{ color: 'var(--admin-accent-amber)' }}
                  className="font-medium tabular-nums"
                >
                  {course.submittedAt || course.submittedDate}
                </p>
                {course.approvedAt && (
                  <p
                    style={{ color: 'var(--admin-accent-emerald)' }}
                    className="text-xs font-semibold mt-0.5 tabular-nums"
                  >
                    Đã duyệt: {course.approvedAt}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Detailed Course Curriculum */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider flex items-center gap-2">
                <Video className="w-4 h-4 text-blue-500" />
                <span>
                  Nội dung chương học & bài giảng ({modules?.length || 0} Chương)
                </span>
              </h4>
              {isModulesLoading && (
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              )}
            </div>

            {modules && modules.length > 0 ? (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {modules.map((mod, index) => (
                  <div
                    key={mod.moduleId}
                    className="bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between font-semibold text-xs text-[var(--admin-accent-blue)]">
                      <span>
                        Chương {index + 1}: {mod.title}
                      </span>
                      <span className="text-[11px] text-[var(--admin-text-muted)] font-normal tabular-nums">
                        {mod.lessons?.length || 0} bài học
                      </span>
                    </div>
                    {mod.lessons && mod.lessons.length > 0 ? (
                      <ul className="space-y-1 pl-2 border-l border-[var(--admin-border)] text-xs">
                        {mod.lessons.map((les) => (
                          <li
                            key={les.lessonId}
                            className="flex items-center justify-between text-[var(--admin-text-primary)] py-1.5 px-2.5 rounded-lg bg-[var(--admin-bg-surface)] hover:bg-[var(--admin-bg-hover)] transition-colors"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <FileText className="w-3.5 h-3.5 text-[var(--admin-text-muted)] shrink-0" />
                              <span className="truncate">{les.title}</span>
                              {les.videoUrl && (
                                <span
                                  style={{
                                    backgroundColor: 'var(--admin-accent-emerald-bg)',
                                    color: 'var(--admin-accent-emerald)',
                                  }}
                                  className="text-[10px] px-1.5 py-0.5 rounded border border-emerald-500/20"
                                >
                                  Video MP4
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0 text-[11px]">
                              {les.videoUrl && (
                                <a
                                  href={les.videoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ color: 'var(--admin-accent-blue)' }}
                                  className="hover:underline flex items-center gap-1"
                                >
                                  <Play className="w-3 h-3" /> Xem video
                                </a>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[11px] text-[var(--admin-text-muted)] italic pl-2">
                        Chưa có bài học nào trong chương này
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 bg-[var(--admin-bg-canvas)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text-muted)] italic">
                {isModulesLoading
                  ? 'Đang tải danh sách bài học...'
                  : 'Khóa học này chưa được khởi tạo chương & bài học nào.'}
              </div>
            )}
          </div>

          {/* Curriculum Checklist */}
          <div>
            <h4 className="text-xs font-semibold text-[var(--admin-text-secondary)] uppercase tracking-wider mb-2">
              Tiêu chuẩn kiểm duyệt nội dung
            </h4>
            <ul className="space-y-2 text-xs text-[var(--admin-text-secondary)] bg-[var(--admin-bg-canvas)] p-4 rounded-xl border border-[var(--admin-border)]">
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Video tải lên có chất lượng rõ ràng, âm thanh chuẩn.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  Bài học không vi phạm bản quyền hoặc chứa nội dung nhạy cảm.
                </span>
              </li>
            </ul>
          </div>

          {showRejectForm && (
            <div
              style={{ backgroundColor: 'var(--admin-accent-rose-bg)' }}
              className="p-4 border border-rose-500/25 rounded-xl space-y-3"
            >
              <label
                htmlFor="course-review-reject-reason"
                style={{ color: 'var(--admin-accent-rose)' }}
                className="block text-xs font-semibold uppercase"
              >
                Lý do từ chối khóa học
              </label>
              <textarea
                id="course-review-reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập lý do chi tiết để gửi cho giảng viên khắc phục..."
                className="w-full bg-[var(--admin-bg-surface)] border border-rose-500/30 rounded-lg p-3 text-sm text-[var(--admin-text-primary)] placeholder:text-[var(--admin-text-muted)] focus:outline-hidden focus:border-rose-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRejectForm(false)}
                  className="px-3 py-1.5 text-xs text-[var(--admin-text-secondary)] hover:text-[var(--admin-text-primary)] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  disabled={!rejectReason.trim()}
                  className="px-4 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg transition-colors cursor-pointer"
                >
                  Xác nhận từ chối
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {!showRejectForm && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setShowRejectForm(true)}
              style={{
                backgroundColor: 'var(--admin-accent-rose-bg)',
                color: 'var(--admin-accent-rose)',
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-rose-500/25 rounded-xl transition-opacity hover:opacity-85 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              <span>Từ chối duyệt</span>
            </button>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-[var(--admin-text-primary)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] border border-[var(--admin-border)] rounded-xl transition-colors cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  onApprove(course.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Phê duyệt & xuất bản</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
