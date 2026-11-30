import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Clock,
  FileText,
  Film,
  XCircle,
} from 'lucide-react';
import type {
  AppNotification,
  Course,
  StudentSubscription,
  SubscriptionRequest,
  UserProfile,
} from '../types/academy';
import { countUnreadNotifications, isSubscriptionActive, toJsDate } from '../utils/academyLogic';

interface StudentAccountViewProps {
  user: UserProfile;
  courses: Course[];
  subscriptions: StudentSubscription[];
  requests: SubscriptionRequest[];
  notifications: AppNotification[];
  readNotificationIds: ReadonlySet<string>;
  onMarkNotificationAsRead: (id: string) => void;
  onMarkAllNotificationsAsRead: () => void;
  onSelectNotification: (notification: AppNotification) => void;
  onOpenCourse: (courseId: string) => void;
  onBack: () => void;
}

export function StudentAccountView({
  user,
  courses,
  subscriptions,
  requests,
  notifications,
  readNotificationIds,
  onMarkNotificationAsRead,
  onMarkAllNotificationsAsRead,
  onSelectNotification,
  onOpenCourse,
  onBack,
}: StudentAccountViewProps) {
  const unreadCount = countUnreadNotifications(notifications, readNotificationIds);
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            حساب الطالب: {user.displayName}
          </h1>
          <p dir="ltr" className="text-xs text-slate-500 dark:text-slate-400 text-right">
            {user.email}
          </p>
        </div>
      </div>

      {/* Student In-App Notifications */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-700 dark:text-sky-400" />
            <span>الإشعارات والتنبيهات ({notifications.length})</span>
            {unreadCount > 0 && (
              <span className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                · {unreadCount} غير مقروء
              </span>
            )}
          </h2>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllNotificationsAsRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500 dark:text-slate-400">
            لا توجد إشعارات حالياً. ستصلك التنبيهات عند قبول اشتراكك أو توفر ملفات جديدة في مكتبة الأسئلة.
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {notifications.map((item) => {
              const isRead = readNotificationIds.has(item.id);
              const isSubApproval = item.type === 'subscription_approved';
              const createdDate = toJsDate(item.createdAt);
              return (
                <div
                  key={item.id}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isRead ? '' : 'bg-blue-50/50 dark:bg-sky-950/25'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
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
                    <div className="space-y-1">
                      <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{item.title}</span>
                        {!isRead && (
                          <span className="text-[11px] font-semibold text-blue-700 dark:text-sky-400">
                            · جديد
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                        {item.message}
                      </p>
                      {createdDate && (
                        <div className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                          {createdDate.toLocaleDateString('ar-JO')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationAsRead(item.id)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        تمييز كمقروء
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectNotification(item)}
                      className="px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-xs font-semibold cursor-pointer"
                    >
                      {isSubApproval ? 'فتح المادة' : 'مكتبة الأسئلة'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Subscriptions */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          المواد المشترك بها ({subscriptions.length})
        </h2>

        {subscriptions.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2">
            <Film className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              لا توجد اشتراكات مفعّلة في حسابك حالياً. تصفح التخصصات واختر المادة لطلب الاشتراك.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subscriptions.map((sub) => {
              const active = isSubscriptionActive(sub);
              const exp = toJsDate(sub.expiresAt);
              const linkedCourse = courses.find((c) => c.id === sub.courseId);
              return (
                <div
                  key={sub.id}
                  className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {linkedCourse?.title || sub.courseTitle}
                    </h3>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        active
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {active ? 'مفعّل' : 'منتهي'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>مدة العرض: {sub.durationMonths} أشهر</span>
                    </div>
                    {exp && (
                      <div className="tabular-nums">
                        ينتهي بتاريخ: {exp.toLocaleDateString('ar-JO')}
                      </div>
                    )}
                  </div>
                  {linkedCourse && (
                    <button
                      type="button"
                      onClick={() => onOpenCourse(linkedCourse.id)}
                      className="w-full py-2 px-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      دخول دروس المادة
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Subscription Requests History */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          سجل طلبات الاشتراك ({requests.length})
        </h2>
        {requests.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            لم تقم بإرسال أي طلب اشتراك حتى الآن.
          </p>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">المادة</th>
                    <th className="py-3 px-4 font-semibold">التخصص</th>
                    <th className="py-3 px-4 font-semibold">القيمة</th>
                    <th className="py-3 px-4 font-semibold">المدة</th>
                    <th className="py-3 px-4 font-semibold">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {requests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/40">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {req.courseTitle}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {req.majorName}
                      </td>
                      <td className="py-3 px-4 font-mono-tabular text-slate-700 dark:text-slate-200">
                        {req.price} د.أ
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {req.approvedMonths || req.requestedMonths} أشهر
                      </td>
                      <td className="py-3 px-4">
                        {req.status === 'approved' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>مقبول</span>
                          </span>
                        ) : req.status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 dark:text-red-400">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>مرفوض</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                            <Clock className="w-3.5 h-3.5" />
                            <span>قيد الانتظار</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
