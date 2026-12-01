// =============================================================================
// InstructorHeader.tsx  —  Dedicated Header for Instructor Portal
// =============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  PlusCircle,
  Eye,
  LogOut,
  UserCircle,
  ChevronDown,
  Mic2,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';
import { User } from '../types';

interface InstructorHeaderProps {
  user: User | null;
  onLogout: () => void;
}

export const InstructorHeader: React.FC<InstructorHeaderProps> = ({
  user,
  onLogout,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const currentPath = location.pathname;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header
      className="
        sticky top-0 z-40
        bg-slate-900 text-slate-100
        border-b border-slate-800 shadow-md
        max-md:w-full max-md:min-w-0
      "
    >
      <div
        className="
          max-w-7xl mx-auto
          px-4 sm:px-6 lg:px-8
          max-md:px-2.5
        "
      >
        <div
          className="
            flex items-center justify-between h-16
            max-md:h-14 max-md:gap-2
            max-md:min-w-0
          "
        >
          {/* Logo & Portal Badge */}
          <div
            className="
              flex items-center gap-8
              max-md:min-w-0
              max-md:flex-1
              max-md:gap-2
            "
          >
            <button
              onClick={() => navigate('/instructor')}
              className="
                flex items-center gap-3
                group cursor-pointer text-left
                max-md:min-w-0
                max-md:gap-2
                max-md:min-h-[44px]
              "
            >
              <div
                className="
                  w-9 h-9 rounded-xl
                  bg-gradient-to-tr
                  from-blue-600 to-blue-700
                  flex items-center justify-center
                  text-white shadow-md shadow-blue-600/30
                  group-hover:scale-105 transition-transform
                  max-md:w-8 max-md:h-8
                  max-md:shrink-0
                "
              >
                <Mic2 className="w-5 h-5 max-md:w-4 max-md:h-4" />
              </div>

              <div className="max-md:min-w-0">
                <div
                  className="
                    text-xl font-black tracking-tight
                    text-white leading-none
                    flex items-center gap-1.5
                    max-md:text-base
                    max-md:gap-1
                    max-md:flex-wrap
                  "
                >
                  MSEEK

                  <span
                    className="
                      text-xs px-2 py-0.5 rounded-md
                      bg-blue-500/20 text-blue-300
                      font-bold border border-blue-400/30
                      max-md:text-[9px]
                      max-md:px-1
                      max-md:whitespace-nowrap
                    "
                  >
                    Giảng Viên
                  </span>
                </div>

                <div
                  className="
                    text-[10px] font-medium
                    text-slate-400 tracking-wider
                    uppercase mt-0.5
                    max-md:text-[8px]
                    max-md:tracking-normal
                  "
                >
                  Instructor Portal
                </div>
              </div>
            </button>

            {/* Desktop Navigation Links (Only Instructor specific) */}
            <nav className="hidden md:flex items-center gap-1">
              <button
                onClick={() => navigate('/instructor')}
                className={`
                  px-3.5 py-2 rounded-xl
                  text-xs font-bold transition-all
                  cursor-pointer flex items-center gap-2
                  ${
                    currentPath === '/instructor' ||
                    currentPath === '/instructor/dashboard'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Tổng quan</span>
              </button>

              <button
                onClick={() => navigate('/instructor/courses')}
                className={`
                  px-3.5 py-2 rounded-xl
                  text-xs font-bold transition-all
                  cursor-pointer flex items-center gap-2
                  ${
                    currentPath === '/instructor/courses' ||
                    currentPath.includes('/lessons')
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <BookOpen className="w-4 h-4" />
                <span>Quản lý khóa học</span>
              </button>

              <button
                onClick={() =>
                  navigate('/instructor/speaking-submissions')
                }
                className={`
                  px-3.5 py-2 rounded-xl
                  text-xs font-bold transition-all
                  cursor-pointer flex items-center gap-2
                  ${
                    currentPath === '/instructor/speaking-submissions' ||
                    currentPath.includes('/speaking')
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <Mic2 className="w-4 h-4 text-cyan-400" />
                <span>Chấm bài nói (Speaking)</span>
              </button>

              <button
                onClick={() => navigate('/instructor/courses/new')}
                className={`
                  px-3.5 py-2 rounded-xl
                  text-xs font-bold transition-all
                  cursor-pointer flex items-center gap-2
                  ${
                    currentPath === '/instructor/courses/new'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }
                `}
              >
                <PlusCircle className="w-4 h-4 text-blue-400" />
                <span>Tạo khóa học mới</span>
              </button>
            </nav>
          </div>

          {/* Right Header Actions */}
          <div
            className="
              flex items-center gap-3
              max-md:shrink-0
              max-md:gap-1.5
            "
          >
            {/* Student View Shortcut */}
            <button
              onClick={() => navigate('/')}
              title="Xem giao diện học viên công khai"
              className="
                hidden sm:flex items-center gap-2
                px-3 py-1.5 rounded-xl
                bg-slate-800/80 hover:bg-slate-700
                text-slate-300 hover:text-white
                text-xs font-semibold
                border border-slate-700
                transition-all cursor-pointer
                max-md:hidden
              "
            >
              <Eye className="w-3.5 h-3.5 text-blue-400" />
              <span>Giao diện Học viên</span>
            </button>

            {/* User Dropdown */}
            {user && (
              <div
                className="relative max-md:shrink-0"
                ref={userMenuRef}
              >
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="
                    flex items-center gap-2.5
                    pl-2 pr-3 py-1.5
                    bg-slate-800 hover:bg-slate-700
                    rounded-full border border-slate-700
                    transition-all cursor-pointer
                    max-md:min-h-[44px]
                    max-md:min-w-[44px]
                    max-md:justify-center
                    max-md:px-2
                    max-md:gap-1
                  "
                >
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="
                      w-7 h-7 rounded-full object-cover
                      ring-2 ring-blue-500
                      max-md:w-6 max-md:h-6
                      max-md:shrink-0
                    "
                  />

                  <div className="hidden sm:block text-left max-md:hidden">
                    <div className="text-xs font-bold text-white leading-tight">
                      {user.name}
                    </div>

                    <div className="text-[10px] text-blue-400 font-semibold">
                      Giảng viên
                    </div>
                  </div>

                  <ChevronDown
                    className="
                      w-3.5 h-3.5 text-slate-400
                      max-md:shrink-0
                      max-md:w-3 max-md:h-3
                    "
                  />
                </button>

                {isUserMenuOpen && (
                  <div
                    className="
                      absolute right-0 mt-2 w-56
                      bg-slate-900 rounded-2xl shadow-2xl
                      border border-slate-800
                      py-2 z-50 text-slate-200
                      animate-fadeIn
                      max-md:w-56
                      max-md:max-w-[calc(100vw-80px)]
                      max-md:max-h-[70dvh]
                      max-md:overflow-y-auto
                      max-md:overscroll-contain
                    "
                  >
                    <div className="px-4 py-2 border-b border-slate-800">
                      <p
                        className="
                          text-xs font-bold text-white
                          max-md:break-words
                        "
                      >
                        {user.name}
                      </p>

                      <p
                        className="
                          text-[11px] text-slate-400 truncate
                          max-md:whitespace-normal
                          max-md:break-all
                        "
                      >
                        {user.email}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        navigate('/instructor');
                        setIsUserMenuOpen(false);
                      }}
                      className="
                        w-full text-left px-4 py-2.5
                        text-xs font-semibold text-slate-300
                        hover:bg-slate-800 hover:text-white
                        flex items-center gap-2.5
                        cursor-pointer
                        max-md:min-h-[44px]
                        max-md:text-sm
                      "
                    >
                      <LayoutDashboard
                        className="w-4 h-4 text-blue-400 max-md:shrink-0"
                      />

                      <span>Trang Bảng điều khiển</span>
                    </button>

                    <button
                      onClick={() => {
                        navigate('/instructor/courses');
                        setIsUserMenuOpen(false);
                      }}
                      className="
                        w-full text-left px-4 py-2.5
                        text-xs font-semibold text-slate-300
                        hover:bg-slate-800 hover:text-white
                        flex items-center gap-2.5
                        cursor-pointer
                        max-md:min-h-[44px]
                        max-md:text-sm
                      "
                    >
                      <BookOpen
                        className="w-4 h-4 text-emerald-400 max-md:shrink-0"
                      />

                      <span>Quản lý Khóa học</span>
                    </button>

                    <button
                      onClick={() => {
                        navigate('/profile');
                        setIsUserMenuOpen(false);
                      }}
                      className="
                        w-full text-left px-4 py-2.5
                        text-xs font-semibold text-slate-300
                        hover:bg-slate-800 hover:text-white
                        flex items-center gap-2.5
                        cursor-pointer
                        max-md:min-h-[44px]
                        max-md:text-sm
                      "
                    >
                      <UserCircle
                        className="w-4 h-4 text-blue-400 max-md:shrink-0"
                      />

                      <span>Hồ sơ cá nhân</span>
                    </button>

                    <div className="border-t border-slate-800 my-1" />

                    <button
                      onClick={() => {
                        onLogout();
                        setIsUserMenuOpen(false);
                      }}
                      className="
                        w-full text-left px-4 py-2.5
                        text-xs font-semibold text-rose-400
                        hover:bg-rose-500/10
                        flex items-center gap-2.5
                        cursor-pointer
                        max-md:min-h-[44px]
                        max-md:text-sm
                      "
                    >
                      <LogOut
                        className="w-4 h-4 text-rose-400 max-md:shrink-0"
                      />

                      <span>Đăng xuất</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="
                md:hidden p-2
                text-slate-400 hover:text-white
                hover:bg-slate-800 rounded-xl
                transition-colors
                max-md:min-h-[44px]
                max-md:min-w-[44px]
                max-md:flex
                max-md:items-center
                max-md:justify-center
                max-md:shrink-0
              "
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div
          className="
            md:hidden border-t border-slate-800
            bg-slate-900 px-4 pt-3 pb-6
            space-y-2 animate-fadeIn
            max-md:px-3
            max-md:max-h-[calc(100dvh-56px)]
            max-md:overflow-y-auto
            max-md:overscroll-contain
            max-md:pb-[max(24px,env(safe-area-inset-bottom))]
          "
        >
          <button
            onClick={() => {
              navigate('/instructor');
              setIsMobileMenuOpen(false);
            }}
            className="
              w-full text-left px-3 py-2.5
              rounded-xl text-xs font-bold
              flex items-center gap-2.5
              bg-blue-600 text-white
              max-md:min-h-[44px]
              max-md:text-sm
            "
          >
            <LayoutDashboard className="w-4 h-4 max-md:shrink-0" />
            <span>Bảng điều khiển Giảng viên</span>
          </button>

          <button
            onClick={() => {
              navigate('/instructor/courses');
              setIsMobileMenuOpen(false);
            }}
            className="
              w-full text-left px-3 py-2.5
              rounded-xl text-xs font-bold
              flex items-center gap-2.5
              bg-slate-800 text-slate-200
              max-md:min-h-[44px]
              max-md:text-sm
            "
          >
            <BookOpen
              className="w-4 h-4 text-emerald-400 max-md:shrink-0"
            />

            <span>Quản lý Khóa học</span>
          </button>

          <button
            onClick={() => {
              navigate('/instructor/speaking-submissions');
              setIsMobileMenuOpen(false);
            }}
            className="
              w-full text-left px-3 py-2.5
              rounded-xl text-xs font-bold
              flex items-center gap-2.5
              bg-slate-800 text-slate-200
              max-md:min-h-[44px]
              max-md:text-sm
            "
          >
            <Mic2
              className="w-4 h-4 text-cyan-400 max-md:shrink-0"
            />

            <span>Chấm bài nói (Speaking)</span>
          </button>

          <button
            onClick={() => {
              navigate('/instructor/courses/new');
              setIsMobileMenuOpen(false);
            }}
            className="
              w-full text-left px-3 py-2.5
              rounded-xl text-xs font-bold
              flex items-center gap-2.5
              bg-slate-800 text-slate-200
              max-md:min-h-[44px]
              max-md:text-sm
            "
          >
            <PlusCircle
              className="w-4 h-4 text-blue-400 max-md:shrink-0"
            />

            <span>Tạo khóa học mới</span>
          </button>

          <button
            onClick={() => {
              navigate('/');
              setIsMobileMenuOpen(false);
            }}
            className="
              w-full text-left px-3 py-2.5
              rounded-xl text-xs font-bold
              flex items-center gap-2.5
              bg-slate-800 text-slate-300
              max-md:min-h-[44px]
              max-md:text-sm
            "
          >
            <Eye
              className="w-4 h-4 text-indigo-400 max-md:shrink-0"
            />

            <span>Xem giao diện Học viên</span>
          </button>
        </div>
      )}
    </header>
  );
};