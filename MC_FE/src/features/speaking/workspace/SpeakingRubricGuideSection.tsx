import React from 'react';
import {
  Award,
  ChevronDown,
  ChevronUp,
  FileText,
  Headphones,
  ListChecks,
  Target,
  Video,
  Volume2,
} from 'lucide-react';
import {
  SpeakingRubricCriterionDto,
  SpeakingScriptDto,
} from '../../courses/types/speakingTypes';

interface SpeakingRubricGuideSectionProps {
  activeScript: SpeakingScriptDto | null;
  rubricCriteria: SpeakingRubricCriterionDto[];
  isRubricExpanded: boolean;
  onToggleRubricExpanded: () => void;
  isGuideExpanded: boolean;
  onToggleGuideExpanded: () => void;
  instructorSampleAudioRef: React.RefObject<HTMLAudioElement | null>;
}

export const SpeakingRubricGuideSection: React.FC<SpeakingRubricGuideSectionProps> = ({
  activeScript,
  rubricCriteria,
  isRubricExpanded,
  onToggleRubricExpanded,
  isGuideExpanded,
  onToggleGuideExpanded,
  instructorSampleAudioRef,
}) => {

  return (
    <>
      {/* Rubric Criteria Panel */}
      <div className="mx-5 md:mx-8 mt-4 rounded-3xl border border-blue-200/90 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-slate-50/80 p-4 md:p-5 shadow-xs transition-all">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-xs shrink-0">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xs md:text-sm font-black text-slate-900 tracking-tight">
                  Tiêu chí chấm điểm & Yêu cầu từ giảng viên
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-black border border-emerald-300">
                  <Award className="h-3 w-3 text-emerald-600" /> Điểm chuẩn Đạt: ≥{' '}
                  {activeScript?.passingScore ?? 80}/100 đ
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                {isRubricExpanded
                  ? 'Bám sát trọng số từng tiêu chí dưới đây khi thu âm bài nói để đạt điểm số cao nhất'
                  : `Đang thu gọn ${rubricCriteria.length} tiêu chí — Bấm nút mở rộng để xem chi tiết từng tiêu chí`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleRubricExpanded}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-all cursor-pointer shadow-2xs"
          >
            <ListChecks className="h-3.5 w-3.5 text-blue-600" />
            <span>{isRubricExpanded ? 'Thu gọn tiêu chí' : 'Xem chi tiết tiêu chí'}</span>
            {isRubricExpanded ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>

        {!isRubricExpanded && (
          <div className="mt-3 pt-2.5 border-t border-blue-100/70 flex flex-wrap items-center gap-2 animate-in fade-in duration-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Tóm tắt tiêu chí:
            </span>
            {rubricCriteria.map((criterion) => {
              const isMandatory =
                criterion.isMandatory ||
                criterion.code === 'C01' ||
                criterion.code === 'C02' ||
                criterion.code === 'C03';
              return (
                <div
                  key={criterion.code}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold border ${
                    isMandatory
                      ? 'bg-blue-100/70 text-blue-800 border-blue-200 font-bold'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  <span className="font-mono text-[10px] font-black opacity-80">{criterion.code}</span>
                  <span>{criterion.name}</span>
                  <span className="text-[10px] font-black text-blue-700 bg-white/80 px-1 rounded">
                    {criterion.weightPercentage}%
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {isRubricExpanded && (
          <div className="mt-3.5 pt-3.5 border-t border-blue-100/80 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {rubricCriteria.map((criterion) => {
                const isMandatory =
                  criterion.isMandatory ||
                  criterion.code === 'C01' ||
                  criterion.code === 'C02' ||
                  criterion.code === 'C03';

                return (
                  <div
                    key={criterion.code}
                    className={`rounded-2xl p-3 border transition-all flex flex-col justify-between ${
                      isMandatory
                        ? 'bg-white border-blue-200 shadow-2xs hover:border-blue-300'
                        : 'bg-white/90 border-slate-200/90 hover:border-blue-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-1.5">
                        <span className="rounded-md bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-mono font-black text-blue-700">
                          {criterion.code}
                        </span>
                        <span className="text-[11px] font-black text-blue-800 bg-blue-50/90 border border-blue-200/70 px-2 py-0.5 rounded-md">
                          {criterion.weightPercentage}% trọng số
                        </span>
                      </div>

                      <h5 className="text-xs font-bold text-slate-800 line-clamp-2 leading-snug">
                        {criterion.name}
                      </h5>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                      {isMandatory ? (
                        <span className="font-black text-blue-600 flex items-center gap-0.5 bg-blue-50/50 px-1.5 py-0.5 rounded-md">
                          ⭐ Bắt buộc
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded-md">
                          Mở rộng
                        </span>
                      )}
                      <span className="text-slate-500 font-bold">
                        Tối đa {criterion.weightPercentage} điểm
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Instructor Guidance & Sample Audio Panel */}
      {Boolean(activeScript?.sampleAudioUrl || activeScript?.instructorNote) && (
        <div className="mx-5 md:mx-8 mt-4 rounded-3xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/70 via-blue-50/40 to-slate-50/80 p-4 md:p-5 shadow-xs transition-all">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white shadow-xs shrink-0">
                <Headphones className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs md:text-sm font-black text-slate-900 tracking-tight flex items-center gap-2">
                  Hướng dẫn & Bài mẫu từ giảng viên
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  Tham khảo bài mẫu và lời dặn dò chuyên môn trước khi thực hiện bài nói
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleGuideExpanded}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-white/80 hover:bg-white text-xs font-bold text-indigo-700 transition-colors shadow-2xs cursor-pointer"
            >
              <span>{isGuideExpanded ? 'Thu gọn' : 'Xem hướng dẫn'}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  isGuideExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {isGuideExpanded && (
            <div className="mt-4 pt-4 border-t border-indigo-100/80 space-y-3.5 animate-in fade-in duration-200">
              {Boolean(activeScript?.sampleAudioUrl) &&
                (() => {
                  const sampleUrl = activeScript!.sampleAudioUrl!;
                  const isVideoSample = /\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(sampleUrl);
                  return (
                    <div className="rounded-2xl bg-white/90 border border-indigo-100 p-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                          {isVideoSample ? (
                            <>
                              <Video className="h-3.5 w-3.5 text-indigo-600" />
                              Xem video dẫn mẫu để tham khảo phong thái, cử chỉ & nhịp điệu:
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3.5 w-3.5 text-indigo-600" />
                              Nghe giọng đọc mẫu để tham khảo nhịp điệu & nhấn nhá:
                            </>
                          )}
                        </span>
                        <span className="text-[11px] font-semibold text-indigo-600/80 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/50">
                          {isVideoSample ? 'Video giảng viên mẫu' : 'Giọng giảng viên chuẩn'}
                        </span>
                      </div>
                      {isVideoSample ? (
                        <video
                          controls
                          src={sampleUrl}
                          className="w-full max-h-80 rounded-xl bg-black"
                        />
                      ) : (
                        <audio
                          ref={instructorSampleAudioRef}
                          controls
                          src={sampleUrl}
                          className="w-full h-10 rounded-xl"
                        />
                      )}
                    </div>
                  );
                })()}

              {Boolean(activeScript?.instructorNote) && (
                <div className="rounded-2xl bg-blue-50/70 border-l-4 border-blue-500 p-4 shadow-2xs">
                  <div className="flex items-center gap-2 mb-1.5">
                    <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-black uppercase tracking-wider text-blue-900">
                      Dặn dò & Lưu ý của giảng viên:
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 leading-relaxed whitespace-pre-line pl-6">
                    {activeScript?.instructorNote}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
};
