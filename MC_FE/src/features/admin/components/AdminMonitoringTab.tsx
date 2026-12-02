import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Cpu, Database, RefreshCw, Server } from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { SystemMonitoringStatus } from '../types/adminTypes';

const StatusBadge: React.FC<{ status?: string }> = ({ status }) => {
  const isOnline = status === 'Online';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
        isOnline
          ? 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30'
          : 'bg-rose-400/10 text-rose-300 ring-rose-400/30'
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          isOnline ? 'bg-emerald-400' : 'bg-rose-400'
        }`}
      />
      {isOnline ? 'Online' : 'Offline'}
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
      const message = err instanceof Error ? err.message : 'Không thể tải trạng thái hệ thống.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitoring();
  }, [fetchMonitoring]);

  return (
    <section className="p-4 md:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Giám Sát Hệ Thống</h2>
          <p className="text-sm text-slate-400 mt-1">
            Theo dõi trạng thái hoạt động và độ trễ của Backend API, Database và AI Service.
            {lastUpdated && <span className="ml-2 text-slate-500">Cập nhật lúc {lastUpdated}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchMonitoring}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {data?.hasCriticalIssue && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3.5 text-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
          <span className="text-sm font-semibold">
            Critical system issue detected. Immediate attention is required.
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Backend API Card */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-500/10 p-2.5 text-blue-400 ring-1 ring-blue-500/20">
                <Server className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Backend API</h3>
                <p className="text-xs text-slate-400">ASP.NET Core Runtime</p>
              </div>
            </div>
            <StatusBadge status={data?.backend.status} />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
            <div>
              <p className="text-xs text-slate-400">Uptime</p>
              <p className="text-lg font-semibold text-slate-100 mt-0.5">
                {data ? `${data.backend.uptimeMinutes} phút` : '--'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Memory Used</p>
              <p className="text-lg font-semibold text-slate-100 mt-0.5">
                {data ? `${data.backend.memoryUsedMb} MB` : '--'}
              </p>
            </div>
          </div>
        </div>

        {/* Database Card */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-500/10 p-2.5 text-indigo-400 ring-1 ring-indigo-500/20">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Database</h3>
                <p className="text-xs text-slate-400">PostgreSQL Connection</p>
              </div>
            </div>
            <StatusBadge status={data?.database.status} />
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <p className="text-xs text-slate-400">Response Time</p>
            <p className="text-lg font-semibold text-slate-100 mt-0.5">
              {data ? `${data.database.responseTimeMs} ms` : '--'}
            </p>
          </div>
        </div>

        {/* AI Service Card */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-purple-500/10 p-2.5 text-purple-400 ring-1 ring-purple-500/20">
                <Cpu className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">AI Service</h3>
                <p className="text-xs text-slate-400">Voice & AI Endpoint</p>
              </div>
            </div>
            <StatusBadge status={data?.aiService.status} />
          </div>

          <div className="pt-2 border-t border-slate-800/80">
            <p className="text-xs text-slate-400">Response Time</p>
            <p className="text-lg font-semibold text-slate-100 mt-0.5">
              {data ? `${data.aiService.responseTimeMs} ms` : '--'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
