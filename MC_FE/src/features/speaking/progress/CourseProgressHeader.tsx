import React from 'react';

interface CourseProgressHeaderProps {
  completionPercentage: number;
}

export const CourseProgressHeader: React.FC<CourseProgressHeaderProps> = ({
  completionPercentage,
}) => {
  return (
    <div className="flex shrink-0 whitespace-nowrap items-center gap-2 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs text-slate-700 font-semibold">
      <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-blue-600 h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(100, completionPercentage)}%`,
          }}
        />
      </div>

      <span className="text-[11px] text-blue-700 font-black">
        {completionPercentage}%
      </span>
    </div>
  );
};
