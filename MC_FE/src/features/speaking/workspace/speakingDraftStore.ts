export interface SpeakingDraft {
  audioBlob?: Blob | null;
  uploadedFile?: File | null;
  videoFile?: File | null;
  submissionMode: 'MIC' | 'UPLOAD';
  activeMediaFormat: 'Audio' | 'Video';
  note: string;
  duration: number;
}

const draftMap = new Map<string, SpeakingDraft>();

export function getSpeakingDraftKey(scriptId?: number | null, lessonId?: number | null): string | null {
  if (scriptId && scriptId > 0) return `script:${scriptId}`;
  if (lessonId && lessonId > 0) return `lesson:${lessonId}`;
  return null;
}

export const speakingDraftStore = {
  get(key: string): SpeakingDraft | undefined {
    return draftMap.get(key);
  },
  set(key: string, draft: SpeakingDraft): void {
    draftMap.set(key, draft);
  },
  delete(key: string): void {
    draftMap.delete(key);
  },
};
