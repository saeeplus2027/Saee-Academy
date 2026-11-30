import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CourseDetailView } from './components/CourseDetailView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ActivePage } from './components/Header';
import { HomeAndCatalog } from './components/HomeAndCatalog';
import { InquiryModal } from './components/InquiryModal';
import { NotificationToast } from './components/NotificationCenter';
import { QuestionBankView } from './components/QuestionBankView';
import { StudentAccountView } from './components/StudentAccountView';
import {
  DEFAULT_INQUIRY_SETTINGS,
  SEED_COURSES,
  SEED_MAJORS,
  SEED_QUESTION_FILES,
} from './data/seedCatalog';
import { auth, signOutUser } from './firebase';
import {
  createSubscriptionRequest,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  saveCourseProgress,
  submitCourseRating,
  subscribeAdminData,
  subscribePublicCatalog,
  subscribeStudentData,
  syncUserProfile,
} from './services/academyService';
import type {
  AppNotification,
  Course,
  CourseRating,
  DegreeLevel,
  InquirySettings,
  Major,
  QuestionFile,
  StudentSubscription,
  SubscriptionRequest,
  UserProfile,
} from './types/academy';
import {
  getSeasonalSubscriptionInfo,
  isAdminEmail,
  toggleWatchedLesson,
} from './utils/academyLogic';

function AcademyAppContent() {
  const urlParams = new URLSearchParams(window.location.search);
  const initialAdminParam = urlParams.get('admin') === '1';
  const isDemoMode = urlParams.get('demo') === '1';
  const isDemoSubscribed = urlParams.get('subscribed') === '1';

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = window.localStorage.getItem('sai_theme');
    return saved === 'dark';
  });

  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAdminView, setIsAdminView] = useState(initialAdminParam);

  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(SEED_COURSES[0].id);
  const [selectedMajorId, setSelectedMajorId] = useState<string | 'all'>('all');
  const [degreeFilter, setDegreeFilter] = useState<'all' | DegreeLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);

  // Live Firestore collections (backed by seed defaults when empty)
  const [liveMajors, setLiveMajors] = useState<Major[]>([]);
  const [liveCourses, setLiveCourses] = useState<Course[]>([]);
  const [liveInquiry, setLiveInquiry] = useState<InquirySettings | null>(null);
  const [liveRatings, setLiveRatings] = useState<CourseRating[]>([]);
  const [demoRatings, setDemoRatings] = useState<CourseRating[]>([]);
  const [studentRequests, setStudentRequests] = useState<SubscriptionRequest[]>([]);
  const [studentSubscriptions, setStudentSubscriptions] = useState<StudentSubscription[]>([]);
  const [questionFiles, setQuestionFiles] = useState<QuestionFile[]>([]);
  const [adminRequests, setAdminRequests] = useState<SubscriptionRequest[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<AppNotification[]>([]);
  const [liveReadNotificationIds, setLiveReadNotificationIds] = useState<string[]>([]);
  const [demoReadNotificationIds, setDemoReadNotificationIds] = useState<string[]>([]);
  const [liveCourseProgress, setLiveCourseProgress] = useState<Record<string, number[]>>({});
  const [demoCourseProgress, setDemoCourseProgress] = useState<Record<string, number[]>>(() =>
    isDemoMode && isDemoSubscribed ? { [SEED_COURSES[0].id]: [1, 2, 3] } : {},
  );
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const knownNotifIdsRef = useRef<Set<string>>(new Set());
  const notifsHydratedRef = useRef(false);

  // Apply Dark Mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('sai_theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('sai_theme', 'light');
    }
  }, [isDark]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const adminStatus = isAdminEmail(fbUser.email, fbUser.emailVerified);
        setIsAdmin(adminStatus);
        setUserProfile({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'طالب سعي',
          email: fbUser.email || '',
          photoURL: fbUser.photoURL || undefined,
          provider: fbUser.providerData[0]?.providerId.includes('apple')
            ? 'apple'
            : fbUser.providerData[0]?.providerId.includes('google')
              ? 'google'
              : 'password',
          role: adminStatus ? 'admin' : 'student',
        });
        try {
          await syncUserProfile(fbUser);
        } catch {
          // Handled safely via ErrorBoundary / console
        }
      } else {
        setUserProfile(null);
        setIsAdmin(false);
        setStudentRequests([]);
        setStudentSubscriptions([]);
        setAdminRequests([]);
        setAdminUsers([]);
        setLiveNotifications([]);
        setLiveReadNotificationIds([]);
        setLiveCourseProgress({});
        setActiveToast(null);
        knownNotifIdsRef.current = new Set();
        notifsHydratedRef.current = false;
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Public catalog subscription
  useEffect(() => {
    const unsub = subscribePublicCatalog({
      onMajors: setLiveMajors,
      onCourses: setLiveCourses,
      onInquirySettings: setLiveInquiry,
      onCourseRatings: setLiveRatings,
    });
    return () => unsub();
  }, []);

  // Student or Admin data subscriptions (ONLY when authenticated)
  useEffect(() => {
    if (!authReady || !userProfile) return;
    if (isAdmin) {
      return subscribeAdminData({
        onRequests: setAdminRequests,
        onSubscriptions: setStudentSubscriptions,
        onQuestionFiles: setQuestionFiles,
        onUsers: setAdminUsers,
      });
    }
    return subscribeStudentData(userProfile.uid, {
      onRequests: setStudentRequests,
      onSubscriptions: setStudentSubscriptions,
      onQuestionFiles: setQuestionFiles,
      onNotifications: (items) => {
        setLiveNotifications(items);
        if (!notifsHydratedRef.current) {
          knownNotifIdsRef.current = new Set(items.map((n) => n.id));
          notifsHydratedRef.current = true;
          return;
        }
        const newlyArrived = items.find((n) => !knownNotifIdsRef.current.has(n.id));
        for (const item of items) {
          knownNotifIdsRef.current.add(item.id);
        }
        if (newlyArrived) {
          setActiveToast(newlyArrived);
        }
      },
      onReadNotificationIds: setLiveReadNotificationIds,
      onCourseProgress: setLiveCourseProgress,
    });
  }, [authReady, userProfile, isAdmin]);

  const effectiveMajors = liveMajors.length > 0 ? liveMajors : SEED_MAJORS;
  const effectiveCourses = liveCourses.length > 0 ? liveCourses : SEED_COURSES;
  const effectiveQuestionFiles =
    questionFiles.length > 0 ? questionFiles : SEED_QUESTION_FILES;
  const effectiveInquiry = liveInquiry || DEFAULT_INQUIRY_SETTINGS;

  const activeCourse = useMemo(
    () => effectiveCourses.find((c) => c.id === selectedCourseId) || effectiveCourses[0],
    [effectiveCourses, selectedCourseId],
  );

  const requireAuthOrRun = (reason: string, action: () => void) => {
    if (!userProfile && !isDemoMode) {
      setAuthReason(reason);
      setAuthModalOpen(true);
      return;
    }
    action();
  };

  const handleNavigate = (page: ActivePage) => {
    if (page === 'home') {
      setActivePage('home');
      return;
    }
    requireAuthOrRun(
      'يرجى تسجيل الدخول أو إنشاء حساب أولاً للوصول إلى المواد ومكتبة الأسئلة.',
      () => setActivePage(page),
    );
  };

  const handleOpenCourse = (courseId: string) => {
    requireAuthOrRun(
      'يرجى تسجيل الدخول أو إنشاء حساب لمشاهدة تفاصيل المادة ومعاينة الدرس الأول مجاناً.',
      () => {
        setSelectedCourseId(courseId);
        setActivePage('course-detail');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    );
  };

  const handleSubmitSubscriptionRequest = async (phone: string) => {
    if (!userProfile || !activeCourse) {
      setAuthModalOpen(true);
      return;
    }
    const seasonal = getSeasonalSubscriptionInfo();
    await createSubscriptionRequest({
      studentId: userProfile.uid,
      studentName: userProfile.displayName,
      studentEmail: userProfile.email,
      studentPhone: phone,
      course: activeCourse,
      requestedMonths: seasonal.months,
    });
  };

  const handleSubmitRating = async (rating: number, comment: string) => {
    if (!activeCourse) return;
    if (isDemoMode && isDemoSubscribed && !userProfile) {
      const demoId = `demo_${activeCourse.id}`;
      setDemoRatings((prev) => {
        const filtered = prev.filter((r) => r.id !== demoId);
        return [
          {
            id: demoId,
            courseId: activeCourse.id,
            studentId: 'demo',
            studentName: 'طالب مشترك (معاينة)',
            rating,
            comment,
            isPublished: true,
          },
          ...filtered,
        ];
      });
      return;
    }
    if (!userProfile) {
      setAuthModalOpen(true);
      return;
    }
    await submitCourseRating({
      courseId: activeCourse.id,
      studentId: userProfile.uid,
      studentName: userProfile.displayName,
      rating,
      comment,
    });
  };

  const combinedRatings = useMemo(
    () => [...demoRatings, ...liveRatings],
    [demoRatings, liveRatings],
  );

  const demoNotifications = useMemo<AppNotification[]>(() => {
    if (!isDemoMode || userProfile) return [];
    const items: AppNotification[] = [];
    if (isDemoSubscribed) {
      items.push({
        id: 'demo_notif_sub_approved',
        targetType: 'student',
        studentId: 'demo',
        type: 'subscription_approved',
        title: 'تم قبول طلب اشتراكك',
        message: 'تم تفعيل اشتراكك في مادة "برمجة C++ والبرمجة الكائنية" لمدة 4 أشهر بنجاح.',
        courseId: SEED_COURSES[0].id,
        courseTitle: SEED_COURSES[0].title,
        isPublished: true,
        createdAt: '2026-11-30T11:30:00Z',
      });
    }
    items.push({
      id: 'demo_notif_qfile_added',
      targetType: 'all_students',
      type: 'question_file_added',
      title: 'ملف جديد في مكتبة الأسئلة',
      message: 'تمت إضافة "تجميع أسئلة الفاينل المحدث 2026 (cpp_final_2026.pdf)" لمادة برمجة C++.',
      courseId: SEED_COURSES[0].id,
      courseTitle: SEED_COURSES[0].title,
      questionFileId: SEED_QUESTION_FILES[0].id,
      isPublished: true,
      createdAt: '2026-11-30T10:00:00Z',
    });
    return items;
  }, [isDemoMode, isDemoSubscribed, userProfile]);

  const effectiveNotifications = userProfile ? liveNotifications : demoNotifications;
  const effectiveReadNotificationIds = useMemo(
    () => new Set(userProfile ? liveReadNotificationIds : demoReadNotificationIds),
    [userProfile, liveReadNotificationIds, demoReadNotificationIds],
  );

  const handleMarkNotificationAsRead = (notificationId: string) => {
    if (userProfile) {
      setLiveReadNotificationIds((prev) =>
        prev.includes(notificationId) ? prev : [...prev, notificationId],
      );
      void markNotificationAsRead(userProfile.uid, notificationId);
      return;
    }
    if (isDemoMode) {
      setDemoReadNotificationIds((prev) =>
        prev.includes(notificationId) ? prev : [...prev, notificationId],
      );
    }
  };

  const handleMarkAllNotificationsAsRead = () => {
    const unreadIds = effectiveNotifications
      .filter((n) => !effectiveReadNotificationIds.has(n.id))
      .map((n) => n.id);
    if (unreadIds.length === 0) return;
    if (userProfile) {
      setLiveReadNotificationIds((prev) => Array.from(new Set([...prev, ...unreadIds])));
      void markAllNotificationsAsRead(userProfile.uid, unreadIds);
      return;
    }
    if (isDemoMode) {
      setDemoReadNotificationIds((prev) => Array.from(new Set([...prev, ...unreadIds])));
    }
  };

  const handleSelectNotification = (notification: AppNotification) => {
    handleMarkNotificationAsRead(notification.id);
    if (notification.type === 'subscription_approved' && notification.courseId) {
      handleOpenCourse(notification.courseId);
      return;
    }
    handleNavigate('question-bank');
  };

  const activeCourseWatchedLessons = useMemo(() => {
    if (!activeCourse) return [];
    const sourceMap = userProfile ? liveCourseProgress : demoCourseProgress;
    return sourceMap[activeCourse.id] || [];
  }, [activeCourse, userProfile, liveCourseProgress, demoCourseProgress]);

  const handleToggleWatchedLesson = (lessonNumber: number, forceWatched?: boolean) => {
    if (!activeCourse) return;
    if (userProfile) {
      const current = liveCourseProgress[activeCourse.id] || [];
      const next = toggleWatchedLesson(current, lessonNumber, activeCourse.videoCount, forceWatched);
      setLiveCourseProgress((prev) => ({ ...prev, [activeCourse.id]: next }));
      void saveCourseProgress(userProfile.uid, activeCourse.id, next, activeCourse.videoCount);
      return;
    }
    if (isDemoMode && isDemoSubscribed) {
      const current = demoCourseProgress[activeCourse.id] || [];
      const next = toggleWatchedLesson(current, lessonNumber, activeCourse.videoCount, forceWatched);
      setDemoCourseProgress((prev) => ({ ...prev, [activeCourse.id]: next }));
    }
  };

  // Independent Admin View (?admin=1 or Admin button)
  if (isAdminView) {
    return (
      <>
        <AdminDashboard
          isAdmin={isAdmin || (isDemoMode && initialAdminParam)}
          canQueryFirestore={isAdmin}
          user={userProfile}
          majors={effectiveMajors}
          courses={effectiveCourses}
          requests={isAdmin ? adminRequests : studentRequests}
          questionFiles={effectiveQuestionFiles}
          users={adminUsers}
          inquirySettings={effectiveInquiry}
          isDark={isDark}
          onToggleDark={() => setIsDark((prev) => !prev)}
          onExitAdmin={() => {
            setIsAdminView(false);
            window.history.replaceState({}, '', window.location.pathname);
          }}
          onOpenAuth={() => {
            setAuthReason('سجّل الدخول بحساب المشرف المعتمد للوصول إلى لوحة الإدارة.');
            setAuthModalOpen(true);
          }}
        />
        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          reasonMessage={authReason}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenInquiry={() => setInquiryModalOpen(true)}
        onOpenAuth={() => {
          setAuthReason(undefined);
          setAuthModalOpen(true);
        }}
        onOpenAdmin={() => setIsAdminView(true)}
        onSignOut={() => {
          void signOutUser();
          setActivePage('home');
        }}
        user={userProfile}
        isAdmin={isAdmin}
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        showNotifications={Boolean(userProfile) || isDemoMode}
        notifications={effectiveNotifications}
        readNotificationIds={effectiveReadNotificationIds}
        onMarkNotificationAsRead={handleMarkNotificationAsRead}
        onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
        onSelectNotification={handleSelectNotification}
      />

      <main className="flex-1">
        {(activePage === 'home' || activePage === 'courses') && (
          <HomeAndCatalog
            mode={activePage}
            user={userProfile || (isDemoMode ? { uid: 'demo', displayName: 'طالب تجريبي', email: 'demo@sai.edu', provider: 'google', role: 'student' } : null)}
            majors={effectiveMajors}
            courses={effectiveCourses}
            selectedMajorId={selectedMajorId}
            degreeFilter={degreeFilter}
            searchQuery={searchQuery}
            onSelectMajor={setSelectedMajorId}
            onChangeDegreeFilter={setDegreeFilter}
            onChangeSearchQuery={setSearchQuery}
            onOpenCourse={handleOpenCourse}
            onNavigateCourses={() => handleNavigate('courses')}
            onNavigateQuestionBank={() => handleNavigate('question-bank')}
            onOpenInquiry={() => setInquiryModalOpen(true)}
            onOpenAuth={() => {
              setAuthReason('سجّل دخولك أو أنشئ حساباً للوصول إلى كافة التخصصات والمواد.');
              setAuthModalOpen(true);
            }}
          />
        )}

        {activePage === 'course-detail' && activeCourse && (
          <CourseDetailView
            course={activeCourse}
            user={userProfile || (isDemoMode ? { uid: 'demo', displayName: 'طالب مشترك', email: 'demo@sai.edu', provider: 'google', role: 'student' } : null)}
            isAdmin={isAdmin}
            isDemoMode={isDemoMode}
            isDemoSubscribed={isDemoSubscribed}
            ratings={combinedRatings}
            watchedLessons={activeCourseWatchedLessons}
            subscription={studentSubscriptions.find((s) => s.courseId === activeCourse.id)}
            latestRequest={studentRequests.find((r) => r.courseId === activeCourse.id)}
            onBack={() => setActivePage('courses')}
            onOpenInquiry={() => setInquiryModalOpen(true)}
            onRequireAuth={() => {
              setAuthReason('سجّل دخولك لإرسال طلب اشتراك في المادة.');
              setAuthModalOpen(true);
            }}
            onSubmitSubscriptionRequest={handleSubmitSubscriptionRequest}
            onSubmitRating={handleSubmitRating}
            onToggleWatchedLesson={handleToggleWatchedLesson}
          />
        )}

        {activePage === 'question-bank' && (
          <QuestionBankView
            courses={effectiveCourses}
            questionFiles={effectiveQuestionFiles}
            onBack={() => setActivePage('home')}
          />
        )}

        {activePage === 'my-account' && userProfile && (
          <StudentAccountView
            user={userProfile}
            courses={effectiveCourses}
            subscriptions={studentSubscriptions}
            requests={studentRequests}
            notifications={effectiveNotifications}
            readNotificationIds={effectiveReadNotificationIds}
            onMarkNotificationAsRead={handleMarkNotificationAsRead}
            onMarkAllNotificationsAsRead={handleMarkAllNotificationsAsRead}
            onSelectNotification={handleSelectNotification}
            onOpenCourse={handleOpenCourse}
            onBack={() => setActivePage('home')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-8 px-4 sm:px-6 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}src/assets/images/sai_academy_logo_1796041918326.jpg`}
              alt="شعار سعي أكاديمي"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-md object-cover border border-slate-200 dark:border-slate-700"
            />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              سعي أكاديمي
            </span>
            <span>·</span>
            <span>منصة الشروحات الجامعية للبكالوريوس والدبلوم</span>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setInquiryModalOpen(true)}
              className="hover:text-blue-700 dark:hover:text-sky-400 font-medium cursor-pointer"
            >
              للاستفسار والاشتراك
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('question-bank')}
              className="hover:text-blue-700 dark:hover:text-sky-400 font-medium cursor-pointer"
            >
              مكتبة الأسئلة
            </button>
            <button
              type="button"
              onClick={() => setIsAdminView(true)}
              className="hover:text-blue-700 dark:hover:text-sky-400 font-medium cursor-pointer"
            >
              بوابة الإدارة
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        reasonMessage={authReason}
      />

      <InquiryModal
        isOpen={inquiryModalOpen}
        onClose={() => setInquiryModalOpen(false)}
        settings={effectiveInquiry}
      />

      <NotificationToast
        notification={activeToast}
        onDismiss={() => setActiveToast(null)}
        onAction={handleSelectNotification}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AcademyAppContent />
    </ErrorBoundary>
  );
}
