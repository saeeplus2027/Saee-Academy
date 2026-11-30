import {
  ArrowLeft,
  BookOpen,
  Calendar,
  FileText,
  Film,
  GraduationCap,
  PhoneCall,
  PlayCircle,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { Course, DegreeLevel, Major, UserProfile } from '../types/academy';
import {
  filterCourses,
  filterMajors,
  getDegreeLabel,
  getSeasonalSubscriptionInfo,
} from '../utils/academyLogic';

interface HomeAndCatalogProps {
  mode: 'home' | 'courses';
  user: UserProfile | null;
  majors: Major[];
  courses: Course[];
  selectedMajorId: string | 'all';
  degreeFilter: 'all' | DegreeLevel;
  searchQuery: string;
  onSelectMajor: (majorId: string | 'all') => void;
  onChangeDegreeFilter: (level: 'all' | DegreeLevel) => void;
  onChangeSearchQuery: (query: string) => void;
  onOpenCourse: (courseId: string) => void;
  onNavigateCourses: () => void;
  onNavigateQuestionBank: () => void;
  onOpenInquiry: () => void;
  onOpenAuth: () => void;
}

export function HomeAndCatalog({
  mode,
  user,
  majors,
  courses,
  selectedMajorId,
  degreeFilter,
  searchQuery,
  onSelectMajor,
  onChangeDegreeFilter,
  onChangeSearchQuery,
  onOpenCourse,
  onNavigateCourses,
  onNavigateQuestionBank,
  onOpenInquiry,
  onOpenAuth,
}: HomeAndCatalogProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const seasonal = getSeasonalSubscriptionInfo();

  const visibleMajors = filterMajors(majors, degreeFilter, searchQuery);
  const visibleCourses = filterCourses(courses, {
    query: searchQuery,
    majorId: selectedMajorId,
    degreeLevel: degreeFilter,
  });

  const activeMajor = majors.find((m) => m.id === selectedMajorId) || null;

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section (Shown on Home Page) */}
      {mode === 'home' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-blue-700 dark:text-sky-400">
                  <span>منصة جامعية متخصصة</span>
                  <span aria-hidden="true">·</span>
                  <span>بكالوريوس ودبلوم</span>
                  <span aria-hidden="true">·</span>
                  <span>مدة الاشتراك الآن: {seasonal.label}</span>
                </div>

                <h1
                  style={{ textWrap: 'balance' }}
                  className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white leading-tight"
                >
                  شروحات جامعية مركّزة تقودك للتفوق في مواد تخصصك
                </h1>

                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  في <strong>سعي أكاديمي</strong> نقدم لك شروحات متكاملة للمواد الجامعية بواقع 30 فيديو لكل مادة مع معاينة مجانية للدرس الأول ومكتبة أسئلة شاملة، واشتراك فصلي مرن عبر التواصل المباشر.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={user ? onNavigateCourses : onOpenAuth}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{user ? 'استعرض التخصصات والمواد' : 'سجّل دخولك وابدأ الدراسة'}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenInquiry}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <PhoneCall className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                    <span>للاستفسار والاشتراك</span>
                  </button>
                </div>

                {!user && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    يمكنك تصفح الصفحة الرئيسية بحرية، وللوصول إلى المواد ومكتبة الأسئلة يرجى تسجيل الدخول عبر Google أو iCloud أو البريد الإلكتروني.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 min-h-[260px]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_university_learning_1796041919476.jpg"
                  alt="بيئة دراسية جامعية في سعي أكاديمي"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-blue-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
                  <GraduationCap className="w-12 h-12 text-blue-700 dark:text-sky-400 mb-3" />
                  <p className="font-display font-bold text-slate-800 dark:text-slate-100">سعي أكاديمي</p>
                </div>
              )}
            </div>
          </div>

          {/* 4-Column Highlights Strip Below Hero */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span>مدة الاشتراك الحالية</span>
              </div>
              <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                {seasonal.label}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                من شهر 10 إلى 4 (4 أشهر) ومن 5 إلى 8 (شهرين)
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Film className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span>محتوى كل مادة</span>
              </div>
              <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
                30 فيديو شرح
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                الدرس الأول مجاني للمعاينة قبل الاشتراك
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span>التصنيف الأكاديمي</span>
              </div>
              <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                بكالوريوس ودبلوم
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                تخصصات منظمة تضم المواد التابعة لكل تخصص
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-1">
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span>مكتبة الأسئلة والحماية</span>
              </div>
              <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                ملفات سنوات سابقة
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                حسابات مؤمنة وتفعيل فوري بعد تأكيد الدفع
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Search + Degree Level Filter + Majors Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              التخصصات الجامعية والمواد
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              اختر تصنيف الدرجة العلمية (بكالوريوس أو دبلوم) أو اضغط على التخصص لعرض مواده، أو ابحث باسم المادة مباشرة.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Degree Segmented Filter */}
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'bachelor', label: 'بكالوريوس' },
                  { id: 'diploma', label: 'دبلوم' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onChangeDegreeFilter(tab.id);
                    onSelectMajor('all');
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    degreeFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                placeholder="ابحث عن مادة مثل C++..."
                aria-label="ابحث عن مادة أو تخصص"
                className="w-full pr-10 pl-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Majors Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleMajors.map((major) => {
            const count = courses.filter((c) => c.majorId === major.id).length;
            const isSelected = selectedMajorId === major.id;
            return (
              <button
                key={major.id}
                type="button"
                onClick={() => {
                  if (!user && mode === 'home') {
                    onOpenAuth();
                    return;
                  }
                  onSelectMajor(isSelected ? 'all' : major.id);
                }}
                className={`text-right p-5 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-sky-950/60 border-blue-400 dark:border-sky-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-sky-700'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-blue-700 dark:text-sky-400 flex items-center gap-1.5">
                    <span>{getDegreeLabel(major.degreeLevel)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{count} مواد</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {major.name}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {major.description}
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-700 dark:text-sky-400 inline-flex items-center gap-1">
                  <span>{isSelected ? 'عرض كل التخصصات' : 'عرض مواد التخصص'}</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Major Filter Indicator */}
        {activeMajor && (
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm">
            <span className="text-slate-800 dark:text-slate-200">
              عرض المواد التابعة لتخصص: <strong>{activeMajor.name}</strong> ({getDegreeLabel(activeMajor.degreeLevel)})
            </span>
            <button
              type="button"
              onClick={() => onSelectMajor('all')}
              className="text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              إظهار كافة المواد
            </button>
          </div>
        )}

        {/* Courses Grid */}
        {visibleCourses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              لا توجد مواد مطابقة لخيارات البحث الحالية.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleCourses.map((course) => (
              <article
                key={course.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-blue-300 dark:hover:border-sky-700 transition-colors"
              >
                <div>
                  <div className="aspect-4/3 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img
                      src={
                        course.thumbnailUrl ||
                        `${import.meta.env.BASE_URL}src/assets/images/course_cs_programming_1796041918907.jpg`
                      }
                      alt={course.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2.5">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                      <span>{course.majorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getDegreeLabel(course.degreeLevel)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{course.videoCount} فيديو</span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {course.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>

                    <div className="pt-1 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                        <span>{course.instructorName}</span>
                      </span>
                      <span className="font-semibold text-blue-700 dark:text-sky-400">
                        اشتراك {seasonal.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
                  <div className="font-display text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {course.price} <span className="text-xs font-medium">{course.currency}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>التفاصيل ومعاينة أول درس</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Question Bank Callout Section on Home */}
      {mode === 'home' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-400">
                <FileText className="w-4 h-4" />
                <span>مكتبة الأسئلة الجامعية</span>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                تجميعات أسئلة السنوات السابقة وملفات المراجعة لكل مادة
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                ادخل إلى مكتبة الأسئلة واختر اسم المادة لعرض قائمة الملفات المتاحة مع عنوان كل ملف ورابط التحميل المباشر.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateQuestionBank}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>دخول مكتبة الأسئلة</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
