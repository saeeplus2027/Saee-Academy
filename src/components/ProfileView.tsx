import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  KeyRound,
  Layers,
  Mail,
  Phone,
  Play,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type {
  Course,
  CourseProgress,
  DegreeType,
  Major,
  SubscriptionRequest,
} from '../types/academy';
import { formatArabicDate, formatDegreeLabel } from '../utils/subscriptionSeason';

interface ProfileViewProps {
  majors: Major[];
  courses: Course[];
  subscriptions: SubscriptionRequest[];
  progressByCourseId: Map<string, CourseProgress>;
  onOpenPlayer: (course: Course) => void;
  onOpenCourseDetail: (course: Course) => void;
  onNavigateCatalog: () => void;
  onNavigateAllSubscriptions: () => void;
}

function getFriendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'كلمة المرور الحالية غير صحيحة.';
    case 'auth/weak-password':
      return 'كلمة المرور الجديدة ضعيفة؛ يرجى اختيار 6 أحرف أو أكثر.';
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مستخدم بالفعل لحساب آخر.';
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.';
    case 'auth/requires-recent-login':
      return 'لأسباب أمنية، يرجى إعادة تسجيل الدخول ثم المحاولة مرة أخرى.';
    case 'auth/too-many-requests':
      return 'تم إرسال عدة محاولات متكررة؛ يرجى الانتظار قليلاً ثم المحاولة.';
    case 'auth/operation-not-allowed':
      return 'تحديث البريد الإلكتروني يتطلب تفعيل تأكيد البريد من إعدادات المصادقة.';
    default:
      return err instanceof Error ? err.message : 'حدث خطأ غير متوقع، يرجى المحاولة لاحقاً.';
  }
}

export function ProfileView({
  majors,
  courses,
  subscriptions,
  progressByCourseId,
  onOpenPlayer,
  onOpenCourseDetail,
  onNavigateCatalog,
  onNavigateAllSubscriptions,
}: ProfileViewProps) {
  const {
    user,
    profile,
    isAdmin,
    resendVerification,
    refreshVerificationState,
    updateBasicProfile,
    changeUserPassword,
    requestEmailUpdate,
  } = useAuth();

  // Basic Info State
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [degreeType, setDegreeType] = useState<DegreeType | ''>(profile?.degreeType || '');
  const [universityMajor, setUniversityMajor] = useState(profile?.universityMajor || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Email Update State
  const [newEmail, setNewEmail] = useState('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState('');
  const [updatingEmail, setUpdatingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Password Update State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setPhone(profile?.phone || '');
    setDegreeType(profile?.degreeType || '');
    setUniversityMajor(profile?.universityMajor || '');
  }, [
    profile?.displayName,
    profile?.phone,
    profile?.degreeType,
    profile?.universityMajor,
    user?.displayName,
  ]);

  const activeSubscriptions = useMemo(() => {
    const now = new Date();
    return subscriptions
      .filter((sub) => {
        if (sub.status !== 'approved') return false;
        const exp = sub.expiresAt?.toDate ? sub.expiresAt.toDate() : null;
        return !exp || exp > now;
      })
      .sort((a, b) => {
        const tA = a.approvedAt?.toMillis?.() || a.updatedAt?.toMillis?.() || 0;
        const tB = b.approvedAt?.toMillis?.() || b.updatedAt?.toMillis?.() || 0;
        return tB - tA;
      });
  }, [subscriptions]);

  const userStats = useMemo(() => {
    const courseById = new Map(courses.map((c) => [c.id, c]));
    const approvedCourseIds = new Set<string>();
    let pendingCount = 0;

    for (const sub of subscriptions) {
      if (sub.status === 'approved') {
        approvedCourseIds.add(sub.courseId);
      } else if (sub.status === 'pending') {
        pendingCount += 1;
      }
    }

    let completedCoursesCount = 0;
    let totalSubscribedVideos = 0;

    for (const courseId of approvedCourseIds) {
      const courseObj = courseById.get(courseId);
      const videoCount = courseObj?.videoCount ?? 0;
      totalSubscribedVideos += videoCount;

      const prog = progressByCourseId.get(courseId);
      const isDone =
        Boolean(prog?.isCompleted) ||
        (videoCount > 0 && (prog?.completedLessonIds.length ?? 0) >= videoCount);
      if (isDone) {
        completedCoursesCount += 1;
      }
    }

    // Estimate 30 minutes of focused study per available lesson video
    const estimatedMinutes = totalSubscribedVideos * 30;
    const hours = Math.floor(estimatedMinutes / 60);
    const mins = estimatedMinutes % 60;
    const formattedStudyTime =
      estimatedMinutes === 0
        ? '0 ساعة'
        : hours > 0 && mins > 0
          ? `${hours} ساعة و ${mins} دقيقة`
          : hours > 0
            ? `${hours} ساعة`
            : `${mins} دقيقة`;

    return {
      subscribedCoursesCount: approvedCourseIds.size,
      activeCount: activeSubscriptions.length,
      pendingCount,
      completedCoursesCount,
      totalSubscribedVideos,
      formattedStudyTime,
    };
  }, [courses, subscriptions, progressByCourseId, activeSubscriptions.length]);

  const majorSuggestions = useMemo(() => {
    const filtered = degreeType
      ? majors.filter((m) => m.degreeType === degreeType)
      : majors;
    const names = new Set(filtered.map((m) => m.name));
    return Array.from(names);
  }, [majors, degreeType]);

  if (!user) return null;

  const hasPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  const providerLabel =
    profile?.provider === 'google.com'
      ? 'حساب Google'
      : profile?.provider === 'apple.com'
        ? 'حساب iCloud (Apple)'
        : 'البريد الإلكتروني وكلمة المرور';

  const createdDate = profile?.createdAt?.toDate
    ? profile.createdAt.toDate()
    : user.metadata?.creationTime
      ? new Date(user.metadata.creationTime)
      : null;

  const handleSaveBasicInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      await updateBasicProfile({
        displayName,
        phone,
        universityMajor,
        degreeType,
      });
      setProfileFeedback({
        type: 'success',
        text: 'تم حفظ بياناتك الشخصية وتخصصك الجامعي بنجاح.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حفظ التعديلات، حاول مجدداً.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) {
      setEmailFeedback({ type: 'error', text: 'يرجى إدخال البريد الإلكتروني الجديد.' });
      return;
    }
    if (newEmail.trim().toLowerCase() === (user.email || '').toLowerCase()) {
      setEmailFeedback({ type: 'error', text: 'البريد الجديد مطابق لبريدك الحالي.' });
      return;
    }
    setUpdatingEmail(true);
    setEmailFeedback(null);
    try {
      await requestEmailUpdate(newEmail, emailCurrentPassword);
      setNewEmail('');
      setEmailCurrentPassword('');
      setEmailFeedback({
        type: 'success',
        text: 'تم إرسال رابط تأكيد إلى بريدك الإلكتروني الجديد. افتح الرابط لإتمام التحديث ثم اضغط تحديث حالة الحساب.',
      });
    } catch (err) {
      setEmailFeedback({
        type: 'error',
        text: getFriendlyAuthError(err),
      });
    } finally {
      setUpdatingEmail(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordFeedback({ type: 'error', text: 'يرجى إدخال كلمة المرور الحالية.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordFeedback({
        type: 'error',
        text: 'يجب أن تتكون كلمة المرور الجديدة من 6 أحرف على الأقل.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        text: 'كلمة المرور الجديدة وتأكيدها غير متطابقين.',
      });
      return;
    }
    setUpdatingPassword(true);
    setPasswordFeedback(null);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        text: 'تم تغيير كلمة المرور بنجاح.',
      });
    } catch (err) {
      setPasswordFeedback({
        type: 'error',
        text: getFriendlyAuthError(err),
      });
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Mini User Statistics Dashboard */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              المواد المشترك فيها
            </span>
            <BookOpen className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {userStats.subscribedCoursesCount} مادة
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            نشطة حالياً: {userStats.activeCount}
            {userStats.pendingCount > 0 ? ` · قيد المراجعة: ${userStats.pendingCount}` : ''}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              الدورات المكتملة
            </span>
            <Award className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {userStats.completedCoursesCount} دورة
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {userStats.subscribedCoursesCount > 0
              ? `من أصل ${userStats.subscribedCoursesCount} مادة مشترك فيها`
              : 'أكمل دروس أي مادة لتظهر هنا'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              الوقت المقدر للمذاكرة
            </span>
            <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
            {userStats.formattedStudyTime}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            بناءً على {userStats.totalSubscribedVideos} فيديو متاح (30 د/فيديو)
          </p>
        </div>
      </div>

      {/* Page Header & Account Summary */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/70 flex items-center justify-center text-blue-700 dark:text-blue-300 shrink-0">
              <User className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                <span className="font-semibold text-blue-700 dark:text-blue-400">
                  {isAdmin ? 'حساب إدارة' : 'حساب طالب'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{providerLabel}</span>
                {createdDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">انضم في {formatArabicDate(createdDate)}</span>
                  </>
                )}
              </div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                {profile?.displayName || user.displayName || 'ملفي الشخصي'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5" dir="ltr">
                  <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  {user.email}
                </span>
                {profile?.universityMajor && (
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    <span>
                      {profile.universityMajor}
                      {profile.degreeType ? ` (${formatDegreeLabel(profile.degreeType)})` : ''}
                    </span>
                  </span>
                )}
                {profile?.phone && (
                  <span className="inline-flex items-center gap-1.5" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    {profile.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>البريد مؤكد</span>
              </span>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void resendVerification()}
                  className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50"
                >
                  إرسال رابط التأكيد
                </button>
                <button
                  type="button"
                  onClick={() => void refreshVerificationState()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-900 dark:bg-amber-600 text-white text-xs font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تحديث الحالة</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: Edit Basic Information */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-2.5 mb-5">
          <GraduationCap className="w-5 h-5 text-blue-700 dark:text-blue-400" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              البيانات الأساسية والتخصص الجامعي
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              قم بتحديث اسمك ورقم التواصل وتخصصك الدراسي لتسهيل التواصل وتفعيل الاشتراكات.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveBasicInfo} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                الاسم الكامل
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="أدخل اسمك الكامل"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                رقم الواتساب / الهاتف
              </label>
              <input
                type="tel"
                dir="ltr"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+962 7X XXX XXXX"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                الدرجة العلمية
              </label>
              <select
                value={degreeType}
                onChange={(e) => setDegreeType(e.target.value as DegreeType | '')}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              >
                <option value="">غير محدد</option>
                <option value="bachelor">بكالوريوس</option>
                <option value="diploma">دبلوم</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                التخصص الجامعي
              </label>
              <input
                type="text"
                list="university-majors-datalist"
                maxLength={120}
                value={universityMajor}
                onChange={(e) => setUniversityMajor(e.target.value)}
                placeholder="مثال: علم الحاسوب، هندسة البرمجيات..."
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <datalist id="university-majors-datalist">
                {majorSuggestions.map((majorName) => (
                  <option key={majorName} value={majorName} />
                ))}
              </datalist>
            </div>
          </div>

          {profileFeedback && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                profileFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              }`}
            >
              {profileFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{profileFeedback.text}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
            >
              {savingProfile ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </button>
          </div>
        </form>
      </div>

      {/* Section 2: Active Subscriptions History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                تاريخ اشتراكاتي النشطة ({activeSubscriptions.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                المواد المفعّلة حالياً على حسابك وتواريخ بدء وانتهاء كل اشتراك.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNavigateAllSubscriptions}
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
          >
            عرض سجل جميع الطلبات ({subscriptions.length})
          </button>
        </div>

        {activeSubscriptions.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <BookOpen className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              لا توجد اشتراكات نشطة على حسابك حالياً.
            </p>
            <button
              type="button"
              onClick={onNavigateCatalog}
              className="px-5 py-2 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
            >
              استعراض المواد المتاحة
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {activeSubscriptions.map((sub) => {
              const courseObj = courses.find((c) => c.id === sub.courseId) || null;
              const approvedDate = sub.approvedAt?.toDate ? sub.approvedAt.toDate() : null;
              const expiresDate = sub.expiresAt?.toDate ? sub.expiresAt.toDate() : null;
              const remainingDays = expiresDate
                ? Math.max(
                    0,
                    Math.ceil((expiresDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
                  )
                : null;
              const prog = progressByCourseId.get(sub.courseId);
              const totalLessons = courseObj?.videoCount ?? 0;
              const completedLessons = prog?.completedLessonIds.length ?? 0;
              const isCompleted =
                Boolean(prog?.isCompleted) ||
                (totalLessons > 0 && completedLessons >= totalLessons);
              const progressPct =
                isCompleted
                  ? 100
                  : totalLessons > 0
                    ? Math.min(100, Math.round((completedLessons / totalLessons) * 100))
                    : 0;

              return (
                <div
                  key={sub.id}
                  className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-blue-700 dark:text-blue-400">
                        {formatDegreeLabel(sub.degreeType)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{sub.majorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>المحاضر: {sub.instructorName}</span>
                      {isCompleted && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            مكتملة ✓
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {sub.courseTitle}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>تاريخ التفعيل: {formatArabicDate(approvedDate)}</span>
                      </span>
                      <span>المدة: {sub.grantedDurationLabel || `${sub.requestedDurationMonths} أشهر`}</span>
                      <span>
                        ينتهي في: {formatArabicDate(expiresDate)}
                        {remainingDays !== null ? ` (متبقي ${remainingDays} يوم)` : ''}
                      </span>
                    </div>
                    {totalLessons > 0 && (
                      <div className="pt-1 max-w-sm">
                        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                          <span>تقدم المشاهدة</span>
                          <span>
                            {completedLessons} / {totalLessons} فيديو ({progressPct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isCompleted
                                ? 'bg-emerald-600 dark:bg-emerald-500'
                                : 'bg-blue-700 dark:bg-blue-500'
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {courseObj && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenCourseDetail(courseObj)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        التفاصيل والتقييم
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPlayer(courseObj)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>دخول للشرح</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3: Email & Password Security Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Email Update Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تحديث البريد الإلكتروني
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void refreshVerificationState()}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              title="مزامنة البريد بعد تأكيد الرابط"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>مزامنة البريد</span>
            </button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
            البريد الحالي:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200" dir="ltr">
              {user.email}
            </span>
          </p>

          <form onSubmit={handleUpdateEmail} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                البريد الإلكتروني الجديد
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new.email@university.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            {hasPasswordProvider && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  كلمة المرور الحالية (للتأكيد)
                </label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={emailCurrentPassword}
                  onChange={(e) => setEmailCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            )}

            {emailFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                  emailFeedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                }`}
              >
                {emailFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{emailFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={updatingEmail}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
            >
              {updatingEmail ? 'جاري إرسال رابط التأكيد...' : 'إرسال رابط تحديث البريد'}
            </button>
          </form>
        </div>

        {/* Password Update Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              تغيير كلمة المرور
            </h2>
          </div>

          {hasPasswordProvider ? (
            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  كلمة المرور الحالية
                </label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  كلمة المرور الجديدة (6 أحرف فأكثر)
                </label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  تأكيد كلمة المرور الجديدة
                </label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              {passwordFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                    passwordFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                  }`}
                >
                  {passwordFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{passwordFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
              >
                {updatingPassword ? 'جاري التحديث...' : 'تحديث كلمة المرور'}
              </button>
            </form>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 text-xs text-slate-600 dark:text-slate-400 leading-relaxed space-y-2">
              <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
                <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>تسجيل الدخول مرتبط بمزود خارجي ({providerLabel})</span>
              </div>
              <p>
                حسابك مسجل عبر {providerLabel} ولا يستخدم كلمة مرور محلية في المنصة. لإدارة أو تغيير
                كلمة مرور حسابك، يرجى التعديل مباشرة من إعدادات الأمان في حسابك لدى المزود.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
