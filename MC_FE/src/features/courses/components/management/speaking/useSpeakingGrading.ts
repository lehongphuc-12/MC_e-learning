import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  aiPracticeApi,
  type InstructorAIPracticeHistoryItem,
} from '@/features/voiceAI/api/aiPracticeApi';
import type { AIPracticeResult } from '@/features/voiceAI/types/aiPracticeTypes';
import { ToastType } from '../../../../../components/common/Toast';
import { speakingApi, SpeakingSubmissionDto } from '../../../api/speakingApi';
import {
  getSpeakingGradeInfo,
  getSpeakingSubmissionCategory,
  SpeakingRubricCriterionDto,
} from '../../../types/speakingTypes';
import { SpeakingStatusFilter, SpeakingSubmissionStats } from './types';

interface UseSpeakingGradingOptions {
  selectedCourseId: string;
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

const FALLBACK_CRITERIA = (scriptId: number): SpeakingRubricCriterionDto[] => [
  {
    criterionId: 1,
    scriptId,
    code: 'C01',
    name: 'Phát âm & thanh điệu',
    weightPercentage: 18,
    isMandatory: true,
    orderIndex: 1,
    updatedAt: '',
  },
  {
    criterionId: 2,
    scriptId,
    code: 'C02',
    name: 'Độ rõ lời',
    weightPercentage: 10,
    isMandatory: true,
    orderIndex: 2,
    updatedAt: '',
  },
  {
    criterionId: 3,
    scriptId,
    code: 'C03',
    name: 'Độ chính xác nội dung',
    weightPercentage: 7,
    isMandatory: true,
    orderIndex: 3,
    updatedAt: '',
  },
];

export const useSpeakingGrading = ({ selectedCourseId, onToast }: UseSpeakingGradingOptions) => {
  const [submissions, setSubmissions] = useState<SpeakingSubmissionDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<SpeakingStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [activeSubmission, setActiveSubmission] = useState<SpeakingSubmissionDto | null>(null);
  const [scoreInput, setScoreInput] = useState<number | ''>(85);
  const [feedbackInput, setFeedbackInput] = useState<string>('');
  const [isSubmittingGrade, setIsSubmittingGrade] = useState<boolean>(false);

  const [activeRubricCriteria, setActiveRubricCriteria] = useState<SpeakingRubricCriterionDto[]>([]);
  const [criterionScores, setCriterionScores] = useState<Record<string, number>>({});
  const [isLoadingRubric, setIsLoadingRubric] = useState<boolean>(false);

  const [aiHistory, setAiHistory] = useState<InstructorAIPracticeHistoryItem[]>([]);
  const [aiHistoryLoading, setAiHistoryLoading] = useState(false);
  const [aiHistoryError, setAiHistoryError] = useState<string | null>(null);
  const [selectedAIResult, setSelectedAIResult] = useState<AIPracticeResult | null>(null);
  const [aiDetailLoadingId, setAiDetailLoadingId] = useState<number | null>(null);

  const hasZeroCriterion = useMemo(() => {
    if (activeRubricCriteria.length === 0) return false;
    return activeRubricCriteria.some((c) => {
      const s = criterionScores[c.code] ?? (typeof scoreInput === 'number' ? scoreInput : 0);
      return s <= 0;
    });
  }, [activeRubricCriteria, criterionScores, scoreInput]);

  const currentScoreGradeInfo = useMemo(() => {
    return getSpeakingGradeInfo(
      typeof scoreInput === 'number' ? scoreInput : 0,
      !hasZeroCriterion,
      hasZeroCriterion
    );
  }, [scoreInput, hasZeroCriterion]);

  const loadSubmissions = useCallback(
    async (showRefreshSpinner = false) => {
      if (showRefreshSpinner) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);

      try {
        const res =
          selectedCourseId !== 'ALL' && !isNaN(Number(selectedCourseId))
            ? await speakingApi.getCourseSubmissions(Number(selectedCourseId))
            : await speakingApi.getInstructorSubmissions();

        if (res.success && res.data) {
          setSubmissions(res.data);
        } else {
          setError(res.message || 'Không thể tải danh sách bài nộp nói.');
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Lỗi kết nối khi tải danh sách bài nộp.';
        console.error('Error fetching speaking submissions:', err);
        setError(message);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedCourseId]
  );

  useEffect(() => {
    void loadSubmissions();
  }, [loadSubmissions]);

  const stats: SpeakingSubmissionStats = useMemo(() => {
    const total = submissions.length;
    let pending = 0;
    let passed = 0;
    let failed = 0;
    const gradedScores: number[] = [];

    submissions.forEach((s) => {
      const cat = getSpeakingSubmissionCategory(s);
      if (cat === 'SUBMITTED') {
        pending++;
      } else if (cat === 'PASSED') {
        passed++;
        gradedScores.push(Number(s.score));
      } else if (cat === 'FAILED') {
        failed++;
        gradedScores.push(Number(s.score));
      }
    });

    const avgScore =
      gradedScores.length > 0
        ? Math.round(gradedScores.reduce((acc, curr) => acc + curr, 0) / gradedScores.length)
        : 0;

    return { total, pending, passed, failed, avgScore };
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    return submissions.filter((s) => {
      const cat = getSpeakingSubmissionCategory(s);
      if (statusFilter === 'SUBMITTED' && cat !== 'SUBMITTED') return false;
      if (statusFilter === 'PASSED' && cat !== 'PASSED') return false;
      if (statusFilter === 'FAILED' && cat !== 'FAILED') return false;
      if (statusFilter === 'GRADED' && cat === 'SUBMITTED') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchLearner =
          s.learnerName.toLowerCase().includes(q) || s.learnerEmail.toLowerCase().includes(q);
        const matchLesson = (s.scriptTitle || s.lessonTitle || '').toLowerCase().includes(q);
        const matchCourse = s.courseTitle.toLowerCase().includes(q);
        if (!matchLearner && !matchLesson && !matchCourse) return false;
      }

      return true;
    });
  }, [submissions, statusFilter, searchQuery]);

  const loadAIHistory = useCallback(async (sub: SpeakingSubmissionDto) => {
    setAiHistory([]);
    setSelectedAIResult(null);
    setAiHistoryError(null);

    if (!sub.lessonId) {
      setAiHistoryError(
        'Bài nộp này chưa liên kết với bài học nên chưa thể xác định lịch sử AI tương ứng.'
      );
      return;
    }

    setAiHistoryLoading(true);
    try {
      const allHistory: InstructorAIPracticeHistoryItem[] = [];
      const pageSize = 100;

      for (let page = 1; page <= 20; page++) {
        const items = await aiPracticeApi.instructorHistory(
          sub.courseId,
          page,
          pageSize,
          sub.lessonId
        );

        allHistory.push(
          ...items.filter(
            (item) => item.learnerId === sub.learnerId && item.lessonId === sub.lessonId
          )
        );

        if (items.length < pageSize) break;
      }

      allHistory.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setAiHistory(allHistory);
    } catch (err: unknown) {
      console.error('Failed to load AI history:', err);
      setAiHistoryError(
        err instanceof Error ? err.message : 'Không thể tải lịch sử feedback AI.'
      );
    } finally {
      setAiHistoryLoading(false);
    }
  }, []);

  const handleViewAIFeedback = async (practiceSessionId: number) => {
    setAiDetailLoadingId(practiceSessionId);
    try {
      const result = await aiPracticeApi.instructorDetail(practiceSessionId);
      setSelectedAIResult(result);
    } catch (err: unknown) {
      console.error('Failed to load AI feedback:', err);
      onToast?.(
        'Không thể xem feedback AI',
        err instanceof Error ? err.message : 'Có lỗi xảy ra.',
        'error'
      );
    } finally {
      setAiDetailLoadingId(null);
    }
  };

  const handleOpenGradingModal = useCallback(
    async (sub: SpeakingSubmissionDto) => {
      setActiveSubmission(sub);
      const initialScore = sub.score ?? 85;
      setScoreInput(initialScore);
      setFeedbackInput(sub.feedback || '');

      void loadAIHistory(sub);

      setIsLoadingRubric(true);
      let criteria: SpeakingRubricCriterionDto[] = [];
      if (sub.rubricCriteria && sub.rubricCriteria.length > 0) {
        criteria = sub.rubricCriteria;
      } else {
        try {
          if (sub.scriptId) {
            const res = await speakingApi.getScriptById(sub.scriptId);
            if (res.success && res.data?.rubricCriteria?.length) {
              criteria = res.data.rubricCriteria;
            }
          } else if (sub.lessonId) {
            const res = await speakingApi.getScriptByLesson(sub.lessonId);
            if (res.success && res.data?.rubricCriteria?.length) {
              criteria = res.data.rubricCriteria;
            }
          }
        } catch (err) {
          console.warn('Could not fetch script rubric criteria:', err);
        }
      }

      if (criteria.length === 0) {
        criteria = FALLBACK_CRITERIA(sub.scriptId ?? 0);
      }

      setActiveRubricCriteria(criteria);

      const initialCriterionScores: Record<string, number> = {};
      criteria.forEach((c) => {
        const savedScore = sub.criterionScores?.find((cs) => cs.code === c.code)?.score;
        initialCriterionScores[c.code] =
          typeof savedScore === 'number' ? savedScore : initialScore;
      });
      setCriterionScores(initialCriterionScores);
      setIsLoadingRubric(false);
    },
    [loadAIHistory]
  );

  const handleCriterionScoreChange = (code: string, newScore: number) => {
    const clampedScore = Math.min(100, Math.max(0, newScore));
    const nextScores = { ...criterionScores, [code]: clampedScore };
    setCriterionScores(nextScores);

    if (activeRubricCriteria.length > 0) {
      const totalWeight = activeRubricCriteria.reduce(
        (sum, c) => sum + (c.weightPercentage || 0),
        0
      );
      let calculatedTotal = 0;

      if (totalWeight > 0) {
        if (Math.round(totalWeight) === 100) {
          calculatedTotal = activeRubricCriteria.reduce((sum, c) => {
            const s = nextScores[c.code] ?? 0;
            return sum + s * (c.weightPercentage / 100);
          }, 0);
        } else {
          const weightedSum = activeRubricCriteria.reduce((sum, c) => {
            const s = nextScores[c.code] ?? 0;
            return sum + s * c.weightPercentage;
          }, 0);
          calculatedTotal = weightedSum / totalWeight;
        }
      }

      setScoreInput(Math.round(calculatedTotal));
    }
  };

  const handleTotalScoreChange = (newTotalScore: number) => {
    const clamped = Math.min(100, Math.max(0, newTotalScore));
    setScoreInput(clamped);
    setCriterionScores(() => {
      const next: Record<string, number> = {};
      activeRubricCriteria.forEach((c) => {
        next[c.code] = clamped;
      });
      return next;
    });
  };

  const handleAppendRubricToFeedback = () => {
    if (activeRubricCriteria.length === 0) return;
    const lines = activeRubricCriteria.map((c) => {
      const score = criterionScores[c.code] ?? (typeof scoreInput === 'number' ? scoreInput : 85);
      const contribution = ((score * c.weightPercentage) / 100).toFixed(1);
      const zeroFlag = score <= 0 ? ' [ĐIỂM LIỆT (0đ)]' : '';
      return `• [${c.code}] ${c.name} (${c.weightPercentage}%): ${score}/100 đ (Đóng góp: ${contribution} đ)${zeroFlag}`;
    });
    const isActualPassed = (typeof scoreInput === 'number' ? scoreInput : 0) >= 80 && !hasZeroCriterion;
    const statusSummary = isActualPassed
      ? 'ĐẠT'
      : hasZeroCriterion
      ? 'CHƯA ĐẠT (Có tiêu chí 0 điểm - Điểm liệt)'
      : 'CHƯA ĐẠT (Yêu cầu ≥ 80)';

    const rubricText = `\n\n[ĐÁNH GIÁ CHI TIẾT THEO TIÊU CHÍ RUBRIC]:\n${lines.join('\n')}\n=> TỔNG ĐIỂM: ${scoreInput}/100 (${currentScoreGradeInfo.tier} - ${statusSummary})`;

    setFeedbackInput((prev) => (prev.trim() ? `${prev.trim()}${rubricText}` : rubricText.trim()));
    onToast?.('Đã chèn Rubric', 'Đã thêm bảng điểm tiêu chí vào phần nhận xét.', 'info');
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubmission) return;

    if (scoreInput === '' || Number(scoreInput) < 0 || Number(scoreInput) > 100) {
      onToast?.('Điểm số không hợp lệ', 'Điểm phải từ 0 đến 100.', 'error');
      return;
    }

    setIsSubmittingGrade(true);
    try {
      const criterionScoresPayload = activeRubricCriteria.map((c) => ({
        code: c.code,
        name: c.name,
        weightPercentage: c.weightPercentage,
        score: criterionScores[c.code] ?? Number(scoreInput),
      }));

      const res = await speakingApi.gradeSubmission(activeSubmission.submissionId, {
        score: Number(scoreInput),
        feedback: feedbackInput.trim() || undefined,
        criterionScores: criterionScoresPayload,
      });

      if (res.success && res.data) {
        const isPassedActual =
          res.data.isPassed ?? (Number(res.data.score) >= 80 && !hasZeroCriterion);
        const gradeInfo = getSpeakingGradeInfo(res.data.score);
        onToast?.(
          'Chấm điểm thành công!',
          `Đã lưu kết quả cho ${res.data.learnerName}: ${res.data.score} điểm (${gradeInfo.tier} - ${
            isPassedActual ? 'Đạt' : 'Chưa đạt'
          }${hasZeroCriterion ? ' do có tiêu chí 0 điểm' : ''}).`,
          isPassedActual ? 'success' : 'warning'
        );

        setSubmissions((prev) =>
          prev.map((item) => (item.submissionId === res.data.submissionId ? res.data : item))
        );
        setActiveSubmission(null);
      } else {
        onToast?.('Thất bại', res.message || 'Không thể lưu điểm.', 'error');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Có lỗi xảy ra khi chấm điểm.';
      console.error('Error grading submission:', err);
      onToast?.('Lỗi hệ thống', message, 'error');
    } finally {
      setIsSubmittingGrade(false);
    }
  };

  const setScorePreset = (val: number, defaultRemark: string) => {
    handleTotalScoreChange(val);
    if (!feedbackInput.trim()) {
      setFeedbackInput(defaultRemark);
    }
  };

  return {
    submissions,
    filteredSubmissions,
    stats,
    isLoading,
    isRefreshing,
    error,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    loadSubmissions,
    activeSubmission,
    setActiveSubmission,
    scoreInput,
    setScoreInput,
    feedbackInput,
    setFeedbackInput,
    isSubmittingGrade,
    activeRubricCriteria,
    criterionScores,
    isLoadingRubric,
    hasZeroCriterion,
    aiHistory,
    aiHistoryLoading,
    aiHistoryError,
    selectedAIResult,
    setSelectedAIResult,
    aiDetailLoadingId,
    handleViewAIFeedback,
    handleOpenGradingModal,
    handleCriterionScoreChange,
    handleTotalScoreChange,
    handleAppendRubricToFeedback,
    handleSaveGrade,
    setScorePreset,
  };
};
