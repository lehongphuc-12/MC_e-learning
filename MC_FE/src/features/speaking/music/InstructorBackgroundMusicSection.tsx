import React from 'react';
import {
  CheckCircle,
  Loader2,
  Music,
  Pause,
  Play,
  UploadCloud,
} from 'lucide-react';
import type { BackgroundMusicDto } from '../../courses/types/speakingTypes';

export interface InstructorBackgroundMusicSectionProps {
  musics: BackgroundMusicDto[];
  isLoadingMusics: boolean;
  selectedBackgroundMusicId: number | null;
  onSelectMusic: (musicId: number | null) => void;
  previewPlayingId: number | null;
  onTogglePreview: (music: BackgroundMusicDto) => void;
  uploadMusicTitle: string;
  onUploadMusicTitleChange: (title: string) => void;
  uploadMusicFile: File | null;
  onUploadMusicFileChange: (file: File | null) => void;
  isUploadingMusic: boolean;
  musicFileInputRef: React.RefObject<HTMLInputElement | null>;
  onUploadMusic: () => void;
  className?: string;
}

export const InstructorBackgroundMusicSection: React.FC<InstructorBackgroundMusicSectionProps> = ({
  musics,
  isLoadingMusics,
  selectedBackgroundMusicId,
  onSelectMusic,
  previewPlayingId,
  onTogglePreview,
  uploadMusicTitle,
  onUploadMusicTitleChange,
  uploadMusicFile,
  onUploadMusicFileChange,
  isUploadingMusic,
  musicFileInputRef,
  onUploadMusic,
  className = '',
}) => {
  return (
    <div className={className}>
      <div className="flex items-center justify-between border-b border-blue-50 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-700 border border-purple-100">
            <Music className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Cấu hình nhạc nền</h2>
            <p className="text-[11px] text-slate-500">Nhạc nền phát khi học viên thu âm hoặc luyện tập bài nói</p>
          </div>
        </div>

        {selectedBackgroundMusicId ? (
          <button
            type="button"
            onClick={() => onSelectMusic(null)}
            className="text-[11px] font-bold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
          >
            Bỏ chọn nhạc
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-slate-400">Chưa gắn nhạc</span>
        )}
      </div>

      {isLoadingMusics ? (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-purple-600" />
        </div>
      ) : musics.length === 0 ? (
        <p className="text-xs text-slate-400 italic text-center py-2">
          Chưa có nhạc nền nào. Hãy tải lên nhạc nền mới bên dưới.
        </p>
      ) : (
        <div className="space-y-2 mb-4 max-h-52 overflow-y-auto pr-1">
          {musics.map((m) => {
            const isSelected = selectedBackgroundMusicId === m.musicId;
            return (
              <div
                key={m.musicId}
                className={`flex items-center justify-between rounded-xl border p-2.5 transition-all ${
                  isSelected
                    ? 'border-purple-300 bg-purple-50/70 ring-1 ring-purple-400'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onTogglePreview(m)}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer shrink-0 ${
                      previewPlayingId === m.musicId
                        ? 'bg-purple-600 text-white'
                        : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                    }`}
                    title={previewPlayingId === m.musicId ? 'Tạm dừng' : 'Nghe thử'}
                  >
                    {previewPlayingId === m.musicId ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-800 truncate block">
                      {m.title}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] font-bold text-purple-700 flex items-center gap-0.5">
                        <CheckCircle className="h-3 w-3" /> Đang chọn làm nhạc nền bài nói
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectMusic(isSelected ? null : m.musicId)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600 text-white shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-purple-300 hover:text-purple-700'
                    }`}
                  >
                    {isSelected ? 'Đang chọn' : 'Chọn bài này'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-slate-100 pt-3">
        <span className="block text-xs font-bold text-slate-700 mb-2">
          Tải lên nhạc nền mới (.mp3, .wav):
        </span>
        <div className="space-y-2">
          <input
            type="text"
            placeholder="Tên bài nhạc..."
            value={uploadMusicTitle}
            onChange={(e) => onUploadMusicTitleChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-purple-500 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <input
              ref={musicFileInputRef}
              type="file"
              accept="audio/*"
              onChange={(e) => {
                onUploadMusicFileChange(e.target.files?.[0] ?? null);
              }}
              className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100 cursor-pointer"
            />
            <button
              type="button"
              onClick={onUploadMusic}
              disabled={isUploadingMusic || !uploadMusicFile}
              className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isUploadingMusic ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
              <span>Tải lên</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
