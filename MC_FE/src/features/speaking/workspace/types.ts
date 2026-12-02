import type { Lesson } from '../../courses/types/lessonTypes';
import type { SpeakingLevel, SpeakingScriptDto } from '../../courses/types/speakingTypes';

export interface LearnerSpeakingWorkspaceProps {
  lesson?: Lesson | null;
  courseId: number;
  onMarkComplete?: (lessonId: number) => void;
  scriptOverride?: SpeakingScriptDto | null;
}

export const SPEAKING_LEVEL_TABS: Array<{
  key: SpeakingLevel;
  icon: string;
  label: string;
  desc: string;
}> = [
  {
    key: 'BEGINNER',
    icon: '🌱',
    label: 'Dễ (Beginner)',
    desc: 'Kèm đầy đủ hướng dẫn & nhịp thở',
  },
  {
    key: 'INTERMEDIATE',
    icon: '⚡',
    label: 'Trung bình (Intermediate)',
    desc: 'Gợi ý ngữ điệu & điểm nhấn',
  },
  {
    key: 'ADVANCED',
    icon: '🔥',
    label: 'Chuyên nghiệp (Advanced)',
    desc: 'Kịch bản thuần, thử thách phản xạ',
  },
];
