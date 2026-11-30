import React, { useState } from 'react';
import { LogOut, Menu, Moon, ShieldCheck, Sun, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import academyLogo from '../assets/images/sai_academy_logo_1796038160323.jpg';

export type ActiveTab = 'home' | 'catalog' | 'questions' | 'subscriptions' | 'profile' | 'admin';

interface NavbarProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onOpenInquiry: () => void;
}

export function Navbar({ activeTab, onNavigate, onOpenInquiry }: NavbarProps) {
  const { user, profile, isAdmin, openAuthModal, requireAuth, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleProtectedNav = (tab: ActiveTab, reason: string) => {
    setMobileOpen(false);
    requireAuth(() => onNavigate(tab), reason);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Logo + Single-line Wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onNavigate('home');
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
        >
          <img
            src={academyLogo}
            alt="شعار سعي أكاديمي"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white shrink-0"
          />
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap shrink-0">
            سعي أكاديمي
          </span>
        </button>

        {/* Zone 2: 4-5 Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-white ${
              activeTab === 'home'
                ? 'text-blue-700 dark:text-blue-400 font-semibold border-b-2 border-blue-700 dark:border-blue-400'
                : ''
            }`}
          >
            الرئيسية
          </button>

          <button
            type="button"
            onClick={() =>
              handleProtectedNav(
                'catalog',
                'سجّل دخولك لتصفح التخصصات (دبلوم وبكالوريوس) والبحث عن المواد الجامعية.',
              )
            }
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-white ${
              activeTab === 'catalog'
                ? 'text-blue-700 dark:text-blue-400 font-semibold border-b-2 border-blue-700 dark:border-blue-400'
                : ''
            }`}
          >
            التخصصات والمواد
          </button>

          <button
            type="button"
            onClick={() =>
              handleProtectedNav(
                'questions',
                'سجّل دخولك للوصول إلى مكتبة الأسئلة وملفات الامتحانات.',
              )
            }
            className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-slate-900 dark:hover:text-white ${
              activeTab === 'questions'
                ? 'text-blue-700 dark:text-blue-400 font-semibold border-b-2 border-blue-700 dark:border-blue-400'
                : ''
            }`}
          >
            مكتبة الأسئلة
          </button>

          <button
            type="button"
            onClick={onOpenInquiry}
            className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-blue-700 dark:hover:text-blue-400"
          >
            للاستفسار والاشتراك
          </button>

          {user && isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 transition-colors hover:text-blue-700 dark:hover:text-blue-400 ${
                activeTab === 'admin'
                  ? 'text-blue-700 dark:text-blue-400 font-semibold border-b-2 border-blue-700 dark:border-blue-400'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>لوحة الأدمن</span>
            </button>
          )}
        </nav>

        {/* Zone 3: Theme Toggle + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'التبديل للنمط الفاتح' : 'التبديل للنمط المظلم'}
            title={theme === 'dark' ? 'النمط الفاتح' : 'النمط المظلم'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'profile'
                    ? 'border-blue-700 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[110px] truncate inline-block align-bottom">
                  {profile?.displayName || user.displayName || 'ملفي الشخصي'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('subscriptions')}
                className={`text-xs font-medium px-3 py-2 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'subscriptions'
                    ? 'border-blue-700 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                اشتراكاتي
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                title="تسجيل الخروج"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="hidden md:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-700 dark:bg-blue-600 text-white text-sm font-medium hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              تسجيل الدخول
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="القائمة"
            className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('home');
            }}
            className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            الرئيسية
          </button>
          <button
            type="button"
            onClick={() =>
              handleProtectedNav(
                'catalog',
                'سجّل دخولك لتصفح التخصصات والمواد الجامعية.',
              )
            }
            className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            التخصصات والمواد
          </button>
          <button
            type="button"
            onClick={() =>
              handleProtectedNav(
                'questions',
                'سجّل دخولك للوصول إلى مكتبة الأسئلة.',
              )
            }
            className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            مكتبة الأسئلة
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenInquiry();
            }}
            className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            للاستفسار والاشتراك
          </button>
          {user && (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('profile');
                }}
                className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                ملفي الشخصي
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onNavigate('subscriptions');
                }}
                className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                اشتراكاتي
              </button>
            </>
          )}
          {user && isAdmin && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('admin');
              }}
              className="block w-full text-right px-3 py-2.5 rounded-lg text-sm font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60"
            >
              لوحة الأدمن المستقلة
            </button>
          )}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logout();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium"
              >
                تسجيل الخروج ({profile?.displayName || user.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-700 dark:bg-blue-600 text-white text-sm font-medium"
              >
                تسجيل الدخول / إنشاء حساب
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
