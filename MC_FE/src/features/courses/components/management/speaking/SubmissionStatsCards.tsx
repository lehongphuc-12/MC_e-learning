import React from 'react';
import { AlertCircle, Award, CheckCircle2, Clock, FileAudio } from 'lucide-react';
import { SpeakingSubmissionStats } from './types';

interface SubmissionStatsCardsProps {
  stats: SpeakingSubmissionStats;
}

export const SubmissionStatsCards: React.FC<SubmissionStatsCardsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 mt-6">
      <div className="bg-slate-800/60 backdrop-blur-md rounded-2xl p-4 border border-slate-700/60">
        <div className="text-xs font-medium text-slate-400 flex items-center justify-between">
          <span>Tổng bài nộp</span>
          <FileAudio className="w-4 h-4 text-blue-400" />
        </div>
        <div className="text-2xl font-black text-white mt-1">{stats.total}</div>
      </div>

      <div className="bg-amber-500/10 backdrop-blur-md rounded-2xl p-4 border border-amber-500/20">
        <div className="text-xs font-medium text-amber-300 flex items-center justify-between">
          <span>Chờ chấm</span>
          <Clock className="w-4 h-4 text-amber-400" />
        </div>
        <div className="text-2xl font-black text-amber-400 mt-1">{stats.pending}</div>
      </div>

      <div className="bg-emerald-500/10 backdrop-blur-md rounded-2xl p-4 border border-emerald-500/20">
        <div className="text-xs font-medium text-emerald-300 flex items-center justify-between">
          <span>Đã đạt (≥ 80)</span>
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="text-2xl font-black text-emerald-400 mt-1">{stats.passed}</div>
      </div>

      <div className="bg-rose-500/10 backdrop-blur-md rounded-2xl p-4 border border-rose-500/20">
        <div className="text-xs font-medium text-rose-300 flex items-center justify-between">
          <span>Chưa đạt (&lt; 80)</span>
          <AlertCircle className="w-4 h-4 text-rose-400" />
        </div>
        <div className="text-2xl font-black text-rose-400 mt-1">{stats.failed}</div>
      </div>

      <div className="bg-indigo-500/10 backdrop-blur-md rounded-2xl p-4 border border-indigo-500/20">
        <div className="text-xs font-medium text-indigo-300 flex items-center justify-between">
          <span>Điểm trung bình</span>
          <Award className="w-4 h-4 text-indigo-400" />
        </div>
        <div className="text-2xl font-black text-indigo-300 mt-1">{stats.avgScore} / 100</div>
      </div>
    </div>
  );
};
