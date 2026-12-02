import { useState, useRef, useEffect, useCallback } from 'react';
import type { BackgroundMusicDto } from '../../courses/types/speakingTypes';
import { fetchAvailableBackgroundMusics } from './musicHelpers';

export interface UseBackgroundMusicOptions {
  scriptId?: number | null;
  lessonId?: number | null;
  defaultMusicId?: number | null;
  fallbackMusic?: BackgroundMusicDto | null;
}

export function useBackgroundMusic({
  scriptId,
  lessonId,
  defaultMusicId,
  fallbackMusic,
}: UseBackgroundMusicOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const volumeRef = useRef<number>(0.3);
  const isPlayingRef = useRef<boolean>(false);
  const hasUserChangedSelectionRef = useRef<boolean>(false);

  const [volume, setVolume] = useState<number>(0.3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [musics, setMusics] = useState<BackgroundMusicDto[]>([]);
  const [selectedMusicId, setSelectedMusicIdState] = useState<number | null>(defaultMusicId ?? null);

  // Reset user override when switching to a different speaking assignment
  useEffect(() => {
    hasUserChangedSelectionRef.current = false;
    setSelectedMusicIdState(defaultMusicId ?? null);
  }, [scriptId, lessonId]);

  // Sync instructor-configured default music once script details finish loading
  useEffect(() => {
    if (!hasUserChangedSelectionRef.current) {
      setSelectedMusicIdState(defaultMusicId ?? null);
    }
  }, [defaultMusicId]);

  const setSelectedMusicId = useCallback((id: number | null) => {
    hasUserChangedSelectionRef.current = true;
    setSelectedMusicIdState(id);
  }, []);

  const loadMusics = useCallback(async () => {
    try {
      const items = await fetchAvailableBackgroundMusics({
        scriptId,
        lessonId,
        fallbackMusic,
      });
      setMusics(items);
    } catch (err) {
      console.error('[BackgroundMusic] Lỗi khi tải danh sách nhạc:', err);
    }
  }, [scriptId, lessonId, fallbackMusic]);

  useEffect(() => {
    void loadMusics();
  }, [loadMusics]);

  useEffect(() => {
    const wasPlaying = isPlayingRef.current;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.src = '';
      audioRef.current = null;
    }

    if (!selectedMusicId) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      setIsLoading(false);
      return;
    }

    const music = musics.find((m) => m.musicId === selectedMusicId);
    if (!music || !music.audioUrl) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      setIsLoading(false);
      return;
    }

    const audio = new Audio(music.audioUrl);
    audio.loop = true;
    audio.onended = () => {
      audio.currentTime = 0;
      void audio.play().catch((err) => {
        console.warn('[BackgroundMusic] Fallback replay loop warning:', err);
      });
    };

    audio.volume = volumeRef.current;
    audioRef.current = audio;
    setIsLoading(true);

    const handleCanPlay = () => setIsLoading(false);
    const handleError = () => {
      console.error('[BackgroundMusic] Không thể tải file nhạc:', music.audioUrl);
      setIsLoading(false);
    };

    audio.addEventListener('canplaythrough', handleCanPlay, { once: true });
    audio.addEventListener('error', handleError, { once: true });

    if (wasPlaying) {
      audio.currentTime = 0;
      audio.play()
        .then(() => {
          setIsPlaying(true);
          isPlayingRef.current = true;
        })
        .catch((err) => {
          console.warn('[BackgroundMusic] Tự động phát nhạc mới bị chặn:', err);
          setIsPlaying(false);
          isPlayingRef.current = false;
        });
    } else {
      setIsPlaying(false);
      isPlayingRef.current = false;
    }

    return () => {
      audio.removeEventListener('canplaythrough', handleCanPlay);
      audio.removeEventListener('error', handleError);
    };
  }, [selectedMusicId, musics]);

  const play = useCallback(async () => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    try {
      await audioRef.current.play();
      setIsPlaying(true);
      isPlayingRef.current = true;
    } catch (err) {
      console.warn('[BackgroundMusic] Play() bị chặn hoặc đang load file:', err);
      setIsPlaying(false);
      isPlayingRef.current = false;
    }
  }, []);

  const pause = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, []);

  const changeVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    volumeRef.current = clamped;
    setVolume(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.onended = null;
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  return {
    musics,
    selectedMusicId,
    setSelectedMusicId,
    volume,
    changeVolume,
    isPlaying,
    isLoading,
    play,
    pause,
    refreshMusics: loadMusics,
  };
}
