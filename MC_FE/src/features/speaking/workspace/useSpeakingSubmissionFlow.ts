import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ToastMessage } from '../../../components/common/Toast';
import { speakingApi, SpeakingSubmissionDto } from '../../courses/api/speakingApi';
import {
  getLearningHub,
  type SpeakingAssignmentUpdatedEvent,
} from '../../courses/services/learningHub';
import type { Lesson } from '../../courses/types/lessonTypes';
import type {
  SpeakingLevel,
  SpeakingScriptDto,
  SpeakingSubmissionFormat,
} from '../../courses/types/speakingTypes';
import { toWav16k } from '../../voiceAI/components/audioToWav';
import { getSpeakingDraftKey, speakingDraftStore } from './speakingDraftStore';

interface UseSpeakingSubmissionFlowOptions {
  lesson?: Lesson | null;
  courseId: number;
  userId?: number | string;
  scriptOverride?: SpeakingScriptDto | null;
  onMarkComplete?: (lessonId: number) => void;
  isRecording: boolean;
  selectedLevel: SpeakingLevel;
  cleanScriptForScoring: string;
  activeMediaFormat: 'Audio' | 'Video';
  submissionMode: 'MIC' | 'UPLOAD';
  audioBlob: Blob | null;
  uploadedFile: File | null;
  uploadedVideoFile: File | null;
  currentDraftKey: string | null;
  saveCurrentDraft: () => void;
  clearMediaUrlsAndState: () => void;
  instructorSampleAudioRef: React.RefObject<HTMLAudioElement | null>;
  workspaceContainerRef: React.RefObject<HTMLDivElement | null>;
  setErrorMsg: (msg: string | null) => void;
  submission: SpeakingSubmissionDto | null;
  setSubmission: React.Dispatch<React.SetStateAction<SpeakingSubmissionDto | null>>;
  isLoadingSubmission: boolean;
  setIsLoadingSubmission: React.Dispatch<React.SetStateAction<boolean>>;
  scriptData: SpeakingScriptDto | null;
  setScriptData: React.Dispatch<React.SetStateAction<SpeakingScriptDto | null>>;
  isLoadingScript: boolean;
  setIsLoadingScript: React.Dispatch<React.SetStateAction<boolean>>;
  activeScript: SpeakingScriptDto | null;
  isOpenPrompt: boolean;
  learnerNote: string;
  onLessonReset: () => void;
  restoreFromDraft: (key: string | null) => void;
}

export const useSpeakingSubmissionFlow = ({
  lesson,
  courseId,
  userId,
  scriptOverride,
  onMarkComplete,
  isRecording,
  selectedLevel,
  cleanScriptForScoring,
  activeMediaFormat,
  submissionMode,
  audioBlob,
  uploadedFile,
  uploadedVideoFile,
  currentDraftKey,
  saveCurrentDraft,
  clearMediaUrlsAndState,
  instructorSampleAudioRef,
  workspaceContainerRef,
  setErrorMsg,
  submission,
  setSubmission,
  setScriptData,
  setIsLoadingSubmission,
  setIsLoadingScript,
  activeScript,
  isOpenPrompt,
  learnerNote,
  onLessonReset,
  restoreFromDraft,
}: UseSpeakingSubmissionFlowOptions) => {
  const navigate = useNavigate();

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isPreparingAI, setIsPreparingAI] = useState<boolean>(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // OpenPrompt Cue Card Draft State
  const [studentDraftNote, setStudentDraftNote] = useState<string>('');
  const [draftSavedText, setDraftSavedText] = useState<string | null>(null);
  const [cueCardModal, setCueCardModal] = useState<'INSERT' | 'CLEAR' | null>(null);

  const assignmentId = activeScript?.scriptId || scriptOverride?.scriptId || lesson?.lessonId || 0;
  const draftStorageKey = useMemo(
    () => `mseek_speaking_draft_${userId || 'guest'}_${assignmentId}`,
    [userId, assignmentId]
  );

  const rubricCriteria = useMemo(() => {
    const list = activeScript?.rubricCriteria ?? submission?.rubricCriteria;
    if (list && list.length > 0) return list;
    return [
      { criterionId: 1, scriptId: 0, code: 'C01', name: 'Phát âm & thanh điệu', weightPercentage: 18, isMandatory: true, orderIndex: 1, updatedAt: '' },
      { criterionId: 2, scriptId: 0, code: 'C02', name: 'Độ rõ lời', weightPercentage: 10, isMandatory: true, orderIndex: 2, updatedAt: '' },
      { criterionId: 3, scriptId: 0, code: 'C03', name: 'Độ chính xác nội dung', weightPercentage: 7, isMandatory: true, orderIndex: 3, updatedAt: '' },
    ];
  }, [activeScript, submission]);

  const showToast = useCallback(
    (title: string, desc?: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
      setToastMessage({ title, desc, type });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToastMessage(null), 4500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Restore & autosave Cue Card draft
  useEffect(() => {
    if (!draftStorageKey) return;
    try {
      const saved = localStorage.getItem(draftStorageKey);
      if (saved !== null && saved !== undefined) {
        setStudentDraftNote(saved);
        if (saved.trim()) setDraftSavedText('Đã khôi phục nháp trên trình duyệt');
      } else {
        setStudentDraftNote('');
        setDraftSavedText(null);
      }
    } catch (e) {
      console.warn('Failed to load draft from localStorage', e);
    }
  }, [draftStorageKey]);

  useEffect(() => {
    if (!draftStorageKey) return;
    const timer = setTimeout(() => {
      try {
        if (studentDraftNote.trim()) {
          localStorage.setItem(draftStorageKey, studentDraftNote);
          setDraftSavedText('Đã tự động lưu nháp trên trình duyệt');
        } else {
          localStorage.removeItem(draftStorageKey);
          setDraftSavedText(null);
        }
      } catch (e) {
        console.warn('Failed to save draft to localStorage', e);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [studentDraftNote, draftStorageKey]);

  const executeInsertTemplate = () => {
    const template = `• Mở đầu (Chào & dẫn nhập): \n• Thân bài (Giải quyết tình huống): \n• Kết thúc (Chốt ý & chuyển tiếp): `;
    setStudentDraftNote((prev) => (prev.trim() ? `${prev.trim()}\n\n${template}` : template));
    setCueCardModal(null);
  };

  const handleInsertTemplate = () => {
    if (studentDraftNote.trim()) setCueCardModal('INSERT');
    else executeInsertTemplate();
  };

  const handleClearDraft = () => {
    if (isRecording || !studentDraftNote.trim()) return;
    setCueCardModal('CLEAR');
  };

  const executeClearDraft = () => {
    setStudentDraftNote('');
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore
    }
    setDraftSavedText(null);
    setCueCardModal(null);
  };

  useEffect(() => {
    if (scriptOverride) {
      setScriptData((prev) => (prev ? { ...prev, ...scriptOverride } : scriptOverride));
    }
  }, [scriptOverride, setScriptData]);

  // Fetch script & latest submission when lesson or script changes
  useEffect(() => {
    let alive = true;
    onLessonReset();
    if (!scriptOverride) setScriptData(null);

    const restoreKey = getSpeakingDraftKey(scriptOverride?.scriptId, lesson?.lessonId);
    restoreFromDraft(restoreKey);

    if (scriptOverride) {
      setScriptData(scriptOverride);
      setIsLoadingScript(false);
      if (scriptOverride.scriptId) {
        speakingApi
          .getSpeakingScriptById(scriptOverride.scriptId)
          .then((res) => {
            if (alive && res.success && res.data) {
              setScriptData((prev) => (prev ? { ...prev, ...res.data } : res.data));
            }
          })
          .catch(() => {});
      }

      setIsLoadingSubmission(true);
      setErrorMsg(null);
      speakingApi
        .getLatestSubmissionByScript(scriptOverride.scriptId)
        .then((res) => {
          if (!alive) return;
          if (res.success && res.data) {
            setSubmission(res.data);
            if (res.data.status === 'GRADED' && res.data.isPassed === true && onMarkComplete && lesson?.lessonId) {
              onMarkComplete(lesson.lessonId);
            }
          } else {
            setSubmission(null);
          }
        })
        .catch(() => {
          if (alive) setSubmission(null);
        })
        .finally(() => {
          if (alive) setIsLoadingSubmission(false);
        });

      return () => {
        alive = false;
      };
    }

    if (!lesson?.lessonId) {
      setIsLoadingScript(false);
      setIsLoadingSubmission(false);
      return;
    }

    setIsLoadingScript(true);
    speakingApi
      .getScriptByLesson(lesson.lessonId)
      .then((res) => {
        if (alive) setScriptData(res.success && res.data ? res.data : null);
      })
      .catch(() => {
        if (alive) setScriptData(null);
      })
      .finally(() => {
        if (alive) setIsLoadingScript(false);
      });

    setIsLoadingSubmission(true);
    setErrorMsg(null);
    speakingApi
      .getLatestSubmissionByLesson(lesson.lessonId)
      .then((res) => {
        if (!alive) return;
        if (res.success && res.data) {
          setSubmission(res.data);
          if (res.data.status === 'GRADED' && res.data.isPassed === true && onMarkComplete) {
            onMarkComplete(lesson.lessonId);
          }
        } else {
          setSubmission(null);
        }
      })
      .catch(() => {
        if (alive) setSubmission(null);
      })
      .finally(() => {
        if (alive) setIsLoadingSubmission(false);
      });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.lessonId, scriptOverride?.scriptId]);

  const silentRefetchSpeakingDetail = useCallback(
    async (notifyToast = true) => {
      if (isRecording) return;
      try {
        let updatedScript: SpeakingScriptDto | null = null;
        const targetScriptId = scriptOverride?.scriptId || activeScript?.scriptId;

        if (targetScriptId) {
          const res = await speakingApi.getSpeakingScriptById(targetScriptId);
          if (res.success && res.data) updatedScript = res.data;
        } else if (lesson?.lessonId) {
          const res = await speakingApi.getScriptByLesson(lesson.lessonId);
          if (res.success && res.data) updatedScript = res.data;
        }

        if (updatedScript) {
          if (
            updatedScript.sampleAudioUrl !== activeScript?.sampleAudioUrl &&
            instructorSampleAudioRef.current
          ) {
            if (!instructorSampleAudioRef.current.paused) instructorSampleAudioRef.current.pause();
            instructorSampleAudioRef.current.currentTime = 0;
          }
          setScriptData(updatedScript);
          if (notifyToast) {
            showToast(
              'Giảng viên vừa cập nhật hướng dẫn!',
              'Audio mẫu và lưu ý bài tập nói đã được tự động làm mới.',
              'info'
            );
          }
        }
      } catch (err) {
        console.warn('Silent refetch speaking detail error:', err);
      }
    },
    [
      scriptOverride?.scriptId,
      activeScript?.scriptId,
      activeScript?.sampleAudioUrl,
      lesson?.lessonId,
      isRecording,
      instructorSampleAudioRef,
      showToast,
    ]
  );

  useEffect(() => {
    const hub = getLearningHub();
    const onSpeakingUpdated = (payload: SpeakingAssignmentUpdatedEvent) => {
      const currentScriptId = scriptOverride?.scriptId || activeScript?.scriptId;
      const isMatch =
        (payload.scriptId && payload.scriptId === currentScriptId) ||
        (payload.speakingScriptId && payload.speakingScriptId === currentScriptId) ||
        (payload.lessonId && payload.lessonId === lesson?.lessonId) ||
        payload.courseId === courseId;

      if (isMatch) void silentRefetchSpeakingDetail(true);
    };
    hub.on('SpeakingAssignmentUpdated', onSpeakingUpdated);
    return () => {
      hub.off('SpeakingAssignmentUpdated', onSpeakingUpdated);
    };
  }, [scriptOverride?.scriptId, activeScript?.scriptId, lesson?.lessonId, courseId, silentRefetchSpeakingDetail]);

  useEffect(() => {
    let lastRefetch = Date.now();
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRefetch > 4000) {
        lastRefetch = Date.now();
        void silentRefetchSpeakingDetail(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [silentRefetchSpeakingDetail]);

  const isSubmissionActuallyPassed = useCallback(
    (sub: SpeakingSubmissionDto) => {
      const hasScore = sub.score !== null && sub.score !== undefined;
      const numScore = hasScore ? Number(sub.score) : null;
      const passingThreshold = activeScript?.passingScore ?? sub.passingScore ?? 80;
      const hasZeroCriterion =
        sub.criterionScores && sub.criterionScores.length > 0
          ? sub.criterionScores.some((c) => Number(c.score) <= 0)
          : false;

      if (hasZeroCriterion || sub.status === 'NEEDS_RESUBMISSION') return false;
      return sub.isPassed !== undefined && sub.isPassed !== null
        ? Boolean(sub.isPassed)
        : numScore !== null && numScore >= passingThreshold;
    },
    [activeScript?.passingScore]
  );

  const handleGoToAIPractice = async () => {
    const hasAudioInput = activeMediaFormat === 'Audio' && Boolean(audioBlob || uploadedFile);
    const hasVideoInput = activeMediaFormat === 'Video' && Boolean(uploadedVideoFile);
    if (!hasAudioInput && !hasVideoInput) return;

    saveCurrentDraft();

    const targetScript = isOpenPrompt
      ? `${activeScript?.promptContent || ''}${
          studentDraftNote.trim() ? `\n\n[DÀN Ý CUE CARD CỦA BẠN]:\n${studentDraftNote.trim()}` : ''
        }`
      : cleanScriptForScoring;
    const targetLessonId = lesson?.lessonId ?? activeScript?.lessonId ?? 0;
    const targetScriptId = activeScript?.scriptId ?? scriptOverride?.scriptId ?? 0;
    const aiPracticeUrl =
      targetLessonId > 0
        ? `/courses/${courseId}/lessons/${targetLessonId}/ai-practice`
        : targetScriptId > 0
        ? `/courses/${courseId}/scripts/${targetScriptId}/ai-practice`
        : null;

    if (!aiPracticeUrl) {
      showToast('Thông báo', 'Không xác định được bài tập nói để mở Luyện tập với AI.', 'error');
      return;
    }

    try {
      setIsPreparingAI(true);
      let targetFile: File | null = null;
      if (activeMediaFormat === 'Video' && uploadedVideoFile) {
        targetFile = await toWav16k(uploadedVideoFile);
      } else if (submissionMode === 'MIC' && audioBlob) {
        targetFile = await toWav16k(audioBlob);
      } else if (uploadedFile) {
        const ext = uploadedFile.name.split('.').pop()?.toLowerCase();
        targetFile = ext === 'wav' || ext === 'flac' ? uploadedFile : await toWav16k(uploadedFile);
      }

      navigate(aiPracticeUrl, {
        state: {
          prefillScriptText: targetScript,
          prefillAudioFile: targetFile,
          scriptId: targetScriptId > 0 ? targetScriptId : undefined,
          fromTeleprompter: true,
        },
      });
    } catch (err) {
      console.error('Failed to prepare audio for AI practice:', err);
      if (activeMediaFormat === 'Video') {
        showToast(
          'Không thể tách âm thanh từ video',
          'File video có thể không có track âm thanh hoặc định dạng chưa được trình duyệt hỗ trợ tách âm.',
          'error'
        );
        return;
      }
      navigate(aiPracticeUrl, {
        state: {
          prefillScriptText: targetScript,
          scriptId: targetScriptId > 0 ? targetScriptId : undefined,
          fromTeleprompter: true,
        },
      });
    } finally {
      setIsPreparingAI(false);
    }
  };

  const handleOpenConfirmSubmit = () => {
    if (submission) {
      const hasScore = submission.score !== null && submission.score !== undefined;
      if (isSubmissionActuallyPassed(submission)) {
        showToast('Thông báo', 'Bạn đã đạt yêu cầu bài thi nói này (≥ 80 điểm), không cần nộp lại.', 'info');
        return;
      }
      if (!hasScore || submission.status === 'SUBMITTED') {
        showToast('Thông báo', 'Bài nộp của bạn đang chờ giảng viên chấm, không thể nộp lại lúc này.', 'warning');
        return;
      }
    }
    const fileToUpload =
      activeMediaFormat === 'Video'
        ? uploadedVideoFile
        : submissionMode === 'MIC'
        ? audioBlob
        : uploadedFile;
    if (!fileToUpload || isSubmitting) return;
    setErrorMsg(null);
    setIsConfirmModalOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (submission) {
      const hasScore = submission.score !== null && submission.score !== undefined;
      if (isSubmissionActuallyPassed(submission)) {
        setIsConfirmModalOpen(false);
        showToast('Thông báo', 'Bạn đã đạt yêu cầu bài thi nói này, không cần nộp lại.', 'info');
        return;
      }
      if (!hasScore || submission.status === 'SUBMITTED') {
        setIsConfirmModalOpen(false);
        showToast('Thông báo', 'Bài nộp của bạn đang chờ giảng viên chấm, không thể nộp lại lúc này.', 'warning');
        return;
      }
    }

    const fileToUpload =
      activeMediaFormat === 'Video'
        ? uploadedVideoFile
        : submissionMode === 'MIC'
        ? audioBlob
        : uploadedFile;
    if (!fileToUpload) {
      setIsConfirmModalOpen(false);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      const targetScript = scriptOverride ?? activeScript;
      if (targetScript?.scriptId) formData.append('ScriptId', targetScript.scriptId.toString());
      if (targetScript?.scope) formData.append('Scope', targetScript.scope);
      if (
        lesson?.lessonId &&
        (!targetScript?.lessonId ||
          targetScript.lessonId === lesson.lessonId ||
          lesson.lessonType?.toUpperCase() === 'ASSIGNMENT')
      ) {
        formData.append('LessonId', lesson.lessonId.toString());
      }

      if (fileToUpload instanceof File) {
        formData.append('AudioFile', fileToUpload, fileToUpload.name);
      } else {
        formData.append('AudioFile', fileToUpload, `speaking_record_${Date.now()}.webm`);
      }

      if (learnerNote.trim()) formData.append('Note', learnerNote.trim());
      if (isOpenPrompt && studentDraftNote.trim()) formData.append('StudentNote', studentDraftNote.trim());
      formData.append('SelectedLevel', selectedLevel);

      const res = await speakingApi.submitSpeakingAssignment(formData);
      if (res.success && res.data) {
        setSubmission(res.data);
        clearMediaUrlsAndState();
        if (currentDraftKey) speakingDraftStore.delete(currentDraftKey);
        try {
          localStorage.removeItem(draftStorageKey);
          setDraftSavedText(null);
        } catch {
          // Ignore
        }
        setIsConfirmModalOpen(false);
        showToast(
          'Nộp bài ghi âm thành công!',
          'Bản ghi âm của bạn đã được ghi nhận và gửi đến giảng viên.',
          'success'
        );
        workspaceContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

        if (res.data.status === 'GRADED' && res.data.isPassed === true && onMarkComplete && lesson?.lessonId) {
          onMarkComplete(lesson.lessonId);
        }
      } else {
        const msg = res.message || 'Không thể nộp bài thu âm. Vui lòng thử lại.';
        setErrorMsg(msg);
        showToast('Nộp bài không thành công', msg, 'error');
        setIsConfirmModalOpen(false);
      }
    } catch (err: unknown) {
      console.error('Submit speaking assignment error:', err);
      const msg = err instanceof Error ? err.message : 'Đã xảy ra lỗi khi nộp bài ghi âm.';
      setErrorMsg(msg);
      showToast('Nộp bài thất bại', msg, 'error');
      setIsConfirmModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    rubricCriteria,
    isSubmitting,
    isPreparingAI,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    toastMessage,
    setToastMessage,
    showToast,
    studentDraftNote,
    setStudentDraftNote,
    draftSavedText,
    cueCardModal,
    setCueCardModal,
    handleInsertTemplate,
    executeInsertTemplate,
    handleClearDraft,
    executeClearDraft,
    handleGoToAIPractice,
    handleOpenConfirmSubmit,
    handleConfirmSubmit,
  };
};
