import React from 'react';
import { BookOpen, Check, Mic2, X } from 'lucide-react';
import { Course } from '../../../types/courseTypes';

interface CreateSpeakingAssignmentModalProps {
  courses: Course[];
  courseId: number | '';
  onCourseIdChange: (val: number | '') => void;
  title: string;
  onTitleChange: (val: string) => void;
  duration: number;
  onDurationChange: (val: number) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const CreateSpeakingAssignmentModal: React.FC<CreateSpeakingAssignmentModalProps> = ({
  courses,
  courseId,
  onCourseIdChange,
  title,
  onTitleChange,
  duration,
  onDurationChange,
  description,
  onDescriptionChange,
  isSubmitting,
  onSubmit,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-slate-900 border-b border-slate-800 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/40 text-blue-300 flex items-center justify-center font-black">
              <Mic2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white leading-tight">
                Tạo Bài tập nói (Speaking Assignment)
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Tạo đề bài luyện nói / bài thu âm cuối khóa cho học viên
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider mb-1.5">
              Khóa học <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                required
                value={courseId}
                onChange={(e) => {
                  const val = e.target.value;
                  onCourseIdChange(val === '' ? '' : Number(val));
                }}
                className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors cursor-pointer"
              >
                <option value="">-- Chọn khóa học để tạo bài tập nói tổng khóa --</option>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.title} (
                    {c.status === 'PUBLISHED'
                      ? 'Đã xuất bản'
                      : c.status === 'PENDING_APPROVAL'
                      ? 'Chờ duyệt'
                      : 'Bản nháp'}
                    )
                  </option>
                ))}
              </select>
              <BookOpen className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider mb-1.5">
                Tên Bài tập nói <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="VD: Bài tập nói Cuối khóa - Lời dẫn Đám Cưới"
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider mb-1.5">
                Thời lượng (Phút)
              </label>
              <input
                type="number"
                min={1}
                max={180}
                value={duration}
                onChange={(e) => onDurationChange(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-center text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700 tracking-wider mb-1.5">
              Mô tả & Yêu cầu Đề bài thu âm
            </label>
            <textarea
              rows={4}
              placeholder="Nhập hướng dẫn chi tiết cho học viên: Yêu cầu đọc bài dẫn, thời lượng tối đa, tiêu chí chấm điểm..."
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !courseId}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/25 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang khởi tạo...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Xác nhận Tạo Bài tập</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
