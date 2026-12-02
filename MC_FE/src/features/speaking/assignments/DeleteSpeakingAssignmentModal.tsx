import React from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { SpeakingScriptDto } from '../../courses/types/speakingTypes';

interface DeleteSpeakingAssignmentModalProps {
  target: SpeakingScriptDto | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteSpeakingAssignmentModal: React.FC<DeleteSpeakingAssignmentModalProps> = ({
  target,
  isDeleting,
  onCancel,
  onConfirm,
}) => {
  if (!target) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Xóa bài tập nói?</h3>
            <p className="text-xs text-slate-500">Hành động này không thể hoàn tác.</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
          Bạn có chắc chắn muốn xóa bài <b>"{target.title}"</b> thuộc khóa học <b>"{target.courseTitle}"</b> không?
        </p>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            <span>Xác nhận xóa</span>
          </button>
        </div>
      </div>
    </div>
  );
};
