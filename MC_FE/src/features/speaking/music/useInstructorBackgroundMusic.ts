import { useState, useRef, useEffect, useCallback } from 'react';
import { speakingApi } from '../../courses/api/speakingApi';
import type { BackgroundMusicDto } from '../../courses/types/speakingTypes';
import { fetchAvailableBackgroundMusics } from './musicHelpers';

export interface ToastNotifier {
  (title: string, message?: string, type?: 'success' | 'error' | 'info' | 'warning'): void;
}

export interface UseInstructorBackgroundMusicOptions {
  scriptId?: number | null;
  lessonId?: number | null;
  enabled?: boolean;
  onToast?: ToastNotifier;
}

export function useInstructorBackgroundMusic({
  scriptId,
  lessonId,
  enabled = true,
  onToast,
}: UseInstructorBackgroundMusicOptions) {
  const [selectedBackgroundMusicId, setSelectedBackgroundMusicId] = useState<number | null>(null);
  const [musics, setMusics] = useState<BackgroundMusicDto[]>([]);
  const [isLoadingMusics, setIsLoadingMusics] = useState<boolean>(false);
  const [previewPlayingId, setPreviewPlayingId] = useState<number | null>(null);
  const [uploadMusicTitle, setUploadMusicTitle] = useState<string>('');
  const [uploadMusicFile, setUploadMusicFile] = useState<File | null>(null);
  const [isUploadingMusic, setIsUploadingMusic] = useState<boolean>(false);

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicFileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadedCustomMusicsRef = useRef<BackgroundMusicDto[]>([]);

  const stopPreview = useCallback(() => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewPlayingId(null);
  }, []);

  const loadMusics = useCallback(async () => {
    if (!enabled) return;
    setIsLoadingMusics(true);
    try {
      const fetched = await fetchAvailableBackgroundMusics({ scriptId, lessonId });
      const merged = [...fetched];
      for (const custom of uploadedCustomMusicsRef.current) {
        if (!merged.some((m) => m.musicId === custom.musicId)) {
          merged.push(custom);
        }
      }
      setMusics(merged);
    } catch (err) {
      console.error('[InstructorBackgroundMusic] Lỗi khi tải danh sách nhạc:', err);
    } finally {
      setIsLoadingMusics(false);
    }
  }, [enabled, scriptId, lessonId]);

  useEffect(() => {
    if (enabled) {
      void loadMusics();
    } else {
      stopPreview();
    }
  }, [enabled, loadMusics, stopPreview]);

  useEffect(() => {
    return () => {
      stopPreview();
    };
  }, [stopPreview]);

  const handleTogglePreview = useCallback(
    (music: BackgroundMusicDto) => {
      if (previewPlayingId === music.musicId) {
        stopPreview();
        return;
      }

      stopPreview();
      const audio = new Audio(music.audioUrl);
      audio.volume = 0.5;
      previewAudioRef.current = audio;
      setPreviewPlayingId(music.musicId);
      audio.onended = () => setPreviewPlayingId(null);
      audio.play().catch((err) => {
        console.warn('[InstructorBackgroundMusic] Audio preview error:', err);
        setPreviewPlayingId(null);
      });
    },
    [previewPlayingId, stopPreview]
  );

  const handleUploadMusic = useCallback(async () => {
    if (!uploadMusicFile) {
      onToast?.('Thiếu tập tin', 'Vui lòng chọn file âm thanh (.mp3, .wav, .ogg)', 'warning');
      return;
    }

    const title = uploadMusicTitle.trim() || uploadMusicFile.name.replace(/\.[^/.]+$/, '');
    setIsUploadingMusic(true);

    try {
      const res = lessonId
        ? await speakingApi.uploadMusicForLesson(lessonId, uploadMusicFile, title)
        : await speakingApi.uploadMusic(uploadMusicFile, title);

      if (res.success && res.data) {
        const uploaded = res.data;
        uploadedCustomMusicsRef.current = [
          ...uploadedCustomMusicsRef.current.filter((m) => m.musicId !== uploaded.musicId),
          uploaded,
        ];
        setMusics((prev) =>
          prev.some((m) => m.musicId === uploaded.musicId) ? prev : [...prev, uploaded]
        );
        setSelectedBackgroundMusicId(uploaded.musicId);
        setUploadMusicTitle('');
        setUploadMusicFile(null);
        if (musicFileInputRef.current) {
          musicFileInputRef.current.value = '';
        }
        onToast?.('Tải lên thành công!', `Nhạc nền "${title}" đã được thêm và chọn cho bài nói.`, 'success');
      } else {
        onToast?.('Tải lên thất bại', res.message || 'Không thể tải nhạc nền.', 'error');
      }
    } catch (err: any) {
      onToast?.('Lỗi tải lên nhạc nền', err?.message || 'Đã xảy ra lỗi.', 'error');
    } finally {
      setIsUploadingMusic(false);
    }
  }, [uploadMusicFile, uploadMusicTitle, lessonId, onToast]);

  return {
    musics,
    isLoadingMusics,
    selectedBackgroundMusicId,
    setSelectedBackgroundMusicId,
    previewPlayingId,
    handleTogglePreview,
    stopPreview,
    uploadMusicTitle,
    setUploadMusicTitle,
    uploadMusicFile,
    setUploadMusicFile,
    isUploadingMusic,
    musicFileInputRef,
    handleUploadMusic,
    reloadMusics: loadMusics,
  };
}
