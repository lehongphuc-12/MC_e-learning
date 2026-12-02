import React from 'react';
import { Edit3, ExternalLink, Scale, Trash2 } from 'lucide-react';
import { SpeakingScriptDto, getSpeakingScopeInfo } from '../../courses/types/speakingTypes';

interface SpeakingAssignmentDetailPanelProps {
  cardClass: string;
  selectedScript: SpeakingScriptDto | null;
  previewLevel: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  onPreviewLevelChange: (level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') => void;
  onEdit: (script: SpeakingScriptDto) => void;
  onRequestDelete: (script: SpeakingScriptDto) => void;
  onNavigateSubmissions: (courseId: number) => void;
}

const LEVEL_TABS = [
  { key: 'BEGINNER', label: '1. Dễ (Beginner)' },
  { key: 'INTERMEDIATE', label: '2. Trung bình (Intermediate)' },
  { key: 'ADVANCED', label: '3. Chuyên nghiệp (Advanced)' },
] as const;

function renderScriptPreviewWithTags(text: string) {
  if (!text) return <p className="text-slate-400 italic">Chưa có nội dung cho cấp độ này.</p>;

  const paragraphs = text.split('\n');
  return (
    <div className="space-y-3">
      {paragraphs.map((para, pIdx) => {
        if (!para.trim()) return <div key={pIdx} className="h-1.5" />;
        const tagRegex = /(\[[^\]]+\])/g;
        const parts = para.split(tagRegex);
        return (
          <p key={pIdx} className="text-xs leading-relaxed text-slate-800">
            {parts.map((part, idx) => {
              if (part.startsWith('[HƯỚNG DẪN:')) {
                return (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 my-0.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-100 text-blue-700 border border-blue-200 mr-1.5"
                  >
                    💡 {part.replace(/\[|\]/g, '')}
                  </span>
                );
              }
              if (part.startsWith('[GIỌNG ĐỌC:')) {
                return (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 my-0.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-purple-100 text-purple-700 border border-purple-200 mr-1.5"
                  >
                    🎙️ {part.replace(/\[|\]/g, '')}
                  </span>
                );
              }
              if (part.startsWith('[NGẮT NGHỈ:')) {
                return (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 my-0.5 px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-200 mr-1.5"
                  >
                    ⏳ {part.replace(/\[|\]/g, '')}
                  </span>
                );
              }
              return <span key={idx}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export const SpeakingAssignmentDetailPanel: React.FC<SpeakingAssignmentDetailPanelProps> = ({
  cardClass,
  selectedScript,
  previewLevel,
  onPreviewLevelChange,
  onEdit,
  onRequestDelete,
  onNavigateSubmissions,
}) => {
  if (!selectedScript) {
    return (
      <div className={`${cardClass} p-12 text-center text-slate-400`}>
        <p className="text-xs font-semibold">Chọn một bài tập nói từ danh sách bên trái để xem chi tiết.</p>
      </div>
    );
  }

  const scopeInfo = getSpeakingScopeInfo(selectedScript.scope);

  return (
    <div className={`${cardClass} p-6 space-y-6 sticky top-6`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${scopeInfo.badgeClass}`}>
              {scopeInfo.label}
            </span>
            <span className="text-xs text-slate-400 font-semibold">ID: #{selectedScript.scriptId}</span>
          </div>
          <h2 className="text-lg font-black text-slate-900 leading-snug">{selectedScript.title}</h2>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Khóa học: <span className="font-bold text-slate-700">{selectedScript.courseTitle}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(selectedScript)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-blue-600 transition-colors cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" /> Chỉnh sửa
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(selectedScript)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Xóa
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs">
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Phạm vi</span>
          <span className="font-bold text-slate-800">{scopeInfo.shortLabel}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Điểm đạt</span>
          <span className="font-bold text-emerald-700">≥ {selectedScript.passingScore || 80}/100</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Chương / Bài</span>
          <span className="font-bold text-slate-800 truncate block">
            {selectedScript.moduleTitle || selectedScript.lessonTitle || 'Toàn khóa'}
          </span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 uppercase font-bold block">Cập nhật</span>
          <span className="font-medium text-slate-600">
            {selectedScript.updatedAt ? new Date(selectedScript.updatedAt).toLocaleDateString('vi-VN') : ''}
          </span>
        </div>
      </div>

      {selectedScript.rubricCriteria && selectedScript.rubricCriteria.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-blue-600" />
              Tiêu chí chấm điểm ({selectedScript.rubricCriteria.length})
            </span>
            <span className="text-[11px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-slate-200">
              Tổng: {selectedScript.rubricCriteria.reduce((sum, r) => sum + Number(r.weightPercentage), 0)}%
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {selectedScript.rubricCriteria.map((rc) => (
              <div
                key={rc.code}
                className="flex items-center justify-between text-xs bg-white px-2.5 py-1.5 rounded-xl border border-slate-200/70"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono font-bold text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                    {rc.code}
                  </span>
                  <span className="font-medium text-slate-800 truncate">{rc.name}</span>
                  {rc.isMandatory && (
                    <span className="text-[9px] font-bold text-blue-600 bg-blue-50 px-1 py-0.2 rounded">
                      Bắt buộc
                    </span>
                  )}
                </div>
                <span className="font-bold text-blue-700 shrink-0 ml-2">{rc.weightPercentage}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
        <div className="flex items-center border-b border-slate-200 bg-slate-50/70 p-1.5">
          {LEVEL_TABS.map((lvl) => {
            const active = previewLevel === lvl.key;
            return (
              <button
                key={lvl.key}
                type="button"
                onClick={() => onPreviewLevelChange(lvl.key)}
                className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                  active ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>

        <div className="p-4 max-h-[360px] overflow-y-auto">
          {renderScriptPreviewWithTags(
            selectedScript.levels?.find((l) => l.level === previewLevel)?.content || ''
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => onNavigateSubmissions(selectedScript.courseId)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <span>Xem các bài nộp chấm điểm</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>

        <span className="text-[11px] text-slate-400">
          Học viên luyện tập với Studio Teleprompter & AI
        </span>
      </div>
    </div>
  );
};
