import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { speakingApi } from '../../courses/api/speakingApi';
import { courseApi } from '../../courses/api/courseApi';
import { SpeakingScriptDto } from '../../courses/types/speakingTypes';
import { getLearningHub } from '../../courses/services/learningHub';
import { ToastType } from '../../../components/common/Toast';

const PAGE_SIZE = 7;

export interface InstructorCourseOption {
  courseId: number;
  title: string;
}

export interface SpeakingAssignmentStatsSummary {
  total: number;
  lessonCount: number;
  chapterCount: number;
  finalCount: number;
}

interface UseInstructorSpeakingAssignmentsOptions {
  onToast?: (title: string, desc?: string, type?: ToastType) => void;
}

export function useInstructorSpeakingAssignments({ onToast }: UseInstructorSpeakingAssignmentsOptions = {}) {
  const [searchParams] = useSearchParams();

  const [scripts, setScripts] = useState<SpeakingScriptDto[]>([]);
  const [courses, setCourses] = useState<InstructorCourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState<string>(searchParams.get('courseId') || 'ALL');
  const [scopeFilter, setScopeFilter] = useState<string>(searchParams.get('scope') || 'ALL');
  const [page, setPage] = useState(1);

  const [selectedScriptId, setSelectedScriptId] = useState<number | null>(null);
  const [previewLevel, setPreviewLevel] = useState<'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'>('BEGINNER');

  const [deleteTarget, setDeleteTarget] = useState<SpeakingScriptDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const refresh = useCallback(() => {
    setReloadTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const [coursesRes, scriptsRes] = await Promise.all([
          courseApi.getInstructorCourses({ page: 1, limit: 100 }),
          speakingApi.getSpeakingScripts(),
        ]);

        if (cancelled) return;

        const courseList = (coursesRes.data ?? []).map((c) => ({
          courseId: c.courseId,
          title: c.title,
        }));
        setCourses(courseList);

        if (scriptsRes.success && scriptsRes.data) {
          setScripts(scriptsRes.data);
          setSelectedScriptId((prev) => prev ?? (scriptsRes.data[0]?.scriptId ?? null));
        } else {
          setError(scriptsRes.message || 'Không thể tải danh sách bài tập nói.');
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Đã xảy ra lỗi khi tải dữ liệu.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, [reloadTrigger]);

  useEffect(() => {
    const hub = getLearningHub();
    const handleUpdated = () => refresh();
    hub.on('SpeakingAssignmentUpdated', handleUpdated);

    let lastFocus = Date.now();
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastFocus > 3000) {
          lastFocus = now;
          refresh();
        }
      }
    };

    document.addEventListener('visibilitychange', handleFocus);
    window.addEventListener('focus', handleFocus);

    return () => {
      hub.off('SpeakingAssignmentUpdated', handleUpdated);
      document.removeEventListener('visibilitychange', handleFocus);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refresh]);

  const filteredScripts = useMemo(() => {
    return scripts.filter((s) => {
      if (courseFilter !== 'ALL' && s.courseId !== Number(courseFilter)) return false;
      if (scopeFilter !== 'ALL' && s.scope !== scopeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchTitle = s.title.toLowerCase().includes(q);
        const matchCourse = s.courseTitle?.toLowerCase().includes(q);
        const matchModule = s.moduleTitle?.toLowerCase().includes(q);
        const matchLesson = s.lessonTitle?.toLowerCase().includes(q);
        if (!matchTitle && !matchCourse && !matchModule && !matchLesson) return false;
      }
      return true;
    });
  }, [scripts, courseFilter, scopeFilter, search]);

  const selectedScript = useMemo(() => {
    return scripts.find((s) => s.scriptId === selectedScriptId) || filteredScripts[0] || null;
  }, [scripts, selectedScriptId, filteredScripts]);

  const stats = useMemo<SpeakingAssignmentStatsSummary>(() => {
    return {
      total: scripts.length,
      lessonCount: scripts.filter((s) => s.scope === 'LESSON').length,
      chapterCount: scripts.filter((s) => s.scope === 'CHAPTER').length,
      finalCount: scripts.filter((s) => s.scope === 'FINAL').length,
    };
  }, [scripts]);

  const totalPages = Math.max(1, Math.ceil(filteredScripts.length / PAGE_SIZE));
  const paginatedScripts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredScripts.slice(start, start + PAGE_SIZE);
  }, [filteredScripts, page]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleCourseFilterChange = useCallback((value: string) => {
    setCourseFilter(value);
    setPage(1);
  }, []);

  const handleScopeFilterChange = useCallback((value: string) => {
    setScopeFilter(value);
    setPage(1);
  }, []);

  const handleDeleteScript = useCallback(async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await speakingApi.deleteSpeakingScript(deleteTarget.scriptId);
      if (res.success) {
        onToast?.('Đã xóa bài tập nói', `Đã xóa bài "${deleteTarget.title}" thành công.`, 'success');
        setDeleteTarget(null);
        refresh();
      } else {
        onToast?.('Xóa bài tập thất bại', res.message || 'Không thể xóa bài tập nói.', 'error');
      }
    } catch (err: any) {
      onToast?.('Lỗi xóa bài tập nói', err.message || 'Đã xảy ra lỗi.', 'error');
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, onToast, refresh]);

  return {
    courses,
    loading,
    error,
    search,
    courseFilter,
    scopeFilter,
    page,
    totalPages,
    filteredScripts,
    paginatedScripts,
    selectedScript,
    previewLevel,
    stats,
    deleteTarget,
    isDeleting,
    setPage,
    setSelectedScriptId,
    setPreviewLevel,
    setDeleteTarget,
    handleSearchChange,
    handleCourseFilterChange,
    handleScopeFilterChange,
    handleDeleteScript,
    refresh,
  };
}
