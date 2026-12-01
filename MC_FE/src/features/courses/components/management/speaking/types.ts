export type SpeakingStatusFilter = 'ALL' | 'SUBMITTED' | 'PASSED' | 'FAILED' | 'GRADED';

export interface SpeakingAssignmentItem {
  lessonId: number;
  courseId: number;
  courseTitle: string;
  title: string;
  description?: string;
  durationMinutes: number;
  videoUrl?: string;
}

export interface SpeakingSubmissionStats {
  total: number;
  pending: number;
  passed: number;
  failed: number;
  avgScore: number;
}
