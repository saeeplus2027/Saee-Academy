import { Bell, CheckCheck, CheckCircle2, FileText, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AppNotification } from '../types/academy';
import { countUnreadNotifications, toJsDate } from '../utils/academyLogic';

interface NotificationBellProps {
  notifications: AppNotification[];
  readIds: ReadonlySet<string>;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onSelectNotification: (notification: AppNotification) => void;
}

export function NotificationBell({
  notifications,
  readIds,
  onMarkAsRead,
  onMarkAllAsRead,
  onSelectNotification,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const unreadCount = countUnreadNotifications(notifications, readIds);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        data-testid="notification-bell-button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={unreadCount > 0 ? `الإشعارات (${unreadCount} غير مقروء)` : 'الإشعارات'}
        aria-expanded={open}
        className="relative p-2 sm:p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -top-1.5 -left-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-700 dark:bg-sky-500 text-white dark:text-slate-950 text-[10px] font-bold font-mono-tabular flex items-center justify-center border-2 border-white dark:border-slate-950"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          data-testid="notification-panel"
          role="region"
          aria-label="قائمة الإشعارات"
          className="fixed inset-x-4 top-[4.25rem] sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                الإشعارات
              </h2>
              {unreadCount > 0 && (
                <span className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                  ({unreadCount} جديد)
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                data-testid="mark-all-notifications-read"
                onClick={() => onMarkAllAsRead()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>تحديد الكل كمقروء</span>
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Bell className="w-7 h-7 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  لا توجد إشعارات حالياً.
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  ستصلك التنبيهات هنا عند قبول اشتراكك أو إضافة ملفات جديدة في مكتبة الأسئلة.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = readIds.has(item.id);
                const createdDate = toJsDate(item.createdAt);
                const isSubApproval = item.type === 'subscription_approved';

                return (
                  <div
                    key={item.id}
                    data-testid={`notification-item-${item.id}`}
                    className={`p-3.5 transition-colors ${
                      isRead
                        ? 'bg-white dark:bg-slate-900'
                        : 'bg-blue-50/60 dark:bg-sky-950/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isSubApproval
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-100 dark:bg-sky-950/60 text-blue-700 dark:text-sky-400'
                        }`}
                      >
                        {isSubApproval ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </span>
                          {!isRead && (
                            <span className="w-2 h-2 rounded-full bg-blue-700 dark:bg-sky-400 shrink-0" aria-label="غير مقروء" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.message}
                        </p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectNotification(item);
                              setOpen(false);
                            }}
                            className="text-[11px] font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
                          >
                            {isSubApproval ? 'فتح المادة الآن' : 'فتح مكتبة الأسئلة'}
                          </button>

                          <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                            {!isRead && (
                              <button
                                type="button"
                                onClick={() => onMarkAsRead(item.id)}
                                className="hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                              >
                                تمييز كمقروء
                              </button>
                            )}
                            {createdDate && (
                              <span className="tabular-nums">
                                {createdDate.toLocaleDateString('ar-JO')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

interface NotificationToastProps {
  notification: AppNotification | null;
  onDismiss: () => void;
  onAction: (notification: AppNotification) => void;
}

export function NotificationToast({
  notification,
  onDismiss,
  onAction,
}: NotificationToastProps) {
  if (!notification) return null;
  const isSubApproval = notification.type === 'subscription_approved';

  return (
    <div
      role="status"
      data-testid="notification-toast"
      className="fixed bottom-4 left-4 right-4 sm:right-auto sm:w-96 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-4 flex items-start gap-3"
    >
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
          isSubApproval
            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
            : 'bg-blue-100 dark:bg-sky-950/60 text-blue-700 dark:text-sky-400'
        }`}
      >
        {isSubApproval ? <CheckCircle2 className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="text-xs font-bold text-slate-900 dark:text-white">
          {notification.title}
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {notification.message}
        </p>
        <div className="pt-1 flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onAction(notification);
              onDismiss();
            }}
            className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            {isSubApproval ? 'الانتقال للمادة' : 'فتح مكتبة الأسئلة'}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="إغلاق التنبيه"
        className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
