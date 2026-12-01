import type { Lesson } from '../../courses/types/lessonTypes';
import type { SpeakingScriptDto } from '../../courses/types/speakingTypes';
import {
  convertMediaToWav16k,
  isWavOrFlacFile,
  MAX_AI_PRACTICE_AUDIO_SIZE,
} from './speakingWavConverter';

interface BuildScriptTextParams {
  isOpenPrompt: boolean;
  promptContent?: string | null;
  fallbackTitle?: string | null;
  studentDraftNote: string;
  cleanScriptForScoring: string;
  originalContent?: string | null;
}

interface PreparePracticeAudioParams {
  activeMediaFormat: 'Audio' | 'Video';
  submissionMode: 'MIC' | 'UPLOAD';
  audioBlob: Blob | null;
  uploadedFile: File | null;
  uploadedVideoFile: File | null;
}

export interface AIPracticeTransferLocationState {
  fromTeleprompter: true;
  prefillScriptText: string;
  prefillAudioFile?: File;
  scriptId?: number;
}

/**
 * AIPracticePage checks `currentLesson.lessonType === 'ASSIGNMENT'` when `lessonId` is in the URL.
 * Only pass a lessonId that belongs to an ASSIGNMENT lesson (never a VIDEO/READING lessonId).
 */
export function resolveSpeakingAssignmentLessonId(
  lesson?: Lesson | null,
  activeScript?: SpeakingScriptDto | null
): number {
  if (lesson?.lessonType?.toUpperCase() === 'ASSIGNMENT' && lesson.lessonId > 0) {
    return lesson.lessonId;
  }

  if (activeScript?.lessonId && activeScript.lessonId > 0) {
    return activeScript.lessonId;
  }

  return 0;
}

export function buildAIPracticeTargetUrl(
  courseId: number,
  lessonId?: number,
  scriptId?: number
): string | null {
  if (lessonId && lessonId > 0) {
    return `/courses/${courseId}/lessons/${lessonId}/ai-practice`;
  }
  if (scriptId && scriptId > 0) {
    return `/courses/${courseId}/scripts/${scriptId}/ai-practice`;
  }
  return null;
}

export function buildAIPracticeScriptText({
  isOpenPrompt,
  promptContent,
  fallbackTitle,
  studentDraftNote,
  cleanScriptForScoring,
  originalContent,
}: BuildScriptTextParams): string {
  if (!isOpenPrompt) {
    return cleanScriptForScoring.trim() || originalContent?.trim() || fallbackTitle?.trim() || '';
  }

  const basePrompt = promptContent?.trim() || fallbackTitle?.trim() || '';
  const trimmedNote = studentDraftNote.trim();

  if (!trimmedNote) {
    return basePrompt;
  }

  return basePrompt
    ? `${basePrompt}\n\n[DÀN Ý CUE CARD CỦA BẠN]:\n${trimmedNote}`
    : trimmedNote;
}

export async function preparePracticeAudioForTransfer({
  activeMediaFormat,
  submissionMode,
  audioBlob,
  uploadedFile,
  uploadedVideoFile,
}: PreparePracticeAudioParams): Promise<File | null> {
  if (activeMediaFormat === 'Video') {
    if (!uploadedVideoFile) {
      return null;
    }
    return convertMediaToWav16k(uploadedVideoFile, 'ai-practice.wav');
  }

  const source =
    submissionMode === 'MIC'
      ? audioBlob ?? uploadedFile
      : uploadedFile ?? audioBlob;

  if (!source) {
    return null;
  }

  if (source instanceof File && isWavOrFlacFile(source)) {
    if (source.size === 0) {
      throw new Error('File âm thanh không được để trống.');
    }
    if (source.size > MAX_AI_PRACTICE_AUDIO_SIZE) {
      throw new Error('File âm thanh vượt quá giới hạn 20 MB.');
    }
    return source;
  }

  return convertMediaToWav16k(source, 'ai-practice.wav');
}

export function buildAIPracticeNavigationState(params: {
  prefillScriptText: string;
  prefillAudioFile?: File | null;
  scriptId?: number;
}): AIPracticeTransferLocationState {
  return {
    fromTeleprompter: true,
    prefillScriptText: params.prefillScriptText,
    ...(params.prefillAudioFile ? { prefillAudioFile: params.prefillAudioFile } : {}),
    ...(params.scriptId && params.scriptId > 0 ? { scriptId: params.scriptId } : {}),
  };
}
