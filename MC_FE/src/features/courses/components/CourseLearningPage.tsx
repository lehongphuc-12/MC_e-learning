import { LearnerQuizHistoryActions } from '../../quizzes/pages/LearnerQuizHistoryActions';
import { LearnerSpeakingHistoryActions } from './LearnerSpeakingHistoryActions';
import { SpeakingAssignmentWorkspace } from '../../speaking/workspace/SpeakingAssignmentWorkspace';
import { CourseLearningHeader } from './learning/CourseLearningHeader';
import { useCourseCompletionProgress } from '../../speaking/progress/useCourseProgress';
import { useCourseProgressSync } from '../../speaking/progress/useCourseProgressSync';
import { CourseCertificateActions } from '../../speaking/certificate/CourseCertificateActions';
// =============================================================================
// CourseLearningPage.tsx — Course Video Player / Learning Page
// =============================================================================

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
  Clock,
  CalendarDays,
  BookOpen,
  CheckCircle2,
  Eye,
  Menu,
  X,
  Video,
  FileText,
  MessageSquare,
  Sparkles,
  RotateCcw,
  Layers,
  ChevronDown,
  ChevronUp,
  Award,
  Star,
  ClipboardList,
  Mic,
  Square,
  Send,
  Volume2,
  AlertCircle,
  Sliders,
  UploadCloud,
  FileAudio,
  Download,
  Lock,
  LockKeyhole,
  Target,
  ListChecks,
  Headphones,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WaveformVisualizer } from '@/components/ui/waveform-visualizer';
import { toWav16k } from '../../voiceAI/components/audioToWav';

import { useCourseDetail } from '../hooks/useInstructorCourses';
import { useCourseLessons } from '../hooks/useLessonQueries';
import { useCourseModules } from '../hooks/useModuleQueries';
import {
  useCourseProgress,
  useUpdateLessonProgress,
} from '../hooks/useLearningQueries';
import {
  useCourseCertificate,
  useIssueCertificate,
} from '../hooks/useCertificateQueries';
import { CertificateModal } from './CertificateModal';
import { CourseReviewModal } from './CourseReviewModal';
import { useDeleteCourseReview, useMyCourseReview, useSubmitCourseReview } from '../hooks/useCourseReviews';
import { CourseChatDrawer } from './CourseChatDrawer';
import { LessonDiscussionTab } from './LessonDiscussionTab';
import { Toast, ToastMessage } from '../../../components/common/Toast';
import { useAuthStore } from '../../../store/useAuthStore';
import { lessonApi } from '../api/lessonApi';
import { adminApi } from '../../admin/services/adminApi';
import { remedialAssignmentApi, type RemedialAssignmentDto } from '../api/remedialAssignmentApi';
import {
  getLearningHub,
  joinCourseGroup,
  leaveCourseGroup,
  registerActivePlayback,
  type PlaybackSupersededEvent,
  type SpeakingAssignmentUpdatedEvent,
} from '../services/learningHub';

import type { Lesson } from '../types/lessonTypes';
import type { Certificate } from '../types/learningTypes';

import { useQuizzesByCourse } from '../../quizzes/hooks/useQuiz';
import { speakingApi, SpeakingSubmissionDto } from '../api/speakingApi';
import { SpeakingLevel, SpeakingScriptDto, getSpeakingGradeInfo } from '../types/speakingTypes';
import {
  Play,
  Pause,
  FastForward,
  RotateCcw as ResetIcon,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Flame,
  Zap,
  Sprout,
  Hourglass,
  Lightbulb,
  Check,
  Trash2,
  Plus,
} from 'lucide-react';
import { request } from '../../../services/api';

export function getEmbedVideoUrl(url?: string | null): string | null {
  if (!url) return null;

  // Handle YouTube
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    let videoId = '';
    
    try {
      let formattedUrl = url;
      if (!formattedUrl.startsWith('http')) {
        formattedUrl = 'https://' + formattedUrl;
      }
      
      const urlObj = new URL(formattedUrl);
      if (urlObj.hostname.includes('youtube.com')) {
        if (urlObj.pathname === '/watch') {
          videoId = urlObj.searchParams.get('v') || '';
        } else if (urlObj.pathname.startsWith('/embed/')) {
          videoId = urlObj.pathname.split('/embed/')[1];
        } else if (urlObj.pathname.startsWith('/shorts/')) {
          videoId = urlObj.pathname.split('/shorts/')[1];
        } else if (urlObj.pathname.startsWith('/v/')) {
          videoId = urlObj.pathname.split('/v/')[1];
        }
      } else if (urlObj.hostname === 'youtu.be') {
        videoId = urlObj.pathname.slice(1);
      }
    } catch (e) {
      // Fallback regex if URL parsing fails
      const ytMatch = url.match(/(?:youtu\.be\/|v\/|u\/\w+\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/);
      if (ytMatch && ytMatch[1]) {
        videoId = ytMatch[1];
      }
    }

    if (videoId) {
      // Origin is required for enablejsapi=1 to work properly without errors
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
    }
  }

  // Handle Vimeo
  if (url.includes('vimeo.com')) {
    const vimeoMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|)(\d+)/);
    if (vimeoMatch && vimeoMatch[3]) {
      return `https://player.vimeo.com/video/${vimeoMatch[3]}?autoplay=1&api=1&player_id=video-player-iframe`;
    }
  }

  // Handle Google Drive
  if (url.includes('drive.google.com')) {
    const gdriveMatch = url.match(/drive\.google\.com\/file\/d\/([^\/]+)/);
    if (gdriveMatch && gdriveMatch[1]) {
      return `https://drive.google.com/file/d/${gdriveMatch[1]}/preview`;
    }
  }

  return url;
}

/** Only these provider hosts are embeds; signed R2 URLs are direct video sources. */
function isThirdPartyVideoUrl(url?: string): boolean {
  if (!url) return false;

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return hostname === 'youtu.be' ||
      hostname === 'youtube.com' || hostname.endsWith('.youtube.com') ||
      hostname === 'vimeo.com' || hostname.endsWith('.vimeo.com') ||
      hostname === 'drive.google.com' || hostname === 'docs.google.com';
  } catch {
    return false;
  }
}

export const CourseLearningPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const courseId = id ? Number(id) : 0;
  const [learnerRemedialAssignments, setLearnerRemedialAssignments] = useState<RemedialAssignmentDto[]>([]);
  const [isRemedialPanelOpen, setIsRemedialPanelOpen] = useState(false);
  const [remedialAssignmentsError, setRemedialAssignmentsError] = useState<string | null>(null);
  const [remedialAssignmentsReloadKey, setRemedialAssignmentsReloadKey] = useState(0);
  const [pageToastMessage, setPageToastMessage] = useState<ToastMessage | null>(null);
  const pageToastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const showPageToast = useCallback((title: string, desc?: string, type: 'success' | 'info' | 'warning' | 'error' = 'warning') => {
    setPageToastMessage({ title, desc, type });
    if (pageToastTimerRef.current) clearTimeout(pageToastTimerRef.current);
    pageToastTimerRef.current = setTimeout(() => setPageToastMessage(null), 3500);
  }, []);
  const toast = useMemo(() => ({
    warning: (msg: string) => showPageToast('Thông báo', msg, 'warning'),
    error: (msg: string) => showPageToast('Lỗi', msg, 'error'),
    success: (msg: string) => showPageToast('Thành công', msg, 'success'),
    info: (msg: string) => showPageToast('Thông báo', msg, 'info'),
  }), [showPageToast]);

  const initialLessonId = searchParams.get('lessonId')
    ? Number(searchParams.get('lessonId'))
    : null;
  const initialScriptId = searchParams.get('scriptId')
    ? Number(searchParams.get('scriptId'))
    : null;
  const requestedTab = searchParams.get('tab');
  const stateOpenTab = (location.state as { openTab?: string } | null)?.openTab;

  const user = useAuthStore((state) => state.user);
  const isStaffView = user?.role === 'instructor' || user?.role === 'admin';
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  useEffect(() => {
    if (!courseId || !user || user.role !== 'student') {
      setLearnerRemedialAssignments([]);
      setRemedialAssignmentsError(null);
      return;
    }
    let active = true;
    let loading = false;
    const loadAssignments = async () => {
      if (loading) return;
      loading = true;
      try {
        const response = await remedialAssignmentApi.getForLearner(courseId);
        if (!response.success) throw new Error((response as any).message || 'Không thể tải danh sách bài bổ trợ.');
        if (active) {
          setLearnerRemedialAssignments(response.data ?? []);
          setRemedialAssignmentsError(null);
        }
      } catch (error) {
        if (active) setRemedialAssignmentsError(error instanceof Error ? error.message : 'Không thể tải danh sách bài bổ trợ.');
      } finally {
        loading = false;
      }
    };
    void loadAssignments();
    const refreshTimer = window.setInterval(() => { void loadAssignments(); }, 20_000);
    window.addEventListener('focus', loadAssignments);
    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', loadAssignments);
    };
  }, [courseId, user, remedialAssignmentsReloadKey]);

  // ===========================================================================
  // Data fetching
  // ===========================================================================

  const {
    data: course,
    isLoading: isCourseLoading,
  } = useCourseDetail(courseId);

  const {
    data: lessons = [],
    isLoading: isLessonsLoading,
  } = useCourseLessons(courseId);

  const { data: modules = [] } = useCourseModules(courseId);
  const learningQueryClient = useQueryClient();
  useEffect(() => { void learningQueryClient.invalidateQueries({ queryKey: ['course-lessons', courseId] }); }, [courseId, learningQueryClient]);

  const {
    data: quizzes = [],
    isLoading: isQuizzesLoading,
  } = useQuizzesByCourse(courseId);

  // Real progress & certificate queries
  const { data: progressData, refetch: refetchCourseProgress } = useCourseProgress(courseId);

  const updateProgressMutation =
    useUpdateLessonProgress(courseId);

  const isCourseCompletedForCertificate = Boolean(
    progressData?.isCompleted ||
      Math.round(progressData?.completionPercentage ?? 0) >= 100 ||
      progressData?.certificateCode
  );

  const { data: certificate, refetch: rawRefetchCourseCertificate } =
    useCourseCertificate(courseId, isCourseCompletedForCertificate);

  const refetchCourseCertificate = useCallback(async () => {
    if (!isCourseCompletedForCertificate) return null;
    return rawRefetchCourseCertificate();
  }, [isCourseCompletedForCertificate, rawRefetchCourseCertificate]);

  const myCourseReviewQuery = useMyCourseReview(
    courseId,
    user?.role === 'student' && Boolean(certificate),
  );
  const submitCourseReviewMutation = useSubmitCourseReview(courseId);
  const deleteCourseReviewMutation = useDeleteCourseReview(courseId);

  const issueCertMutation =
    useIssueCertificate(courseId);

  // Real materials attached to the course or current lesson.
  const [courseMaterials, setCourseMaterials] = useState<Array<{ materialId: number; lessonId: number | null; title: string; fileUrl: string; materialType: string | null }>>([]);
  const [materialsError, setMaterialsError] = useState(false);
  useEffect(() => {
    let alive = true;
    setCourseMaterials([]);
    setMaterialsError(false);
    if (!courseId || !user?.id) return;
    request<{ success: boolean; data: Array<{ materialId: number; lessonId: number | null; title: string; fileUrl: string; materialType: string | null }> }>(`/courses/${courseId}/materials`)
      .then(res => { if (alive) setCourseMaterials(res.data ?? []); })
      .catch(() => { if (alive) setMaterialsError(true); });
    return () => { alive = false; };
  }, [courseId, user?.id]);

  // Course Speaking Scripts (3 Scopes: LESSON, CHAPTER, FINAL)
  const [courseSpeakingScripts, setCourseSpeakingScripts] = useState<SpeakingScriptDto[]>([]);
  const [viewMode, setViewMode] = useState<'video' | 'speaking'>(() =>
    searchParams.get('mode') === 'speaking' ? 'speaking' : 'video'
  );
  const [activeSpeakingScript, setActiveSpeakingScript] = useState<SpeakingScriptDto | null>(null);

  const handleFocusSpeakingSync = useCallback(() => {
    if (!courseId) return;
    speakingApi
      .getSpeakingScriptsByCourse(courseId)
      .then((res) => {
        if (res.success && res.data) {
          setCourseSpeakingScripts(res.data);
          const targetScriptId = activeSpeakingScript?.scriptId;
          if (targetScriptId) {
            const matched = res.data.find((s) => s.scriptId === targetScriptId);
            if (matched) {
              setActiveSpeakingScript(matched);
            }
          }
        }
      })
      .catch(() => {});
  }, [courseId, activeSpeakingScript?.scriptId]);

  const { submissionsRefreshTick, syncCourseProgress } = useCourseProgressSync({
    courseId,
    refetchCourseProgress,
    refetchCourseCertificate,
    onFocusSync: handleFocusSpeakingSync,
  });

  useEffect(() => {
    let alive = true;
    if (!courseId) return;
    speakingApi
      .getSpeakingScriptsByCourse(courseId)
      .then((res) => {
        if (alive && res.success && res.data) {
          setCourseSpeakingScripts(res.data);
        }
      })
      .catch((err) => {
        console.error('Error fetching course speaking scripts:', err);
      });
    return () => {
      alive = false;
    };
  }, [courseId]);

  // ===========================================================================
  // Sort modules by orderIndex
  // ===========================================================================

  const sortedModules = useMemo(() => {
    return [...modules].sort(
      (a, b) =>
        (a.orderIndex ?? 0) -
        (b.orderIndex ?? 0),
    );
  }, [modules]);

  // ===========================================================================
  // Organize lessons by module and build a single sequential orderedLessons
  // ===========================================================================

  const {
    lessonsByModule,
    unassignedLessons,
    speakingAssignmentLessons,
    orderedLessons,
  } = useMemo(() => {
    const byMod: Record<number, Lesson[]> = {};
    const unassigned: Lesson[] = [];
    const speakingAssignments: Lesson[] = [];

    lessons.forEach((l) => {
      const isAssignment = l.lessonType?.toUpperCase() === 'ASSIGNMENT';

      if (isAssignment) {
        speakingAssignments.push(l);
      } else if (l.moduleId) {
        if (!byMod[l.moduleId]) {
          byMod[l.moduleId] = [];
        }

        byMod[l.moduleId].push(l);
      } else {
        unassigned.push(l);
      }
    });

    // Sort lessons inside each module by orderIndex
    Object.keys(byMod).forEach((modIdKey) => {
      const modId = Number(modIdKey);

      byMod[modId].sort(
        (a, b) =>
          (a.orderIndex ?? 0) -
          (b.orderIndex ?? 0),
      );
    });

    unassigned.sort(
      (a, b) =>
        (a.orderIndex ?? 0) -
        (b.orderIndex ?? 0),
    );

    speakingAssignments.sort(
      (a, b) =>
        (a.orderIndex ?? 0) -
        (b.orderIndex ?? 0),
    );

    // Construct flat ordered list following module sequence
    const ordered: Lesson[] = [];

    sortedModules.forEach((mod) => {
      if (byMod[mod.moduleId]) {
        ordered.push(...byMod[mod.moduleId]);
      }
    });

    ordered.push(...unassigned);
    ordered.push(...speakingAssignments);

    // Fallback if modules aren't used yet
    const finalOrdered =
      ordered.length > 0
        ? ordered
        : [...lessons].sort(
            (a, b) =>
              (a.orderIndex ?? 0) -
              (b.orderIndex ?? 0),
          );

    return {
      lessonsByModule: byMod,
      unassignedLessons: unassigned,
      speakingAssignmentLessons: speakingAssignments,
      orderedLessons: finalOrdered,
    };
  }, [lessons, sortedModules]);


  // ===========================================================================
  // Active state
  // ===========================================================================

  const [activeLesson, setActiveLesson] =
    useState<Lesson | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const pendingVideoPositionRef = useRef<number | null>(null);
  const shouldResumeVideoRef = useRef(false);
  const retriedPlaybackLessonRef = useRef<number | null>(null);

  useEffect(() => {
    setPlaybackError(null);
    retriedPlaybackLessonRef.current = null;
  }, [activeLesson?.lessonId]);

  useEffect(() => {
    if (!activeLesson) return;
    const refreshed = orderedLessons.find(l => l.lessonId === activeLesson.lessonId);
    if (refreshed?.isLocked) {
      setActiveLesson(orderedLessons.find(l => !l.isLocked) || null);
    } else if (refreshed && (refreshed.isLocked !== activeLesson.isLocked || refreshed.videoUrl !== activeLesson.videoUrl)) {
      setActiveLesson(refreshed);
    }
  }, [orderedLessons, activeLesson]);

  // Real-time SignalR Synchronization for Course Speaking Scripts & Active Speaking Item
  useEffect(() => {
    if (!courseId) return;
    let isSubscribed = true;

    void joinCourseGroup(courseId);

    const hub = getLearningHub();
    const handleSpeakingAssignmentUpdated = async (payload: SpeakingAssignmentUpdatedEvent) => {
      if (!isSubscribed) return;
      if (payload.courseId === courseId) {
        try {
          const res = await speakingApi.getSpeakingScriptsByCourse(courseId);
          if (isSubscribed && res.success && res.data) {
            setCourseSpeakingScripts(res.data);
            const targetScriptId = activeSpeakingScript?.scriptId;
            if (targetScriptId) {
              const matched = res.data.find((s) => s.scriptId === targetScriptId);
              if (matched) {
                setActiveSpeakingScript(matched);
              }
            }
          }
          syncCourseProgress();
        } catch (e) {
          console.warn('Real-time sync speaking scripts failed:', e);
        }
      }
    };

    hub.on('SpeakingAssignmentUpdated', handleSpeakingAssignmentUpdated);

    return () => {
      isSubscribed = false;
      hub.off('SpeakingAssignmentUpdated', handleSpeakingAssignmentUpdated);
      void leaveCourseGroup(courseId);
    };
  }, [courseId, activeSpeakingScript?.scriptId, activeLesson, syncCourseProgress]);

  // Sync activeSpeakingScript ONLY when viewMode === 'speaking' or standalone ASSIGNMENT lesson
  useEffect(() => {
    if (courseSpeakingScripts.length === 0) return;
    const currentLesson =
      activeLesson ||
      (initialLessonId ? orderedLessons.find((l) => l.lessonId === initialLessonId) : undefined);

    const isAssignmentLesson = currentLesson?.lessonType?.toUpperCase() === 'ASSIGNMENT';

    if (viewMode !== 'speaking' && !isAssignmentLesson) {
      if (activeSpeakingScript !== null) {
        setActiveSpeakingScript(null);
      }
      return;
    }

    if (initialScriptId && viewMode === 'speaking') {
      const targetByScriptId = courseSpeakingScripts.find((s) => s.scriptId === initialScriptId);
      if (targetByScriptId && activeSpeakingScript?.scriptId !== targetByScriptId.scriptId) {
        setActiveSpeakingScript(targetByScriptId);
        return;
      }
    }

    // If URL switched to a specific lessonId (without a Chapter/Final scriptId), always sync to that lesson's script
    if (initialLessonId && !initialScriptId) {
      const matchedForLesson =
        courseSpeakingScripts.find((s) => s.lessonId === initialLessonId) ||
        (isAssignmentLesson
          ? courseSpeakingScripts.find(
              (s) =>
                s.scope === 'FINAL' &&
                currentLesson &&
                (s.title.trim().toLowerCase() === currentLesson.title.trim().toLowerCase() || isAssignmentLesson)
            )
          : undefined) ||
        null;

      if (matchedForLesson) {
        if (activeSpeakingScript?.scriptId !== matchedForLesson.scriptId) {
          setActiveSpeakingScript(matchedForLesson);
        }
      } else if (activeSpeakingScript !== null) {
        setActiveSpeakingScript(null);
      }
      return;
    }

    if (activeSpeakingScript) {
      if (
        currentLesson &&
        activeSpeakingScript.lessonId != null &&
        activeSpeakingScript.lessonId !== currentLesson.lessonId &&
        !(activeSpeakingScript.scope === 'FINAL' && isAssignmentLesson)
      ) {
        setActiveSpeakingScript(null);
        return;
      }

      const updated = courseSpeakingScripts.find((s) => s.scriptId === activeSpeakingScript.scriptId);
      if (
        updated &&
        (updated.sampleAudioUrl !== activeSpeakingScript.sampleAudioUrl ||
          updated.instructorNote !== activeSpeakingScript.instructorNote ||
          updated.passingScore !== activeSpeakingScript.passingScore ||
          updated.title !== activeSpeakingScript.title ||
          updated.submissionFormat !== activeSpeakingScript.submissionFormat)
      ) {
        setActiveSpeakingScript(updated);
      }
      return;
    }

    if (!currentLesson) return;

    const matched =
      courseSpeakingScripts.find((s) => s.lessonId === currentLesson.lessonId) ||
      courseSpeakingScripts.find(
        (s) =>
          s.scope === 'FINAL' &&
          (s.title.trim().toLowerCase() === currentLesson.title.trim().toLowerCase() ||
            isAssignmentLesson)
      );

    if (matched) {
      setActiveSpeakingScript(matched);
    }
  }, [courseSpeakingScripts, activeLesson, initialLessonId, initialScriptId, orderedLessons, activeSpeakingScript, viewMode]);

  const effectiveLesson =
    activeLesson ??
    (activeSpeakingScript?.lessonId != null
      ? orderedLessons.find((l) => l.lessonId === activeSpeakingScript.lessonId) ?? null
      : null);

  const lessonMaterials = courseMaterials.filter(
    (m) =>
      m.lessonId == null ||
      (effectiveLesson?.isLocked !== true && m.lessonId === effectiveLesson?.lessonId),
  );

  const [isSidebarOpen, setIsSidebarOpen] =
    useState(true);
  const [isAiChatOpen, setIsAiChatOpen] = useState(false);

  const [activeTab, setActiveTab] =
    useState<'overview' | 'notes' | 'discussion'>(
      requestedTab === 'discussion' || stateOpenTab === 'discussion'
        ? 'discussion'
        : requestedTab === 'notes'
          ? 'notes'
          : 'overview',
    );
  const discussionSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (requestedTab === 'discussion' || stateOpenTab === 'discussion') {
      setActiveTab('discussion');
      const timer = window.setTimeout(() => {
        discussionSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [requestedTab, stateOpenTab, initialLessonId]);

  const [completedLessonIds, setCompletedLessonIds] =
    useState<number[]>([]);

  // Deduplicated Final Speaking Assignments list (merges lessons and scripts to avoid duplicate cards)
  const finalSpeakingItems = useMemo(() => {
    const items: Array<{
      key: string;
      lessonId?: number;
      scriptId?: number;
      title: string;
      isLocked: boolean;
      lockReason?: string;
      lesson?: Lesson;
      script?: SpeakingScriptDto;
    }> = [];

    const seenLessonIds = new Set<number>();
    const seenTitles = new Set<string>();

    for (const lesson of speakingAssignmentLessons) {
      seenLessonIds.add(lesson.lessonId);
      seenTitles.add(lesson.title.trim().toLowerCase());
      const matchedScript = courseSpeakingScripts.find(
        (s) =>
          s.scope === 'FINAL' &&
          (s.lessonId === lesson.lessonId ||
            s.title.trim().toLowerCase() === lesson.title.trim().toLowerCase()),
      );
      items.push({
        key: `lesson-${lesson.lessonId}`,
        lessonId: lesson.lessonId,
        scriptId: matchedScript?.scriptId,
        title: lesson.title,
        isLocked: Boolean(lesson.isLocked),
        lockReason: lesson.lockReason ?? undefined,
        lesson,
        script: matchedScript,
      });
    }

    const finalScripts = courseSpeakingScripts.filter((s) => s.scope === 'FINAL');
    for (const sc of finalScripts) {
      if (sc.lessonId && seenLessonIds.has(sc.lessonId)) continue;
      if (seenTitles.has(sc.title.trim().toLowerCase())) continue;
      items.push({
        key: `script-${sc.scriptId}`,
        scriptId: sc.scriptId,
        title: sc.title,
        isLocked: false,
        script: sc,
      });
    }

    return items;
  }, [speakingAssignmentLessons, courseSpeakingScripts]);

  const [finalSpeakingSubmissions, setFinalSpeakingSubmissions] = useState<
    Record<string, SpeakingSubmissionDto>
  >({});

  useEffect(() => {
    let alive = true;
    if (!user?.id || finalSpeakingItems.length === 0) return;

    finalSpeakingItems.forEach((item) => {
      const fetcher = item.lessonId
        ? speakingApi.getLatestSubmissionByLesson(item.lessonId)
        : item.scriptId
        ? speakingApi.getLatestSubmissionByScript(item.scriptId)
        : null;

      if (fetcher) {
        fetcher
          .then((res) => {
            if (alive && res.success && res.data) {
              setFinalSpeakingSubmissions((prev) => ({
                ...prev,
                [item.key]: res.data,
              }));
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      alive = false;
    };
  }, [finalSpeakingItems, user?.id, completedLessonIds, submissionsRefreshTick]);

  const hasSyncedFinalSpeakingRef = useRef(false);

  // Đồng bộ completedLessonIds & tiến độ khóa học khi bài thi nói cuối khóa đã đạt yêu cầu (≥ 80đ)
  useEffect(() => {
    let hasPassedFinalSpeaking = false;
    finalSpeakingItems.forEach((item) => {
      const sub = finalSpeakingSubmissions[item.key];
      if (!sub) return;
      const score = sub.score != null ? Number(sub.score) : null;
      const hasZeroCriterion = sub.criterionScores && sub.criterionScores.length > 0
        ? sub.criterionScores.some((c) => Number(c.score) <= 0)
        : false;
      const isSpeakingPassed = sub.isPassed !== undefined && sub.isPassed !== null
        ? sub.isPassed
        : (score !== null && score >= 80 && !hasZeroCriterion && sub.status !== 'NEEDS_RESUBMISSION');
      if (isSpeakingPassed) {
        hasPassedFinalSpeaking = true;
        if (item.lessonId) {
          setCompletedLessonIds((prev) => (prev.includes(item.lessonId!) ? prev : [...prev, item.lessonId!]));
        }
      }
    });

    if (
      hasPassedFinalSpeaking &&
      !hasSyncedFinalSpeakingRef.current &&
      (!progressData?.isCompleted || Math.round(progressData.completionPercentage) < 100)
    ) {
      hasSyncedFinalSpeakingRef.current = true;
      void refetchCourseProgress();
    }
  }, [finalSpeakingSubmissions, finalSpeakingItems, progressData?.isCompleted, progressData?.completionPercentage, refetchCourseProgress]);

  const [isVideoEnded, setIsVideoEnded] =
    useState(false);

  const [isCertModalOpen, setIsCertModalOpen] =
    useState(false);

  const [activeCert, setActiveCert] =
    useState<Certificate | null>(null);

  // Accordion state for sidebar modules
  const [collapsedModules, setCollapsedModules] =
    useState<Record<number, boolean>>({});

  // Dynamic video durations in seconds (mapped by lessonId)
  const [detectedDurations, setDetectedDurations] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('mseek_lesson_duration_')) {
          const lId = Number(key.replace('mseek_lesson_duration_', ''));
          const val = parseFloat(localStorage.getItem(key) || '');
          if (!isNaN(lId) && !isNaN(val) && val > 0) {
            initial[lId] = val;
          }
        }
      }
    } catch (_) {}
    return initial;
  });

  const handleSaveLessonDuration = (lessonId: number, durationSec: number) => {
    if (!lessonId || isNaN(durationSec) || durationSec <= 0) return;
    const rounded = Math.round(durationSec);
    try {
      localStorage.setItem(`mseek_lesson_duration_${lessonId}`, rounded.toString());
    } catch (_) {}
    setDetectedDurations((prev) => {
      if (prev[lessonId] === rounded) return prev;
      return { ...prev, [lessonId]: rounded };
    });
  };

  // Pre-load durations for direct video files in the playlist in background
  useEffect(() => {
    orderedLessons.forEach((l) => {
      if (l.hasVideo) {
        if (detectedDurations[l.lessonId]) return;

        // Learner DTOs no longer expose source URLs; signed playback URLs are requested per active lesson.
        if (l.videoUrl && !getEmbedVideoUrl(l.videoUrl)) {
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.src = l.videoUrl;
          v.onloadedmetadata = () => {
            if (v.duration && !isNaN(v.duration) && v.duration > 0) {
              handleSaveLessonDuration(l.lessonId, v.duration);
            }
          };
        }
      }
    });
  }, [orderedLessons, detectedDurations]);

  // Format lesson duration: if no video => calculate by content or default '10 phút', if has video => actual video duration
  const getLessonDuration = (lesson?: Lesson | null): string => {
    if (!lesson) return '10 phút';
    const hasVideo = !!(
      lesson.hasVideo &&
      lesson.lessonType?.toUpperCase() !== 'ASSIGNMENT'
    );
    if (!hasVideo) {
      // Calculate according to content length
      const desc = (lesson.description || '').trim();
      const wordCount = desc.split(/\s+/).filter(Boolean).length;
      if (wordCount >= 20) {
        const readingMins = Math.max(1, Math.ceil(wordCount / 150));
        return `${readingMins} phút`;
      }
      if (lesson.durationMinutes && lesson.durationMinutes > 0 && lesson.durationMinutes !== 10) {
        return `${lesson.durationMinutes} phút`;
      }
      return '10 phút';
    }

    const durationSec = detectedDurations[lesson.lessonId];
    if (durationSec && durationSec > 0) {
      const totalSecs = Math.round(durationSec);
      const hrs = Math.floor(totalSecs / 3600);
      const mins = Math.floor((totalSecs % 3600) / 60);
      const secs = totalSecs % 60;

      if (hrs > 0) {
        return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      }
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // If video duration is not yet detected, check if lesson has custom durationMinutes from DB
    if (
      lesson.durationMinutes &&
      lesson.durationMinutes > 0 &&
      lesson.durationMinutes !== 10 &&
      lesson.durationMinutes !== 35
    ) {
      return `${lesson.durationMinutes} phút`;
    }

    // If no video duration yet, check content
    const desc = (lesson.description || '').trim();
    const wordCount = desc.split(/\s+/).filter(Boolean).length;
    if (wordCount >= 20) {
      const readingMins = Math.max(1, Math.ceil(wordCount / 150));
      return `${readingMins} phút`;
    }

    // Default when video is not loaded yet
    return '10 phút';
  };

  // ===========================================================================
  // Sync activeCert from query
  // ===========================================================================

  useEffect(() => {
    if (certificate) {
      setActiveCert(certificate);
    }
  }, [certificate]);

  // ===========================================================================
  // LocalStorage storage key for persistent fallback progress
  // ===========================================================================

  const storageKey = user?.id
    ? `mc_completed_lessons_${user.id}_${courseId}`
    : `mc_completed_lessons_guest_${courseId}`;

  // ===========================================================================
  // Sync completed lesson IDs from LocalStorage & backend progress
  // ===========================================================================

  // Only the authenticated learner's backend progress is authoritative.
  // Never import old browser completions into another account's database.
  useEffect(() => {
    setCompletedLessonIds([]);
    hasMarkedEndedRef.current = {};
    watchedSecondsRef.current = {};
    maxWatchedPositionRef.current = {};
    attentionCheckpointsTriggeredRef.current = {};
    attentionThresholdsRef.current = {};
    setAttentionPrompt(null);
    lastPlaybackRef.current = null;
    videoCompletionTriggeredRef.current = {};
    setVideoWatchProgress({});
  }, [user?.id, courseId]);

  useEffect(() => {
    if (!user?.id || !progressData) return;
    const progresses = progressData.lessonProgresses ?? [];
    const backendCompleted = progresses
      .filter((lp) => lp.isCompleted).map((lp) => lp.lessonId);
    setCompletedLessonIds(backendCompleted);
    progresses.forEach((lp) => {
      if (lp.lastPositionSeconds > (maxWatchedPositionRef.current[lp.lessonId] || 0)) {
        maxWatchedPositionRef.current[lp.lessonId] = lp.lastPositionSeconds;
      }
      if (lp.timeSpentSeconds > (watchedSecondsRef.current[lp.lessonId] || 0)) {
        watchedSecondsRef.current[lp.lessonId] = lp.timeSpentSeconds;
      }
    });
    try { localStorage.setItem(storageKey, JSON.stringify(backendCompleted)); } catch (_) {}
  }, [progressData, storageKey, user?.id]);

  const toggleModuleCollapse = (
    moduleId: number,
  ) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  // ===========================================================================
  // Direct back to lessons management page
  // ===========================================================================

  const handleBackToLessons = () => {
    if (isStaffView) {
      if (courseId) {
        navigate(`/instructor/courses/${courseId}/lessons`);
      } else {
        navigate('/instructor/courses');
      }
      return;
    }

    navigate('/my-courses');
  };

  // ===========================================================================
  // Reset video ended state when activeLesson changes
  // ===========================================================================

  useEffect(() => {
    setIsVideoEnded(false);
    setAttentionPrompt(null);
    lastPlaybackRef.current = null;
  }, [activeLesson?.lessonId]);

  const hasMarkedEndedRef =
    useRef<Record<number, boolean>>({});

  // ===========================================================================
  // Handle explicit lesson completion
  // ===========================================================================

  const handleMarkLessonComplete = (
    lessonId: number,
    isCompleted: boolean,
  ) => {
    if (
      isCompleted &&
      hasMarkedEndedRef.current[lessonId]
    ) {
      return;
    }

    if (isCompleted) {
      hasMarkedEndedRef.current[lessonId] = true;
    } else {
      delete hasMarkedEndedRef.current[lessonId];
    }

    setCompletedLessonIds((prev) => {
      const nextCompleted = isCompleted
        ? prev.includes(lessonId)
          ? prev
          : [...prev, lessonId]
        : prev.filter(
            (id) => id !== lessonId,
          );

      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify(nextCompleted),
        );
      } catch (_) {}

      return nextCompleted;
    });

    updateProgressMutation.mutate({
      lessonId,
      dto: {
        isCompleted,
      },
    });
  };

  const activeLessonRef =
    useRef<Lesson | null>(null);

  useEffect(() => {
    activeLessonRef.current = activeLesson;
  }, [activeLesson]);

  // All learner playback uses the backend-issued, enrollment-checked R2 URL.
  const effectiveVideoUrl = playbackUrl;
  const embedUrl = getEmbedVideoUrl(effectiveVideoUrl);

  // ===========================================================================
  // Quiz logic
  // ===========================================================================

  // A lesson may contain multiple required practice quizzes; expose every one
  // so the learner can complete all gates rather than becoming stuck after the first.
  const getQuizzesForLesson = (lessonId: number) => quizzes.filter(
    quiz => quiz.lessonId === lessonId && quiz.purpose === 'PRACTICE',
  );

  // Overall course quiz: lessonId === null
  const overallQuiz = quizzes.find(
    quiz => quiz.purpose === 'FINAL_ASSESSMENT' &&
      (quiz.status === 'ACTIVE' || quiz.status === 'ARCHIVED' || quiz.status === 'INACTIVE'),
  );

  // ===========================================================================
  // Quiz navigation
  //
  // Khi mở Quiz, lưu lại chính xác CourseLearningPage hiện tại.
  // TakeQuizPage sẽ forward returnTo này sang QuizResultPage.
  // QuizResultPage dùng returnTo để quay lại CourseLearning thay vì navigate(-1).
  // ===========================================================================

  const getQuizReturnTo = (lessonId?: number) => {
    if (!courseId) {
      return '/';
    }

    if (lessonId) {
      return `/courses/${courseId}/learn?lessonId=${lessonId}`;
    }

    if (activeLesson?.lessonId) {
      return `/courses/${courseId}/learn?lessonId=${activeLesson.lessonId}`;
    }

    return `/courses/${courseId}/learn`;
  };

  const handleTakeQuiz = (
    quizId: number,
    lessonId?: number,
  ) => {
    if (lessonId && orderedLessons.find(l => l.lessonId === lessonId)?.isLocked) return;
    navigate(
      `/quizzes/${quizId}/take`,
      {
        state: {
          returnTo:
            getQuizReturnTo(lessonId),
        },
      },
    );
  };

  const hasQuizRetakeGrant = (quizId: number) => learnerRemedialAssignments.some(task =>
    task.targetAssessmentType === 'QUIZ' && task.targetAssessmentId === quizId && task.hasActiveRetakeGrant);
  const getQuizRetakeGrant = (quizId: number) => {
    const grants = learnerRemedialAssignments.filter(task =>
      task.targetAssessmentType === 'QUIZ' && task.targetAssessmentId === quizId && task.hasActiveRetakeGrant);
    return grants.length === 0 ? undefined : {
      retakeAttemptsRemaining: grants.reduce((sum, task) => sum + task.retakeAttemptsRemaining, 0),
      retakeExpiresAt: grants.map(task => task.retakeExpiresAt).filter((value): value is string => Boolean(value)).sort()[0],
    };
  };

  const renderQuizButton = (lessonId: number) => {
    const lessonQuizzes = getQuizzesForLesson(lessonId);
    if (!lessonQuizzes.length) return null;
    const isLessonLocked = Boolean(orderedLessons.find(l => l.lessonId === lessonId)?.isLocked);
    return <div className="ml-7 mt-1 max-w-md space-y-2">{lessonQuizzes.map(quiz => (
      <div key={quiz.quizId} className="rounded-lg border border-slate-100 bg-white p-2">
        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">{quiz.title}{quiz.isRemedial && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">Bổ trợ</span>}</p>
        {quiz.status === 'ACTIVE' ? <LearnerQuizHistoryActions quizId={quiz.quizId} maxAttempts={quiz.isRemedial ? 0 : quiz.maxAttempts} passingScore={quiz.passingScore} returnTo={getQuizReturnTo(lessonId)} onTake={() => handleTakeQuiz(quiz.quizId, lessonId)} />
          : quiz.status === 'ARCHIVED' ? <p className="text-[11px] text-amber-700">{quiz.availableFrom ? `Đang lên lịch mở: ${new Date(quiz.availableFrom).toLocaleString('vi-VN')}` : 'Quiz đang được lưu trữ.'}</p>
          : <p className="text-[11px] text-slate-500">Quiz hiện đang ngừng hoạt động.</p>}
      </div>
    ))}</div>;
  };
  // Bài tập hằng ngày gắn với bài học được tính vào điều kiện mở bài học/chương tiếp theo.
  const renderDailyPracticeButtons = (lessonId: number) => {
    const dailyQuizzes = quizzes.filter(q =>
      q.lessonId === lessonId &&
      q.purpose === 'DAILY_PRACTICE' &&
      (q.status === 'ACTIVE' || q.status === 'ARCHIVED' || q.status === 'INACTIVE')
    );
    if (dailyQuizzes.length === 0) return null;
    const isLessonLocked = Boolean(orderedLessons.find(l => l.lessonId === lessonId)?.isLocked);
    return <div className="ml-7 mt-1 space-y-2">{dailyQuizzes.map(q => (
      <div key={q.quizId} className="rounded-lg border border-sky-100 bg-sky-50/70 p-2">
        <p className="text-[11px] font-bold text-sky-800">Luyện tập hằng ngày: {q.title}</p>
        {<LearnerQuizHistoryActions canTakeQuiz={q.status === 'ACTIVE' && !isLessonLocked} quizId={q.quizId} maxAttempts={q.maxAttempts} passingScore={q.passingScore} returnTo={getQuizReturnTo(lessonId)} onTake={() => handleTakeQuiz(q.quizId, lessonId)} />}
      </div>
    ))}</div>;
  };

  // Bài tập luyện nói gắn với bài học
  const renderLessonSpeakingScripts = (lessonId: number) => {
    const lessonScripts = courseSpeakingScripts.filter(
      (s) => s.scope === 'LESSON' && s.lessonId === lessonId
    );
    if (lessonScripts.length === 0) return null;
    const targetLesson = orderedLessons.find((l) => l.lessonId === lessonId);
    const isLessonLocked = Boolean(targetLesson?.isLocked);
    const isVideoCompleted = completedLessonIds.includes(lessonId);
    const isSpeakingLocked = isLessonLocked || !isVideoCompleted;

    const lockReason = isLessonLocked
      ? (targetLesson?.lockReason || 'Mở khóa bài học để làm bài luyện nói.')
      : !isVideoCompleted
      ? 'Hoàn thành bài học để mở khóa'
      : null;

    return (
      <div className="ml-7 mt-1.5 space-y-1.5">
        {lessonScripts.map((sc) => {
          const isSelected = activeSpeakingScript?.scriptId === sc.scriptId;
          return (
            <div
              key={sc.scriptId}
              onClick={() => {
                if (isSpeakingLocked) {
                  toast.warning(lockReason || 'Vui lòng hoàn thành video bài học trước khi làm bài luyện nói!');
                  return;
                }
                handleSelectSpeakingScript(sc);
              }}
              className={`rounded-lg border p-2 transition-all ${
                isSpeakingLocked
                  ? 'border-slate-200 bg-slate-50/70 text-slate-500 cursor-not-allowed opacity-85'
                  : isSelected
                  ? 'cursor-pointer border-purple-500 bg-purple-50 text-purple-900 shadow-xs'
                  : 'cursor-pointer border-purple-100 bg-purple-50/50 hover:bg-purple-100/70 text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <p className="text-[11px] font-bold truncate flex items-center gap-1.5">
                  {isSpeakingLocked ? (
                    <LockKeyhole className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                  )}
                  <span className="truncate">{sc.title}</span>{sc.isRemedial && <span className="rounded bg-amber-100 px-1 py-0.5 text-[8px] font-bold text-amber-800">Bổ trợ</span>}
                </p>
                <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                  isSpeakingLocked
                    ? 'bg-slate-200 text-slate-600'
                    : 'bg-purple-200/80 text-purple-800'
                }`}>
                  Bài nói
                </span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Thời lượng: {sc.durationMinutes || 5} phút • Đạt {sc.passingScore || 80}%
              </p>
              {isSpeakingLocked && lockReason && (
                <p className="text-[10px] text-amber-700 font-medium flex items-center gap-1 mt-1">
                  <LockKeyhole className="h-3 w-3 shrink-0" /> {lockReason}
                </p>
              )}
              <div className="mt-2 pt-1 border-t border-purple-100/60" onClick={(e) => e.stopPropagation()}>
                <LearnerSpeakingHistoryActions
                  scriptId={sc.scriptId}
                  lessonId={lessonId}
                  courseId={courseId ? Number(courseId) : undefined}
                  passingScore={sc.passingScore || 80}
                  returnTo={getQuizReturnTo(lessonId)}
                  onTake={() => {
                    if (isSpeakingLocked) {
                      toast.warning(lockReason || 'Vui lòng hoàn thành video bài học trước khi làm bài luyện nói!');
                      return;
                    }
                    handleSelectSpeakingScript(sc);
                  }}
                  canTakeSpeaking={!isSpeakingLocked}
                  onRefresh={syncCourseProgress}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  };


  // ===========================================================================
  // Load YouTube Iframe API script dynamically
  // ===========================================================================

  useEffect(() => {
    const win = window as any;

    if (!win.YT) {
      const tag =
        document.createElement('script');

      tag.src =
        'https://www.youtube.com/iframe_api';

      const firstScriptTag =
        document.getElementsByTagName(
          'script',
        )[0];

      firstScriptTag?.parentNode?.insertBefore(
        tag,
        firstScriptTag,
      );
    }
  }, []);

  // ===========================================================================
  // Track YouTube Player via window.YT.Player
  // ===========================================================================

  const ytPlayerRef =
    useRef<any>(null);

  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    if (
      !embedUrl ||
      !embedUrl.includes('youtube.com')
    ) {
      return;
    }

    let intervalId: any = null;

    const initYTPlayer = () => {
      const win = window as any;

      if (!win.YT || !win.YT.Player) {
        return;
      }

      try {
        if (ytPlayerRef.current) {
          try {
            ytPlayerRef.current.destroy();
          } catch (_) {}
        }

        ytPlayerRef.current =
          new win.YT.Player(
            'video-player-iframe',
            {
              events: {
                onReady: (event: any) => {
                  try {
                    const dur = event.target.getDuration();
                    if (dur && dur > 0 && activeLessonRef.current) {
                      handleSaveLessonDuration(activeLessonRef.current.lessonId, dur);
                    }
                  } catch (_) {}
                },
                onStateChange: (
                  event: any,
                ) => {
                  // 0 means ENDED
                  if (event.data === 0) {
                    const current = activeLessonRef.current;
                    const duration = event.target?.getDuration?.() || 0;
                    if (!current) return;
                    if (!videoCompletionTriggeredRef.current[current.lessonId]) {
                      videoCompletionTriggeredRef.current[current.lessonId] = true;
                      handleMarkLessonComplete(current.lessonId, true);
                    }
                    setIsVideoEnded(true);
                  }
                },
              },
            },
          );

        // Interval checking current time vs duration
        intervalId = setInterval(() => {
          if (
            ytPlayerRef.current &&
            typeof ytPlayerRef.current
              .getCurrentTime ===
              'function'
          ) {
            try {
              const currentTime =
                ytPlayerRef.current.getCurrentTime();

              const duration =
                ytPlayerRef.current.getDuration();

              if (
                typeof currentTime ===
                  'number' &&
                typeof duration ===
                  'number' &&
                duration > 0
              ) {
                if (activeLessonRef.current) {
                  handleSaveLessonDuration(
                    activeLessonRef.current.lessonId,
                    duration,
                  );
                }

                handleVideoTimeUpdate(
                  currentTime,
                );
                const watchedEnough = activeLessonRef.current ? recordActualPlayback(activeLessonRef.current.lessonId, currentTime, duration) : false;

                if (watchedEnough && currentTime >= duration * 0.95 && !videoCompletionTriggeredRef.current[activeLessonRef.current?.lessonId || 0]) {
                  videoCompletionTriggeredRef.current[activeLessonRef.current!.lessonId] = true;
                  if (
                    activeLessonRef.current
                  ) {
                    handleMarkLessonComplete(
                      activeLessonRef.current
                        .lessonId,
                      true,
                    );
                  }
                }
              }
            } catch (_) {}
          }
        }, 1000);
      } catch (error) { ytPlayerRef.current = null; console.error('[CourseLearning] Cannot attach YouTube player', error); }
    };

    const win = window as any;

    // Wait for BOTH the YouTube API and the actual iframe to be mounted.
    // The old code tried YT.Player before React had rendered the iframe,
    // silently swallowed the error, and never retried.
    let apiWaitTimer: ReturnType<typeof setInterval> | null = null;
    let initialized = false;
    let attempts = 0;
    const tryInit = () => {
      if (initialized) return;
      const iframe = document.getElementById('video-player-iframe') as HTMLIFrameElement | null;
      if (!iframe || !iframe.src.includes('youtube.com/embed/')) return;
      if (!win.YT?.Player) return;
      try {
        initYTPlayer();
        initialized = !!ytPlayerRef.current;
        if (initialized && apiWaitTimer) { clearInterval(apiWaitTimer); apiWaitTimer = null; }
      } catch (error) { console.error('[CourseLearning] YouTube player initialization failed', error); }
    };
    tryInit();
    if (!initialized) apiWaitTimer = setInterval(() => {
      tryInit();
      if (++attempts >= 100 && apiWaitTimer) {
        clearInterval(apiWaitTimer);
        apiWaitTimer = null;
        console.warn('[CourseLearning] YouTube iframe/API unavailable after 30 seconds');
      }
    }, 300);

    return () => {
      if (apiWaitTimer) clearInterval(apiWaitTimer);
      if (intervalId) {
        clearInterval(intervalId);
      }

      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch (_) {}

        ytPlayerRef.current = null;
      }
    };
  }, [
    activeLesson?.lessonId,
    embedUrl,
    replayKey,
  ]);

  // ===========================================================================
  // Detect video completion via window postMessage
  // ===========================================================================

  useEffect(() => {
    const handleMessage = (
      event: MessageEvent,
    ) => {
      try {
        const iframe = document.getElementById('video-player-iframe') as HTMLIFrameElement | null;
        if (!iframe?.contentWindow || event.source !== iframe.contentWindow) return;
        let data = event.data;

        if (typeof data === 'string') {
          if (data.startsWith('{')) {
            data = JSON.parse(data);
          } else {
            return;
          }
        }

        if (
          !data ||
          typeof data !== 'object'
        ) {
          return;
        }

        // Vimeo player.js postMessage: { event: 'timeupdate', data: { seconds, duration, percent } }.
        // Google Drive preview does not expose playback events to third-party pages.
        if (iframe.src.includes('player.vimeo.com')) {
          if (!/^https:\/\/(?:player\.)?vimeo\.com$/.test(event.origin)) return;
          const payload = data.data || {};
          const seconds = Number(payload.seconds ?? payload.currentTime);
          const length = Number(payload.duration);
          if (Number.isFinite(length) && length > 0 && activeLessonRef.current) handleSaveLessonDuration(activeLessonRef.current.lessonId, length);
          if (Number.isFinite(seconds) && Number.isFinite(length) && length > 0 && activeLessonRef.current) {
            handleVideoTimeUpdate(seconds);
            const current = activeLessonRef.current;
            if (recordActualPlayback(current.lessonId, seconds, length) && !videoCompletionTriggeredRef.current[current.lessonId]) {
              videoCompletionTriggeredRef.current[current.lessonId] = true;
              handleMarkLessonComplete(current.lessonId, true);
            }
          }
          if (data.event === 'ended' && activeLessonRef.current) {
            const current = activeLessonRef.current;
            if (!videoCompletionTriggeredRef.current[current.lessonId]) {
              videoCompletionTriggeredRef.current[current.lessonId] = true;
              handleMarkLessonComplete(current.lessonId, true);
            }
            setVideoWatchProgress(prev => ({ ...prev, [current.lessonId]: 100 }));
            setIsVideoEnded(true);
          }
          return;
        }
        if (!/^https:\/\/(?:www\.|www-nocookie\.)?youtube\.com$/.test(event.origin)) return;
        const info =
          data.info || data;

        const playerState =
          info?.playerState ??
          data?.playerState;

        const currentTime =
          info?.currentTime ??
          data?.currentTime;

        const duration =
          info?.duration ??
          data?.duration;

        // Automatically save detected duration whenever received from video player
        if (typeof duration === 'number' && duration > 0 && !isNaN(duration)) {
          if (activeLessonRef.current) {
            handleSaveLessonDuration(
              activeLessonRef.current.lessonId,
              duration,
            );
          }
        }

        // Track playback progress
        if (typeof currentTime === 'number' && currentTime > 0 && !isNaN(currentTime)) {
          handleVideoTimeUpdate(currentTime);
        }

        const isEndedByState =
          data.event === 'finish' ||
          data.ended === true ||
          (data.event ===
            'onStateChange' &&
            (info === 0 ||
              data.info === 0)) ||
          playerState === 0;

        const watchedEnough = activeLessonRef.current && typeof currentTime === 'number' && typeof duration === 'number'
          ? recordActualPlayback(activeLessonRef.current.lessonId, currentTime, duration) : false;
        if (isEndedByState && activeLessonRef.current) {
          const currentTargetLesson = activeLessonRef.current;
          if (!videoCompletionTriggeredRef.current[currentTargetLesson.lessonId]) {
            videoCompletionTriggeredRef.current[currentTargetLesson.lessonId] = true;
            handleMarkLessonComplete(currentTargetLesson.lessonId, true);
          }
          setIsVideoEnded(true);
        } else if (
          watchedEnough && typeof currentTime === 'number' && typeof duration === 'number' && currentTime >= duration * 0.95 && activeLessonRef.current && !videoCompletionTriggeredRef.current[activeLessonRef.current.lessonId]
        ) {
          videoCompletionTriggeredRef.current[activeLessonRef.current.lessonId] = true;
          const currentTargetLesson =
            activeLessonRef.current;

          if (currentTargetLesson) {
            handleMarkLessonComplete(
              currentTargetLesson.lessonId,
              true,
            );
          }
        }
      } catch (_) {}
    };

    window.addEventListener(
      'message',
      handleMessage,
    );

    // Periodically ping YouTube iframe to request duration metadata
    const pingTimer = setInterval(() => {
      const iframe = document.getElementById('video-player-iframe') as HTMLIFrameElement;
      if (iframe && iframe.contentWindow) {
        try {
          if (iframe.src.includes('player.vimeo.com')) {
            for (const eventName of ['timeupdate', 'ended', 'loaded']) iframe.contentWindow.postMessage({ method: 'addEventListener', value: eventName }, 'https://player.vimeo.com');
            return;
          }
          if (!iframe.src.includes('youtube.com')) return;
          iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*');
          iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), 'https://www.youtube.com');
          iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'getDuration', args: [] }), '*');
        } catch (_) {}
      }
    }, 1000);

    return () => {
      clearInterval(pingTimer);
      window.removeEventListener(
        'message',
        handleMessage,
      );
    };
  }, []);

  // ===========================================================================
  // Sync active lesson from URL or select first UNCOMPLETED lesson by default
  // ===========================================================================

  useEffect(() => {
    if (orderedLessons.length > 0) {
      if (initialScriptId && !initialLessonId) {
        return;
      }
      if (initialLessonId) {
        const found =
          orderedLessons.find(
            (l) =>
              l.lessonId ===
              initialLessonId,
          );

        if (found && (isStaffView || !found.isLocked)) {
          setActiveLesson(found);
          return;
        }
      }

      if (
        !activeLesson ||
        !orderedLessons.some(
          (l) =>
            l.lessonId ===
            activeLesson.lessonId,
        )
      ) {
        const firstUncompleted =
          orderedLessons.find(
            (l) =>
              (isStaffView || !l.isLocked) && !completedLessonIds.includes(
                l.lessonId,
              ),
          );

        const targetLesson =
          firstUncompleted ||
          orderedLessons.find(l => isStaffView || !l.isLocked) || null;

        setActiveLesson(
          targetLesson,
        );
      }
    }
  }, [
    orderedLessons,
    initialLessonId,
    completedLessonIds,
    isStaffView,
  ]);

  const handleSelectLesson = (
    lesson: Lesson,
  ) => {
    if (!isStaffView && lesson.isLocked) return;
    setIsVideoEnded(false);
    setReplayKey(0);
    setViewMode(lesson.lessonType?.toUpperCase() === 'ASSIGNMENT' ? 'speaking' : 'video');
    setActiveSpeakingScript(null);
    setActiveLesson(lesson);

    setSearchParams(
      {
        lessonId:
          lesson.lessonId.toString(),
      },
      {
        replace: true,
      },
    );
  };

  const handleSelectSpeakingScript = (script: SpeakingScriptDto) => {
    if (script.lessonId) {
      const matchLesson = orderedLessons.find((l) => l.lessonId === script.lessonId);
      if (!isStaffView && matchLesson?.isLocked) {
        toast.warning(matchLesson.lockReason || 'Bài học này đang bị khóa!');
        return;
      }
      const isAssignment = matchLesson?.lessonType?.toUpperCase() === 'ASSIGNMENT';
      if (!isStaffView && !isAssignment && !completedLessonIds.includes(script.lessonId)) {
        toast.warning('Vui lòng hoàn thành video bài học trước khi làm bài luyện nói!');
        return;
      }
    }
    setIsVideoEnded(false);
    setReplayKey(0);
    setViewMode('speaking');
    setActiveSpeakingScript(script);
    if (script.lessonId) {
      const matchLesson = orderedLessons.find((l) => l.lessonId === script.lessonId);
      if (matchLesson) {
        setActiveLesson(matchLesson);
        setSearchParams(
          {
            lessonId: matchLesson.lessonId.toString(),
            mode: 'speaking',
          },
          {
            replace: true,
          },
        );
      }
    } else {
      setActiveLesson(null);
      setSearchParams(
        {
          scriptId: script.scriptId.toString(),
          mode: 'speaking',
        },
        {
          replace: true,
        },
      );
    }
  };
  const autoAdvanceAfterQuiz = Boolean(
    (location.state as { autoAdvanceAfterQuiz?: boolean } | null)?.autoAdvanceAfterQuiz,
  );

  useEffect(() => {
    if (!autoAdvanceAfterQuiz || !activeLesson) return;
    if (!completedLessonIds.includes(activeLesson.lessonId)) return;

    const currentPosition = orderedLessons.findIndex(
      lesson => lesson.lessonId === activeLesson.lessonId,
    );
    if (currentPosition < 0) return;

    const nextUnlockedLesson = orderedLessons
      .slice(currentPosition + 1)
      .find(lesson =>
        !lesson.isLocked &&
        !completedLessonIds.includes(lesson.lessonId),
      );

    // Nếu còn bài tập hoặc bài đánh giá chưa đạt, Backend vẫn khóa bài kế tiếp.
    // Giữ nguyên trang hiện tại; sau khi đạt bài còn thiếu, kết quả sẽ quay lại đây.
    if (!nextUnlockedLesson) return;

    setIsVideoEnded(false);
    setReplayKey(0);
    setActiveLesson(nextUnlockedLesson);
    navigate(
      `/courses/${courseId}/learn?lessonId=${nextUnlockedLesson.lessonId}`,
      { replace: true, state: null },
    );
  }, [
    autoAdvanceAfterQuiz,
    activeLesson?.lessonId,
    completedLessonIds,
    orderedLessons,
    courseId,
    navigate,
  ]);

  // ===========================================================================
  // Handle video playback time updates
  // ===========================================================================

  const watchedSecondsRef = useRef<Record<number, number>>({});
  const maxWatchedPositionRef = useRef<Record<number, number>>({});
  const attentionThresholdsRef = useRef<Record<number, [number, number]>>({});
  const attentionCheckpointsTriggeredRef = useRef<Record<number, Set<number>>>({});
  const [videoWatchProgress, setVideoWatchProgress] = useState<Record<number, number>>({});
  const [seekWarning, setSeekWarning] = useState<string | null>(null);
  const [videoAntiCheatEnabled, setVideoAntiCheatEnabled] = useState<boolean>(true);
  const [playbackSupersededMessage, setPlaybackSupersededMessage] = useState<string | null>(null);
  const [attentionPrompt, setAttentionPrompt] = useState<{
    lessonId: number;
    checkpointIndex: number;
    secondsLeft: number;
  } | null>(null);
  const seekWarningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoCompletionTriggeredRef = useRef<Record<number, boolean>>({});
  const lastPlaybackRef = useRef<{ lessonId: number; position: number; at: number } | null>(null);

  const showSeekWarning = (msg: string) => {
    setSeekWarning(msg);
    if (seekWarningTimerRef.current) clearTimeout(seekWarningTimerRef.current);
    seekWarningTimerRef.current = setTimeout(() => setSeekWarning(null), 3000);
  };

  const pauseActiveVideo = () => {
    if (videoElementRef.current && !videoElementRef.current.paused) {
      videoElementRef.current.pause();
    }
    try {
      ytPlayerRef.current?.pauseVideo?.();
    } catch (_) {}
  };

  const getAttentionThresholds = (lessonId: number): [number, number] => {
    if (!attentionThresholdsRef.current[lessonId]) {
      // Two randomized checkpoints around ~40% and ~75% of the video
      const first = 0.37 + Math.random() * 0.06;
      const second = 0.72 + Math.random() * 0.06;
      attentionThresholdsRef.current[lessonId] = [first, second];
    }
    return attentionThresholdsRef.current[lessonId];
  };

  // Sync global video anti-cheat setting from admin system settings
  useEffect(() => {
    let active = true;
    const loadSettings = () => {
      void adminApi.getPublicSettings().then((s) => {
        if (active && typeof s.videoAntiCheatEnabled === 'boolean') {
          setVideoAntiCheatEnabled(s.videoAntiCheatEnabled);
        }
      });
    };
    loadSettings();
    window.addEventListener('mseek_settings_changed', loadSettings);
    return () => {
      active = false;
      window.removeEventListener('mseek_settings_changed', loadSettings);
    };
  }, []);

  // Pause video when learner switches tabs or minimizes browser on incomplete lessons
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!videoAntiCheatEnabled || !document.hidden) return;
      const lessonId = activeLessonRef.current?.lessonId;
      if (!lessonId || isStaffView || completedLessonIds.includes(lessonId)) return;

      const isHtml5Playing = !!(videoElementRef.current && !videoElementRef.current.paused);
      let isYtPlaying = false;
      try {
        isYtPlaying = ytPlayerRef.current?.getPlayerState?.() === 1;
      } catch (_) {}

      if (isHtml5Playing || isYtPlaying) {
        pauseActiveVideo();
        lastPlaybackRef.current = null;
        showSeekWarning('Video đã tạm dừng do bạn chuyển sang tab khác.');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [videoAntiCheatEnabled, isStaffView, completedLessonIds]);

  // Enforce single active playback session across tabs/devices via SignalR
  useEffect(() => {
    const hub = getLearningHub();
    const handlePlaybackSuperseded = (payload: PlaybackSupersededEvent) => {
      if (!videoAntiCheatEnabled || isStaffView) return;
      pauseActiveVideo();
      lastPlaybackRef.current = null;
      setPlaybackSupersededMessage(
        payload?.message || 'Video đang được phát ở một tab hoặc thiết bị khác.',
      );
    };

    hub.on('PlaybackSuperseded', handlePlaybackSuperseded);
    return () => {
      hub.off('PlaybackSuperseded', handlePlaybackSuperseded);
    };
  }, [videoAntiCheatEnabled, isStaffView]);

  const handleResumeOnThisTab = () => {
    setPlaybackSupersededMessage(null);
    if (courseId && activeLessonRef.current?.lessonId) {
      void registerActivePlayback(courseId, activeLessonRef.current.lessonId);
    }
    if (videoElementRef.current) {
      void videoElementRef.current.play().catch(() => {});
    } else {
      try {
        ytPlayerRef.current?.playVideo?.();
      } catch (_) {}
    }
  };

  // Countdown timer for active attention checkpoint
  useEffect(() => {
    if (!attentionPrompt || attentionPrompt.secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setAttentionPrompt((prev) =>
        prev ? { ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) } : null,
      );
    }, 1000);
    return () => clearInterval(timer);
  }, [attentionPrompt?.lessonId, attentionPrompt?.checkpointIndex, attentionPrompt !== null]);

  const handleConfirmAttention = () => {
    const lessonId = attentionPrompt?.lessonId;
    setAttentionPrompt(null);
    if (lessonId && videoElementRef.current) {
      lastPlaybackRef.current = {
        lessonId,
        position: videoElementRef.current.currentTime,
        at: performance.now(),
      };
      void videoElementRef.current.play().catch(() => {});
    } else {
      try {
        ytPlayerRef.current?.playVideo?.();
      } catch (_) {}
    }
  };

  const hasWatchedEnough = (lessonId: number, duration: number) => {
    if (!Number.isFinite(duration) || duration <= 0) return false;
    if (!videoAntiCheatEnabled || isStaffView || completedLessonIds.includes(lessonId)) return true;
    return (watchedSecondsRef.current[lessonId] || 0) >= duration * 0.9;
  };

  const recordActualPlayback = (lessonId: number, position: number, duration: number) => {
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) return false;

    if (!videoAntiCheatEnabled) {
      const percent = Math.max(0, Math.min(100, Math.floor((position / duration) * 100)));
      setVideoWatchProgress((prevState) =>
        prevState[lessonId] === percent ? prevState : { ...prevState, [lessonId]: percent },
      );
      return position >= duration * 0.95;
    }

    const now = performance.now();
    const prev = lastPlaybackRef.current;

    if (prev && prev.lessonId === lessonId) {
      const deltaPos = position - prev.position;
      const deltaRealSec = Math.max(0.05, (now - prev.at) / 1000);

      // Only accumulate real watch time for natural playback (ignore seek jumps and extreme speedhacks).
      if (deltaPos > 0 && deltaPos <= 2.5 && deltaPos / deltaRealSec <= 2.2) {
        watchedSecondsRef.current[lessonId] =
          (watchedSecondsRef.current[lessonId] || 0) + deltaPos;

        const currentMax = maxWatchedPositionRef.current[lessonId] || 0;
        if (position > currentMax) {
          maxWatchedPositionRef.current[lessonId] = position;
        }
      }
    }

    lastPlaybackRef.current = { lessonId, position, at: now };

    // Trigger in-video attention check at ~40% and ~75% for incomplete videos >= 60s
    if (!isStaffView && !completedLessonIds.includes(lessonId) && duration >= 60 && !attentionPrompt) {
      const ratio = position / duration;
      const thresholds = getAttentionThresholds(lessonId);
      const triggered = attentionCheckpointsTriggeredRef.current[lessonId] || new Set<number>();
      for (let i = 0; i < thresholds.length; i++) {
        if (!triggered.has(i) && ratio >= thresholds[i] && ratio < thresholds[i] + 0.12) {
          triggered.add(i);
          attentionCheckpointsTriggeredRef.current[lessonId] = triggered;
          pauseActiveVideo();
          lastPlaybackRef.current = null;
          setAttentionPrompt({ lessonId, checkpointIndex: i, secondsLeft: 15 });
          break;
        }
      }
    }

    const watchedSeconds = watchedSecondsRef.current[lessonId] || 0;
    const effectiveProgress = Math.min(position, watchedSeconds);
    const percent = Math.max(0, Math.min(100, Math.floor((effectiveProgress / duration) * 100)));
    setVideoWatchProgress((prevState) =>
      prevState[lessonId] === percent ? prevState : { ...prevState, [lessonId]: percent },
    );

    // Require both 95% playback position and >= 90% actual watched duration.
    return position >= duration * 0.95 && hasWatchedEnough(lessonId, duration);
  };

  const handleVideoSeeking = (video: HTMLVideoElement) => {
    const lessonId = activeLessonRef.current?.lessonId;
    if (!lessonId) return;
    if (!videoAntiCheatEnabled || isStaffView || completedLessonIds.includes(lessonId)) return;

    const maxAllowed = maxWatchedPositionRef.current[lessonId] || 0;
    if (video.currentTime > maxAllowed + 1.5) {
      video.currentTime = maxAllowed;
      lastPlaybackRef.current = {
        lessonId,
        position: maxAllowed,
        at: performance.now(),
      };
      showSeekWarning('Bạn chỉ có thể tua lại phần đã xem. Vui lòng xem hết đoạn hiện tại trước.');
    }
  };
  const lastUpdatedSecRef =
    useRef<number>(0);

  const handleVideoTimeUpdate = (
    currentTime: number,
  ) => {
    const currentSec =
      Math.floor(currentTime);

    if (
      activeLessonRef.current &&
      currentSec > 0 &&
      currentSec !==
        lastUpdatedSecRef.current &&
      currentSec % 5 === 0
    ) {
      lastUpdatedSecRef.current =
        currentSec;

      const activeId = activeLessonRef.current.lessonId;
      updateProgressMutation.mutate({
        lessonId: activeId,
        dto: {
          lastPositionSeconds:
            currentSec,
          timeSpentSeconds:
            Math.floor(watchedSecondsRef.current[activeId] || 0),
        },
      });
    }
  };

  // ===========================================================================
  // Toggle lesson completed checkmark
  // ===========================================================================

  const toggleComplete = (
    lessonId: number,
  ) => {
    const isCurrentlyDone =
      completedLessonIds.includes(
        lessonId,
      );

    handleMarkLessonComplete(
      lessonId,
      !isCurrentlyDone,
    );
  };

  // ===========================================================================
  // Sequential Navigation handlers
  // ===========================================================================

  const currentIndex =
    orderedLessons.findIndex(
      (l) =>
        l.lessonId ===
        activeLesson?.lessonId,
    );

  const prevLesson =
    currentIndex > 0
      ? orderedLessons[
          currentIndex - 1
        ]
      : null;

  const nextLesson =
    currentIndex >= 0 &&
    currentIndex <
      orderedLessons.length - 1
      ? orderedLessons[
          currentIndex + 1
        ]
      : null;

  const currentLessonScript = useMemo(() => {
    if (!activeLesson) return null;
    return courseSpeakingScripts.find(
      (s) => s.scope === 'LESSON' && s.lessonId === activeLesson.lessonId
    ) ?? null;
  }, [courseSpeakingScripts, activeLesson]);

  // Automatically advance after a video finishes; do not skip assignments or quizzes.
  const [autoNextSeconds, setAutoNextSeconds] = useState(5);
  const [autoNextCancelled, setAutoNextCancelled] = useState(false);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setPlaybackUrl(null);
    pendingVideoPositionRef.current = null;
    shouldResumeVideoRef.current = false;

    // Request playback for every lesson marked as having video. The backend rejects legacy sources for learners.
    if (!activeLesson?.hasVideo) return;

    let cancelled = false;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const issueUrl = async () => {
      const video = videoElementRef.current;
      if (video?.dataset.lessonId === String(activeLesson.lessonId) && Number.isFinite(video.currentTime) && video.currentTime > 0) {
        pendingVideoPositionRef.current = video.currentTime;
        shouldResumeVideoRef.current = !video.paused;
      }

      const playback = await lessonApi.getPlaybackUrl(activeLesson.lessonId);
      if (cancelled) return;

      // Direct R2 URLs are truthy too, so identify external providers by host
      // instead of using getEmbedVideoUrl as a boolean test.
      if (isThirdPartyVideoUrl(playback.url))
        throw new Error('Third-party video sources are disabled for course playback.');

      setPlaybackUrl(playback.url);
      const expiresIn = Date.parse(playback.expiresAt) - Date.now();
      refreshTimer = setTimeout(() => {
        void issueUrl().catch(() => {});
      }, Math.max(30_000, expiresIn - 60_000));
    };

    void issueUrl().catch(() => setPlaybackUrl(null));
    return () => {
      cancelled = true;
      if (refreshTimer) clearTimeout(refreshTimer);
    };
  }, [activeLesson?.lessonId, activeLesson?.hasVideo]);
  useEffect(() => {
    if (isVideoEnded) { setAutoNextSeconds(5); setAutoNextCancelled(false); }
  }, [isVideoEnded]);
  const handleReplayVideo = () => {
    setAutoNextCancelled(true);
    setIsVideoEnded(false);
    const iframe = document.getElementById('video-player-iframe') as HTMLIFrameElement | null;
    const url = effectiveVideoUrl || '';
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      try { ytPlayerRef.current?.seekTo?.(0, true); ytPlayerRef.current?.playVideo?.(); } catch (_) { setReplayKey(k => k + 1); }
    } else if (url.includes('vimeo.com') && iframe?.contentWindow) {
      iframe.contentWindow.postMessage({ method: 'setCurrentTime', value: 0 }, 'https://player.vimeo.com');
      iframe.contentWindow.postMessage({ method: 'play' }, 'https://player.vimeo.com');
    } else if (videoElementRef.current) {
      videoElementRef.current.currentTime = 0;
      void videoElementRef.current.play().catch(() => {});
    } else { setReplayKey(k => k + 1); }
  };
  useEffect(() => {
    setAutoNextSeconds(5);
    setAutoNextCancelled(false);
  }, [activeLesson?.lessonId]);

  // Chỉ trạng thái khóa của bài tiếp theo mới quyết định có được tự chuyển hay không.
  // Không chặn chỉ vì bài hiện tại có quiz ACTIVE: DAILY_PRACTICE có thể là bài bổ trợ,
  // còn quiz/bài tập bắt buộc phải được backend phản ánh bằng nextLesson.isLocked.
  useEffect(() => {
    // Lấy bài kế tiếp trực tiếp từ danh sách mới nhất để tránh dùng dữ liệu cũ.
    const latestNextLesson =
      currentIndex >= 0
        ? orderedLessons[currentIndex + 1] ?? null
        : null;

    const hasSpeakingScript = courseSpeakingScripts.some(
      (s) => s.scope === 'LESSON' && s.lessonId === activeLesson?.lessonId
    );

    // Chỉ tự chuyển khi video đã kết thúc, bài kế tiếp đã được mở khóa và bài hiện tại không có bài tập nói bắt buộc.
    if (
      !isVideoEnded ||
      !latestNextLesson ||
      latestNextLesson.isLocked ||
      autoNextCancelled ||
      hasSpeakingScript ||
      activeLesson?.lessonType?.toUpperCase() === 'ASSIGNMENT'
    ) {
      return;
    }

    if (autoNextSeconds <= 0) {
      handleSelectLesson(latestNextLesson);
      return;
    }

    const timer = window.setTimeout(
      () => setAutoNextSeconds(seconds => Math.max(0, seconds - 1)),
      1000,
    );

    return () => window.clearTimeout(timer);
  }, [
    isVideoEnded,
    currentIndex,
    orderedLessons,
    autoNextCancelled,
    autoNextSeconds,
    activeLesson?.lessonId,
    activeLesson?.videoUrl,
    activeLesson?.lessonType,
    effectiveVideoUrl,
  ]);

  // ===========================================================================
  // Total duration
  // ===========================================================================

  const totalDuration = orderedLessons.reduce((sum, l) => {
    const hasVideo = !!(
      l.hasVideo &&
      l.lessonType?.toUpperCase() !== 'ASSIGNMENT'
    );
    if (hasVideo) {
      const sec = detectedDurations[l.lessonId];
      if (sec && sec > 0) {
        return sum + Math.max(1, Math.round(sec / 60));
      }
      if (l.durationMinutes && l.durationMinutes > 0 && l.durationMinutes !== 10 && l.durationMinutes !== 35) {
        return sum + l.durationMinutes;
      }
    }
    const desc = (l.description || '').trim();
    const wordCount = desc.split(/\s+/).filter(Boolean).length;
    if (wordCount >= 20) {
      return sum + Math.max(1, Math.ceil(wordCount / 150));
    }
    return sum + (l.durationMinutes || 10);
  }, 0);

  // ===========================================================================
  // Completion & Certificate
  // ===========================================================================

  const {
    totalLessonCount,
    completionPercentage,
    isCourseFullyCompleted,
  } = useCourseCompletionProgress({
    orderedLessons,
    completedLessonIds,
    progressData,
    certificate,
  });

  // ===========================================================================
  // Loading state
  // ===========================================================================

  if (
    isCourseLoading ||
    isLessonsLoading ||
    isQuizzesLoading
  ) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#f4f7fa] text-slate-900">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />

          <p className="text-xs font-medium text-slate-500">
            Đang tải không gian học tập...
          </p>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // Render
  // ===========================================================================

  return (
    <div className="mseek-light-studio flex h-screen w-full flex-col bg-[#eaf3ff] text-slate-900 overflow-hidden font-sans">
      <style>{`
        .mseek-light-studio{background:linear-gradient(145deg,#dbeaff 0%,#f0f7ff 50%,#dceaff 100%);color:#101d50}
        .mseek-topbar{backdrop-filter:blur(16px);background:linear-gradient(90deg,#f9fcff,#e9f2ff 55%,#edf3ff);border-color:#c9ddff}
        .mseek-stage-main{background:transparent}
        .mseek-curriculum{box-shadow:0 8px 32px rgba(18,69,154,.08)}
        .mseek-light-studio button{transition:transform .2s ease,box-shadow .2s ease,background-color .2s ease,border-color .2s ease}
        .mseek-light-studio button:not(:disabled):active{transform:scale(.97)}
        .mseek-light-studio button:focus-visible{outline:3px solid #93baff;outline-offset:3px}
        .mseek-light-studio .shadow-2xl{box-shadow:0 16px 38px rgba(26,75,156,.12)}
        .mseek-light-studio .shadow-xl{box-shadow:0 10px 30px rgba(26,75,156,.10)}
        .mseek-light-studio .shadow-lg{box-shadow:0 6px 24px rgba(26,75,156,.09)}
        .mseek-light-studio audio{accent-color:#1557f5}
        .mseek-light-studio .bg-violet-600{background-color:#1654f5}
        .mseek-light-studio .hover\:bg-violet-700:hover{background-color:#0c3fce}
        .mseek-light-studio .text-violet-700{color:#1648c7}
        .mseek-light-studio .text-violet-600{color:#1554e8}
        .mseek-light-studio .border-violet-100{border-color:#d5e4ff}
        .mseek-light-studio .border-violet-200{border-color:#bed5ff}
        .mseek-light-studio .bg-violet-50{background-color:#eef5ff}
        .mseek-light-studio .bg-violet-100{background-color:#dceaff}
        @media(max-width:767px){.mseek-curriculum{width:min(80vw,320px)}}
        @media(prefers-reduced-motion:reduce){.mseek-light-studio *{transition-duration:.01ms!important;animation-duration:.01ms!important}}
      `}</style>
      {/* ── Top Bar ─────────────────────────────────────────────────────── */}

      <CourseLearningHeader
        courseTitle={course?.title}
        modulesCount={sortedModules.length}
        totalLessonCount={totalLessonCount}
        totalDuration={totalDuration}
        currentLessonNumber={currentIndex >= 0 ? currentIndex + 1 : 1}
        completionPercentage={completionPercentage}
        isStaffView={isStaffView}
        onBack={handleBackToLessons}
        onNavigateSummary={() => navigate(`/courses/${courseId}/summary`)}
        showSummaryButton={Boolean(
          isCourseFullyCompleted ||
            certificate ||
            progressData?.certificateCode ||
            completionPercentage >= 100
        )}
        showReviewButton={Boolean(
          (isCourseFullyCompleted || certificate || progressData?.certificateCode) &&
            user?.role === 'student' &&
            myCourseReviewQuery.data?.canReview
        )}
        hasReviewed={Boolean(myCourseReviewQuery.data?.hasReviewed)}
        onOpenReview={() => setIsReviewModalOpen(true)}
        isAiChatOpen={isAiChatOpen}
        onToggleAiChat={() => setIsAiChatOpen((prev) => !prev)}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        learnerRemedialAssignments={learnerRemedialAssignments}
        remedialAssignmentsError={remedialAssignmentsError}
        isRemedialPanelOpen={isRemedialPanelOpen}
        onToggleRemedialPanel={() => setIsRemedialPanelOpen((value) => !value)}
        onRetryRemedialAssignments={() => setRemedialAssignmentsReloadKey((value) => value + 1)}
        onSelectRemedialTask={(task) => {
          setIsRemedialPanelOpen(false);
          if (task.hasActiveRetakeGrant && task.targetAssessmentType === 'QUIZ' && task.targetAssessmentId) {
            handleTakeQuiz(task.targetAssessmentId);
          } else if (task.contentType === 'LESSON') {
            const target = orderedLessons.find((x) => x.lessonId === task.contentId);
            if (target) handleSelectLesson(target);
          } else if (task.contentType === 'QUIZ') {
            handleTakeQuiz(task.contentId);
          } else {
            const target = courseSpeakingScripts.find((x) => x.scriptId === task.contentId);
            if (target) handleSelectSpeakingScript(target);
          }
        }}
      />

      {/* ── Main Container ──────────────────────────────────────────────── */}

      <div className="flex flex-1 overflow-hidden relative flex-row-reverse">
        {/* Left / Center Main Content */}

        <main className="mseek-stage-main min-w-0 flex-1 overflow-y-auto bg-transparent p-3 md:p-4 scrollbar-thin scrollbar-thumb-violet-300">
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Main Workspace Container (Video or Speaking Assignment) */}

            <div
              onContextMenu={(event) => event.preventDefault()}
              className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/80 shadow-2xl group ${
                viewMode === 'speaking' ||
                activeLesson?.lessonType?.toUpperCase() === 'ASSIGNMENT' ||
                (!effectiveVideoUrl && activeLesson !== null && !activeLesson.hasVideo)
                  ? 'min-h-[550px] bg-[#f4f7fa]'
                  : 'aspect-video bg-black'
              }`}
            >
              {viewMode === 'speaking' || activeLesson?.lessonType?.toUpperCase() === 'ASSIGNMENT' ? (
                <SpeakingAssignmentWorkspace
                  key={`${activeLesson?.lessonId ?? 'none'}-${activeSpeakingScript?.scriptId ?? 'none'}`}
                  lesson={activeLesson}
                  scriptOverride={activeSpeakingScript}
                  courseId={courseId}
                  onMarkComplete={(lessonId) =>
                    handleMarkLessonComplete(lessonId, true)
                  }
                />
              ) : (
                <>
                  {/* Custom Completion Overlay */}

                  {isVideoEnded && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#f4f7fa]/95 backdrop-blur-md p-6 text-center animate-fadeIn">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 mb-4 shadow-lg shadow-emerald-500/20">
                        <CheckCircle2 className="h-8 w-8" />
                      </div>

                      <h3 className="text-xl font-bold text-slate-900">
                        Bạn đã hoàn thành bài học này!
                      </h3>

                      <p className="mt-1.5 text-xs text-slate-600 max-w-md line-clamp-2">
                        {activeLesson?.title}
                      </p>

                      {currentLessonScript ? (
                        <div className="mt-3 text-xs font-semibold text-purple-700 bg-purple-50/90 border border-purple-200 px-3.5 py-1.5 rounded-lg inline-flex items-center gap-1.5 shadow-2xs">
                          <Mic className="h-3.5 w-3.5 text-purple-600" />
                          <span>Bài học này có bài luyện nói thực hành. Hãy hoàn thành bài nói để tiếp tục lộ trình!</span>
                        </div>
                      ) : nextLesson && !nextLesson.isLocked ? (
                        <div className="mt-3 text-xs text-slate-600">
                          {autoNextCancelled
                            ? 'Đã hủy tự chuyển bài.'
                            : `Tự chuyển sang bài tiếp theo sau ${autoNextSeconds} giây.`}
                        </div>
                      ) : null}
                      {nextLesson?.isLocked && !currentLessonScript && (
                        <div className="mt-3 text-xs font-medium text-amber-700">
                          Bài tiếp theo đang khóa. Hãy hoàn thành bài tập bắt buộc để tiếp tục.
                        </div>
                      )}
                      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                        <button
                          onClick={handleReplayVideo}
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:text-slate-900 transition-all cursor-pointer border border-slate-700"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Xem lại video
                        </button>

                        {currentLessonScript ? (
                          <button
                            onClick={() => handleSelectSpeakingScript(currentLessonScript)}
                            className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-500/30 hover:bg-purple-700 active:scale-95 transition-all cursor-pointer"
                          >
                            <Mic className="h-4 w-4" />
                            <span>Làm bài nói: {currentLessonScript.title}</span>
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        ) : nextLesson ? (
                          <button
                            disabled={nextLesson.isLocked}
                            onClick={() => handleSelectLesson(nextLesson)}
                            title={nextLesson.isLocked ? (nextLesson.lockReason || 'Hoàn thành bài tập bắt buộc để mở khóa') : 'Chuyển sang bài tiếp theo'}
                            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 text-white shadow-violet-500/30 hover:bg-violet-500 active:scale-95 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <span>
                              Bài tiếp theo: {nextLesson.title}
                            </span>

                            <ChevronRight className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )}

                  {seekWarning && (
                    <div className="pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg border border-amber-400/30">
                      {seekWarning}
                    </div>
                  )}

                  {playbackSupersededMessage && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
                      <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-2xl border border-slate-200">
                        <h4 className="text-base font-bold text-slate-900">
                          Phiên học đã tạm dừng
                        </h4>
                        <p className="mt-1.5 text-xs text-slate-600">
                          {playbackSupersededMessage}
                        </p>
                        <button
                          type="button"
                          onClick={handleResumeOnThisTab}
                          className="mt-4 w-full rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-violet-700 active:scale-95 transition-all cursor-pointer"
                        >
                          Tiếp tục học tại tab này
                        </button>
                      </div>
                    </div>
                  )}

                  {attentionPrompt && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4">
                      <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-2xl border border-slate-200">
                        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-600 font-bold text-sm">
                          {attentionPrompt.secondsLeft > 0 ? `${attentionPrompt.secondsLeft}s` : '!'}
                        </div>
                        <h4 className="text-base font-bold text-slate-900">
                          Bạn vẫn đang học chứ?
                        </h4>
                        <p className="mt-1.5 text-xs text-slate-600">
                          {attentionPrompt.secondsLeft > 0
                            ? 'Vui lòng xác nhận để tiếp tục phát video bài giảng.'
                            : 'Video đã tạm dừng vì chưa nhận được xác nhận. Bấm nút bên dưới để học tiếp.'}
                        </p>
                        <button
                          type="button"
                          onClick={handleConfirmAttention}
                          className="mt-4 w-full rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-violet-700 active:scale-95 transition-all cursor-pointer"
                        >
                          Tôi vẫn đang học — Tiếp tục
                        </button>
                      </div>
                    </div>
                  )}

                  {embedUrl ? (
                    embedUrl.includes('youtube.com') ||
                    embedUrl.includes('vimeo.com') ||
                    embedUrl.includes('drive.google.com') ? (
                      <iframe
                        key={`${activeLesson?.lessonId}-${replayKey}`}
                        id="video-player-iframe"
                        src={embedUrl}
                        title={activeLesson?.title}
                        className="h-full w-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        ref={videoElementRef}
                        data-lesson-id={activeLesson?.lessonId}
                        key={`${activeLesson?.lessonId}-${replayKey}`}
                        src={embedUrl}
                        controls
                        controlsList="nodownload noremoteplayback"
                        disablePictureInPicture
                        disableRemotePlayback
                        draggable={false}
                        onContextMenu={(event) => event.preventDefault()}
                        autoPlay
                        onPlay={() => {
                          if (videoAntiCheatEnabled && !isStaffView && courseId && activeLesson?.lessonId) {
                            setPlaybackSupersededMessage(null);
                            void registerActivePlayback(courseId, activeLesson.lessonId);
                          }
                        }}
                        onSeeking={(e) => handleVideoSeeking(e.currentTarget)}
                        onLoadedMetadata={(e) => {
                          retriedPlaybackLessonRef.current = null;
                          if (pendingVideoPositionRef.current !== null) {
                            const shouldResume = shouldResumeVideoRef.current;
                            e.currentTarget.currentTime = pendingVideoPositionRef.current;
                            pendingVideoPositionRef.current = null;
                            shouldResumeVideoRef.current = false;
                            if (shouldResume) void e.currentTarget.play().catch(() => {});
                            else e.currentTarget.pause();
                          }
                          if (activeLesson && e.currentTarget.duration) {
                            handleSaveLessonDuration(
                              activeLesson.lessonId,
                              e.currentTarget.duration,
                            );
                          }
                        }}
                        onError={(e) => {
                          if (!activeLesson?.hasVideo) return;
                          if (retriedPlaybackLessonRef.current === activeLesson.lessonId) {
                            setPlaybackError('Không phát được video này. Tệp có thể dùng codec không được trình duyệt hỗ trợ hoặc video trên kho lưu trữ bị lỗi. Hãy thử trình duyệt khác; nếu vẫn lỗi, vui lòng báo giảng viên tải lại video dạng MP4 (H.264).');
                            return;
                          }
                          retriedPlaybackLessonRef.current = activeLesson.lessonId;
                          const video = e.currentTarget;
                          pendingVideoPositionRef.current = video.currentTime;
                          shouldResumeVideoRef.current = !video.paused;
                          void lessonApi.getPlaybackUrl(activeLesson.lessonId)
                            .then((playback) => {
                              if (!isThirdPartyVideoUrl(playback.url)) setPlaybackUrl(playback.url);
                            })
                            .catch(() => {});
                        }}
                        onTimeUpdate={(e) => {
                          const v = e.currentTarget;
                          const lessonId = activeLesson?.lessonId;

                          // A browser can load duration and advance audio while failing to decode video frames.
                          if (v.currentTime >= 5 && (!v.videoWidth || !v.videoHeight)) {
                            setPlaybackError('Video đang chạy nhưng trình duyệt không giải mã được hình ảnh. Có thể tệp dùng codec không tương thích; hãy thử trình duyệt khác hoặc nhờ giảng viên tải lại dưới dạng MP4 (H.264).');
                          }

                          handleVideoTimeUpdate(v.currentTime);
                          const watchedEnough = lessonId
                            ? recordActualPlayback(lessonId, v.currentTime, v.duration)
                            : false;

                          // Ghi nhận hoàn thành khi đã xem đủ 95% thời lượng.
                          if (watchedEnough && lessonId && !videoCompletionTriggeredRef.current[lessonId]) {
                            videoCompletionTriggeredRef.current[lessonId] = true;
                            handleMarkLessonComplete(lessonId, true);
                          }

                          // Một số trình duyệt không phát onEnded ổn định với video nhúng/tệp trực tiếp.
                          // Khi đầu phát đã đến sát cuối video và đã xem đủ thời lượng thực, chủ động bật luồng tự chuyển bài.
                          if (
                            lessonId &&
                            Number.isFinite(v.duration) &&
                            v.duration > 0 &&
                            (v.ended || v.currentTime >= v.duration - 0.75) &&
                            hasWatchedEnough(lessonId, v.duration)
                          ) {
                            if (!videoCompletionTriggeredRef.current[lessonId]) {
                              videoCompletionTriggeredRef.current[lessonId] = true;
                              handleMarkLessonComplete(lessonId, true);
                            }
                            setVideoWatchProgress(prev => prev[lessonId] === 100 ? prev : { ...prev, [lessonId]: 100 });
                            setIsVideoEnded(true);
                          }
                        }}
                        onPause={(e) =>
                          handleVideoTimeUpdate(e.currentTarget.currentTime)
                        }
                        onEnded={(e) => {
                          const lessonId = activeLesson?.lessonId;
                          if (!lessonId) return;
                          const duration = e.currentTarget.duration;
                          if (!hasWatchedEnough(lessonId, duration)) {
                            const maxAllowed = maxWatchedPositionRef.current[lessonId] || 0;
                            e.currentTarget.currentTime = maxAllowed;
                            showSeekWarning('Bạn cần xem đủ thời lượng video trước khi hoàn thành bài học.');
                            return;
                          }
                          if (!videoCompletionTriggeredRef.current[lessonId]) {
                            videoCompletionTriggeredRef.current[lessonId] = true;
                            handleMarkLessonComplete(lessonId, true);
                          }
                          setVideoWatchProgress(prev => prev[lessonId] === 100 ? prev : { ...prev, [lessonId]: 100 });
                          setIsVideoEnded(true);
                        }}
                        className="h-full w-full object-contain"
                      >
                        Trình duyệt của bạn không hỗ trợ phát video HTML5.
                      </video>
                    )
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center bg-slate-950">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400 border border-violet-500/20 mb-3">
                        <Video className="h-8 w-8" />
                      </div>

                      <h3 className="text-base font-bold text-white">
                        Chưa chọn hoặc chưa có Video bài học
                      </h3>

                      <p className="mt-1 text-xs text-slate-400 max-w-sm">
                        {activeLesson
                          ? activeLesson.hasVideo
                            ? 'Bài học chưa có video upload lên kho riêng của MSEEK hoặc bạn chưa được cấp quyền phát. Hãy liên hệ giảng viên.'
                            : 'Bài học này chưa được cập nhật liên kết Video. Vui lòng chọn bài học khác.'
                          : 'Vui lòng chọn bài học từ danh sách bên phải để bắt đầu xem video.'}
                      </p>
                    </div>
                  )}
                </>
              )}
              {playbackError && activeLesson && (
                <div role="alert" className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 p-6 text-center">
                  <div className="max-w-lg rounded-2xl border border-rose-300/30 bg-slate-900 p-6 text-rose-100 shadow-2xl">
                    <p className="font-bold">Không phát được video bài học</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{playbackError}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation & Controls Bar */}

            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm backdrop-blur-sm">
              <button
                disabled={!prevLesson}
                onClick={() =>
                  prevLesson &&
                  handleSelectLesson(
                    prevLesson,
                  )
                }
                className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:text-violet-600 border border-slate-300 shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-slate-700 transition-all cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4 text-slate-500" />

                <span className="hidden sm:inline text-slate-900 font-bold">
                  Bài trước:
                </span>

                <span className="truncate max-w-[140px] text-slate-600">
                  {prevLesson
                    ? prevLesson.title
                    : '---'}
                </span>
              </button>

              {activeLesson?.lessonType?.toUpperCase() === 'ASSIGNMENT' ? (
                <div
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border transition-all ${
                    activeLesson && completedLessonIds.includes(activeLesson.lessonId)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-amber-50 text-amber-700 border-amber-300 shadow-2xs'
                  }`}
                >
                  {activeLesson && completedLessonIds.includes(activeLesson.lessonId) ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Đã hoàn thành bài nói (Đạt ≥ 80)</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 text-amber-600 animate-pulse" />
                      <span>Bài tập nói (Yêu cầu ≥ 80 để Đạt)</span>
                    </>
                  )}
                </div>
              ) : (!effectiveVideoUrl && activeLesson !== null && !activeLesson.hasVideo) ? (
                <div
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold border transition-all ${
                    activeLesson && completedLessonIds.includes(activeLesson.lessonId)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-amber-50 text-amber-700 border-amber-300 shadow-2xs'
                  }`}
                >
                  {activeLesson && completedLessonIds.includes(activeLesson.lessonId) ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Đã hoàn thành</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4 text-amber-600" />
                      <span>Chưa hoàn thành</span>
                    </>
                  )}
                </div>
              ) : (
                <button
                  onClick={() =>
                    activeLesson && !effectiveVideoUrl?.trim() && !activeLesson.hasVideo &&
                    toggleComplete(activeLesson.lessonId)
                  }
                  disabled={!!effectiveVideoUrl?.trim() || !!activeLesson?.hasVideo}
                  title={effectiveVideoUrl?.trim() || activeLesson?.hasVideo ? 'Bài video được tự động hoàn thành khi xem đủ 95%' : 'Đánh dấu đã đọc xong bài lý thuyết'}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer shadow-2xs border ${
                    activeLesson &&
                    completedLessonIds.includes(
                      activeLesson.lessonId,
                    )
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border-slate-300'
                  }`}
                >
                  <CheckCircle2 className={`h-4 w-4 ${activeLesson && completedLessonIds.includes(activeLesson.lessonId) ? 'text-emerald-600' : 'text-slate-400'}`} />

                  <span>
                    {activeLesson &&
                    completedLessonIds.includes(
                      activeLesson.lessonId,
                    )
                      ? 'Đã hoàn thành'
                      : effectiveVideoUrl?.trim() || activeLesson?.hasVideo ? 'Tự hoàn thành khi xem 95%' : 'Đã đọc xong – Đánh dấu hoàn thành'}
                  </span>
                </button>
              )}

              {!activeSpeakingScript && currentLessonScript ? (
                <button
                  disabled={!completedLessonIds.includes(activeLesson?.lessonId ?? -1)}
                  onClick={() => handleSelectSpeakingScript(currentLessonScript)}
                  title={
                    !completedLessonIds.includes(activeLesson?.lessonId ?? -1)
                      ? 'Vui lòng hoàn thành video để mở khóa bài luyện nói'
                      : `Chuyển sang làm bài nói: ${currentLessonScript.title}`
                  }
                  className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-purple-600 transition-all cursor-pointer shadow-md shadow-purple-500/20"
                >
                  <Mic className="h-4 w-4 text-white shrink-0" />
                  <span className="hidden sm:inline">
                    Làm bài nói:
                  </span>
                  <span className="truncate max-w-[140px]">
                    {currentLessonScript.title}
                  </span>
                  <ChevronRight className="h-4 w-4 text-white shrink-0" />
                </button>
              ) : (
                <button
                  disabled={!nextLesson || (!isStaffView && nextLesson.isLocked)}
                  onClick={() =>
                    nextLesson &&
                    handleSelectLesson(
                      nextLesson,
                    )
                  }
                  title={
                    nextLesson?.isLocked
                      ? (nextLesson.lockReason || 'Bài tiếp theo đang khóa. Hãy hoàn thành bài tập bắt buộc để mở khóa.')
                      : 'Chuyển sang bài tiếp theo'
                  }
                  className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-violet-600 transition-all cursor-pointer shadow-md shadow-violet-500/20"
                >
                  <span className="hidden sm:inline">
                    Bài tiếp:
                  </span>

                  <span className="truncate max-w-[140px]">
                    {nextLesson
                      ? nextLesson.title
                      : '---'}
                  </span>

                  <ChevronRight className="h-4 w-4 text-white shrink-0" />
                </button>
              )}
            </div>

            {/* Lesson Title & Info */}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  {!effectiveLesson && activeSpeakingScript ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2.5 py-0.5 text-[11px] font-bold text-purple-700 border border-purple-200">
                          <Mic className="h-3 w-3 text-purple-600" />
                          {activeSpeakingScript.scope === 'FINAL'
                            ? 'Bài thi nói cuối khóa'
                            : activeSpeakingScript.scope === 'CHAPTER'
                            ? 'Bài thi nói cuối chương'
                            : 'Bài luyện nói'}
                        </span>

                        {activeSpeakingScript.passingScore != null && (
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                            Đạt {activeSpeakingScript.passingScore}%
                          </span>
                        )}

                        <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {activeSpeakingScript.durationMinutes || 5} phút
                        </span>
                      </div>

                      <h2 className="text-xl font-black text-slate-900 tracking-tight">
                        {activeSpeakingScript.title}
                      </h2>

                      {activeSpeakingScript.moduleTitle && (
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          Chương: {activeSpeakingScript.moduleTitle}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-700 border border-violet-200">
                          Bài #
                          {effectiveLesson?.orderIndex ??
                            (currentIndex >= 0
                              ? currentIndex + 1
                              : 1)}
                        </span>

                        {effectiveLesson?.isPreview && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                            <Eye className="h-3 w-3 text-emerald-600" />
                            Xem thử
                          </span>
                        )}

                        <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />

                          {getLessonDuration(effectiveLesson)}
                        </span>
                      </div>

                      <h2 className="text-xl font-black text-slate-900 tracking-tight">
                        {effectiveLesson?.title ??
                          'Bài học chưa có tiêu đề'}
                      </h2>
                    </>
                  )}
                </div>

              </div>

              {/* Tabs */}

              <div ref={discussionSectionRef} className="border-b border-slate-200 flex items-center gap-6 text-xs font-semibold text-slate-500 pt-2">
                <button
                  onClick={() =>
                    setActiveTab(
                      'overview',
                    )
                  }
                  className={`pb-2.5 transition-colors relative cursor-pointer ${
                    activeTab ===
                    'overview'
                      ? 'text-violet-600 font-bold'
                      : 'hover:text-slate-800'
                  }`}
                >
                  Mô tả bài học

                  {activeTab ===
                    'overview' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 rounded-full" />
                  )}
                </button>

                <button
                  onClick={() =>
                    setActiveTab(
                      'notes',
                    )
                  }
                  className={`pb-2.5 transition-colors relative cursor-pointer ${
                    activeTab ===
                    'notes'
                      ? 'text-violet-600 font-bold'
                      : 'hover:text-slate-800'
                  }`}
                >
                  Tài liệu & Ghi chú

                  {activeTab ===
                    'notes' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 rounded-full" />
                  )}
                </button>

                <button
                  onClick={() =>
                    setActiveTab(
                      'discussion',
                    )
                  }
                  className={`pb-2.5 transition-colors relative cursor-pointer ${
                    activeTab ===
                    'discussion'
                      ? 'text-violet-600 font-bold'
                      : 'hover:text-slate-800'
                  }`}
                >
                  Thảo luận & Hỏi đáp

                  {activeTab ===
                    'discussion' && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 rounded-full" />
                  )}
                </button>
              </div>

              {/* Tab Content */}

              <div className="pt-2 text-xs text-slate-600 leading-relaxed">
                {activeTab ===
                  'overview' && (
                  <p className="whitespace-pre-line text-slate-600 text-sm">
                    {!effectiveLesson && activeSpeakingScript
                      ? activeSpeakingScript.instructorNote ||
                        activeSpeakingScript.promptContent ||
                        (activeSpeakingScript.scope === 'FINAL'
                          ? 'Bài thi nói tổng kết cuối khóa học. Hoàn thành phần trình bày theo yêu cầu để được giảng viên và AI đánh giá.'
                          : 'Bài thi nói tổng kết cuối chương. Hoàn thành phần trình bày theo yêu cầu để được giảng viên và AI đánh giá.')
                      : effectiveLesson?.description ||
                        'Bài học này chưa có nội dung mô tả chi tiết.'}
                  </p>
                )}

                {activeTab === 'notes' && (
                  <div className="space-y-3">
                    <p className="text-slate-500">Tài liệu học tập được giảng viên đính kèm cho bài học và khóa học:</p>
                    {materialsError ? <p className="rounded-xl bg-rose-50 p-3 text-rose-700">Không thể tải danh sách tài liệu. Vui lòng thử tải lại trang.</p> : lessonMaterials.length === 0 ? <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-500">Bài học hiện chưa có tài liệu đính kèm.</p> : lessonMaterials.map(material => (
                      <div key={material.materialId} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                        <FileText className="h-5 w-5 shrink-0 text-violet-600" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold text-slate-900">{material.title}</p>
                          <p className="text-[11px] text-slate-500">{material.lessonId == null ? 'Tài liệu chung của khóa học' : 'Tài liệu bài học'}</p>
                        </div>
                        <a href={material.fileUrl} target="_blank" rel="noopener noreferrer" download className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700" title="Tải hoặc mở tài liệu">
                          <Download className="h-4 w-4" /> Tải xuống
                        </a>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'discussion' && (
                  effectiveLesson ? (
                    <LessonDiscussionTab
                      key={`lesson-${effectiveLesson.lessonId}`}
                      lessonId={effectiveLesson.lessonId}
                      courseId={courseId}
                      onToast={showPageToast}
                    />
                  ) : activeSpeakingScript ? (
                    <LessonDiscussionTab
                      key={`script-${activeSpeakingScript.scriptId}`}
                      scriptId={activeSpeakingScript.scriptId}
                      courseId={courseId}
                      onToast={showPageToast}
                    />
                  ) : (
                    <p className="text-slate-500 py-4">Vui lòng chọn một bài học để xem và gửi thảo luận.</p>
                  )
                )}
              </div>
            </div>
          </div>
        </main>

        {/* ── Right Sidebar Playlist ───────────────────────────────────── */}

        {/* Mobile Backdrop when playlist sidebar is open */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {isSidebarOpen && (
          <aside className="mseek-curriculum fixed inset-y-0 right-0 z-40 w-[85vw] max-w-[340px] lg:static lg:w-[310px] shrink-0 border-l lg:border-r border-violet-100 bg-white shadow-2xl lg:shadow-none flex flex-col h-full transition-all duration-300">
            <div className="p-4 border-b border-slate-200 bg-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-violet-600" />
                  Lộ trình học tập
                </h3>

                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
                  {completedLessonIds.length}/
                  {totalLessonCount}{' '}
                  bài hoàn thành
                </p>
              </div>

              {/* Mobile Close Button */}
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                className="flex lg:hidden p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
                aria-label="Đóng danh sách bài học"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Lesson List grouped by Modules */}

            <div className="flex-1 overflow-y-auto p-2 space-y-2 scrollbar-thin scrollbar-thumb-slate-300">
              {totalLessonCount ===
              0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Chưa có bài học nào trong khóa học này.
                </div>
              ) : sortedModules.length >
                0 ? (
                <>
                  {sortedModules.map(
                    (mod) => {
                      const modLessons =
                        lessonsByModule[
                          mod.moduleId
                        ] || [];
                      const chapterQuiz = quizzes.find(q =>
                        q.purpose === 'CHAPTER_ASSESSMENT' &&
                        q.moduleId === mod.moduleId &&
                        (q.status === 'ACTIVE' || q.status === 'ARCHIVED' || q.status === 'INACTIVE')
                      );

                      const isCollapsed =
                        collapsedModules[
                          mod.moduleId
                        ];

                      return (
                        <div
                          key={
                            mod.moduleId
                          }
                          className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-2xs"
                        >
                          {/* Module Header */}

                          <button
                            onClick={() =>
                              toggleModuleCollapse(
                                mod.moduleId,
                              )
                            }
                            className="w-full flex items-center justify-between p-3 bg-slate-50/80 hover:bg-violet-50/50 text-left transition-colors cursor-pointer border-b border-slate-100"
                          >
                            <div className="flex items-center gap-2 min-w-0 pr-2">
                              <Layers className="h-3.5 w-3.5 text-violet-600 shrink-0" />

                              <span className="text-xs font-bold text-slate-800 truncate">
                                Chương{' '}
                                {
                                  mod.orderIndex
                                }
                                :{' '}
                                {mod.title}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0 text-slate-500">
                              <span className="text-[10px] bg-violet-50 text-violet-700 px-1.5 py-0.5 rounded font-bold border border-violet-200/60">
                                {
                                  modLessons.length
                                }
                              </span>

                              {isCollapsed ? (
                                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                              )}
                            </div>
                          </button>

                          {/* Module Lessons List */}

                          {!isCollapsed && (
                            <div className="p-1 space-y-1">
                              {modLessons.length ===
                              0 ? (
                                <div className="p-3 text-[11px] text-slate-500 text-center italic">
                                  Chưa có bài học
                                </div>
                              ) : (
                                modLessons.map(
                                  (lesson) => {
                                    const isActive =
                                      lesson.lessonId ===
                                      activeLesson?.lessonId;

                                    const isCompleted =
                                      completedLessonIds.includes(
                                        lesson.lessonId,
                                      );

                                    return (
                                      <div
                                        key={
                                          lesson.lessonId
                                        }
                                        className="space-y-1"
                                      >
                                        {/* Lesson */}

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleSelectLesson(lesson)
                                          }
                                          disabled={lesson.isLocked}
                                          title={lesson.isLocked ? (lesson.lockReason || 'Cần PASS bài kiểm tra trước đó') : undefined}
                                          className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg text-left text-xs transition-all cursor-pointer ${
                                            isActive
                                              ? 'bg-violet-50 border border-violet-300 text-violet-900 shadow-2xs font-bold'
                                              : 'hover:bg-slate-100/70 border border-transparent text-slate-700'
                                          }`}
                                        >
                                          <div className="shrink-0 mt-0.5">
                                            {lesson.isLocked ? (
                                              <LockKeyhole className="h-4 w-4 text-slate-400" />
                                            ) : isCompleted ? (
                                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                            ) : isActive ? (
                                              <PlayCircle className="h-4 w-4 text-violet-600 animate-pulse" />
                                            ) : (
                                              <span className="flex h-4 w-4 items-center justify-center text-[10px] font-bold text-slate-400">
                                                #
                                                {
                                                  lesson.orderIndex
                                                }
                                              </span>
                                            )}
                                          </div>

                                          <div className="flex-1 min-w-0">
                                            <p
                                              className={`line-clamp-2 ${
                                                isActive
                                                  ? 'text-violet-700 font-bold'
                                                  : 'text-slate-800 font-medium'
                                              }`}
                                            >
                                              {
                                                lesson.title
                                              }
                                            </p>

                                            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                                              <span className="flex items-center gap-1">
                                                <Clock className="h-3 w-3 text-slate-400" />

                                                {getLessonDuration(lesson)}
                                              </span>

                                              {lesson.isPreview && (
                                                <span className="rounded bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 font-bold">
                                                  Xem thử
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                        </button>

                                        {/* Quiz của lesson */}

                                        {renderQuizButton(
                                          lesson.lessonId,
                                        )}

                                        {renderDailyPracticeButtons(lesson.lessonId)}
                                        {renderLessonSpeakingScripts(lesson.lessonId)}
                                      </div>
                                    );
                                  },
                                )
                              )}
                            </div>
                          )}
                          {!isCollapsed && chapterQuiz && (
                            <div className="mx-2 mb-2 mt-1 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                              <div className="flex items-start gap-2">
                                <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-extrabold text-amber-950">Bài đánh giá {mod.title}</p>
                                  <p className="mt-1 text-[10px] leading-4 text-amber-800">Hoàn thành video và đạt tất cả bài luyện tập đã đến ngày mở trong chương để làm bài đánh giá. Đạt từ 80% để mở chương tiếp theo.</p>
                                  {chapterQuiz.isLocked && !hasQuizRetakeGrant(chapterQuiz.quizId) && (
                                    <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                                      <LockKeyhole size={12} />
                                      {chapterQuiz.lockReason || 'Bài đánh giá hiện chưa thể làm.'}
                                    </p>
                                  )}
                                  <div className="mt-2">
                                    <LearnerQuizHistoryActions
                                      quizId={chapterQuiz.quizId}
                                      maxAttempts={chapterQuiz.maxAttempts}
                                      passingScore={chapterQuiz.passingScore}
                                      returnTo={getQuizReturnTo()}
                                      canTakeQuiz={
                                        (chapterQuiz.status === 'ACTIVE' || hasQuizRetakeGrant(chapterQuiz.quizId)) &&
                                        (!chapterQuiz.isLocked || hasQuizRetakeGrant(chapterQuiz.quizId)) &&
                                        (!chapterQuiz.availableFrom || new Date(chapterQuiz.availableFrom).getTime() <= Date.now()) &&
                                        (hasQuizRetakeGrant(chapterQuiz.quizId) || !chapterQuiz.availableUntil || new Date(chapterQuiz.availableUntil).getTime() > Date.now())
                                      }
                                      hasRetakeGrant={hasQuizRetakeGrant(chapterQuiz.quizId)}
                                      retakeAttemptsRemaining={getQuizRetakeGrant(chapterQuiz.quizId)?.retakeAttemptsRemaining}
                                      retakeExpiresAt={getQuizRetakeGrant(chapterQuiz.quizId)?.retakeExpiresAt}
                                      onTake={() => handleTakeQuiz(chapterQuiz.quizId)}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                          
                          {!isCollapsed && (
                            courseSpeakingScripts
                              .filter((sc) => sc.scope === 'CHAPTER' && sc.moduleId === mod.moduleId)
                              .map((sc) => {
                                const isSelected = activeSpeakingScript?.scriptId === sc.scriptId;
                                return (
                                  <div
                                    key={sc.scriptId}
                                    className={`mx-2 mb-2 mt-1 rounded-xl border p-3 transition-all ${
                                      isSelected
                                        ? 'border-purple-500 bg-purple-50/90 shadow-xs'
                                        : 'border-purple-200 bg-purple-50/60 hover:bg-purple-100/40'
                                    }`}
                                  >
                                    <div className="flex items-start gap-2">
                                      <Mic className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-1">
                                          <p className="text-xs font-extrabold text-purple-950 truncate">
                                            Bài nói theo chương: {sc.title}
                                          </p>
                                          <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-purple-200 text-purple-800 shrink-0">
                                            CHƯƠNG
                                          </span>
                                        </div>
                                        <p className="mt-1 text-[10px] leading-4 text-purple-800">
                                          Luyện nói theo kịch bản của chương {mod.title}. Điểm đạt yêu cầu: {sc.passingScore || 80}/100.
                                        </p>
                                        <div className="mt-2">
                                          <LearnerSpeakingHistoryActions
                                            scriptId={sc.scriptId}
                                            courseId={courseId ? Number(courseId) : undefined}
                                            passingScore={sc.passingScore || 80}
                                            returnTo={getQuizReturnTo()}
                                            onTake={() => handleSelectSpeakingScript(sc)}
                                            canTakeSpeaking={true}
                                            onRefresh={syncCourseProgress}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })
                          )}
                        </div>
                      );
                    },
                  )}

                  {/* Unassigned lessons */}

                  {unassignedLessons.length >
                    0 && (
                    <div className="rounded-xl border border-slate-200 overflow-hidden bg-white shadow-2xs">
                      <div className="p-3 bg-slate-50 text-xs font-bold text-slate-800 border-b border-slate-100 flex items-center justify-between">
                        <span>
                          Bài học tự do (
                          {
                            unassignedLessons.length
                          }
                          )
                        </span>
                      </div>

                      <div className="p-1 space-y-1">
                        {unassignedLessons.map(
                          (lesson) => {
                            const isActive =
                              lesson.lessonId ===
                              activeLesson?.lessonId;

                            const isCompleted =
                              completedLessonIds.includes(
                                lesson.lessonId,
                              );

                            return (
                              <div
                                key={
                                  lesson.lessonId
                                }
                                className="space-y-1"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleSelectLesson(lesson)}
                                  disabled={lesson.isLocked}
                                  title={lesson.isLocked ? (lesson.lockReason || 'Cần PASS bài kiểm tra trước đó') : undefined}
                                  className={`w-full flex items-start gap-2.5 p-2.5 rounded-lg text-left text-xs transition-all cursor-pointer ${
                                    isActive
                                      ? 'bg-amber-50 border border-amber-300 text-amber-900 shadow-2xs'
                                      : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                                  }`}
                                >
                                  <div className="shrink-0 mt-0.5">
                                    {lesson.isLocked ? (
                                              <LockKeyhole className="h-4 w-4 text-slate-400" />
                                            ) : isCompleted ? (
                                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                    ) : isActive ? (
                                      <PlayCircle className="h-4 w-4 text-amber-600 animate-pulse" />
                                    ) : (
                                      <span className="flex h-4 w-4 items-center justify-center text-[10px] font-bold text-slate-400">
                                        #
                                        {
                                          lesson.orderIndex
                                        }
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <p
                                      className={`line-clamp-2 ${
                                        isActive
                                          ? 'text-amber-800 font-bold'
                                          : 'text-slate-700 font-medium'
                                      }`}
                                    >
                                      {
                                        lesson.title
                                      }
                                    </p>

                                    <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                                      {lesson.isRemedial && <span className="rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">Bài bổ trợ</span>}
                                      <span className="flex items-center gap-1">
                                        <Clock className="h-3 w-3 text-slate-400" />
                                        {getLessonDuration(lesson)}
                                      </span>
                                    </div>
                                  </div>
                                </button>

                                {renderQuizButton(
                                  lesson.lessonId,
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                  {/* Speaking Assignments Section */}

                  {finalSpeakingItems.length > 0 && (
                    <div className="rounded-xl border border-purple-200 bg-purple-50/50 p-3 shadow-2xs">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                          <Mic className="h-4 w-4 text-purple-600 animate-pulse" />
                          <span>
                            Bài thi nói cuối khóa ({finalSpeakingItems.length})
                          </span>
                        </span>
                        <span className="text-[10px] bg-purple-100 text-purple-700 font-extrabold px-2 py-0.5 rounded-full border border-purple-200">
                          SPEAKING
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {finalSpeakingItems.map((item) => {
                          const sub = finalSpeakingSubmissions[item.key];
                          const hasScore = sub?.score != null;
                          const score = hasScore ? Number(sub.score) : null;
                          const hasZeroCriterion = sub?.criterionScores && sub.criterionScores.length > 0
                            ? sub.criterionScores.some((c) => Number(c.score) <= 0)
                            : false;
                          const isSpeakingPassed = sub?.isPassed !== undefined && sub.isPassed !== null
                            ? sub.isPassed
                            : (score !== null && score >= 80 && !hasZeroCriterion && sub?.status !== 'NEEDS_RESUBMISSION');
                          const isPassed = sub
                            ? isSpeakingPassed
                            : (item.lessonId ? completedLessonIds.includes(item.lessonId) : false);

                          const isActive =
                            (item.lesson && item.lesson.lessonId === activeLesson?.lessonId && !activeSpeakingScript) ||
                            (item.script && item.script.scriptId === activeSpeakingScript?.scriptId);

                          const handleClickSelect = () => {
                            if (item.script) {
                              handleSelectSpeakingScript(item.script);
                            } else if (item.lesson) {
                              handleSelectLesson(item.lesson);
                            }
                          };

                          const handleGoToAI = () => {
                            const targetLessonId = item.lessonId || item.script?.lessonId || 0;
                            const targetScriptId = item.script?.scriptId || 0;
                            if (targetLessonId > 0) {
                              navigate(`/courses/${courseId}/lessons/${targetLessonId}/ai-practice`);
                            } else if (targetScriptId > 0) {
                              navigate(`/courses/${courseId}/scripts/${targetScriptId}/ai-practice`);
                            }
                          };

                          return (
                            <div
                              key={item.key}
                              className={`min-w-0 rounded-lg border p-2 transition-all ${
                                isPassed
                                  ? 'border-emerald-300 bg-emerald-50/50 shadow-2xs'
                                  : 'border-purple-200 bg-white'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={handleClickSelect}
                                disabled={item.isLocked}
                                title={item.isLocked ? (item.lockReason || 'Cần PASS bài kiểm tra trước đó') : undefined}
                                className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-md p-1.5 text-left text-xs transition-all disabled:cursor-not-allowed ${
                                  isPassed
                                    ? isActive
                                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                                      : 'bg-emerald-100/90 text-emerald-950 border border-emerald-300 hover:bg-emerald-200/80 font-bold'
                                    : isActive
                                    ? 'bg-purple-600 text-white font-bold'
                                    : 'text-slate-700 hover:bg-purple-50'
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-2 flex-1">
                                  {item.isLocked ? (
                                    <LockKeyhole className="h-4 w-4 shrink-0 text-slate-400" />
                                  ) : isPassed ? (
                                    <CheckCircle2
                                      className={`h-4 w-4 shrink-0 ${
                                        isActive ? 'text-white' : 'text-emerald-600'
                                      }`}
                                    />
                                  ) : (
                                    <Mic className="h-4 w-4 shrink-0 text-purple-500" />
                                  )}
                                  <span className="min-w-0 flex-1 truncate font-bold" title={item.title}>
                                    {item.title}
                                  </span>
                                </div>

                                {item.isLocked ? (
                                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                                    Chưa mở khóa
                                  </span>
                                ) : isPassed ? (
                                  <span
                                    className={`shrink-0 text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                                      isActive
                                        ? 'bg-white/20 text-white border border-white/30'
                                        : 'bg-emerald-200 text-emerald-900 border border-emerald-300'
                                    }`}
                                  >
                                    {score !== null ? `${score}đ` : '80đ'}
                                  </span>
                                ) : null}
                              </button>

                              <div className="mt-2 grid min-w-0 grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  onClick={handleClickSelect}
                                  disabled={item.isLocked}
                                  title={item.isLocked ? (item.lockReason || 'Cần PASS bài kiểm tra trước đó') : 'Làm bài thi nói'}
                                  className={`min-w-0 rounded-lg px-1.5 py-2 text-center text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-1 ${
                                    isPassed
                                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs'
                                      : 'bg-purple-600 text-white hover:bg-purple-700'
                                  }`}
                                >
                                  {isPassed && <CheckCircle2 className="h-3.5 w-3.5" />}
                                  <span>Làm bài</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={item.isLocked}
                                  title={item.isLocked ? (item.lockReason || 'Bài học chưa mở khóa') : 'Luyện tập phát âm với AI'}
                                  onClick={handleGoToAI}
                                  className={`min-w-0 rounded-lg px-1.5 py-2 text-center text-[11px] font-bold leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                    isPassed
                                      ? 'border border-emerald-300 bg-emerald-100/70 text-emerald-800 hover:bg-emerald-200/80'
                                      : 'border border-purple-300 bg-purple-100 text-purple-800 hover:bg-purple-200'
                                  }`}
                                >
                                  Luyện tập với AI
                                </button>
                              </div>

                              <div className="mt-2 pt-1 border-t border-purple-100/70">
                                <LearnerSpeakingHistoryActions
                                  scriptId={item.script?.scriptId}
                                  lessonId={item.lessonId}
                                  courseId={courseId ? Number(courseId) : undefined}
                                  passingScore={item.script?.passingScore || 80}
                                  returnTo={getQuizReturnTo(item.lessonId)}
                                  onTake={handleClickSelect}
                                  canTakeSpeaking={!item.isLocked}
                                  hideActionButtons={true}
                                  onRefresh={syncCourseProgress}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Course-wide daily practice (does not affect progression). */}
                  {quizzes.filter(q => q.purpose === 'DAILY_PRACTICE' && q.lessonId == null && (q.status === 'ACTIVE' || q.status === 'ARCHIVED' || q.status === 'INACTIVE')).length > 0 && (
                    <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/60 p-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-100 border border-sky-200">
                          <CalendarDays className="h-4 w-4 text-sky-700" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-sky-950">Bài luyện tập hằng ngày</p>
                          <p className="mt-1 text-[10px] leading-relaxed text-slate-600">Bài luyện tập bổ sung, không ảnh hưởng điều kiện mở khóa bài học hoặc chương.</p>
                          {quizzes.filter(q => q.purpose === 'DAILY_PRACTICE' && q.lessonId == null && (q.status === 'ACTIVE' || q.status === 'ARCHIVED' || q.status === 'INACTIVE')).map(q => (
                            <div key={q.quizId} className="mt-2 rounded-lg border border-sky-100 bg-white p-2">
                              <p className="text-[11px] font-semibold text-sky-900">{q.title}</p>
                              {<LearnerQuizHistoryActions canTakeQuiz={q.status === 'ACTIVE'} quizId={q.quizId} maxAttempts={q.maxAttempts} passingScore={q.passingScore} returnTo={getQuizReturnTo()} onTake={() => handleTakeQuiz(q.quizId)} />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* =====================================================
                      OVERALL COURSE QUIZ
                  ===================================================== */}

                  {overallQuiz && (
                    <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50/60 p-3.5 shadow-2xs">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 border border-violet-200">
                          <Award className="h-4 w-4 text-violet-600" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-violet-950">
                            Quiz tổng hợp khóa học
                          </p>

                          <p className="mt-1 text-[10px] leading-relaxed text-slate-600">
                            Kiểm tra tổng hợp kiến thức của toàn bộ khóa học.
                          </p>

                          <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500">
                            <span>
                              {
                                overallQuiz.questionCount ??
                                0
                              }{' '}
                              câu hỏi
                            </span>

                            <span>•</span>

                            <span>
                              {
                                overallQuiz.timeLimitMinutes ??
                                0
                              }{' '}
                              phút
                            </span>

                            <span>•</span>

                            <span>
                              Đạt{' '}
                              {
                                overallQuiz.passingScore ??
                                0
                              }
                              %
                            </span>
                          </div>

                          <div className="mt-3">
                            {overallQuiz.isLocked && (
                              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-800">
                                <LockKeyhole size={12} />
                                {overallQuiz.lockReason || 'Quiz tổng kết hiện chưa thể làm.'}
                              </p>
                            )}
                            <LearnerQuizHistoryActions
                              quizId={overallQuiz.quizId}
                              maxAttempts={overallQuiz.maxAttempts}
                              passingScore={overallQuiz.passingScore}
                              returnTo={getQuizReturnTo(activeLesson?.lessonId)}
                              canTakeQuiz={
                                (overallQuiz.status === 'ACTIVE' || hasQuizRetakeGrant(overallQuiz.quizId)) &&
                                (!overallQuiz.isLocked || hasQuizRetakeGrant(overallQuiz.quizId)) &&
                                (!overallQuiz.availableFrom || new Date(overallQuiz.availableFrom).getTime() <= Date.now()) &&
                                (hasQuizRetakeGrant(overallQuiz.quizId) || !overallQuiz.availableUntil || new Date(overallQuiz.availableUntil).getTime() > Date.now())
                              }
                              hasRetakeGrant={hasQuizRetakeGrant(overallQuiz.quizId)}
                              retakeAttemptsRemaining={getQuizRetakeGrant(overallQuiz.quizId)?.retakeAttemptsRemaining}
                              retakeExpiresAt={getQuizRetakeGrant(overallQuiz.quizId)?.retakeExpiresAt}
                              onTake={() => handleTakeQuiz(overallQuiz.quizId)}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Fallback flat list if no modules created yet */

                orderedLessons.map(
                  (lesson) => {
                    const isActive =
                      lesson.lessonId ===
                      activeLesson?.lessonId;

                    const isCompleted =
                      completedLessonIds.includes(
                        lesson.lessonId,
                      );

                    return (
                      <div
                        key={
                          lesson.lessonId
                        }
                        className="space-y-1"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectLesson(
                              lesson,
                            )
                          }
                          className={`w-full flex items-start gap-3 p-3 rounded-xl text-left text-xs transition-all cursor-pointer ${
                            isActive
                              ? 'bg-violet-50 border border-violet-300 text-violet-900 shadow-2xs'
                              : 'hover:bg-slate-100/70 text-slate-700 border border-transparent'
                          }`}
                        >
                          <div className="shrink-0 mt-0.5">
                            {lesson.isLocked ? (
                                              <LockKeyhole className="h-4 w-4 text-slate-400" />
                                            ) : isCompleted ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : isActive ? (
                              <PlayCircle className="h-4 w-4 text-violet-600 animate-pulse" />
                            ) : (
                              <span className="flex h-4 w-4 items-center justify-center text-[10px] font-bold text-slate-400">
                                #
                                {
                                  lesson.orderIndex
                                }
                              </span>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <p
                              className={`line-clamp-2 ${
                                isActive
                                  ? 'text-violet-700 font-bold'
                                  : 'text-slate-800 font-medium'
                              }`}
                            >
                              {
                                lesson.title
                              }
                            </p>

                            <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-slate-400" />

                                {getLessonDuration(lesson)}
                              </span>
                            </div>
                          </div>
                        </button>

                        {renderQuizButton(
                          lesson.lessonId,
                        )}
                      </div>
                    );
                  },
                )
              )}
            </div>
          </aside>
        )}
      </div>

      <CourseReviewModal
        open={isReviewModalOpen}
        courseTitle={course?.title ?? 'Khóa học'}
        existing={myCourseReviewQuery.data}
        isSaving={submitCourseReviewMutation.isPending}
        isDeleting={deleteCourseReviewMutation.isPending}
        error={submitCourseReviewMutation.error instanceof Error ? submitCourseReviewMutation.error.message : null}
        onClose={() => { setIsReviewModalOpen(false); submitCourseReviewMutation.reset(); }}
        onSubmit={(rating, comment, isAnonymous) => submitCourseReviewMutation.mutate({ rating, comment, isAnonymous }, {
          onSuccess: () => { setIsReviewModalOpen(false); submitCourseReviewMutation.reset(); showPageToast('Cảm ơn bạn đã đánh giá khóa học!', undefined, 'success'); },
        })}
        onDelete={() => deleteCourseReviewMutation.mutate(undefined, {
          onSuccess: () => { setIsReviewModalOpen(false); showPageToast('Đã xóa đánh giá của bạn.', undefined, 'success'); },
        })}
      />
      {/* AI Mentor RAG Chat Drawer */}
      <CourseChatDrawer
        isOpen={isAiChatOpen}
        onClose={() => setIsAiChatOpen(false)}
        courseId={courseId}
        courseTitle={course?.title}
        activeLesson={activeLesson ? {
          lessonId: activeLesson.lessonId,
          title: activeLesson.title,
          lessonType: activeLesson.lessonType
        } : null}
        onSelectLesson={(targetLessonId) => {
          const found = lessons.find((l) => l.lessonId === targetLessonId);
          if (found) {
            handleSelectLesson(found);
          }
        }}
      />

      {/* Global Page Toast Notification */}
      <Toast toast={pageToastMessage} onClose={() => setPageToastMessage(null)} />
    </div>
  );
};