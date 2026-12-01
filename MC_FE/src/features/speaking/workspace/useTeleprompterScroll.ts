import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SpeakingLevel, SpeakingScriptDto } from '../../courses/types/speakingTypes';

export interface TeleprompterCueItem {
  id: number;
  text: string;
  guide?: string;
  tone?: string;
  pauseSeconds?: number;
}

interface UseTeleprompterScrollOptions {
  scriptData: SpeakingScriptDto | null;
  lessonDescription?: string | null;
}

const DEFAULT_FALLBACK_SCRIPT =
  'Kính thưa toàn thể quý vị đại biểu, các vị khách quý cùng toàn thể cán bộ nhân viên đã có mặt đông đủ trong buổi lễ ngày hôm nay! Lời đầu tiên, cho phép tôi được gửi đến quý vị lời chào trân trọng nhất. Chúc buổi lễ diễn ra thành công tốt đẹp.';

const filterContentByLevel = (text: string, level: SpeakingLevel): string => {
  if (!text) return '';
  if (level === 'ADVANCED') {
    return text.replace(/\[[^\]]+\]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  if (level === 'INTERMEDIATE') {
    const filtered = text
      .replace(/\[HƯỚNG DẪN:[^\]]*\]/gi, '')
      .replace(/\[NGẮT NGHỈ:[^\]]*\]/gi, '');
    return filtered.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  return text.trim();
};

export const useTeleprompterScroll = ({
  scriptData,
  lessonDescription,
}: UseTeleprompterScrollOptions) => {
  const [selectedLevel, setSelectedLevel] = useState<SpeakingLevel>('BEGINNER');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [scrollSpeed, setScrollSpeed] = useState<number>(1.0);
  const [fontSize, setFontSize] = useState<'normal' | 'large'>('large');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activePauseCountdown, setActivePauseCountdown] = useState<number | null>(null);
  const [isPausedByTag, setIsPausedByTag] = useState<boolean>(false);
  const [activePauseId, setActivePauseId] = useState<number | null>(null);
  const [activeParaIndex, setActiveParaIndex] = useState<number>(0);
  const [focusPaddingTop, setFocusPaddingTop] = useState<number>(140);

  const teleprompterRef = useRef<HTMLDivElement | null>(null);
  const teleprompterWrapperRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number>(0);
  const pausedTagsHitRef = useRef<Set<number>>(new Set());
  const pauseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const speedRef = useRef<number>(scrollSpeed);
  const accumulatedScrollRef = useRef<number>(0);

  useEffect(() => {
    speedRef.current = scrollSpeed;
  }, [scrollSpeed]);

  const currentLevelContent = useMemo(() => {
    let raw = '';
    if (scriptData?.levels && scriptData.levels.length > 0) {
      const matched = scriptData.levels.find((l) => l.level === selectedLevel);
      if (matched?.content?.trim()) {
        raw = matched.content.trim();
      } else {
        const anyLevel = scriptData.levels.find((l) => l.content && l.content.trim().length > 0);
        if (anyLevel?.content) raw = anyLevel.content.trim();
      }
    }
    if (!raw && lessonDescription?.trim()) raw = lessonDescription.trim();
    if (!raw) raw = DEFAULT_FALLBACK_SCRIPT;

    return filterContentByLevel(raw, selectedLevel);
  }, [scriptData, selectedLevel, lessonDescription]);

  const cleanScriptForScoring = useMemo(() => {
    if (scriptData?.levels) {
      const matched = scriptData.levels.find((l) => l.level === selectedLevel);
      if (matched?.cleanScriptForScoring?.trim()) return matched.cleanScriptForScoring.trim();
      const anyLevel = scriptData.levels.find((l) => l.cleanScriptForScoring?.trim());
      if (anyLevel?.cleanScriptForScoring?.trim()) return anyLevel.cleanScriptForScoring.trim();
    }
    return currentLevelContent.replace(/\[[^\]]*\]/g, '').trim();
  }, [scriptData, selectedLevel, currentLevelContent]);

  const teleprompterItems = useMemo<TeleprompterCueItem[]>(() => {
    if (!currentLevelContent) return [];

    const rawLines = currentLevelContent.split('\n').map((l) => l.trim()).filter(Boolean);
    const items: TeleprompterCueItem[] = [];
    let pendingGuide: string | undefined;
    let pendingTone: string | undefined;

    for (const line of rawLines) {
      if (line.startsWith('[HƯỚNG DẪN:')) {
        if (selectedLevel === 'BEGINNER') {
          pendingGuide = line.replace(/\[HƯỚNG DẪN:\s*|\]/gi, '').trim();
        }
        continue;
      }
      if (line.startsWith('[GIỌNG ĐỌC:')) {
        if (selectedLevel !== 'ADVANCED') {
          pendingTone = line.replace(/\[GIỌNG ĐỌC:\s*|\]/gi, '').trim();
        }
        continue;
      }
      if (line.startsWith('[NGẮT NGHỈ:')) {
        if (selectedLevel === 'BEGINNER' && items.length > 0) {
          const m = line.match(/\[NGẮT NGHỈ:\s*(\d+)\s*giây\]/i);
          items[items.length - 1].pauseSeconds = m ? parseInt(m[1], 10) : 2;
        }
        continue;
      }

      let currentGuide = pendingGuide;
      pendingGuide = undefined;
      let currentTone = pendingTone;
      pendingTone = undefined;
      let textOnly = line;
      let linePause: number | undefined;

      textOnly = textOnly.replace(/\[NGẮT NGHỈ:\s*(\d+)\s*giây\]/gi, (_, s) => {
        if (selectedLevel === 'BEGINNER') linePause = parseInt(s, 10);
        return '';
      });
      textOnly = textOnly.replace(/\[HƯỚNG DẪN:[^\]]*\]/gi, (g) => {
        if (selectedLevel === 'BEGINNER' && !currentGuide) {
          currentGuide = g.replace(/\[HƯỚNG DẪN:\s*|\]/gi, '').trim();
        }
        return '';
      });
      textOnly = textOnly.replace(/\[GIỌNG ĐỌC:[^\]]*\]/gi, (t) => {
        if (selectedLevel !== 'ADVANCED' && !currentTone) {
          currentTone = t.replace(/\[GIỌNG ĐỌC:\s*|\]/gi, '').trim();
        }
        return '';
      });
      if (selectedLevel === 'ADVANCED') {
        textOnly = textOnly.replace(/\[[^\]]+\]/g, '');
      }

      textOnly = textOnly.trim();
      if (!textOnly) continue;

      const clauses = textOnly.match(/[^,.?!;]+(?:[,.?!;]+|$)/g) || [textOnly];
      const cleanedClauses = clauses.map((c) => c.trim()).filter(Boolean);

      cleanedClauses.forEach((clause, cIdx) => {
        items.push({
          id: items.length,
          text: clause,
          guide: cIdx === 0 ? currentGuide : undefined,
          tone: cIdx === 0 ? currentTone : undefined,
          pauseSeconds: cIdx === cleanedClauses.length - 1 ? linePause : undefined,
        });
        currentGuide = undefined;
        currentTone = undefined;
      });
    }

    return items;
  }, [currentLevelContent, selectedLevel]);

  const updateFocusPadding = useCallback(() => {
    const container = teleprompterRef.current;
    if (!container?.clientHeight) return;
    const focusLineBottom = container.clientHeight * 0.3 + 48;
    setFocusPaddingTop(Math.max(20, Math.round(focusLineBottom + 14)));
  }, []);

  useEffect(() => {
    updateFocusPadding();
    const t = setTimeout(updateFocusPadding, 50);
    return () => clearTimeout(t);
  }, [fontSize, selectedLevel, isFullscreen, teleprompterItems, updateFocusPadding]);

  useEffect(() => {
    const container = teleprompterRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => updateFocusPadding());
    observer.observe(container);
    return () => observer.disconnect();
  }, [updateFocusPadding]);

  useEffect(() => {
    if (!isPlaying || isPausedByTag) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const container = teleprompterRef.current;
    if (!container) return;

    accumulatedScrollRef.current = container.scrollTop;
    lastTimestampRef.current = performance.now();
    const BASE_SPEED = 0.55;

    const loop = (timestamp: number) => {
      const currentContainer = teleprompterRef.current;
      if (!currentContainer) return;

      const delta = timestamp - lastTimestampRef.current;
      lastTimestampRef.current = timestamp;
      const deltaFactor = delta > 0 && delta < 100 ? delta / 16.67 : 1;

      accumulatedScrollRef.current += BASE_SPEED * speedRef.current * deltaFactor;
      currentContainer.scrollTop = accumulatedScrollRef.current;

      const containerRect = currentContainer.getBoundingClientRect();
      const triggerLine = containerRect.top + containerRect.height * 0.3 + 24;

      if (currentContainer.scrollTop < 25) {
        setActiveParaIndex(0);
      } else {
        const lineEls = currentContainer.querySelectorAll<HTMLDivElement>('[data-line-id]');
        lineEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top <= triggerLine + 20 && rect.bottom >= triggerLine - 20) {
            setActiveParaIndex(Number(el.dataset.lineId || 0));
          }
        });
      }

      if (selectedLevel === 'BEGINNER') {
        const pauseEls = currentContainer.querySelectorAll<HTMLElement>('[data-pause-seconds]');
        for (let i = 0; i < pauseEls.length; i++) {
          const el = pauseEls[i];
          const tagId = Number(el.dataset.pauseId);
          if (pausedTagsHitRef.current.has(tagId)) continue;

          const rect = el.getBoundingClientRect();
          if (rect.top <= triggerLine && rect.bottom >= triggerLine - 40) {
            pausedTagsHitRef.current.add(tagId);
            const seconds = parseInt(el.dataset.pauseSeconds || '2', 10);
            setIsPausedByTag(true);
            setActivePauseId(tagId);
            setActivePauseCountdown(seconds);

            let remaining = seconds;
            if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
            pauseTimerRef.current = setInterval(() => {
              remaining -= 1;
              if (remaining <= 0) {
                if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
                setActivePauseCountdown(null);
                setActivePauseId(null);
                setIsPausedByTag(false);
                if (teleprompterRef.current) {
                  accumulatedScrollRef.current = teleprompterRef.current.scrollTop;
                }
              } else {
                setActivePauseCountdown(remaining);
              }
            }, 1000);
            return;
          }
        }
      }

      if (currentContainer.scrollTop + currentContainer.clientHeight >= currentContainer.scrollHeight - 5) {
        setIsPlaying(false);
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isPlaying, isPausedByTag, selectedLevel]);

  const resetTeleprompterState = useCallback(() => {
    setIsPlaying(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
    pausedTagsHitRef.current.clear();
    setActivePauseCountdown(null);
    setActivePauseId(null);
    setIsPausedByTag(false);
    setActiveParaIndex(0);
    accumulatedScrollRef.current = 0;
  }, []);

  const handleResetScroll = useCallback(() => {
    resetTeleprompterState();
    if (teleprompterRef.current) {
      teleprompterRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    updateFocusPadding();
  }, [resetTeleprompterState, updateFocusPadding]);

  const handleViewportScroll = useCallback(
    (target: HTMLDivElement) => {
      if (isPlaying) return;
      accumulatedScrollRef.current = target.scrollTop;
      if (target.scrollTop < 25) {
        setActiveParaIndex(0);
        return;
      }
      const containerRect = target.getBoundingClientRect();
      const triggerLine = containerRect.top + containerRect.height * 0.3 + 24;
      const lineEls = target.querySelectorAll<HTMLDivElement>('[data-line-id]');
      lineEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerLine + 20 && rect.bottom >= triggerLine - 20) {
          setActiveParaIndex(Number(el.dataset.lineId || 0));
        }
      });
    },
    [isPlaying]
  );

  const toggleFullscreen = useCallback(() => {
    if (!teleprompterWrapperRef.current) return;
    if (!document.fullscreenElement) {
      teleprompterWrapperRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (pauseTimerRef.current) clearInterval(pauseTimerRef.current);
    };
  }, []);

  return {
    selectedLevel,
    setSelectedLevel,
    isPlaying,
    setIsPlaying,
    scrollSpeed,
    setScrollSpeed,
    fontSize,
    setFontSize,
    isFullscreen,
    toggleFullscreen,
    activePauseCountdown,
    isPausedByTag,
    activePauseId,
    activeParaIndex,
    focusPaddingTop,
    teleprompterRef,
    teleprompterWrapperRef,
    teleprompterItems,
    cleanScriptForScoring,
    handleResetScroll,
    handleViewportScroll,
    resetTeleprompterState,
  };
};
