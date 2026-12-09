import React from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { SystemLog } from '../../types/adminTypes';

interface RecentLogsCardProps {
  recentLogs: SystemLog[];
}

export const RecentLogsCard: React.FC<RecentLogsCardProps> = ({ recentLogs }) => {
  return (
    <section className="lg:col-span-4 h-full rounded-2xl bg-[var(--admin-bg-surface)] border border-[var(--admin-border)] p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between shrink-0">
        <h2 className="text-base font-bold text-[var(--admin-text-primary)] flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-500" />
          <span>Nhật ký hoạt động gần đây</span>
        </h2>
        <span className="text-[11px] text-[var(--admin-text-muted)] tabular-nums">
          {recentLogs.length} sự kiện
        </span>
      </div>

      <div className="flex-1 min-h-0 max-h-[340px] overflow-y-auto pr-1.5 admin-slim-scrollbar divide-y divide-[var(--admin-border)]">
        {recentLogs.length === 0 ? (
          <div className="py-12 text-center text-[var(--admin-text-muted)] text-xs">
            Chưa có nhật ký hoạt động nào gần đây.
          </div>
        ) : (
          recentLogs.slice(0, 10).map((log) => {
            const icon =
              log.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : log.type === 'warning' ? (
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
              );

            return (
              <div key={log.id} className="py-3 first:pt-0 last:pb-0 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-[var(--admin-text-primary)] min-w-0 flex-1">
                    {icon}
                    <span title={log.action} className="truncate">
                      {log.action}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--admin-text-muted)] tabular-nums shrink-0">
                    {log.timestamp.split(' ')[1] || log.timestamp}
                  </span>
                </div>
                <p className="text-[var(--admin-text-secondary)] leading-relaxed pl-6">
                  {log.details}
                </p>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
