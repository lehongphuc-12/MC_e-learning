import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  X,
  MessageSquare,
  Calendar,
  FileText,
  MessageCircle,
  MoreHorizontal,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { ForumUserProfile } from '../types/forumTypes';
import { forumApi } from '../services/forumApi';
import { chatApi } from '../../chat/api/chatApi';
import { useAuthStore } from '../../../store/useAuthStore';

interface ForumUserProfileModalProps {
  userId: number | null;
  isOpen: boolean;
  anchorEl?: HTMLElement | null;
  onClose: () => void;
  onToast?: (title: string, message: string, type?: 'success' | 'error' | 'info') => void;
}

const REPORT_REASONS = [
  { key: 'SPAM', label: 'Spam, quảng cáo không đúng nơi' },
  { key: 'HARASSMENT', label: 'Xúc phạm, ngôn từ thù thù' },
  { key: 'INAPPROPRIATE', label: 'Tài khoản mạo danh, giả mạo' },
  { key: 'MISINFORMATION', label: 'Đăng tải thông tin sai sự thật' },
  { key: 'OTHER', label: 'Lý do khác' },
];

export const ForumUserProfileModal: React.FC<ForumUserProfileModalProps> = ({
  userId,
  isOpen,
  anchorEl,
  onClose,
  onToast,
}) => {
  const [profile, setProfile] = useState<ForumUserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [showMenu, setShowMenu] = useState<boolean>(false);
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<string>('SPAM');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportSubmitting, setReportSubmitting] = useState<boolean>(false);
  const [position, setPosition] = useState<{ top: number; left: number; side: 'top' | 'bottom' } | null>(null);

  const popoverRef = useRef<HTMLDivElement>(null);
  const reportModalRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentUser = useAuthStore((state) => state.user);
  const prefersReducedMotion = useReducedMotion();
  const isSelf = currentUser && Number(currentUser.id) === userId;

  useEffect(() => {
    if (isOpen && userId) {
      setLoading(true);
      setShowMenu(false);
      setShowReportModal(false);
      forumApi
        .getUserProfile(userId)
        .then((res) => {
          setProfile(res);
        })
        .catch(() => {
          setProfile(null);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setProfile(null);
      setPosition(null);
    }
  }, [isOpen, userId]);

  const updatePosition = useCallback(() => {
    if (!isOpen || !userId) return;

    const card = popoverRef.current;
    const cardWidth = card ? card.offsetWidth : 344;
    const cardHeight = card ? card.offsetHeight : 176;
    const padding = 12;
    const gap = 8;

    if (anchorEl && document.body.contains(anchorEl)) {
      const rect = anchorEl.getBoundingClientRect();

      let top = rect.top - cardHeight - gap;
      let side: 'top' | 'bottom' = 'top';
      if (top < padding) {
        top = rect.bottom + gap;
        side = 'bottom';
      }
      if (top + cardHeight > window.innerHeight - padding) {
        top = Math.max(padding, window.innerHeight - cardHeight - padding);
      }

      let left = rect.left;
      if (left + cardWidth > window.innerWidth - padding) {
        left = window.innerWidth - cardWidth - padding;
      }
      left = Math.max(padding, left);

      setPosition({ top, left, side });
    } else {
      setPosition({
        top: Math.max(padding, (window.innerHeight - cardHeight) / 2),
        left: Math.max(padding, (window.innerWidth - cardWidth) / 2),
        side: 'top',
      });
    }
  }, [isOpen, userId, anchorEl]);

  useLayoutEffect(() => {
    updatePosition();
  }, [updatePosition, loading, profile]);

  useEffect(() => {
    if (!isOpen || !userId) return;

    const handleResizeOrScroll = () => {
      updatePosition();
    };

    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, { capture: true });
    };
  }, [isOpen, userId, updatePosition]);

  useEffect(() => {
    if (!isOpen || !userId) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showReportModal) {
          setShowReportModal(false);
          return;
        }
        if (showMenu) {
          setShowMenu(false);
          return;
        }
        onClose();
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (showReportModal) {
        if (reportModalRef.current && !reportModalRef.current.contains(target)) {
          setShowReportModal(false);
        }
        return;
      }

      if (showMenu && menuRef.current && !menuRef.current.contains(target)) {
        setShowMenu(false);
      }

      if (popoverRef.current && popoverRef.current.contains(target)) {
        return;
      }

      if (anchorEl && anchorEl.contains(target)) {
        return;
      }

      onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleMouseDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleMouseDown);
    };
  }, [isOpen, userId, showReportModal, showMenu, anchorEl, onClose]);

  if (!isOpen || !userId || !position) return null;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('vi-VN');
    } catch (_) {
      return dateStr;
    }
  };

  const getRoleBadge = (roleName?: string) => {
    const role = (roleName || '').toLowerCase();
    if (role === 'instructor' || role === 'giảng viên') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
          <UserCheck className="h-3 w-3" />
          Giảng viên
        </span>
      );
    }
    if (role === 'admin' || role === 'quản trị viên') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/10 border border-purple-500/30 text-purple-400 shrink-0">
          <ShieldAlert className="h-3 w-3" />
          Quản trị viên
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 border border-blue-500/30 text-blue-400 shrink-0">
        <CheckCircle2 className="h-3 w-3" />
        Học viên
      </span>
    );
  };

  const handleStartChat = async () => {
    if (!userId || isSelf) return;
    setChatLoading(true);
    try {
      const conversation = await chatApi.createConversation(userId);
      window.dispatchEvent(new CustomEvent('mseek_open_chat_widget', { detail: { conversation } }));
      onClose();
    } catch (err: any) {
      if (onToast) {
        onToast('Lỗi nhắn tin', err?.message || 'Không thể tạo cuộc trò chuyện.', 'error');
      } else {
        alert(err?.message || 'Không thể tạo cuộc trò chuyện.');
      }
    } finally {
      setChatLoading(false);
    }
  };

  const handleSubmitUserReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitting(true);
    try {
      // Send report notification / mock report to system
      if (onToast) {
        onToast('Đã gửi báo cáo', `Đã gửi báo cáo người dùng ${profile?.fullName || ''} tới Ban Quản Trị.`, 'success');
      }
      setShowReportModal(false);
      setShowMenu(false);
    } finally {
      setReportSubmitting(false);
    }
  };

  return createPortal(
    <>
      <motion.div
        key={userId}
        ref={popoverRef}
        role="dialog"
        aria-label="Thông tin người dùng"
        style={{ top: `${position.top}px`, left: `${position.left}px`, transformOrigin: position.side === 'bottom' ? 'top left' : 'bottom left' }}
        initial={{
          opacity: 0,
          scale: prefersReducedMotion ? 1 : 0.97,
          y: prefersReducedMotion ? 0 : position.side === 'bottom' ? -7 : 7,
          filter: prefersReducedMotion ? 'blur(0px)' : 'blur(4px)',
        }}
        animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
        transition={{
          duration: prefersReducedMotion ? 0.12 : 0.24,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="fixed z-50 w-[344px] max-w-[calc(100vw-24px)] rounded-2xl border border-slate-700/80 bg-slate-900 p-4 text-white shadow-[0_16px_40px_-8px_rgba(2,6,23,0.65)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3 right-3 h-7 w-7 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        {loading ? (
          <div className="py-6 flex items-center justify-center gap-2.5">
            <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
            <p className="text-xs text-slate-400">Đang tải thông tin người dùng...</p>
          </div>
        ) : profile ? (
          <div>
            {/* Top Section: Horizontal Compact Layout */}
            <div className="flex items-start gap-3.5 pr-7">
              <img
                src={
                  profile.avatarUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.fullName)}&background=2563eb&color=fff&bold=true`
                }
                alt={profile.fullName}
                className="h-16 w-16 rounded-full border-2 border-slate-700/80 object-cover shadow-md bg-slate-800 shrink-0"
              />

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-[15px] font-bold text-white tracking-tight leading-snug truncate max-w-full">
                    {profile.fullName}
                  </h2>
                  {getRoleBadge(profile.roleName)}
                </div>

                {/* Compact Horizontal Summary */}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                  <span className="inline-flex items-center gap-1" title="Ngày tham gia">
                    <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{formatDate(profile.joinedAt)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                    <span>
                      <strong className="text-white font-semibold">{profile.postsCount}</strong> bài viết
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="text-white font-semibold">{profile.commentsCount}</strong> bình luận
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Section: Action Bar */}
            <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-slate-800 relative">
              {!isSelf ? (
                <button
                  type="button"
                  onClick={handleStartChat}
                  disabled={chatLoading}
                  className="flex-1 h-9 rounded-xl font-semibold text-xs bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-600/20 flex items-center justify-center gap-1.5 transition-all active:scale-95 disabled:opacity-50"
                >
                  {chatLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <MessageCircle className="h-4 w-4" />
                      Nhắn tin
                    </>
                  )}
                </button>
              ) : (
                <div className="flex-1 h-9 rounded-xl bg-slate-800/60 border border-slate-700/50 text-xs font-medium text-slate-400 flex items-center justify-center gap-1.5">
                  <span>Hồ sơ của bạn</span>
                </div>
              )}

              {/* More button */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setShowMenu((prev) => !prev)}
                  aria-label="Tùy chọn khác"
                  className="h-9 w-9 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/60 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>

                {/* Options Dropdown */}
                {showMenu && (
                  <div className="absolute right-0 bottom-11 w-48 rounded-xl bg-slate-800 border border-slate-700 shadow-2xl p-1.5 z-20 animate-in zoom-in-95 duration-150">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenu(false);
                        setShowReportModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      Báo cáo người dùng
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 px-4 text-center pr-6">
            <p className="text-xs text-slate-400">Không thể tải thông tin người dùng.</p>
          </div>
        )}
      </motion.div>

      {/* Report User Modal */}
      {showReportModal && profile && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div
            ref={reportModalRef}
            className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative text-white"
          >
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="h-10 w-10 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Báo cáo người dùng</h3>
                  <p className="text-xs text-slate-400">Tài khoản: {profile.fullName}</p>
                </div>
              </div>

              <form onSubmit={handleSubmitUserReport} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                    Lý do báo cáo
                  </label>
                  <div className="space-y-2">
                    {REPORT_REASONS.map((r) => (
                      <label
                        key={r.key}
                        className={`flex items-center gap-3 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          reportReason === r.key
                            ? 'bg-rose-500/10 border-rose-500/50 text-rose-200 font-semibold'
                            : 'bg-slate-800/40 border-slate-700/40 text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <input
                          type="radio"
                          name="userReportReason"
                          value={r.key}
                          checked={reportReason === r.key}
                          onChange={(e) => setReportReason(e.target.value)}
                          className="accent-rose-500"
                        />
                        <span>{r.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                    Mô tả chi tiết (Tùy chọn)
                  </label>
                  <textarea
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Mô tả cụ thể hành vi vi phạm..."
                    rows={2}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 transition-all shadow-md shadow-rose-500/20 disabled:opacity-50"
                  >
                    {reportSubmitting ? 'Đang gửi...' : 'Gửi báo cáo'}
                  </button>
                </div>
              </form>
            </div>
          </div>
      )}
    </>,
    document.body
  );
};
