import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface UseCourseProgressSyncParams {
  courseId: number;
  refetchCourseProgress: () => Promise<unknown>;
  refetchCourseCertificate: () => Promise<unknown>;
  onFocusSync?: () => void;
}

/**
 * Centralizes course progress synchronization across:
 * - Manual refresh actions (e.g. speaking grading refresh button)
 * - Browser tab focus / visibility changes
 * - Real-time SignalR grading updates
 */
export function useCourseProgressSync({
  courseId,
  refetchCourseProgress,
  refetchCourseCertificate,
  onFocusSync,
}: UseCourseProgressSyncParams) {
  const queryClient = useQueryClient();
  const [submissionsRefreshTick, setSubmissionsRefreshTick] = useState(0);

  const syncCourseProgress = useCallback(() => {
    setSubmissionsRefreshTick((tick) => tick + 1);
    void refetchCourseProgress();
    void refetchCourseCertificate();
    if (courseId > 0) {
      void queryClient.invalidateQueries({ queryKey: ['course-lessons', courseId] });
    }
  }, [courseId, queryClient, refetchCourseCertificate, refetchCourseProgress]);

  useEffect(() => {
    if (!courseId) return;
    let lastSyncTime = Date.now();

    const handleWindowFocusSync = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastSyncTime > 4000) {
          lastSyncTime = now;
          syncCourseProgress();
          onFocusSync?.();
        }
      }
    };

    document.addEventListener('visibilitychange', handleWindowFocusSync);
    window.addEventListener('focus', handleWindowFocusSync);

    return () => {
      document.removeEventListener('visibilitychange', handleWindowFocusSync);
      window.removeEventListener('focus', handleWindowFocusSync);
    };
  }, [courseId, onFocusSync, syncCourseProgress]);

  return {
    submissionsRefreshTick,
    syncCourseProgress,
  };
}
