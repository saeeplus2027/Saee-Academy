import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Film,
  Lock,
  PhoneCall,
  PlayCircle,
  Send,
  Star,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { SAMPLE_PREVIEW_VIDEO_URL } from '../data/seedCatalog';
import { fetchCourseLesson } from '../services/academyService';
import type {
  Course,
  CourseLesson,
  CourseRating,
  StudentSubscription,
  SubscriptionRequest,
  UserProfile,
} from '../types/academy';
import {
  calculateCourseProgress,
  calculateCourseRatingStats,
  canRateCourse,
  canWatchLesson,
  extractEmbedVideoUrl,
  getDegreeLabel,
  getSeasonalSubscriptionInfo,
  isSubscriptionActive,
  toJsDate,
} from '../utils/academyLogic';

interface CourseDetailViewProps {
  course: Course;
  user: UserProfile | null;
  isAdmin: boolean;
  subscription?: StudentSubscription;
  latestRequest?: SubscriptionRequest;
  ratings: CourseRating[];
  watchedLessons: number[];
  isDemoMode?: boolean;
  isDemoSubscribed?: boolean;
  onBack: () => void;
  onOpenInquiry: () => void;
  onRequireAuth: () => void;
  onSubmitSubscriptionRequest: (phone: string) => Promise<void>;
  onSubmitRating: (rating: number, comment: string) => Promise<void>;
  onToggleWatchedLesson: (lessonNumber: number, forceWatched?: boolean) => void;
}

export function CourseDetailView({
  course,
  user,
  isAdmin,
  subscription,
  latestRequest,
  ratings,
  watchedLessons,
  isDemoMode = false,
  isDemoSubscribed = false,
  onBack,
  onOpenInquiry,
  onRequireAuth,
  onSubmitSubscriptionRequest,
  onSubmitRating,
  onToggleWatchedLesson,
}: CourseDetailViewProps) {
  const seasonal = getSeasonalSubscriptionInfo();
  const isSubscribed = isSubscriptionActive(subscription) || (isDemoMode && isDemoSubscribed);
  const canRate = canRateCourse(isSubscribed);
  const progress = calculateCourseProgress(watchedLessons, course.videoCount);
  const watchedSet = new Set(watchedLessons);
  const ratingStats = calculateCourseRatingStats(ratings, course.id);
  const courseRatings = ratings.filter((r) => r.courseId === course.id);
  const existingUserRating = user
    ? courseRatings.find((r) => r.studentId === user.uid)
    : undefined;

  const [selectedLessonNumber, setSelectedLessonNumber] = useState(1);
  const [activeLesson, setActiveLesson] = useState<CourseLesson | null>(null);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqFeedback, setReqFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [selectedStars, setSelectedStars] = useState<number>(existingUserRating?.rating ?? 5);
  const [hoverStars, setHoverStars] = useState<number>(0);
  const [ratingComment, setRatingComment] = useState<string>(existingUserRating?.comment ?? '');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingFeedback, setRatingFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const selectedSummary =
    course.lessonSummaries.find((l) => l.lessonNumber === selectedLessonNumber) ||
    course.lessonSummaries[0];

  const isUnlocked = canWatchLesson(selectedLessonNumber, isAdmin, isSubscribed);

  const isSyntheticDemoUser = isDemoMode && user?.uid === 'demo';

  useEffect(() => {
    let cancelled = false;
    async function loadLesson() {
      if (!isUnlocked) {
        setActiveLesson(null);
        return;
      }
      if (!user || isSyntheticDemoUser) {
        if (selectedLessonNumber === 1 || (isSyntheticDemoUser && isDemoSubscribed)) {
          setActiveLesson({
            id: `lesson_${selectedLessonNumber}`,
            courseId: course.id,
            lessonNumber: selectedLessonNumber,
            title: selectedSummary?.title || `الدرس ${selectedLessonNumber}`,
            videoUrl: SAMPLE_PREVIEW_VIDEO_URL,
            duration: selectedSummary?.duration || '19:00',
            notes:
              selectedLessonNumber === 1
                ? 'معاينة مجانية للدرس الأول من المادة.'
                : 'معاينة درس المشتركين في الوضع التجريبي.',
          });
        } else {
          setActiveLesson(null);
        }
        return;
      }
      setLoadingLesson(true);
      try {
        const fetched = await fetchCourseLesson(course.id, selectedLessonNumber);
        if (!cancelled) {
          if (fetched) {
            setActiveLesson(fetched);
          } else if (selectedLessonNumber === 1) {
            setActiveLesson({
              id: 'lesson_1',
              courseId: course.id,
              lessonNumber: 1,
              title: selectedSummary?.title || 'الدرس الأول (معاينة مجانية)',
              videoUrl: SAMPLE_PREVIEW_VIDEO_URL,
              duration: selectedSummary?.duration || '19:00',
              notes: 'الدرس الأول متاح مجاناً للمعاينة.',
            });
          } else {
            setActiveLesson(null);
          }
        }
      } catch {
        if (!cancelled && selectedLessonNumber === 1) {
          setActiveLesson({
            id: 'lesson_1',
            courseId: course.id,
            lessonNumber: 1,
            title: selectedSummary?.title || 'الدرس الأول (معاينة مجانية)',
            videoUrl: SAMPLE_PREVIEW_VIDEO_URL,
            duration: selectedSummary?.duration || '19:00',
            notes: 'الدرس الأول متاح مجاناً للمعاينة.',
          });
        }
      } finally {
        if (!cancelled) setLoadingLesson(false);
      }
    }
    void loadLesson();
    return () => {
      cancelled = true;
    };
  }, [course.id, isUnlocked, selectedLessonNumber, selectedSummary, user, isSyntheticDemoUser, isDemoSubscribed]);

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || isSyntheticDemoUser) {
      onRequireAuth();
      return;
    }
    setSubmittingReq(true);
    setReqFeedback(null);
    try {
      await onSubmitSubscriptionRequest(phoneInput);
      setReqFeedback({
        type: 'ok',
        text: 'تم إرسال طلب الاشتراك بنجاح إلى صفحة الأدمن! يرجى التواصل لإتمام الدفع وتفعيل المادة.',
      });
      setPhoneInput('');
    } catch (err) {
      setReqFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذّر إرسال الطلب، تأكد من تفعيل بريدك الإلكتروني.',
      });
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleRatingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canRate) {
      setRatingFeedback({
        type: 'err',
        text: 'التقييم متاح للطلاب المشتركين في المادة فقط.',
      });
      return;
    }
    setSubmittingRating(true);
    setRatingFeedback(null);
    try {
      await onSubmitRating(selectedStars, ratingComment);
      setRatingFeedback({
        type: 'ok',
        text: 'تم حفظ تقييمك بنجاح! شكراً لمشاركتك رأيك.',
      });
    } catch (err) {
      setRatingFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذّر حفظ التقييم. تأكد من تفعيل اشتراكك.',
      });
    } finally {
      setSubmittingRating(false);
    }
  };

  const embedInfo = activeLesson ? extractEmbedVideoUrl(activeLesson.videoUrl) : null;
  const expiryDate = toJsDate(subscription?.expiresAt);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Breadcrumb & Course Summary Header */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى المواد</span>
        </button>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{course.majorName}</span>
              <span aria-hidden="true">·</span>
              <span>{getDegreeLabel(course.degreeLevel)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{course.videoCount} فيديو شرح</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {course.title}
            </h1>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {course.description}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-slate-700 dark:text-slate-200">
              <div className="inline-flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span>الشارح: <strong>{course.instructorName}</strong></span>
              </div>
              <div className="inline-flex items-center gap-2">
                <Film className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span className="tabular-nums">عدد الفيديوهات: <strong>{course.videoCount} درساً</strong></span>
              </div>
              <div className="inline-flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <span>مدة الاشتراك الحالية: <strong>{seasonal.label}</strong></span>
              </div>
              <div className="inline-flex items-center gap-1.5" data-testid="course-header-average-rating">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                <span className="font-mono-tabular font-bold">
                  {ratingStats.count > 0 ? `${ratingStats.average.toFixed(1)} / 5` : '0.0 / 5'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({ratingStats.count > 0 ? `${ratingStats.count} تقييم` : 'لا توجد تقييمات بعد'})
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">قيمة الاشتراك</span>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {course.price} <span className="text-sm font-semibold">{course.currency}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {seasonal.periodDescription}
            </p>

            {isSubscribed ? (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>اشتراكك مفعّل بالكامل</span>
                </div>
                {expiryDate && (
                  <p className="tabular-nums">
                    صالح حتى: {expiryDate.toLocaleDateString('ar-JO')}
                  </p>
                )}
              </div>
            ) : latestRequest?.status === 'pending' ? (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  <span>طلب الاشتراك قيد المراجعة</span>
                </div>
                <p>تواصل مع الإدارة لإتمام الدفع وسيتم فتح الدروس الـ 30 فور الموافقة.</p>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="space-y-2.5">
                {latestRequest?.status === 'rejected' && (
                  <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center gap-1.5">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>تم رفض الطلب السابق. يمكنك إرسال طلب جديد بعد التواصل.</span>
                  </div>
                )}
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="رقم الهاتف / واتساب للتواصل (اختياري)"
                  maxLength={40}
                  aria-label="رقم الهاتف للتواصل"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-600"
                />
                <button
                  type="submit"
                  disabled={submittingReq}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{submittingReq ? 'جاري الإرسال...' : 'طلب اشتراك'}</span>
                </button>
              </form>
            )}

            {reqFeedback && (
              <p
                className={`text-xs leading-relaxed ${
                  reqFeedback.type === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {reqFeedback.text}
              </p>
            )}

            <button
              type="button"
              onClick={onOpenInquiry}
              className="w-full py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>للاستفسار والاشتراك (طرق الدفع)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Subscriber Course Watch Progress Bar */}
      {isSubscribed && (
        <div
          data-testid="course-progress-card"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                تقدمك في مشاهدة المادة
              </h2>
              <p
                data-testid="course-progress-count"
                className="text-xs text-slate-500 dark:text-slate-400 tabular-nums"
              >
                تمت مشاهدة {progress.watchedCount} من أصل {progress.totalCount} فيديو
              </p>
            </div>
            <div
              data-testid="course-progress-percentage"
              className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums ${
                progress.percentage === 100
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-blue-700 dark:text-sky-400'
              }`}
            >
              {progress.percentage}%
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="نسبة التقدم في مشاهدة فيديوهات المادة"
            aria-valuenow={progress.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            data-testid="course-progress-bar"
            className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progress.percentage === 100
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-blue-700 dark:bg-sky-500'
              }`}
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Main Split: Video Stage + 30 Lessons List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Video Player Area */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="aspect-video bg-slate-950 flex items-center justify-center relative">
            {isUnlocked ? (
              loadingLesson ? (
                <div className="text-slate-300 text-sm">جاري تحميل الفيديو...</div>
              ) : activeLesson && embedInfo?.type === 'video' ? (
                <video
                  key={activeLesson.id}
                  controls
                  controlsList="nodownload"
                  className="w-full h-full object-contain"
                  src={embedInfo.src}
                  onEnded={() => {
                    if (isSubscribed) {
                      onToggleWatchedLesson(selectedLessonNumber, true);
                    }
                  }}
                />
              ) : activeLesson && embedInfo?.type === 'iframe' ? (
                <iframe
                  key={activeLesson.id}
                  src={embedInfo.src}
                  title={activeLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="p-6 text-center text-slate-300 space-y-2">
                  <PlayCircle className="w-10 h-10 mx-auto text-sky-400" />
                  <p className="text-sm">لم يتم رفع رابط هذا الفيديو بعد من قِبل المشرف.</p>
                </div>
              )
            ) : (
              <div className="p-8 text-center max-w-md space-y-4">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-800 text-amber-400 flex items-center justify-center">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-white">
                    الدرس رقم {selectedLessonNumber} مقفل للمشتركين فقط
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    يمكنك مشاهدة الدرس الأول مجاناً للمعاينة. لفتح باقي الدروس (2 إلى {course.videoCount}) يرجى إرسال طلب اشتراك والتواصل لإتمام الدفع.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedLessonNumber(1)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    مشاهدة الدرس الأول مجاناً
                  </button>
                  <button
                    type="button"
                    onClick={onOpenInquiry}
                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    طرق الدفع والاستفسار
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="p-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {selectedSummary?.title || `الدرس ${selectedLessonNumber}`}
              </h2>
              <div className="flex items-center gap-3 shrink-0">
                {isSubscribed && (
                  <button
                    type="button"
                    data-testid="toggle-lesson-watched"
                    onClick={() => onToggleWatchedLesson(selectedLessonNumber)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      watchedSet.has(selectedLessonNumber)
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {watchedSet.has(selectedLessonNumber) ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تمت المشاهدة</span>
                      </>
                    ) : (
                      <>
                        <Circle className="w-3.5 h-3.5" />
                        <span>تحديد كمشاهد</span>
                      </>
                    )}
                  </button>
                )}
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  {selectedLessonNumber === 1 ? 'معاينة مجانية' : isUnlocked ? 'مفتوح' : 'مقفل'}
                </span>
              </div>
            </div>
            {activeLesson?.notes && (
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {activeLesson.notes}
              </p>
            )}
          </div>
        </div>

        {/* Scrollable 30 Lessons Curriculum List */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              منهج المادة ({course.lessonSummaries.length} فيديو)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              الدرس 1 مجاني
            </span>
          </div>

          <div className="max-h-[480px] overflow-y-auto space-y-1.5 pl-1">
            {course.lessonSummaries.map((lesson) => {
              const lessonOpen = canWatchLesson(lesson.lessonNumber, isAdmin, isSubscribed);
              const isSelected = selectedLessonNumber === lesson.lessonNumber;
              const isLessonWatched = isSubscribed && watchedSet.has(lesson.lessonNumber);
              return (
                <button
                  key={lesson.lessonNumber}
                  type="button"
                  onClick={() => setSelectedLessonNumber(lesson.lessonNumber)}
                  className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-sky-950/60 border-blue-300 dark:border-sky-700 text-blue-900 dark:text-sky-100'
                      : 'bg-slate-50/50 dark:bg-slate-950/40 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg border text-xs font-mono-tabular font-semibold flex items-center justify-center shrink-0 ${
                        isLessonWatched
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {lesson.lessonNumber}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{lesson.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="font-mono-tabular">{lesson.duration}</span>
                        {lesson.lessonNumber === 1 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              مجاني
                            </span>
                          </>
                        )}
                        {isLessonWatched && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                              تمت المشاهدة
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {isLessonWatched ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : lessonOpen ? (
                    <PlayCircle className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Course 5-Star Rating & Reviews Section (Subscribed Students Only) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              تقييمات الطلاب للمادة
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              يمكن للطلاب المشتركين فقط تقييم المادة من 5 نجوم لضمان مصداقية الآراء.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3">
            <div className="text-center">
              <div
                data-testid="course-rating-average-value"
                className="font-display text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums"
              >
                {ratingStats.count > 0 ? ratingStats.average.toFixed(1) : '0.0'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">من 5</div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1" aria-label={`متوسط التقييم ${ratingStats.average} من 5`}>
                {[1, 2, 3, 4, 5].map((starNum) => (
                  <Star
                    key={starNum}
                    className={`w-4 h-4 ${
                      starNum <= Math.round(ratingStats.average)
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {ratingStats.count > 0 ? `بناءً على ${ratingStats.count} تقييم` : 'لا توجد تقييمات حتى الآن'}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Submission Form or Subscribed-Only Lock Notice */}
          <div className="lg:col-span-5">
            {canRate ? (
              <form
                onSubmit={handleRatingSubmit}
                data-testid="course-rating-form"
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {existingUserRating ? 'تحديث تقييمك للمادة' : 'أضف تقييمك للمادة'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    اختر عدد النجوم من 1 إلى 5 وأضف ملاحظتك (اختياري).
                  </p>
                </div>

                <div className="flex items-center gap-1.5" role="group" aria-label="اختر التقييم بالنجوم">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const active = starVal <= (hoverStars || selectedStars);
                    return (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setSelectedStars(starVal)}
                        onMouseEnter={() => setHoverStars(starVal)}
                        onMouseLeave={() => setHoverStars(0)}
                        aria-label={`تقييم ${starVal} من 5 نجوم`}
                        aria-pressed={selectedStars === starVal}
                        className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            active
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="mr-2 text-xs font-mono-tabular font-semibold text-slate-700 dark:text-slate-300">
                    {selectedStars} / 5
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="rating-comment"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    رأيك في الشرح (اختياري)
                  </label>
                  <textarea
                    id="rating-comment"
                    rows={3}
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                    placeholder="اكتب تجربتك مع شرح المادة..."
                    maxLength={500}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-600"
                  />
                </div>

                {ratingFeedback && (
                  <p
                    className={`text-xs leading-relaxed ${
                      ratingFeedback.type === 'ok'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {ratingFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingRating}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submittingRating
                    ? 'جاري الحفظ...'
                    : existingUserRating
                      ? 'تحديث التقييم'
                      : 'إرسال التقييم'}
                </button>
              </form>
            ) : (
              <div
                data-testid="course-rating-locked"
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                  <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>التقييم متاح للطلاب المشتركين فقط</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  لا يمكنك إضافة تقييم إلا بعد الاشتراك الفعلي في هذه المادة وتفعيل اشتراكك من قِبل الإدارة.
                </p>
              </div>
            )}
          </div>

          {/* Reviews List */}
          <div className="lg:col-span-7 space-y-3">
            {courseRatings.length === 0 ? (
              <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 text-center space-y-1.5">
                <Star className="w-7 h-7 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  لا توجد تقييمات لهذه المادة حتى الآن.
                </p>
              </div>
            ) : (
              courseRatings.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {item.studentName}
                    </span>
                    <div className="flex items-center gap-1" aria-label={`تقييم ${item.rating} من 5`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`w-3.5 h-3.5 ${
                            n <= item.rating
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-slate-300 dark:text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {item.comment && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.comment}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
