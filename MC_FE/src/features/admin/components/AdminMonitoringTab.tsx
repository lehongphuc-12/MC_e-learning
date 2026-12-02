import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Cpu, Database, RefreshCw, Server } from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { SystemMonitoringStatus } from '../types/adminTypes';

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const isOnline = status === 'Online';
  return (
    <span
      style={{
        backgroundColor: isOnline
          ? 'var(--admin-accent-emerald-bg)'
          : 'var(--admin-accent-rose-bg)',
        color: isOnline
          ? 'var(--admin-accent-emerald)'
          : 'var(--admin-accent-rose)',
      }}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border ${
        isOnline ? 'border-emerald-500/25' : 'border-rose-500/25'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isOnline ? 'bg-emerald-500' : 'bg-rose-500'
        }`}
      />
      {isOnline ? 'Hoạt động' : 'Ngoại tuyến'}
    </span>
  );
};

export const AdminMonitoringTab: React.FC = () => {
  const [data, setData] = useState<SystemMonitoringStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const fetchMonitoring = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await adminApi.getSystemMonitoring();
      setData(result);
      setLastUpdated(new Date().toLocaleTimeString('vi-VN'));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể tải trạng thái hệ thống.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitoring();
  }, [fetchMonitoring]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--admin-text-primary)] tracking-tight">
            Giám sát hệ thống
          </h1>
          <p className="text-sm text-[var(--admin-text-secondary)] mt-1">
            Theo dõi trạng thái hoạt động và độ trễ của Backend API, Database và AI Service.
            {lastUpdated && (
              <span className="ml-2 text-[var(--admin-text-muted)] tabular-nums">
                Cập nhật lúc {lastUpdated}
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchMonitoring}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-control)] hover:bg-[var(--admin-bg-control-hover)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--admin-text-primary)] disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {data?.hasCriticalIssue && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--admin-accent-rose-bg)',
            color: 'var(--admin-accent-rose)',
          }}
          className="flex items-center gap-3 rounded-xl border border-rose-500/30 px-4 py-3.5"
        >
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span className="text-sm font-semibold">
            Phát hiện sự cố nghiêm trọng trên hệ thống. Cần kiểm tra ngay.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--admin-accent-rose-bg)',
            color: 'var(--admin-accent-rose)',
          }}
          className="rounded-xl border border-rose-500/30 px-4 py-3 text-sm"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Backend API Card */}
        <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Server className="h-5 w-5 text-blue-500 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                  Backend API
                </h2>
                <p className="text-xs text-[var(--admin-text-secondary)]">
                  ASP.NET Core Runtime
                </p>
              </div>
            </div>
            <StatusBadge status={data?.backend.status} />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--admin-border)]">
            <div>
              <p className="text-xs text-[var(--admin-text-secondary)]">Thời gian chạy</p>
              <p className="text-lg font-bold text-[var(--admin-text-primary)] mt-0.5 tabular-nums">
                {data ? `${data.backend.uptimeMinutes} phút` : '--'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--admin-text-secondary)]">Bộ nhớ sử dụng</p>
              <p className="text-lg font-bold text-[var(--admin-text-primary)] mt-0.5 tabular-nums">
                {data ? `${data.backend.memoryUsedMb} MB` : '--'}
              </p>
            </div>
          </div>
        </div>

        {/* Database Card */}
        <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-indigo-500 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                  Database
                </h2>
                <p className="text-xs text-[var(--admin-text-secondary)]">
                  PostgreSQL Connection
                </p>
              </div>
            </div>
            <StatusBadge status={data?.database.status} />
          </div>

          <div className="pt-3 border-t border-[var(--admin-border)]">
            <p className="text-xs text-[var(--admin-text-secondary)]">Thời gian phản hồi</p>
            <p className="text-lg font-bold text-[var(--admin-text-primary)] mt-0.5 tabular-nums">
              {data ? `${data.database.responseTimeMs} ms` : '--'}
            </p>
          </div>
        </div>

        {/* AI Service Card */}
        <div className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-bg-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <Cpu className="h-5 w-5 text-purple-500 shrink-0" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--admin-text-primary)]">
                  AI Service
                </h2>
                <p className="text-xs text-[var(--admin-text-secondary)]">
                  Voice & AI Endpoint
                </p>
              </div>
            </div>
            <StatusBadge status={data?.aiService.status} />
          </div>

          <div className="pt-3 border-t border-[var(--admin-border)]">
            <p className="text-xs text-[var(--admin-text-secondary)]">Thời gian phản hồi</p>
            <p className="text-lg font-bold text-[var(--admin-text-primary)] mt-0.5 tabular-nums">
              {data ? `${data.aiService.responseTimeMs} ms` : '--'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
