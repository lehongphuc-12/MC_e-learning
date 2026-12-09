import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface WeekPickerPopoverProps {
  /** Monday of the currently selected ISO week (local Date at 00:00) */
  selectedWeekStart: Date;
  onSelectWeek: (weekStart: Date) => void;
  disabled?: boolean;
}

const VIETNAMESE_MONTH_NAMES = [
  'Tháng Một',
  'Tháng Hai',
  'Tháng Ba',
  'Tháng Tư',
  'Tháng Năm',
  'Tháng Sáu',
  'Tháng Bảy',
  'Tháng Tám',
  'Tháng Chín',
  'Tháng Mười',
  'Tháng Mười Một',
  'Tháng Mười Hai',
];

const SHORT_MONTH_LABELS = Array.from({ length: 12 }, (_, i) => `Thg${i + 1}`);
const WEEKDAY_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function getIsoWeekStart(d: Date): Date {
  const clean = startOfDay(d);
  const day = clean.getDay(); // 0 = Sun, 1 = Mon, ...
  const diff = day === 0 ? -6 : 1 - day;
  clean.setDate(clean.getDate() + diff);
  return clean;
}

export function addDays(d: Date, days: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function getIsoWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function formatShortDdMm(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export function formatApiDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const WeekPickerPopover: React.FC<WeekPickerPopoverProps> = ({
  selectedWeekStart,
  onSelectWeek,
  disabled = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'week' | 'monthYear'>('week');

  const today = useMemo(() => startOfDay(new Date()), []);
  const currentWeekStart = useMemo(() => getIsoWeekStart(today), [today]);

  const [viewYear, setViewYear] = useState<number>(selectedWeekStart.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(selectedWeekStart.getMonth());
  const [expandedYear, setExpandedYear] = useState<number>(selectedWeekStart.getFullYear());

  // Sync viewed month when popover opens
  useEffect(() => {
    if (isOpen) {
      setViewYear(selectedWeekStart.getFullYear());
      setViewMonth(selectedWeekStart.getMonth());
      setExpandedYear(selectedWeekStart.getFullYear());
      setMode('week');
    }
  }, [isOpen, selectedWeekStart]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectedWeekEnd = addDays(selectedWeekStart, 6);
  const selectedWeekNumber = getIsoWeekNumber(selectedWeekStart);
  const isAtCurrentWeek = selectedWeekStart.getTime() >= currentWeekStart.getTime();

  // Build 5 or 6 week rows covering the viewed month (Monday -> Sunday)
  const monthWeeks = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const lastOfMonth = new Date(viewYear, viewMonth + 1, 0);
    const gridStart = getIsoWeekStart(firstOfMonth);
    const gridEnd = addDays(getIsoWeekStart(lastOfMonth), 6);

    const rows: {
      weekStart: Date;
      weekNumber: number;
      isFuture: boolean;
      days: Date[];
    }[] = [];

    let cursor = gridStart;
    while (cursor.getTime() <= gridEnd.getTime()) {
      const days = Array.from({ length: 7 }, (_, i) => addDays(cursor, i));
      rows.push({
        weekStart: cursor,
        weekNumber: getIsoWeekNumber(cursor),
        isFuture: cursor.getTime() > currentWeekStart.getTime(),
        days,
      });
      cursor = addDays(cursor, 7);
    }
    return rows;
  }, [viewYear, viewMonth, currentWeekStart]);

  const yearOptions = useMemo(() => {
    const curY = today.getFullYear();
    return [curY - 1, curY, curY + 1];
  }, [today]);

  const canGoNextMonth =
    viewYear < today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth < today.getMonth());

  const handleShiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    if (
      delta > 0 &&
      (next.getFullYear() > today.getFullYear() ||
        (next.getFullYear() === today.getFullYear() && next.getMonth() > today.getMonth()))
    ) {
      return;
    }
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
    setExpandedYear(next.getFullYear());
  };

  const handleSelectWeekRow = (weekStart: Date, isFuture: boolean) => {
    if (isFuture || disabled) return;
    onSelectWeek(weekStart);
    setIsOpen(false);
  };

  const handleJumpToday = () => {
    if (disabled) return;
    onSelectWeek(currentWeekStart);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-1.5">
      {/* Nút < Lùi 1 tuần */}
      <button
        type="button"
        aria-label="Tuần trước"
        disabled={disabled}
        onClick={() => onSelectWeek(addDays(selectedWeekStart, -7))}
        className="w-8 h-8 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg-control)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-control-hover)] disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Trigger button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
          isOpen
            ? 'border-indigo-500/60 bg-indigo-500/10 text-[var(--admin-text-primary)]'
            : 'border-[var(--admin-border)] bg-[var(--admin-bg-control)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-control-hover)]'
        }`}
      >
        <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <span className="tabular-nums">
          Tuần {selectedWeekNumber} ({formatShortDdMm(selectedWeekStart)} -{' '}
          {formatShortDdMm(selectedWeekEnd)})
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[var(--admin-text-secondary)] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Nút > Tiến 1 tuần */}
      <button
        type="button"
        aria-label="Tuần sau"
        disabled={disabled || isAtCurrentWeek}
        onClick={() => {
          if (!isAtCurrentWeek) onSelectWeek(addDays(selectedWeekStart, 7));
        }}
        className="w-8 h-8 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-bg-control)] text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-control-hover)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Chọn tuần thống kê"
          className="absolute left-0 top-full mt-2 z-50 w-[328px] rounded-2xl border border-[var(--admin-border-strong)] bg-[var(--admin-bg-surface)] shadow-2xl p-4 space-y-3"
        >
          {/* Popover Header */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'week' ? 'monthYear' : 'week'))}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--admin-text-primary)] hover:text-indigo-400 transition-colors cursor-pointer"
            >
              <span>
                {VIETNAMESE_MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  mode === 'monthYear' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Tháng trước"
                onClick={() => handleShiftMonth(-1)}
                className="w-7 h-7 rounded-lg text-[var(--admin-text-secondary)] hover:bg-[var(--admin-bg-control)] hover:text-[var(--admin-text-primary)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Tháng sau"
                disabled={!canGoNextMonth}
                onClick={() => handleShiftMonth(1)}
                className="w-7 h-7 rounded-lg text-[var(--admin-text-secondary)] hover:bg-[var(--admin-bg-control)] hover:text-[var(--admin-text-primary)] disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {mode === 'week' ? (
            /* Chế độ A — Lưới chọn tuần */
            <div className="space-y-1.5">
              {/* Column Headers */}
              <div className="grid grid-cols-8 items-center text-[11px] font-semibold text-[var(--admin-text-muted)] pb-1">
                <div className="text-center border-r border-[var(--admin-border)] pr-1">
                  Tuần
                </div>
                {WEEKDAY_HEADERS.map((wd) => (
                  <div key={wd} className="text-center">
                    {wd}
                  </div>
                ))}
              </div>

              {/* Week Rows */}
              <div className="space-y-1">
                {monthWeeks.map((row) => {
                  const isSelected = isSameDay(row.weekStart, selectedWeekStart);
                  return (
                    <button
                      key={row.weekStart.toISOString()}
                      type="button"
                      disabled={row.isFuture}
                      onClick={() => handleSelectWeekRow(row.weekStart, row.isFuture)}
                      className={`w-full grid grid-cols-8 items-center py-1.5 rounded-lg text-xs tabular-nums transition-colors ${
                        row.isFuture
                          ? 'opacity-35 cursor-not-allowed'
                          : isSelected
                            ? 'bg-indigo-600 text-white font-semibold shadow-sm cursor-pointer'
                            : 'hover:bg-indigo-500/15 text-[var(--admin-text-primary)] cursor-pointer'
                      }`}
                    >
                      <div
                        className={`text-center font-semibold pr-1 border-r ${
                          isSelected
                            ? 'border-white/25 text-white'
                            : 'border-[var(--admin-border)] text-[var(--admin-text-secondary)]'
                        }`}
                      >
                        {row.weekNumber}
                      </div>

                      {row.days.map((d) => {
                        const isOutsideMonth = d.getMonth() !== viewMonth;
                        const isTodayCell = isSameDay(d, today);
                        return (
                          <div
                            key={d.toISOString()}
                            className={`text-center leading-6 ${
                              isSelected
                                ? 'text-white'
                                : isOutsideMonth
                                  ? 'text-[var(--admin-text-muted)] opacity-60'
                                  : isTodayCell
                                    ? 'font-bold text-indigo-400'
                                    : ''
                            }`}
                          >
                            {d.getDate()}
                          </div>
                        );
                      })}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Chế độ B — Bộ chọn Năm & Tháng */
            <div className="max-h-[260px] overflow-y-auto pr-1 admin-slim-scrollbar space-y-2">
              {yearOptions.map((yr) => {
                const isExpanded = expandedYear === yr;
                return (
                  <div
                    key={yr}
                    className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg-canvas)] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedYear(yr)}
                      className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-[var(--admin-text-primary)] hover:bg-[var(--admin-bg-hover)] transition-colors cursor-pointer"
                    >
                      <span>{yr}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-[var(--admin-text-secondary)] transition-transform ${
                          isExpanded ? 'rotate-180' : '-rotate-90'
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="grid grid-cols-4 gap-1.5 p-2.5 pt-1 border-t border-[var(--admin-border)]">
                        {SHORT_MONTH_LABELS.map((label, mIdx) => {
                          const isFutureMonth =
                            yr > today.getFullYear() ||
                            (yr === today.getFullYear() && mIdx > today.getMonth());
                          const isCurrentViewed = yr === viewYear && mIdx === viewMonth;

                          return (
                            <button
                              key={label}
                              type="button"
                              disabled={isFutureMonth}
                              onClick={() => {
                                if (isFutureMonth) return;
                                setViewYear(yr);
                                setViewMonth(mIdx);
                                setMode('week');
                              }}
                              className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                isFutureMonth
                                  ? 'opacity-30 cursor-not-allowed text-[var(--admin-text-muted)]'
                                  : isCurrentViewed
                                    ? 'bg-indigo-600 text-white shadow-xs cursor-pointer'
                                    : 'text-[var(--admin-text-secondary)] hover:bg-indigo-500/15 hover:text-[var(--admin-text-primary)] cursor-pointer'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer */}
          <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-end">
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-3 py-1 rounded-lg text-xs font-semibold text-indigo-400 hover:bg-indigo-500/15 border border-indigo-500/25 transition-colors cursor-pointer"
            >
              Tuần này
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
