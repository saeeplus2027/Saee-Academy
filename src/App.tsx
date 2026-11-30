import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Heart,
  Layers,
  Lock,
  MessageCircle,
  Play,
  PlayCircle,
  Search,
  Star,
  UserCheck,
  Video,
} from 'lucide-react';
import heroUniversityStudy from './assets/images/hero_university_study_1796038161341.jpg';
import academyLogo from './assets/images/sai_academy_logo_1796038160323.jpg';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CourseDetailModal } from './components/CourseDetailModal';
import { CoursePlayerModal } from './components/CoursePlayerModal';
import { InquiryModal } from './components/InquiryModal';
import { Navbar, type ActiveTab } from './components/Navbar';
import { ProfileView } from './components/ProfileView';
import { QuestionLibraryView } from './components/QuestionLibraryView';
import { useAuth } from './contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import type {
  Course,
  CourseProgress,
  CourseReview,
  DegreeType,
  FavoriteCourse,
  InquirySettings,
  Major,
  QuestionItem,
  SubscriptionRequest,
} from './types/academy';
import {
  formatArabicDate,
  formatDegreeLabel,
  getSeasonalSubscriptionInfo,
  sanitizeText,
} from './utils/subscriptionSeason';

export default function App() {
  const { user, isAuthReady, isAdmin, openAuthModal, requireAuth } = useAuth();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  // Firestore synced state
  const [majors, setMajors] = useState<Major[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [questionItems, setQuestionItems] = useState<QuestionItem[]>([]);
  const [mySubscriptions, setMySubscriptions] = useState<SubscriptionRequest[]>([]);
  const [favorites, setFavorites] = useState<FavoriteCourse[]>([]);
  const [courseReviews, setCourseReviews] = useState<CourseReview[]>([]);
  const [courseProgressList, setCourseProgressList] = useState<CourseProgress[]>([]);
  const [inquirySettings, setInquirySettings] = useState<InquirySettings | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Catalog filtering & search
  const [degreeFilter, setDegreeFilter] = useState<'all' | DegreeType>('all');
  const [selectedMajorId, setSelectedMajorId] = useState<string | null>(null);
  const [selectedInstructor, setSelectedInstructor] = useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [homeSearchInput, setHomeSearchInput] = useState('');

  // Modals
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [playerCourse, setPlayerCourse] = useState<Course | null>(null);

  const season = getSeasonalSubscriptionInfo();

  // Public inquiry settings (safe single-doc get, no PII)
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'inquiry'),
      (snap) => {
        if (snap.exists()) {
          setInquirySettings(snap.data() as InquirySettings);
        }
      },
      () => {
        // Inquiry doc might not be created yet; fallback defaults remain active
      },
    );
    return () => unsub();
  }, []);

  // Protected catalog listeners (only active when signed in)
  useEffect(() => {
    if (!isAuthReady || !user) {
      setMajors([]);
      setCourses([]);
      setQuestionItems([]);
      setMySubscriptions([]);
      setFavorites([]);
      setCourseReviews([]);
      setCourseProgressList([]);
      setSelectedInstructor('all');
      return;
    }

    setLoadingCatalog(true);

    const majorsQuery = isAdmin
      ? query(collection(db, 'majors'), orderBy('createdAt', 'desc'), limit(200))
      : query(
          collection(db, 'majors'),
          where('isPublished', '==', true),
          limit(200),
        );

    const coursesQuery = isAdmin
      ? query(collection(db, 'courses'), orderBy('createdAt', 'desc'), limit(300))
      : query(
          collection(db, 'courses'),
          where('isPublished', '==', true),
          limit(300),
        );

    const questionsQuery = isAdmin
      ? query(collection(db, 'questionItems'), orderBy('createdAt', 'desc'), limit(300))
      : query(
          collection(db, 'questionItems'),
          where('isPublished', '==', true),
          limit(300),
        );

    const subsQuery = query(
      collection(db, 'subscriptions'),
      where('studentUid', '==', user.uid),
      limit(200),
    );

    const favsQuery = query(
      collection(db, 'favorites'),
      where('studentUid', '==', user.uid),
      limit(200),
    );

    const reviewsQuery = isAdmin
      ? query(collection(db, 'courseReviews'), orderBy('updatedAt', 'desc'), limit(500))
      : query(
          collection(db, 'courseReviews'),
          where('isPublished', '==', true),
          limit(500),
        );

    const progressQuery = query(
      collection(db, 'courseProgress'),
      where('studentUid', '==', user.uid),
      limit(200),
    );

    const unsubMajors = onSnapshot(
      majorsQuery,
      (snap) => {
        setMajors(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Major, 'id'>) })),
        );
        setLoadingCatalog(false);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'majors'),
    );

    const unsubCourses = onSnapshot(
      coursesQuery,
      (snap) => {
        setCourses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'courses'),
    );

    const unsubQuestions = onSnapshot(
      questionsQuery,
      (snap) => {
        setQuestionItems(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuestionItem, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'questionItems'),
    );

    const unsubSubs = onSnapshot(
      subsQuery,
      (snap) => {
        setMySubscriptions(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SubscriptionRequest, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'subscriptions'),
    );

    const unsubFavs = onSnapshot(
      favsQuery,
      (snap) => {
        setFavorites(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FavoriteCourse, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'favorites'),
    );

    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snap) => {
        setCourseReviews(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CourseReview, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'courseReviews'),
    );

    const unsubProgress = onSnapshot(
      progressQuery,
      (snap) => {
        setCourseProgressList(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CourseProgress, 'id'>),
          })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'courseProgress'),
    );

    return () => {
      unsubMajors();
      unsubCourses();
      unsubQuestions();
      unsubSubs();
      unsubFavs();
      unsubReviews();
      unsubProgress();
    };
  }, [isAuthReady, user, isAdmin]);

  // Derived data
  const subscriptionByCourseId = useMemo(() => {
    const map = new Map<string, SubscriptionRequest>();
    for (const sub of mySubscriptions) {
      map.set(sub.courseId, sub);
    }
    return map;
  }, [mySubscriptions]);

  const progressByCourseId = useMemo(() => {
    const map = new Map<string, CourseProgress>();
    for (const prog of courseProgressList) {
      map.set(prog.courseId, prog);
    }
    return map;
  }, [courseProgressList]);

  const favoriteCourseIds = useMemo(() => {
    return new Set(favorites.map((f) => f.courseId));
  }, [favorites]);

  const favoriteCourses = useMemo(() => {
    return courses.filter((c) => favoriteCourseIds.has(c.id));
  }, [courses, favoriteCourseIds]);

  const reviewsByCourseId = useMemo(() => {
    const map = new Map<string, { average: number; count: number; items: CourseReview[] }>();
    for (const rev of courseReviews) {
      const entry = map.get(rev.courseId) || { average: 0, count: 0, items: [] };
      entry.items.push(rev);
      map.set(rev.courseId, entry);
    }
    for (const entry of map.values()) {
      entry.items.sort(
        (a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0),
      );
      const sum = entry.items.reduce((acc, item) => acc + item.rating, 0);
      entry.count = entry.items.length;
      entry.average = entry.count > 0 ? Math.round((sum / entry.count) * 10) / 10 : 0;
    }
    return map;
  }, [courseReviews]);

  const toggleFavorite = async (course: Course) => {
    if (!user) {
      openAuthModal('سجّل دخولك لحفظ المواد في قائمة المفضلة.');
      return;
    }
    if (!user.emailVerified) {
      return;
    }
    const favId = `${user.uid}_${course.id}`;
    const favRef = doc(db, 'favorites', favId);
    try {
      if (favoriteCourseIds.has(course.id)) {
        await deleteDoc(favRef);
      } else {
        await setDoc(favRef, {
          studentUid: user.uid,
          courseId: course.id,
          courseTitle: sanitizeText(course.title, 150),
          majorName: sanitizeText(course.majorName, 120),
          instructorName: sanitizeText(course.instructorName, 120),
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `favorites/${favId}`);
    }
  };

  const filteredMajors = useMemo(() => {
    return majors.filter((m) => {
      if (degreeFilter !== 'all' && m.degreeType !== degreeFilter) return false;
      return true;
    });
  }, [majors, degreeFilter]);

  const instructorNames = useMemo(() => {
    const unique = new Set<string>();
    for (const c of courses) {
      const name = c.instructorName?.trim();
      if (name) {
        unique.add(name);
      }
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (showFavoritesOnly && !favoriteCourseIds.has(c.id)) return false;
      if (degreeFilter !== 'all' && c.degreeType !== degreeFilter) return false;
      if (selectedMajorId && c.majorId !== selectedMajorId) return false;
      if (
        selectedInstructor !== 'all' &&
        c.instructorName.trim() !== selectedInstructor
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q) ||
        c.majorName.toLowerCase().includes(q)
      );
    });
  }, [
    courses,
    degreeFilter,
    selectedMajorId,
    selectedInstructor,
    searchQuery,
    showFavoritesOnly,
    favoriteCourseIds,
  ]);

  const selectedMajor = useMemo(
    () => majors.find((m) => m.id === selectedMajorId) || null,
    [majors, selectedMajorId],
  );

  // Independent Admin View
  if (activeTab === 'admin' && user && isAdmin) {
    return (
      <>
        <AdminDashboard
          majors={majors}
          courses={courses}
          questionItems={questionItems}
          inquirySettings={inquirySettings}
          onExitAdmin={() => setActiveTab('home')}
        />
        <AuthModal />
      </>
    );
  }

  const handleHomeSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    requireAuth(() => {
      setSearchQuery(homeSearchInput);
      setSelectedMajorId(null);
      setActiveTab('catalog');
    }, 'سجّل دخولك أولاً للبحث في التخصصات والمواد الجامعية.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        activeTab={activeTab}
        onNavigate={(tab) => setActiveTab(tab)}
        onOpenInquiry={() => setIsInquiryOpen(true)}
      />

      <main className="flex-1">
        {/* HOME LANDING VIEW (Browseable before login; clicking any protected item prompts Auth Gate) */}
        {activeTab === 'home' && (
          <div>
            {/* 2-Column Hero Split */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-blue-400 mb-3">
                    <span>منصة سعي أكاديمي</span>
                    <span aria-hidden="true">·</span>
                    <span>دبلوم وبكالوريوس</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-slate-100 leading-tight mb-4 text-balance">
                    شروحات المواد الجامعية بأسلوب منظم وواضح
                  </h1>

                  <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl mb-6">
                    تصفح التخصصات والمواد الجامعية، تعرّف على المحاضر وعدد فيديوهات الشرح وقيمة
                    الاشتراك، ثم أرسل طلبك وتواصل معنا لتفعيل المادة على حسابك مباشرة.
                  </p>

                  {/* Search Entry (Gated for guests) */}
                  <form
                    onSubmit={handleHomeSearchSubmit}
                    className="flex flex-col sm:flex-row gap-2.5 max-w-xl mb-6"
                  >
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-3.5" />
                      <input
                        type="text"
                        value={homeSearchInput}
                        onChange={(e) => setHomeSearchInput(e.target.value)}
                        placeholder="ابحث عن مادة مثل C++ أو تخصص مثل علم حاسوب..."
                        className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                    >
                      بحث عن مادة
                    </button>
                  </form>

                  {/* Primary + Secondary CTAs */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        requireAuth(
                          () => setActiveTab('catalog'),
                          'سجّل دخولك أو أنشئ حساباً لتصفح التخصصات والمواد المتوفرة.',
                        )
                      }
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap"
                    >
                      <span>استعراض التخصصات والمواد</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsInquiryOpen(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      <span>للاستفسار والاشتراك</span>
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-5 min-h-[260px] lg:min-h-full bg-slate-100 dark:bg-slate-800">
                  <img
                    src={heroUniversityStudy}
                    alt="طالب جامعي يدرس عبر منصة سعي أكاديمي"
                    referrerPolicy="no-referrer"
                    className="w-full h-full lg:h-full object-cover"
                  />
                </div>
              </div>

              {/* 4-Column KPI / Highlights Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                <button
                  type="button"
                  onClick={() =>
                    requireAuth(
                      () => setActiveTab('catalog'),
                      'سجّل دخولك لمعرفة تفاصيل الاشتراك لكل مادة.',
                    )
                  }
                  className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      مدة الاشتراك الحالية
                    </span>
                    <Calendar className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    {season.label}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    شهر {season.currentMonthName} · فصل دراسي
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    requireAuth(() => {
                      setDegreeFilter('bachelor');
                      setSelectedMajorId(null);
                      setActiveTab('catalog');
                    }, 'سجّل دخولك للوصول إلى تخصصات البكالوريوس.')
                  }
                  className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      تصنيف التخصصات
                    </span>
                    <GraduationCap className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    دبلوم وبكالوريوس
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    اختر تخصصك لعرض المواد المتاحة
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    requireAuth(
                      () => setActiveTab('catalog'),
                      'سجّل دخولك لمشاهدة تفاصيل الشروحات.',
                    )
                  }
                  className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      محتوى كل مادة
                    </span>
                    <Video className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                    حتى 30 فيديو شرح
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    شروحات مسجلة ومرتبة حسب الخطة
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    requireAuth(
                      () => setActiveTab('questions'),
                      'سجّل دخولك للوصول إلى مكتبة الأسئلة.',
                    )
                  }
                  className="text-right bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      مكتبة الأسئلة
                    </span>
                    <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
                    ملفات وأسئلة سنوات
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    اسم الملف وعنوانه لكل مادة
                  </p>
                </button>
              </div>
            </section>

            {/* Degree Categories & How Subscription Works */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
                      الدرجة الجامعية
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                      تخصصات البكالوريوس
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                      اختر تخصصك مثل علم الحاسوب أو نظم المعلومات للوصول إلى جميع المواد الجامعية
                      المشروحة تحت كل تخصص.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      requireAuth(() => {
                        setDegreeFilter('bachelor');
                        setSelectedMajorId(null);
                        setActiveTab('catalog');
                      }, 'سجّل دخولك لتصفح تخصصات البكالوريوس والمواد المتوفرة.')
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-medium hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors self-start"
                  >
                    <span>تصفح تخصصات البكالوريوس</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold text-teal-700 dark:text-teal-400 mb-2">
                      الدرجة التقنية
                    </p>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                      تخصصات الدبلوم
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                      شروحات مركزة ومباشرة لمواد الدبلوم التقني والمهني مع ملخصات ومكتبة أسئلة
                      مخصصة لكل مادة.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      requireAuth(() => {
                        setDegreeFilter('diploma');
                        setSelectedMajorId(null);
                        setActiveTab('catalog');
                      }, 'سجّل دخولك لتصفح تخصصات الدبلوم والمواد المتوفرة.')
                    }
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-medium hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors self-start"
                  >
                    <span>تصفح تخصصات الدبلوم</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* How Subscription Works + Seasonal Policy */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5 mb-6">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                      كيف يتم الاشتراك والحصول على الشرح؟
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      عملية اشتراك واضحة وآمنة بالتواصل المباشر بدون بوابات دفع معقدة.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsInquiryOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors self-start"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>بيانات الدفع والتواصل</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1 tabular-nums">
                      01
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                      أنشئ حسابك وسجّل دخولك
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      سجّل بضغطة واحدة عبر حساب Google أو iCloud أو البريد الإلكتروني.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1 tabular-nums">
                      02
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                      اختر التخصص والمادة
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      تصفح تخصصات الدبلوم أو البكالوريوس وشاهد تفاصيل المادة والمحاضر وعدد الفيديوهات.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1 tabular-nums">
                      03
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                      أرسل طلب الاشتراك وتواصل للدفع
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      اضغط &quot;طلب اشتراك&quot; ثم تواصل معنا عبر زر الاستفسار لإتمام الدفع.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-700 dark:text-blue-400 mb-1 tabular-nums">
                      04
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                      تفعيل فوري للشروحات
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      مدة الاشتراك {season.label} (من شهر 10 إلى 4: 4 أشهر، ومن شهر 5 إلى 8: شهرين).
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* CATALOG VIEW: Majors (Diploma/Bachelor) + Search + Courses */}
        {activeTab === 'catalog' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            {!user ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center max-w-lg mx-auto">
                <Lock className="w-10 h-10 text-blue-700 dark:text-blue-400 mx-auto mb-3" />
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                  سجّل دخولك للوصول للمواد
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                  يجب تسجيل الدخول أو إنشاء حساب طالب للوصول إلى التخصصات والمواد وطلب الاشتراك.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="px-6 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
                >
                  تسجيل الدخول / إنشاء حساب
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">
                      نظام المدة الحالي (شهر {season.currentMonthName}): {season.label}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                      التخصصات
                    </h1>
                  </div>

                  {/* Search, Instructor Filter, Favorites Toggle & Degree Filter */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                    <div className="relative sm:w-56">
                      <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-3" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ابحث باسم المادة أو المحاضر..."
                        className="w-full pr-10 pl-4 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>

                    <div className="relative sm:w-52">
                      <UserCheck className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-2.5 pointer-events-none" />
                      <select
                        value={selectedInstructor}
                        onChange={(e) => setSelectedInstructor(e.target.value)}
                        aria-label="فلترة المواد حسب اسم المحاضر"
                        className="w-full pr-10 pl-4 py-2 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 cursor-pointer"
                      >
                        <option value="all">جميع المحاضرين</option>
                        {instructorNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowFavoritesOnly((prev) => !prev)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        showFavoritesOnly
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          showFavoritesOnly
                            ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400'
                            : 'text-rose-500 dark:text-rose-400'
                        }`}
                      />
                      <span>المواد المفضلة</span>
                      <span className="tabular-nums">({favorites.length})</span>
                    </button>

                    <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl self-start">
                      {(['all', 'bachelor', 'diploma'] as const).map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => {
                            setDegreeFilter(deg);
                            setSelectedMajorId(null);
                          }}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                            degreeFilter === deg
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                          }`}
                        >
                          {deg === 'all' ? 'الكل' : deg === 'bachelor' ? 'بكالوريوس' : 'دبلوم'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Access Favorite Courses Strip */}
                {favoriteCourses.length > 0 && (
                  <div className="mb-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Heart className="w-4 h-4 fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400" />
                        <span>الوصول السريع — المواد المفضلة ({favoriteCourses.length})</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowFavoritesOnly((prev) => !prev)}
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        {showFavoritesOnly ? 'عرض كل المواد' : 'تصفية المفضلة فقط'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {favoriteCourses.map((favCourse) => (
                        <button
                          key={favCourse.id}
                          type="button"
                          onClick={() => setSelectedCourse(favCourse)}
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/50 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                          <span>{favCourse.title}</span>
                          <span className="text-slate-400 dark:text-slate-500 font-normal">
                            · {favCourse.majorName}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Majors Grid (Click major to show its available courses) */}
                <div className="mb-10">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      <span>اختر التخصص ({filteredMajors.length})</span>
                    </h2>
                    {selectedMajorId && (
                      <button
                        type="button"
                        onClick={() => setSelectedMajorId(null)}
                        className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        عرض مواد جميع التخصصات
                      </button>
                    )}
                  </div>

                  {loadingCatalog ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      جاري تحميل التخصصات والمواد...
                    </div>
                  ) : filteredMajors.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      لا توجد تخصصات مضافة في هذا التصنيف بعد.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredMajors.map((major) => {
                        const isSelected = selectedMajorId === major.id;
                        const majorCoursesCount = courses.filter(
                          (c) => c.majorId === major.id,
                        ).length;

                        return (
                          <button
                            key={major.id}
                            type="button"
                            onClick={() =>
                              setSelectedMajorId(isSelected ? null : major.id)
                            }
                            className={`text-right rounded-2xl p-5 border transition-colors ${
                              isSelected
                                ? 'bg-blue-50/70 dark:bg-blue-950/50 border-blue-600 dark:border-blue-500'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                              <span className="font-semibold text-blue-700 dark:text-blue-400">
                                {formatDegreeLabel(major.degreeType)}
                              </span>
                              <span className="tabular-nums">{majorCoursesCount} مادة متاحة</span>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">
                              {major.name}
                            </h3>
                            {major.description && (
                              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                {major.description}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Available Courses List: show only after a student selects a major */}
                {selectedMajorId ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                      <span>
                        {selectedMajor
                          ? `مواد تخصص: ${selectedMajor.name}`
                          : 'المواد الدراسية المتوفرة'}
                      </span>
                    </h2>
                    <div className="flex items-center gap-3">
                      {selectedInstructor !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setSelectedInstructor('all')}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          المحاضر: {selectedInstructor} (إلغاء)
                        </button>
                      )}
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {filteredCourses.length} مادة
                      </span>
                    </div>
                  </div>

                  {filteredCourses.length === 0 ? (
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400 space-y-3">
                      <p>لا توجد مواد مطابقة للخيارات الحالية.</p>
                      {(selectedInstructor !== 'all' ||
                        selectedMajorId !== null ||
                        degreeFilter !== 'all' ||
                        showFavoritesOnly ||
                        searchQuery.trim() !== '') && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedInstructor('all');
                            setSelectedMajorId(null);
                            setDegreeFilter('all');
                            setShowFavoritesOnly(false);
                            setSearchQuery('');
                          }}
                          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                          إعادة ضبط الفلاتر
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredCourses.map((course) => {
                        const sub = subscriptionByCourseId.get(course.id) || null;
                        const now = new Date();
                        const exp = sub?.expiresAt?.toDate ? sub.expiresAt.toDate() : null;
                        const isActive = sub?.status === 'approved' && (!exp || exp > now);
                        const isFav = favoriteCourseIds.has(course.id);

                        return (
                          <div
                            key={course.id}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                                  <span className="font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                                    {formatDegreeLabel(course.degreeType)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{course.majorName}</span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => void toggleFavorite(course)}
                                  aria-label={isFav ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                                  title={isFav ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                                  className={`p-1.5 rounded-lg border transition-colors shrink-0 ${
                                    isFav
                                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400'
                                  }`}
                                >
                                  <Heart
                                    className={`w-4 h-4 ${isFav ? 'fill-rose-600 dark:fill-rose-400' : ''}`}
                                  />
                                </button>
                              </div>

                              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-1.5">
                                {course.title}
                              </h3>

                              {(() => {
                                const stats = reviewsByCourseId.get(course.id);
                                return (
                                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mb-2.5">
                                    <Star
                                      className={`w-3.5 h-3.5 ${
                                        stats && stats.count > 0
                                          ? 'fill-amber-400 text-amber-400'
                                          : 'text-slate-300 dark:text-slate-600'
                                      }`}
                                    />
                                    {stats && stats.count > 0 ? (
                                      <span className="tabular-nums">
                                        <span className="font-bold text-slate-900 dark:text-slate-100">
                                          {stats.average.toFixed(1)}
                                        </span>{' '}
                                        <span aria-hidden="true">·</span> {stats.count} تقييم
                                      </span>
                                    ) : (
                                      <span>لا توجد تقييمات بعد</span>
                                    )}
                                  </div>
                                );
                              })()}

                              {course.description && (
                                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-2 mb-4">
                                  {course.description}
                                </p>
                              )}

                              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3 mb-5">
                                <div className="flex items-center justify-between">
                                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                    <UserCheck className="w-3.5 h-3.5" />
                                    المحاضر
                                  </span>
                                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {course.instructorName}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                    <Video className="w-3.5 h-3.5" />
                                    عدد الفيديوهات
                                  </span>
                                  <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {course.videoCount} / {course.maxVideos} فيديو
                                  </span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                                    <Calendar className="w-3.5 h-3.5" />
                                    مدة الاشتراك
                                  </span>
                                  <span className="font-semibold text-blue-800 dark:text-blue-300 tabular-nums">
                                    {season.label}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    قيمة الاشتراك
                                  </span>
                                  <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                                    {course.subscriptionPrice} {course.currency}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {isActive ? (
                              <button
                                type="button"
                                onClick={() => setPlayerCourse(course)}
                                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-700 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors"
                              >
                                <Play className="w-4 h-4" />
                                <span>مشاهدة فيديوهات الشرح</span>
                              </button>
                            ) : (
                              <div className="space-y-2">
                                {course.previewVideo && (
                                  <button
                                    type="button"
                                    onClick={() => setPlayerCourse(course)}
                                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
                                  >
                                    <PlayCircle className="w-4 h-4" />
                                    <span>مشاهدة الدرس الأول مجاناً</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedCourse(course)}
                                  className="w-full py-2.5 px-4 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
                                >
                                  {sub?.status === 'pending'
                                    ? 'طلب الاشتراك قيد المراجعة'
                                    : 'عرض التفاصيل وطلب الاشتراك'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                ) : (
                  <div className="bg-white dark:bg-slate-900 border border-dashed border-blue-300 dark:border-blue-800 rounded-2xl p-8 sm:p-10 text-center">
                    <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-blue-700 dark:text-blue-400" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">اختر تخصصك أولاً</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">اضغط على أحد التخصصات أعلاه لعرض أسماء المواد المتاحة للتسجيل فيه.</p>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* QUESTION LIBRARY VIEW */}
        {activeTab === 'questions' && (
          <QuestionLibraryView courses={courses} questionItems={questionItems} />
        )}

        {/* STUDENT SUBSCRIPTIONS VIEW */}
        {activeTab === 'subscriptions' && user && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                  اشتراكاتي وطلباتي
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  تابع حالة طلبات الاشتراك وتاريخ انتهاء مدة العرض لكل مادة.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsInquiryOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
              >
                <MessageCircle className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>للاستفسار والاشتراك</span>
              </button>
            </div>

            {mySubscriptions.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">
                  لم تقم بطلب الاشتراك في أي مادة بعد.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="px-5 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500"
                >
                  تصفح التخصصات والمواد
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {mySubscriptions.map((sub) => {
                  const courseObj = courses.find((c) => c.id === sub.courseId) || null;
                  const exp = sub.expiresAt?.toDate ? sub.expiresAt.toDate() : null;
                  const now = new Date();
                  const isActive = sub.status === 'approved' && (!exp || exp > now);

                  return (
                    <div
                      key={sub.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                          <span>{formatDegreeLabel(sub.degreeType)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sub.majorName}</span>
                          <span aria-hidden="true">·</span>
                          <span>المحاضر: {sub.instructorName}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                          {sub.courseTitle}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              مفعل ({sub.grantedDurationLabel}) · ينتهي في{' '}
                              {formatArabicDate(exp)}
                            </span>
                          ) : sub.status === 'pending' ? (
                            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-semibold">
                              <Clock className="w-3.5 h-3.5" />
                              قيد المراجعة — بانتظار تأكيد الدفع من الإدارة
                            </span>
                          ) : (
                            <span className="text-red-600 dark:text-red-400 font-semibold">
                              {sub.status === 'rejected'
                                ? `مرفوض${sub.adminNote ? `: ${sub.adminNote}` : ''}`
                                : 'انتهت مدة الاشتراك'}
                            </span>
                          )}
                        </div>
                      </div>

                      {isActive && courseObj ? (
                        <button
                          type="button"
                          onClick={() => setPlayerCourse(courseObj)}
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors shrink-0"
                        >
                          <Play className="w-4 h-4" />
                          <span>دخول للشرح</span>
                        </button>
                      ) : courseObj ? (
                        <button
                          type="button"
                          onClick={() => setSelectedCourse(courseObj)}
                          className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0"
                        >
                          عرض التفاصيل
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* USER PROFILE VIEW */}
        {activeTab === 'profile' && user && (
          <ProfileView
            majors={majors}
            courses={courses}
            subscriptions={mySubscriptions}
            progressByCourseId={progressByCourseId}
            onOpenPlayer={(c) => setPlayerCourse(c)}
            onOpenCourseDetail={(c) => setSelectedCourse(c)}
            onNavigateCatalog={() => setActiveTab('catalog')}
            onNavigateAllSubscriptions={() => setActiveTab('subscriptions')}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-6 mt-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2.5">
            <img
              src={academyLogo}
              alt="شعار سعي أكاديمي"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded object-contain bg-white"
            />
            <span className="font-semibold text-slate-700 dark:text-slate-200">سعي أكاديمي</span>
            <span aria-hidden="true">·</span>
            <span>منصة شروحات المواد الجامعية</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => setIsInquiryOpen(true)}
              className="hover:text-blue-700 dark:hover:text-blue-400 font-medium"
            >
              للاستفسار والاشتراك
            </button>
          </div>
        </div>
      </footer>

      {/* Global Modals */}
      <AuthModal />
      <InquiryModal
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        settings={inquirySettings}
      />
      <CourseDetailModal
        course={selectedCourse}
        subscription={
          selectedCourse ? subscriptionByCourseId.get(selectedCourse.id) || null : null
        }
        reviews={
          selectedCourse ? reviewsByCourseId.get(selectedCourse.id)?.items || [] : []
        }
        isFavorite={selectedCourse ? favoriteCourseIds.has(selectedCourse.id) : false}
        onToggleFavorite={(c) => void toggleFavorite(c)}
        onClose={() => setSelectedCourse(null)}
        onOpenInquiry={() => setIsInquiryOpen(true)}
        onOpenPlayer={(c) => {
          setSelectedCourse(null);
          setPlayerCourse(c);
        }}
      />
      <CoursePlayerModal
        course={playerCourse}
        subscription={
          playerCourse ? subscriptionByCourseId.get(playerCourse.id) || null : null
        }
        progress={
          playerCourse ? progressByCourseId.get(playerCourse.id) || null : null
        }
        isAdmin={isAdmin}
        onClose={() => setPlayerCourse(null)}
        onRequestSubscription={(c) => setSelectedCourse(c)}
      />
    </div>
  );
}
