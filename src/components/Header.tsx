import { BookOpen, LogIn, LogOut, Menu, Moon, PhoneCall, ShieldCheck, Sun, User, X } from 'lucide-react';
import { useState } from 'react';
import type { AppNotification, UserProfile } from '../types/academy';
import { NotificationBell } from './NotificationCenter';

export type ActivePage = 'home' | 'courses' | 'question-bank' | 'course-detail' | 'my-account';

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  onOpenInquiry: () => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onSignOut: () => void;
  user: UserProfile | null;
  isAdmin: boolean;
  isDark: boolean;
  onToggleDark: () => void;
  showNotifications?: boolean;
  notifications: AppNotification[];
  readNotificationIds: ReadonlySet<string>;
  onMarkNotificationAsRead: (id: string) => void;
  onMarkAllNotificationsAsRead: () => void;
  onSelectNotification: (notification: AppNotification) => void;
}

export function Header({
  activePage,
  onNavigate,
  onOpenInquiry,
  onOpenAuth,
  onOpenAdmin,
  onSignOut,
  user,
  isAdmin,
  isDark,
  onToggleDark,
  showNotifications = false,
  notifications,
  readNotificationIds,
  onMarkNotificationAsRead,
  onMarkAllNotificationsAsRead,
  onSelectNotification,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = (isActive: boolean) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors pb-1 border-b-2 cursor-pointer ${
      isActive
        ? 'text-blue-700 dark:text-sky-400 border-blue-700 dark:border-sky-400'
        : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Brand Logo + Site Title */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 sm:gap-3 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
        >
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/sai_academy_logo_1796041918326.jpg`}
            alt="شعار سعي أكاديمي"
            referrerPolicy="no-referrer"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 bg-white"
          />
          <span className="font-display text-base sm:text-xl font-extrabold text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            سعي أكاديمي
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav aria-label="التنقل الرئيسي" className="hidden lg:flex items-center gap-7">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={navLinkClass(activePage === 'home')}
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className={navLinkClass(activePage === 'courses' || activePage === 'course-detail')}
          >
            التخصصات والمواد
          </button>
          <button
            type="button"
            onClick={() => onNavigate('question-bank')}
            className={navLinkClass(activePage === 'question-bank')}
          >
            مكتبة الأسئلة
          </button>
          <button
            type="button"
            onClick={onOpenInquiry}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-sky-400 transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <PhoneCall className="w-4 h-4" />
            <span>للاستفسار والاشتراك</span>
          </button>
        </nav>

        {/* Zone 3: Theme Toggle + Notifications + Primary Action */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {showNotifications && (
            <NotificationBell
              notifications={notifications}
              readIds={readNotificationIds}
              onMarkAsRead={onMarkNotificationAsRead}
              onMarkAllAsRead={onMarkAllNotificationsAsRead}
              onSelectNotification={onSelectNotification}
            />
          )}

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'}
            className="p-2 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 dark:border-sky-800 bg-blue-50 dark:bg-sky-950/60 text-blue-800 dark:text-sky-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-sky-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>صفحة الأدمن</span>
            </button>
          )}

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('my-account')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span className="max-w-[120px] truncate">{user.displayName}</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="تسجيل الخروج"
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="hidden sm:inline w-4 h-4" />
              <span>تسجيل الدخول</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="فتح قائمة التنقل"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 flex items-center gap-2"
          >
            <BookOpen className="w-4 h-4 text-blue-700 dark:text-sky-400" />
            <span>الرئيسية</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('courses');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 block"
          >
            التخصصات والمواد
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigate('question-bank');
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 block"
          >
            مكتبة الأسئلة
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenInquiry();
              setMobileMenuOpen(false);
            }}
            className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium text-blue-700 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/40 block"
          >
            للاستفسار والاشتراك
          </button>
          {user && (
            <button
              type="button"
              onClick={() => {
                onNavigate('my-account');
                setMobileMenuOpen(false);
              }}
              className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-900 block"
            >
              حسابي ({user.displayName})
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onOpenAdmin();
                setMobileMenuOpen(false);
              }}
              className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-semibold text-blue-700 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/40 block"
            >
              صفحة الأدمن المستقلة
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={() => {
                onSignOut();
                setMobileMenuOpen(false);
              }}
              className="w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 block"
            >
              تسجيل الخروج
            </button>
          )}
        </div>
      )}
    </header>
  );
}
