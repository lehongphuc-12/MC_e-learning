import React from 'react';
import { Calculator, Sliders } from 'lucide-react';
import { getSpeakingGradeInfo, SpeakingRubricCriterionDto } from '../../../types/speakingTypes';

interface SpeakingRubricPanelProps {
  scoreInput: number | '';
  onScoreInputChange: (val: number | '') => void;
  rubricCriteria: SpeakingRubricCriterionDto[];
  criterionScores: Record<string, number>;
  isLoadingRubric: boolean;
  hasZeroCriterion: boolean;
  onCriterionScoreChange: (code: string, newScore: number) => void;
  onTotalScoreChange: (newTotalScore: number) => void;
  onSetScorePreset: (val: number, defaultRemark: string) => void;
}

export const SpeakingRubricPanel: React.FC<SpeakingRubricPanelProps> = ({
  scoreInput,
  onScoreInputChange,
  rubricCriteria,
  criterionScores,
  isLoadingRubric,
  hasZeroCriterion,
  onCriterionScoreChange,
  onTotalScoreChange,
  onSetScorePreset,
}) => {
  const currentScoreGradeInfo = getSpeakingGradeInfo(
    typeof scoreInput === 'number' ? scoreInput : 0,
    !hasZeroCriterion,
    hasZeroCriterion
  );

  return (
    <div className="lg:col-span-6 space-y-4">
      {/* Rubric Criteria List */}
      <div className="bg-white rounded-2xl p-4 border border-blue-200 shadow-xs">
        <div className="flex items-center justify-between border-b border-blue-50 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
              <Sliders className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase text-slate-900 tracking-wider">
                Tiêu chí chấm điểm (Rubric)
              </h4>
              <span className="text-[10px] text-slate-500 font-medium">
                Chấm từng tiêu chí hoặc chọn nhanh điểm tổng
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onTotalScoreChange(100)}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer"
              title="Gán tất cả tiêu chí 100 điểm"
            >
              100 đ
            </button>
            <button
              type="button"
              onClick={() => onTotalScoreChange(85)}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
              title="Gán tất cả tiêu chí 85 điểm"
            >
              85 đ
            </button>
            <button
              type="button"
              onClick={() => onTotalScoreChange(80)}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 transition-colors cursor-pointer"
              title="Gán tất cả tiêu chí 80 điểm (chuẩn đạt)"
            >
              80 đ
            </button>
          </div>
        </div>

        {isLoadingRubric ? (
          <div className="py-6 text-center text-xs text-blue-600 font-medium">
            Đang tải danh sách tiêu chí Rubric...
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[310px] overflow-y-auto pr-1">
            {rubricCriteria.map((c) => {
              const score = criterionScores[c.code] ?? (typeof scoreInput === 'number' ? scoreInput : 85);
              const contribution = ((score * c.weightPercentage) / 100).toFixed(1);
              const isMandatory = c.isMandatory || c.code === 'C01' || c.code === 'C02' || c.code === 'C03';
              const isZeroScore = score <= 0;

              return (
                <div
                  key={c.code}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    isZeroScore
                      ? 'border-rose-300 bg-rose-50/50 shadow-xs ring-1 ring-rose-200'
                      : 'border-blue-100 bg-blue-50/20 hover:bg-blue-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-mono font-black ${
                          isZeroScore
                            ? 'bg-rose-100 border-rose-200 text-rose-800'
                            : 'bg-blue-100 border-blue-200 text-blue-800'
                        }`}
                      >
                        {c.code}
                      </span>
                      <span className="text-xs font-bold text-slate-800 truncate" title={c.name}>
                        {c.name}
                      </span>
                      {isZeroScore ? (
                        <span className="rounded-full bg-rose-600 text-white px-2 py-0.2 text-[9px] font-black shrink-0 flex items-center gap-1 shadow-2xs animate-pulse">
                          ⚠️ Điểm liệt (0đ)
                        </span>
                      ) : isMandatory ? (
                        <span className="rounded-full bg-blue-100 text-blue-700 px-1.5 py-0.2 text-[9px] font-bold shrink-0">
                          Bắt buộc
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-bold text-slate-500">
                        Trọng số: <span className="text-blue-700 font-extrabold">{c.weightPercentage}%</span>
                      </span>
                      <span className="text-[10px] text-slate-400">•</span>
                      <span
                        className={`text-[11px] font-black px-1.5 py-0.2 rounded-md border ${
                          isZeroScore
                            ? 'text-rose-700 bg-rose-50 border-rose-200'
                            : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        +{contribution} đ
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={score}
                      onChange={(e) => onCriterionScoreChange(c.code, Number(e.target.value))}
                      className={`flex-1 h-1.5 bg-slate-200 rounded-lg cursor-pointer ${
                        isZeroScore ? 'accent-rose-600' : 'accent-blue-600'
                      }`}
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={score}
                        onChange={(e) => onCriterionScoreChange(c.code, Number(e.target.value) || 0)}
                        className={`w-12 px-1.5 py-0.5 text-center text-xs font-black rounded-lg focus:outline-none transition-all ${
                          isZeroScore
                            ? 'bg-rose-50 border-2 border-rose-500 text-rose-700 font-extrabold'
                            : 'bg-white border border-slate-200 text-slate-800 focus:border-blue-500'
                        }`}
                      />
                      <span className="text-[10px] font-bold text-slate-400">/100</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3 pt-2.5 border-t border-blue-100 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium flex items-center gap-1">
            <Calculator className="w-3.5 h-3.5 text-blue-600" />
            Tổng điểm Rubric tính theo trọng số:
          </span>
          <span className="font-black text-blue-700 text-sm">{scoreInput}/100 điểm</span>
        </div>
      </div>

      {/* Total Score & Presets */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-bold uppercase text-slate-700 tracking-wider">
            Điểm số tổng kết (Thang 100) <span className="text-rose-500">*</span>
          </label>

          <div className="flex flex-col items-end gap-1">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border transition-all shadow-2xs ${
                currentScoreGradeInfo.isPassed && !hasZeroCriterion
                  ? currentScoreGradeInfo.score >= 95
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-blue-100 text-blue-800 border-blue-300'
                  : hasZeroCriterion && typeof scoreInput === 'number' && scoreInput >= 80
                  ? 'bg-rose-100 text-rose-900 border-rose-300 ring-1 ring-rose-300'
                  : currentScoreGradeInfo.score >= 50
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : currentScoreGradeInfo.score >= 30
                  ? 'bg-orange-100 text-orange-900 border-orange-300'
                  : 'bg-rose-100 text-rose-900 border-rose-300'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  currentScoreGradeInfo.isPassed && !hasZeroCriterion
                    ? currentScoreGradeInfo.dotColor
                    : 'bg-rose-500'
                } animate-pulse`}
              />
              <span>
                {currentScoreGradeInfo.isPassed && !hasZeroCriterion
                  ? `${currentScoreGradeInfo.tier} — Đạt`
                  : hasZeroCriterion && typeof scoreInput === 'number' && scoreInput >= 80
                  ? 'Chưa đạt (Có tiêu chí 0 điểm)'
                  : `${currentScoreGradeInfo.tier} — Chưa đạt (Yêu cầu ≥ 80)`}
              </span>
            </div>
            {hasZeroCriterion && typeof scoreInput === 'number' && scoreInput >= 80 && (
              <span className="text-[10px] font-bold text-rose-600 italic">
                * Yêu cầu tất cả tiêu chí phải lớn hơn 0 điểm để Đạt
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <input
            type="number"
            min={0}
            max={100}
            required
            value={scoreInput}
            onChange={(e) => {
              const val =
                e.target.value === ''
                  ? ''
                  : Math.min(100, Math.max(0, Number(e.target.value)));
              if (typeof val === 'number') onTotalScoreChange(val);
              else onScoreInputChange('');
            }}
            className={`w-24 px-3 py-2 text-2xl font-black text-center bg-white border rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all ${
              currentScoreGradeInfo.isPassed && !hasZeroCriterion
                ? 'border-emerald-400 text-emerald-700'
                : 'border-rose-400 text-rose-700 bg-rose-50/20'
            }`}
          />

          <div className="flex-1 relative py-1">
            <input
              type="range"
              min={0}
              max={100}
              value={scoreInput === '' ? 0 : scoreInput}
              onChange={(e) => onTotalScoreChange(Number(e.target.value))}
              className="w-full accent-blue-600 h-2.5 bg-slate-200 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-1">
              <span>0 (Yếu)</span>
              <span>30 (TB)</span>
              <span>50 (Cần cải thiện)</span>
              <span className="text-blue-600 font-black">| 80 (Đạt)</span>
              <span className="text-emerald-600 font-black">95+ (Xuất sắc)</span>
            </div>
          </div>
        </div>

        <div className="mt-3.5 pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-500">Chọn nhanh mức điểm chuẩn:</span>
            <span className="font-semibold text-slate-400 italic">Mức tối thiểu để Đạt: 80 điểm</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <span className="text-[10px] font-extrabold text-emerald-700 uppercase px-1">ĐẠT:</span>
              <button
                type="button"
                onClick={() =>
                  onSetScorePreset(
                    95,
                    'Phát âm chuẩn xác, ngữ điệu tự nhiên, phong thái tự tin và làm chủ sân khấu rất tốt!'
                  )
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  scoreInput === 95
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                ✓ 95 (Xuất sắc)
              </button>
              <button
                type="button"
                onClick={() =>
                  onSetScorePreset(
                    85,
                    'Phát âm tốt, bài nói lưu loát, đạt yêu cầu hoàn thành bài học. Cần chú ý thêm một vài trọng âm.'
                  )
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  scoreInput === 85 && !hasZeroCriterion
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-100'
                }`}
              >
                ✓ 85 (Giỏi)
              </button>
              <button
                type="button"
                onClick={() =>
                  onSetScorePreset(
                    80,
                    'Bài nói đạt chuẩn đầu ra (80 điểm), ngữ điệu ổn định, phát âm rõ ràng.'
                  )
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border cursor-pointer ${
                  scoreInput === 80 && !hasZeroCriterion
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-blue-700 border-blue-200 hover:bg-blue-100'
                }`}
              >
                ✓ 80 (Đạt chuẩn)
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-rose-50/70 border border-rose-200">
              <span className="text-[10px] font-extrabold text-rose-700 uppercase px-1">CHƯA ĐẠT:</span>
              <button
                type="button"
                onClick={() =>
                  onSetScorePreset(
                    65,
                    'Đã hoàn thành bài nói nhưng ngữ điệu và phát âm còn hạn chế, chưa đạt mức 80 để hoàn thành bài học. Cần luyện tập và thu âm lại.'
                  )
                }
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                  scoreInput === 65
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-amber-700 border-amber-200 hover:bg-amber-100'
                }`}
              >
                ✕ 65 (Cần cải thiện)
              </button>
              <button
                type="button"
                onClick={() =>
                  onSetScorePreset(
                    40,
                    'Bài nói còn ngập ngừng nhiều, phát âm và ngắt câu chưa đúng nhịp. Cần nghe kỹ bài mẫu và nộp lại.'
                  )
                }
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                  scoreInput === 40
                    ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                    : 'bg-white text-orange-700 border-orange-200 hover:bg-orange-100'
                }`}
              >
                ✕ 40 (TB)
              </button>
              <button
                type="button"
                onClick={() =>
                  onSetScorePreset(
                    20,
                    'Chưa đạt yêu cầu tối thiểu của bài nói. Cần học kỹ lại phần phát âm và luyện tập theo kịch bản trước khi ghi âm nộp lại.'
                  )
                }
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all border cursor-pointer ${
                  scoreInput === 20
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-100'
                }`}
              >
                ✕ 20 (Yếu)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
