import React from 'react';
import { SpeakingAssignmentStatsSummary } from './useInstructorSpeakingAssignments';

interface SpeakingAssignmentStatsProps {
  stats: SpeakingAssignmentStatsSummary;
  cardClass: string;
}

export const SpeakingAssignmentStats: React.FC<SpeakingAssignmentStatsProps> = ({ stats, cardClass }) => {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div className={`${cardClass} p-4`}>
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tổng bài nói</p>
        <p className="mt-1 text-2xl font-black text-slate-900">{stats.total}</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Trong các khóa học của bạn</p>
      </div>
      <div className={`${cardClass} p-4`}>
        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-500">Bài học hằng ngày</p>
        <p className="mt-1 text-2xl font-black text-sky-700">{stats.lessonCount}</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Gắn theo bài học</p>
      </div>
      <div className={`${cardClass} p-4`}>
        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Theo chương</p>
        <p className="mt-1 text-2xl font-black text-amber-700">{stats.chapterCount}</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Đánh giá từng chương</p>
      </div>
      <div className={`${cardClass} p-4`}>
        <p className="text-[11px] font-bold uppercase tracking-wider text-purple-500">Tổng cuối khóa</p>
        <p className="mt-1 text-2xl font-black text-purple-700">{stats.finalCount}</p>
        <p className="text-[10px] text-slate-500 mt-0.5">Bài thi tốt nghiệp</p>
      </div>
    </div>
  );
};
