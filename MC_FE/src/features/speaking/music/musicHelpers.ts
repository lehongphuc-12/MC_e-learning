import { speakingApi } from '../../courses/api/speakingApi';
import type { BackgroundMusicDto } from '../../courses/types/speakingTypes';

export interface FetchBackgroundMusicsParams {
  scriptId?: number | null;
  lessonId?: number | null;
  fallbackMusic?: BackgroundMusicDto | null;
}

/**
 * Fetch available background musics for a speaking assignment.
 * Works uniformly across Scripted, OpenPrompt, and Video Submission assignments,
 * regardless of scope (LESSON, CHAPTER, or FINAL).
 */
export async function fetchAvailableBackgroundMusics({
  scriptId,
  lessonId,
  fallbackMusic,
}: FetchBackgroundMusicsParams): Promise<BackgroundMusicDto[]> {
  let items: BackgroundMusicDto[] = [];

  if (scriptId && scriptId > 0) {
    const res = await speakingApi.getMusicsForScript(scriptId);
    if (res.success && res.data) {
      items = res.data;
    }
  } else if (lessonId && lessonId > 0) {
    const res = await speakingApi.getMusicsForLesson(lessonId);
    if (res.success && res.data) {
      items = res.data;
    }
  }

  if (items.length === 0) {
    const defaultRes = await speakingApi.getDefaultMusics();
    if (defaultRes.success && defaultRes.data) {
      items = defaultRes.data;
    }
  }

  if (
    fallbackMusic &&
    fallbackMusic.musicId > 0 &&
    fallbackMusic.audioUrl &&
    !items.some((m) => m.musicId === fallbackMusic.musicId)
  ) {
    items = [...items, fallbackMusic];
  }

  return items;
}
