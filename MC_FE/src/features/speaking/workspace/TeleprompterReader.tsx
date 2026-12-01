import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ClipboardList,
  Clock,
  FileText,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw as ResetIcon,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { SpeakingLevel, SpeakingScriptDto } from '../../courses/types/speakingTypes';
import { SPEAKING_LEVEL_TABS } from './types';
import { formatRecordingTime } from './useSpeakingMediaRecorder';
import type { TeleprompterCueItem } from './useTeleprompterScroll';

interface SpeakingLevelTabsProps {
  isOpenPrompt: boolean;
  targetDurationSeconds?: number | null;
  selectedLevel: SpeakingLevel;
  onSelectLevel: (level: SpeakingLevel) => void;
}

export const SpeakingLevelTabs: React.FC<SpeakingLevelTabsProps> = ({
  isOpenPrompt,
  targetDurationSeconds,
  selectedLevel,
  onSelectLevel,
}) => {
  if (isOpenPrompt) {
    return (
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 via-purple-50/60 to-blue-50/90 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white font-bold text-sm shadow-xs shrink-0">
            💡
          </span>
          <div>
            <h4 className="text-xs font-black text-indigo-950 tracking-tight">
              CHẾ ĐỘ ĐỀ MỞ • ỨNG BIẾN THEO TÌNH HUỐNG
            </h4>
            <p className="text-[11px] text-indigo-900/80 font-medium mt-0.5">
              Đọc kỹ tình huống đề bài bên trái, ghi nhanh dàn ý vào Cue Card bên phải và luyện nói tự do.
            </p>
          </div>
        </div>
        {targetDurationSeconds ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-indigo-700 border border-indigo-200 text-xs font-black shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-indigo-600" />
            Thời lượng mục tiêu: {formatRecordingTime(targetDurationSeconds)}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
      {SPEAKING_LEVEL_TABS.map((tab) => {
        const isSelected = selectedLevel === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectLevel(tab.key)}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
              isSelected
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-md shadow-blue-500/25 scale-[1.01]'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-lg">{tab.icon}</span>
              <div>
                <h4 className="text-xs font-black tracking-tight">{tab.label}</h4>
                <p className={`text-[11px] ${isSelected ? 'text-blue-100 font-medium' : 'text-slate-400'}`}>
                  {tab.desc}
                </p>
              </div>
            </div>
            {isSelected && (
              <div className="absolute right-3 top-3 w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse" />
            )}
          </button>
        );
      })}
    </div>
  );
};

interface TeleprompterReaderProps {
  isOpenPrompt: boolean;
  activeScript: SpeakingScriptDto | null;
  isLoadingScript: boolean;
  isRecording: boolean;
  isPlaying: boolean;
  onTogglePlaying: () => void;
  onResetScroll: () => void;
  scrollSpeed: number;
  onScrollSpeedChange: (speed: number) => void;
  fontSize: 'normal' | 'large';
  onToggleFontSize: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  teleprompterRef: React.RefObject<HTMLDivElement | null>;
  teleprompterItems: TeleprompterCueItem[];
  activeParaIndex: number;
  isPausedByTag: boolean;
  activePauseCountdown: number | null;
  activePauseId: number | null;
  focusPaddingTop: number;
  onViewportScroll: (target: HTMLDivElement) => void;
  studentDraftNote: string;
  onStudentDraftNoteChange: (val: string) => void;
  draftSavedText: string | null;
  onInsertTemplate: () => void;
  onClearDraft: () => void;
}

export const TeleprompterReader: React.FC<TeleprompterReaderProps> = ({
  isOpenPrompt,
  activeScript,
  isLoadingScript,
  isRecording,
  isPlaying,
  onTogglePlaying,
  onResetScroll,
  scrollSpeed,
  onScrollSpeedChange,
  fontSize,
  onToggleFontSize,
  isFullscreen,
  onToggleFullscreen,
  teleprompterRef,
  teleprompterItems,
  activeParaIndex,
  isPausedByTag,
  activePauseCountdown,
  activePauseId,
  focusPaddingTop,
  onViewportScroll,
  studentDraftNote,
  onStudentDraftNoteChange,
  draftSavedText,
  onInsertTemplate,
  onClearDraft,
}) => {
  const [isStructureHintsExpanded, setIsStructureHintsExpanded] = useState<boolean>(false);

  if (isOpenPrompt) {
    return (
      <>
        {/* Top Control Bar for Open Prompt */}
        <div className="px-4 py-2.5 bg-slate-800/95 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2.5 z-10 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-black">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>ĐỀ MỞ • ỨNG BIẾN TỰ DO</span>
            </span>

            {activeScript?.targetDurationSeconds && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 text-amber-300 border border-amber-400/30 text-xs font-bold font-mono">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                Mục tiêu: {formatRecordingTime(activeScript.targetDurationSeconds)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFontSize}
              className="px-3 py-1.5 rounded-lg bg-slate-700/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer border border-slate-600/40"
            >
              Cỡ chữ: {fontSize === 'large' ? 'To (Studio)' : 'Vừa'}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-1.5 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
              title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Split-view Responsive Workspace */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* Cột trái: Đề bài & Gợi ý cấu trúc */}
          <div className="lg:col-span-5 flex flex-col h-full min-h-[220px] lg:min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-900/50">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-black tracking-wider uppercase">
              <FileText className="w-4 h-4" />
              <span>Tình huống / Đề bài</span>
            </div>

            <div
              className={`text-slate-100 font-medium leading-relaxed whitespace-pre-line ${
                fontSize === 'large' ? 'text-base md:text-lg' : 'text-sm'
              }`}
            >
              {activeScript?.promptContent || 'Chưa có nội dung đề bài cho bài tập nói này.'}
            </div>

            {activeScript?.structureHints && (
              <div className="mt-4 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsStructureHintsExpanded((p) => !p)}
                  className="w-full inline-flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-300 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-400" />
                    <span>💡 Xem gợi ý cấu trúc</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-amber-300 transition-transform duration-200 ${
                      isStructureHintsExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isStructureHintsExpanded && (
                  <div className="mt-2 p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/20 text-amber-200 text-xs leading-relaxed whitespace-pre-line font-mono animate-in fade-in duration-200">
                    {activeScript.structureHints}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cột phải: Cue Card / Giấy nháp */}
          <div className="lg:col-span-7 flex flex-col h-full min-h-[300px] lg:min-h-0 p-4 sm:p-5 bg-slate-950/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-black tracking-wider uppercase">
                <ClipboardList className="w-4 h-4" />
                <span>Cue Card (Dàn ý của bạn)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onInsertTemplate}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold border border-slate-700 transition-colors cursor-pointer"
                  title="Chèn cấu trúc gợi ý gồm 3 phần: Mở đầu, Thân bài, Kết thúc"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-400" />
                  <span>+ Chèn khung sườn</span>
                </button>

                <button
                  type="button"
                  onClick={onClearDraft}
                  disabled={isRecording || !studentDraftNote.trim()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-slate-300 hover:text-rose-300 text-[11px] font-bold border border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  title={isRecording ? 'Không thể xóa nháp trong lúc đang thu âm' : 'Xóa nội dung nháp'}
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Xóa nháp</span>
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[180px] flex flex-col">
              <textarea
                value={studentDraftNote}
                onChange={(e) => onStudentDraftNoteChange(e.target.value)}
                placeholder="Ghi nhanh các từ khóa hoặc gạch đầu dòng ý chính tại đây trước khi bấm Bắt đầu thu âm..."
                className={`w-full flex-1 rounded-2xl bg-slate-800/80 text-white placeholder-slate-500 border border-slate-700/80 p-4 font-mono leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-400 transition-all ${
                  fontSize === 'large' ? 'text-base md:text-lg' : 'text-xs md:text-sm'
                }`}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 pt-1">
              <span className="flex items-center gap-1.5 text-emerald-400/90 font-medium">
                {draftSavedText && (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{draftSavedText}</span>
                  </>
                )}
              </span>
              <span className="text-slate-500">{studentDraftNote.trim().length} ký tự</span>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Teleprompter Top Control Bar */}
      <div className="px-3.5 py-2.5 bg-slate-800/95 border-b border-slate-700 flex flex-nowrap items-center justify-between gap-2 z-10 backdrop-blur-md overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onTogglePlaying}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer active:scale-95 shadow-md whitespace-nowrap shrink-0 ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-amber-500/20'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>TẠM DỪNG</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>CUỘN CHỮ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetScroll}
            className="p-1.5 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer shrink-0"
            title="Cuộn về đầu"
          >
            <ResetIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 bg-slate-950/60 px-2.5 py-1.5 rounded-xl border border-slate-700/60 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-300 whitespace-nowrap">
            Tốc độ: <b className="text-blue-400 font-mono">{scrollSpeed.toFixed(1)}x</b>
          </span>
          <input
            type="range"
            min={0.4}
            max={2.0}
            step={0.1}
            value={scrollSpeed}
            onChange={(e) => onScrollSpeedChange(parseFloat(e.target.value))}
            className="w-16 sm:w-24 md:w-28 accent-blue-500 cursor-pointer shrink-0"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleFontSize}
            className="w-[125px] py-1.5 rounded-lg bg-slate-700/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap shrink-0 border border-slate-600/40"
          >
            Cỡ chữ: {fontSize === 'large' ? 'To (Studio)' : 'Vừa'}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="p-1.5 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer shrink-0"
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Studio Focus Line + Scrollable Script Content */}
      <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
        <div className="absolute top-[30%] left-0 right-0 h-12 bg-blue-500/15 pointer-events-none border-y border-blue-400/30 z-10 flex items-center justify-between px-4 sm:px-6 shadow-[0_0_15px_rgba(59,130,246,0.08)]">
          <span className="text-[9px] sm:text-[10px] font-extrabold tracking-widest text-blue-400/70 uppercase">
            TIÊU ĐIỂM ĐỌC
          </span>
          <span className="text-[9px] sm:text-[10px] font-extrabold tracking-widest text-blue-400/70 uppercase">
            STUDIO FOCUS LINE
          </span>
        </div>

        <div
          ref={teleprompterRef}
          onScroll={(e) => onViewportScroll(e.currentTarget)}
          className="flex-1 overflow-y-auto px-6 md:px-16 pb-44 space-y-3.5 scrollbar-none select-none"
          style={{ scrollBehavior: 'auto', paddingTop: `${focusPaddingTop}px` }}
        >
          {isLoadingScript ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 py-20">
              <div className="w-8 h-8 border-3 border-blue-400 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-xs">Đang chuẩn bị kịch bản studio...</p>
            </div>
          ) : teleprompterItems.length === 0 ? (
            <div className="text-center py-20 text-slate-400">
              <p className="text-base font-semibold">Chưa có kịch bản cho cấp độ này.</p>
            </div>
          ) : (
            teleprompterItems.map((item) => {
              const isActive = activeParaIndex === item.id;
              const isCurrentPaused =
                isPausedByTag && activePauseCountdown !== null && activePauseId === item.id;

              return (
                <div
                  key={item.id}
                  data-line-id={item.id}
                  className={`transition-all duration-200 py-1.5 px-3 rounded-xl ${
                    isActive
                      ? 'text-white scale-[1.02] drop-shadow-md'
                      : 'opacity-30 text-slate-400 hover:opacity-70'
                  }`}
                >
                  {(item.guide || item.tone) && (
                    <div className="teleprompter-cue-tags flex flex-wrap items-center gap-1.5 mb-1 select-none">
                      {item.guide && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-normal bg-amber-400/10 text-amber-300 border border-amber-400/20 italic">
                          💡 {item.guide}
                        </span>
                      )}
                      {item.tone && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-normal bg-cyan-400/10 text-cyan-300 border border-cyan-400/20 italic">
                          🎙️ {item.tone}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-baseline gap-2">
                    <p
                      className={`font-extrabold tracking-tight transition-colors duration-200 ${
                        fontSize === 'large'
                          ? 'text-2xl md:text-3xl leading-snug'
                          : 'text-xl md:text-2xl leading-normal'
                      } ${isActive ? 'text-white' : 'text-slate-300'}`}
                    >
                      {item.text}
                    </p>

                    {item.pauseSeconds && (
                      <span
                        data-pause-id={item.id}
                        data-pause-seconds={item.pauseSeconds}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold transition-all duration-300 select-none ${
                          isCurrentPaused
                            ? 'bg-amber-400/30 text-amber-200 border border-amber-300/50 scale-105 shadow-xs'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-400/25'
                        }`}
                      >
                        ⏳ {isCurrentPaused ? `Nghỉ (${activePauseCountdown}s)...` : `${item.pauseSeconds}s`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div className="h-44" />
        </div>
      </div>
    </>
  );
};
