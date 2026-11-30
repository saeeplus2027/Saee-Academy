import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Lock,
  PlayCircle,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  Course,
  CourseContent,
  CourseProgress,
  CourseVideoItem,
  SubscriptionRequest,
} from '../types/academy';
import { formatArabicDate, resolveVideoEmbed } from '../utils/subscriptionSeason';

interface CoursePlayerModalProps {
  course: Course | null;
  subscription: SubscriptionRequest | null;
  progress?: CourseProgress | null;
  isAdmin: boolean;
  onClose: () => void;
  onRequestSubscription?: (course: Course) => void;
}

export function CoursePlayerModal({
  course,
  subscription,
  progress = null,
  isAdmin,
  onClose,
  onRequestSubscription,
}: CoursePlayerModalProps) {
  const { user } = useAuth();
  const [videos, setVideos] = useState<CourseVideoItem[]>([]);
  const [activeVideo, setActiveVideo] = useState<CourseVideoItem | null>(null);
  const [lockedLessonSelected, setLockedLessonSelected] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const now = new Date();
  const expiresDate = subscription?.expiresAt?.toDate ? subscription.expiresAt.toDate() : null;
  const hasActiveSub =
    subscription?.status === 'approved' && (!expiresDate || expiresDate > now);
  const canTrackProgress = Boolean(user && user.emailVerified && subscription?.status === 'approved');
  const hasFullAccess = isAdmin || hasActiveSub;

  useEffect(() => {
    if (!course) return;
    let active = true;
    setLockedLessonSelected(null);
    setErrorMsg(null);

    if (!hasFullAccess) {
      // Unsubscribed student: show ONLY Lesson 1 free preview from course.previewVideo
      if (course.previewVideo) {
        setVideos([course.previewVideo]);
        setActiveVideo(course.previewVideo);
      } else {
        setVideos([]);
        setActiveVideo(null);
      }
      setLoading(false);
      return;
    }

    async function loadContent() {
      setLoading(true);
      try {
        const ref = doc(db, 'courseContent', course!.id);
        const snap = await getDoc(ref);
        if (!active) return;

        if (snap.exists()) {
          const data = snap.data() as CourseContent;
          const sorted = [...(data.videos || [])].sort(
            (a, b) => a.orderIndex - b.orderIndex,
          );
          setVideos(sorted);
          setActiveVideo(sorted[0] || null);
        } else {
          setVideos([]);
          setActiveVideo(null);
        }
      } catch (err) {
        if (!active) return;
        const raw = err instanceof Error ? err.message : String(err);
        if (raw.includes('permission') || raw.includes('insufficient')) {
          setErrorMsg(
            'لا تملك صلاحية مشاهدة بقية الدروس حالياً. تأكد من تفعيل اشتراكك وعدم انتهاء صلاحيته.',
          );
        } else {
          handleFirestoreError(err, OperationType.GET, `courseContent/${course!.id}`);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadContent();
    return () => {
      active = false;
    };
  }, [course, hasFullAccess]);

  if (!course) return null;

  const resolved = activeVideo ? resolveVideoEmbed(activeVideo.url) : null;
  const lockedCount = !hasFullAccess && course.videoCount > 1 ? course.videoCount - 1 : 0;
  const completedIds = progress?.completedLessonIds || [];
  const totalLessonsCount = course.videoCount || videos.length;
  const isCourseDone =
    Boolean(progress?.isCompleted) ||
    (totalLessonsCount > 0 && completedIds.length >= totalLessonsCount);

  const saveProgress = async (nextIds: string[], nextCompleted: boolean) => {
    if (!user || !canTrackProgress || savingProgress) return;
    const boundedIds = Array.from(new Set(nextIds)).slice(0, 30);
    const progressId = `${user.uid}_${course.id}`;
    const progressRef = doc(db, 'courseProgress', progressId);
    setSavingProgress(true);
    try {
      if (!progress) {
        await setDoc(progressRef, {
          studentUid: user.uid,
          courseId: course.id,
          completedLessonIds: boundedIds,
          isCompleted: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(progressRef, {
          completedLessonIds: boundedIds,
          isCompleted: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `courseProgress/${progressId}`);
    } finally {
      setSavingProgress(false);
    }
  };

  const handleToggleLesson = (lessonId: string) => {
    if (!canTrackProgress) return;
    const exists = completedIds.includes(lessonId);
    const nextIds = exists
      ? completedIds.filter((id) => id !== lessonId)
      : [...completedIds, lessonId];
    const nextCompleted = totalLessonsCount > 0 && nextIds.length >= totalLessonsCount;
    void saveProgress(nextIds, nextCompleted);
  };

  const handleToggleCourseComplete = () => {
    if (!canTrackProgress) return;
    if (isCourseDone) {
      void saveProgress([], false);
    } else {
      const allIds = videos.map((v) => v.id).slice(0, 30);
      void saveProgress(allIds, true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-white dark:bg-slate-900">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {course.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>المحاضر: {course.instructorName}</span>
              <span aria-hidden="true">·</span>
              <span>{course.majorName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{course.videoCount} / 30 فيديو</span>
              {!hasFullAccess ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-blue-700 dark:text-blue-400 font-semibold">
                    معاينة مجانية للدرس الأول
                  </span>
                </>
              ) : (
                !isAdmin &&
                expiresDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      صالح حتى {formatArabicDate(expiresDate)}
                    </span>
                  </>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المشغل"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Video Stage */}
          <div className="lg:col-span-8 bg-slate-950 flex flex-col justify-between p-4 sm:p-6">
            {loading ? (
              <div className="aspect-video w-full rounded-xl bg-slate-900 flex items-center justify-center text-slate-300 text-sm">
                جاري تحميل فيديوهات الشرح...
              </div>
            ) : errorMsg ? (
              <div className="aspect-video w-full rounded-xl bg-slate-900 flex flex-col items-center justify-center p-6 text-center text-slate-200">
                <AlertCircle className="w-8 h-8 text-amber-400 mb-3" />
                <p className="text-sm max-w-md">{errorMsg}</p>
              </div>
            ) : lockedLessonSelected !== null ? (
              <div className="aspect-video w-full rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center p-6 text-center text-white">
                <div className="w-12 h-12 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center mb-4">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">
                  الدرس رقم {lockedLessonSelected} يتطلب اشتراكاً مفعلاً
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md leading-relaxed mb-6">
                  الدرس الأول متاح مجاناً للجميع، ولفتح بقية دروس المادة ({course.videoCount}{' '}
                  درس) يرجى إرسال طلب اشتراك والتواصل معنا للتفعيل.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {onRequestSubscription && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRequestSubscription(course);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                    >
                      طلب الاشتراك في المادة
                    </button>
                  )}
                  {course.previewVideo && (
                    <button
                      type="button"
                      onClick={() => {
                        setLockedLessonSelected(null);
                        setActiveVideo(course.previewVideo!);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
                    >
                      العودة للدرس الأول المجاني
                    </button>
                  )}
                </div>
              </div>
            ) : !activeVideo ? (
              <div className="aspect-video w-full rounded-xl bg-slate-900 flex flex-col items-center justify-center p-6 text-center text-slate-300">
                <Video className="w-9 h-9 text-slate-500 mb-3" />
                <p className="text-sm">لم يتم رفع فيديوهات شرح لهذه المادة بعد.</p>
              </div>
            ) : (
              <>
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-800">
                  {resolved?.type === 'iframe' && resolved.src ? (
                    <iframe
                      src={resolved.src}
                      title={activeVideo.title}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : resolved?.type === 'video' && resolved.src ? (
                    <video
                      src={resolved.src}
                      controls
                      controlsList="nodownload"
                      className="w-full h-full"
                    />
                  ) : resolved?.src ? (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-200 p-6 text-center">
                      <PlayCircle className="w-12 h-12 text-blue-400 mb-3" />
                      <p className="text-sm mb-4">هذا الدرس متاح عبر الرابط الخارجي المعتمد:</p>
                      <a
                        href={resolved.src}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
                      >
                        <span>تشغيل الدرس الآن</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-red-400 text-sm">
                      الرابط غير صالح للعرض.
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs text-slate-400 tabular-nums">
                      الدرس {activeVideo.orderIndex} من {course.videoCount || videos.length}
                      {!hasFullAccess && ' · معاينة مجانية'}
                    </p>
                    <h3 className="text-base sm:text-lg font-semibold mt-0.5">
                      {activeVideo.title}
                    </h3>
                  </div>
                  {activeVideo.durationLabel && (
                    <span className="text-xs text-slate-300 tabular-nums shrink-0">
                      المدة: {activeVideo.durationLabel}
                    </span>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Playlist (Up to 30 Videos) */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col max-h-[420px] lg:max-h-full">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  قائمة دروس المادة
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {course.videoCount || videos.length} / 30
                </span>
              </div>

              {canTrackProgress && (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    المكتمل: {completedIds.length} / {totalLessonsCount}
                  </span>
                  <button
                    type="button"
                    disabled={savingProgress}
                    onClick={handleToggleCourseComplete}
                    className={`font-semibold transition-colors ${
                      isCourseDone
                        ? 'text-emerald-700 dark:text-emerald-400 hover:underline'
                        : 'text-blue-700 dark:text-blue-400 hover:underline'
                    }`}
                  >
                    {isCourseDone ? 'الدورة مكتملة ✓' : 'تحديد الدورة كمكتملة'}
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-800">
              {videos.map((item) => {
                const isSelected =
                  lockedLessonSelected === null && activeVideo?.id === item.id;
                const isWatched = completedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`flex items-start gap-2 px-4 py-3 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                        : 'hover:bg-white dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setLockedLessonSelected(null);
                        setActiveVideo(item);
                      }}
                      className="flex-1 text-right flex items-start gap-3 min-w-0"
                    >
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold tabular-nums shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-blue-700 dark:bg-blue-600 text-white'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {item.orderIndex}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-snug line-clamp-2">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {item.durationLabel}
                          {!hasFullAccess && item.orderIndex === 1 ? ' · مجاني' : ''}
                        </p>
                      </div>
                    </button>

                    {canTrackProgress && (
                      <button
                        type="button"
                        disabled={savingProgress}
                        onClick={() => handleToggleLesson(item.id)}
                        title={isWatched ? 'تمت المشاهدة' : 'تحديد الدرس كمكتمل'}
                        aria-label={isWatched ? 'تمت المشاهدة' : 'تحديد الدرس كمكتمل'}
                        className={`mt-1 p-1.5 rounded-lg border transition-colors shrink-0 ${
                          isWatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-400'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Locked lessons 2..N for unsubscribed students */}
              {lockedCount > 0 &&
                Array.from({ length: lockedCount }, (_, i) => i + 2).map((lessonNum) => {
                  const isLockedSelected = lockedLessonSelected === lessonNum;
                  return (
                    <button
                      key={`locked-${lessonNum}`}
                      type="button"
                      onClick={() => setLockedLessonSelected(lessonNum)}
                      className={`w-full text-right px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                        isLockedSelected
                          ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                          : 'bg-slate-50/70 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold flex items-center justify-center tabular-nums shrink-0">
                          {lessonNum}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            الدرس رقم {lessonNum}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500">
                            يلزم اشتراك مفعل للمشاهدة
                          </p>
                        </div>
                      </div>
                      <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                    </button>
                  );
                })}

              {!loading && videos.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  لا توجد دروس مضافة بعد.
                </div>
              )}
            </div>

            {!hasFullAccess && onRequestSubscription && (
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestSubscription(course);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-700 dark:bg-blue-600 hover:bg-blue-800 dark:hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
                >
                  اشترك الآن لفتح جميع الدروس
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
