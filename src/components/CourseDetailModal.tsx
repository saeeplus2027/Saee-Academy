import React, { useEffect, useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  MessageCircle,
  Play,
  PlayCircle,
  Star,
  Trash2,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ACADEMY_LIMITS, type Course, type CourseReview, type SubscriptionRequest } from '../types/academy';
import {
  formatArabicDate,
  formatDegreeLabel,
  getSeasonalSubscriptionInfo,
  sanitizeText,
} from '../utils/subscriptionSeason';

interface CourseDetailModalProps {
  course: Course | null;
  subscription: SubscriptionRequest | null;
  reviews: CourseReview[];
  isFavorite: boolean;
  onToggleFavorite: (course: Course) => void;
  onClose: () => void;
  onOpenInquiry: () => void;
  onOpenPlayer: (course: Course) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'ضعيف',
  2: 'مقبول',
  3: 'جيد',
  4: 'جيد جداً',
  5: 'ممتاز',
};

export function CourseDetailModal({
  course,
  subscription,
  reviews,
  isFavorite,
  onToggleFavorite,
  onClose,
  onOpenInquiry,
  onOpenPlayer,
}: CourseDetailModalProps) {
  const { user, profile, isAdmin, openAuthModal, resendVerification, refreshVerificationState } =
    useAuth();
  const [phone, setPhone] = useState(profile?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const myReview = useMemo(
    () => (user ? reviews.find((r) => r.studentUid === user.uid) || null : null),
    [reviews, user],
  );

  const [ratingInput, setRatingInput] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [commentInput, setCommentInput] = useState<string>('');
  const [savingReview, setSavingReview] = useState(false);
  const [deletingReview, setDeletingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setRatingInput(myReview?.rating ?? 5);
    setCommentInput(myReview?.comment ?? '');
    setReviewFeedback(null);
    setHoveredRating(0);
  }, [course?.id, myReview?.rating, myReview?.comment]);

  if (!course) return null;

  const season = getSeasonalSubscriptionInfo();
  const now = new Date();
  const expiresDate = subscription?.expiresAt?.toDate ? subscription.expiresAt.toDate() : null;
  const isApprovedAndActive =
    subscription?.status === 'approved' && (!expiresDate || expiresDate > now);
  const canReviewCourse = subscription?.status === 'approved';
  const isExpired =
    subscription?.status === 'approved' && expiresDate !== null && expiresDate <= now;
  const isPending = subscription?.status === 'pending';

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10) / 10
      : 0;

  const handleRequestSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('سجّل دخولك أولاً لتتمكن من إرسال طلب اشتراك في هذه المادة.');
      return;
    }

    if (!user.emailVerified) {
      setFeedback({
        type: 'error',
        text: 'يرجى تأكيد بريدك الإلكتروني أولاً قبل إرسال طلب الاشتراك.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    const subId = `${user.uid}_${course.id}`;
    const subRef = doc(db, 'subscriptions', subId);

    try {
      if (!subscription) {
        await setDoc(subRef, {
          studentUid: user.uid,
          studentName: sanitizeText(
            profile?.displayName || user.displayName || user.email?.split('@')[0] || 'طالب',
            120,
          ),
          studentEmail: sanitizeText(user.email || 'student@sai.edu', 200),
          studentPhone: sanitizeText(phone, 40),
          courseId: course.id,
          courseTitle: sanitizeText(course.title, 150),
          majorId: course.majorId,
          majorName: sanitizeText(course.majorName, 120),
          degreeType: course.degreeType,
          instructorName: sanitizeText(course.instructorName, 120),
          price: course.subscriptionPrice,
          requestedDurationMonths: season.months,
          requestedDurationLabel: season.label,
          status: 'pending',
          grantedDurationDays: 0,
          grantedDurationLabel: '',
          adminNote: '',
          approvedAt: null,
          expiresAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(subRef, {
          studentPhone: sanitizeText(phone, 40),
          requestedDurationMonths: season.months,
          requestedDurationLabel: season.label,
          status: 'pending',
          grantedDurationDays: 0,
          grantedDurationLabel: '',
          approvedAt: null,
          expiresAt: null,
          updatedAt: serverTimestamp(),
        });
      }

      setFeedback({
        type: 'success',
        text: 'تم إرسال طلب الاشتراك إلى الأدمن بنجاح! تواصل معنا لإتمام الدفع وتفعيل المادة فوراً.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `subscriptions/${subId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canReviewCourse) return;

    if (!user.emailVerified) {
      setReviewFeedback({
        type: 'error',
        text: 'يرجى تأكيد بريدك الإلكتروني أولاً قبل نشر التقييم.',
      });
      return;
    }

    const clampedRating = Math.min(5, Math.max(1, Math.round(ratingInput)));
    const cleanedComment = sanitizeText(commentInput, ACADEMY_LIMITS.MAX_REVIEW_COMMENT_LEN);
    const reviewId = `${user.uid}_${course.id}`;
    const reviewRef = doc(db, 'courseReviews', reviewId);
    const studentName = sanitizeText(
      profile?.displayName || user.displayName || user.email?.split('@')[0] || 'طالب',
      ACADEMY_LIMITS.MAX_NAME_LEN,
    );

    setSavingReview(true);
    setReviewFeedback(null);

    try {
      if (!myReview) {
        await setDoc(reviewRef, {
          studentUid: user.uid,
          studentName,
          courseId: course.id,
          rating: clampedRating,
          comment: cleanedComment,
          isPublished: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(reviewRef, {
          studentName,
          rating: clampedRating,
          comment: cleanedComment,
          updatedAt: serverTimestamp(),
        });
      }
      setReviewFeedback({
        type: 'success',
        text: myReview ? 'تم تحديث تقييمك للمادة بنجاح.' : 'شكراً لك! تم إضافة تقييمك للمادة.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `courseReviews/${reviewId}`);
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!user || !myReview) return;
    const reviewId = `${user.uid}_${course.id}`;
    setDeletingReview(true);
    setReviewFeedback(null);

    try {
      await deleteDoc(doc(db, 'courseReviews', reviewId));
      setRatingInput(5);
      setCommentInput('');
      setReviewFeedback({
        type: 'success',
        text: 'تم حذف تقييمك من هذه المادة.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courseReviews/${reviewId}`);
    } finally {
      setDeletingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-xl relative max-h-[90vh] overflow-y-auto">
        <div className="absolute top-5 left-5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleFavorite(course)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              isFavorite
                ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${isFavorite ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400' : ''}`}
            />
            <span>{isFavorite ? 'في المفضلة' : 'حفظ'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Course Kicker (Zero-Pill Clean Text) */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
          <span className="font-medium text-blue-700 dark:text-blue-400">
            {formatDegreeLabel(course.degreeType)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{course.majorName}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 tabular-nums">
            <Star
              className={`w-3.5 h-3.5 ${
                reviewCount > 0
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-slate-300 dark:text-slate-600'
              }`}
            />
            {reviewCount > 0 ? (
              <span>
                <strong className="font-bold text-slate-900 dark:text-slate-100">
                  {averageRating.toFixed(1)}
                </strong>{' '}
                / 5 ({reviewCount} تقييم)
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">بدون تقييمات بعد</span>
            )}
          </span>
        </div>

        <h2
          id="course-detail-title"
          className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2 pl-28"
        >
          {course.title}
        </h2>
        {course.description && (
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            {course.description}
          </p>
        )}

        {/* Key Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <UserCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>المحاضر</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {course.instructorName}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <Video className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>فيديوهات الشرح</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {course.videoCount} / {course.maxVideos} فيديو
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <BookOpen className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span>قيمة الاشتراك</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {course.subscriptionPrice} {course.currency}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70">
            <div className="flex items-center gap-1.5 text-xs text-blue-800 dark:text-blue-300 mb-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>مدة الاشتراك</span>
            </div>
            <p className="text-sm font-bold text-blue-900 dark:text-blue-200 tabular-nums">
              {season.label}
            </p>
          </div>
        </div>

        {/* Seasonal Duration Explanation */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 mb-5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">
            نظام مدة الاشتراك الحالي (شهر {season.currentMonthName}): {season.label}
          </p>
          <p>{season.detailNote}</p>
        </div>

        {/* Free First Lesson Preview Bar */}
        {!isAdmin && !isApprovedAndActive && course.previewVideo && (
          <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/70 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-blue-950 dark:text-blue-100">
                الدرس الأول مجاني للجميع
              </p>
              <p className="text-xs text-blue-800 dark:text-blue-300 mt-0.5">
                {course.previewVideo.title} · بقية الدروس ({Math.max(course.videoCount - 1, 0)}) تتطلب اشتراكاً مفعلاً
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPlayer(course)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              <PlayCircle className="w-4 h-4" />
              <span>مشاهدة الدرس الأول مجاناً</span>
            </button>
          </div>
        )}

        {/* Status or Action Area */}
        {feedback && (
          <div
            className={`mb-4 p-3.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/70 text-red-700 dark:text-red-300'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {user && !user.emailVerified && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span>يرجى تأكيد بريدك الإلكتروني من الرابط المرسل إليك لإتمام الطلب.</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void resendVerification()}
                className="underline font-semibold"
              >
                إعادة إرسال
              </button>
              <button
                type="button"
                onClick={() => void refreshVerificationState()}
                className="px-2.5 py-1 rounded-md bg-amber-900 dark:bg-amber-600 text-white font-medium"
              >
                تحقق الآن
              </button>
            </div>
          </div>
        )}

        {isAdmin || isApprovedAndActive ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isAdmin ? 'صلاحية الأدمن — معاينة كاملة' : 'اشتراكك مفعّل لهذه المادة'}</span>
              </p>
              {!isAdmin && subscription?.grantedDurationLabel && (
                <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 tabular-nums">
                  المدة الممنوحة: {subscription.grantedDurationLabel} · ينتهي في{' '}
                  {formatArabicDate(expiresDate)}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenPlayer(course)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 dark:bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-800 dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" />
              <span>مشاهدة فيديوهات الشرح</span>
            </button>
          </div>
        ) : isPending ? (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 space-y-3">
            <div className="flex items-start gap-2.5">
              <Clock className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  طلب الاشتراك قيد المراجعة
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                  وصل طلبك إلى الأدمن بنجاح. يرجى التواصل معنا لإتمام الدفع وتفعيل الاشتراك
                  مباشرة.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenInquiry}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-900 dark:bg-amber-600 text-white text-xs font-medium hover:bg-amber-950 dark:hover:bg-amber-500 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>بيانات الدفع والتواصل (للاستفسار والاشتراك)</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleRequestSubscription} className="space-y-4">
            {subscription?.status === 'rejected' && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs text-red-800 dark:text-red-300">
                <p className="font-semibold">تم رفض الطلب السابق</p>
                {subscription.adminNote && <p className="mt-1">السبب: {subscription.adminNote}</p>}
              </div>
            )}
            {isExpired && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200">
                انتهت مدة عرض الاشتراك السابقة. يمكنك إرسال طلب تجديد الآن.
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                رقم الواتساب / الهاتف (لتسهيل مطابقة الدفع مع الإدارة)
              </label>
              <input
                type="tel"
                dir="ltr"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+962 7X XXX XXXX"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 px-5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
              >
                {submitting
                  ? 'جاري إرسال الطلب...'
                  : subscription
                    ? 'إعادة إرسال طلب اشتراك'
                    : 'طلب اشتراك في المادة'}
              </button>

              <button
                type="button"
                onClick={onOpenInquiry}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <span>للاستفسار والاشتراك</span>
              </button>
            </div>
          </form>
        )}

        {/* Course Average Rating & Student Reviews */}
        <div className="mt-7 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تقييمات المادة وآراء المشتركين
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {reviewCount > 0
                  ? `متوسط التقييم بناءً على ${reviewCount} ${reviewCount === 1 ? 'تقييم' : 'تقييمات'}`
                  : 'لم يتم إضافة تقييمات لهذه المادة حتى الآن'}
              </p>
            </div>

            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 self-start sm:self-auto">
              <div className="flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((starValue) => (
                  <Star
                    key={starValue}
                    className={`w-4 h-4 ${
                      starValue <= Math.round(averageRating) && reviewCount > 0
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                {reviewCount > 0 ? `${averageRating.toFixed(1)} / 5` : '—'}
              </span>
            </div>
          </div>

          {/* Review Submission / Edit Form (Subscribers Only) */}
          {canReviewCourse ? (
            <form
              onSubmit={handleSaveReview}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {myReview ? 'تعديل تقييمك للمادة' : 'أضف تقييمك للمادة'}
                </span>
                <div className="flex items-center gap-2">
                  <div
                    className="flex items-center gap-1"
                    role="radiogroup"
                    aria-label="اختيار عدد النجوم"
                  >
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const activeValue = hoveredRating || ratingInput;
                      const isFilled = starValue <= activeValue;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => setRatingInput(starValue)}
                          onMouseEnter={() => setHoveredRating(starValue)}
                          onMouseLeave={() => setHoveredRating(0)}
                          aria-label={`${starValue} من 5 نجوم`}
                          aria-checked={ratingInput === starValue}
                          role="radio"
                          className="p-0.5 rounded focus:outline-none focus:ring-2 focus:ring-amber-400/50 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              isFilled
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                    ({hoveredRating || ratingInput}/5 · {RATING_LABELS[hoveredRating || ratingInput]})
                  </span>
                </div>
              </div>

              <div>
                <textarea
                  rows={2}
                  maxLength={ACADEMY_LIMITS.MAX_REVIEW_COMMENT_LEN}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="اكتب تعليقاً قصيراً عن تجربتك مع المادة (اختياري)..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
                />
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  <span>التقييم متاح للطلاب المشتركين في المادة فقط</span>
                  <span>
                    {commentInput.length} / {ACADEMY_LIMITS.MAX_REVIEW_COMMENT_LEN}
                  </span>
                </div>
              </div>

              {reviewFeedback && (
                <div
                  className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                    reviewFeedback.type === 'success'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                  }`}
                >
                  {reviewFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{reviewFeedback.text}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={savingReview || deletingReview}
                  className="px-4 py-2 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors disabled:opacity-60"
                >
                  {savingReview
                    ? 'جاري الحفظ...'
                    : myReview
                      ? 'تحديث التقييم'
                      : 'نشر التقييم'}
                </button>

                {myReview && (
                  <button
                    type="button"
                    disabled={savingReview || deletingReview}
                    onClick={() => void handleDeleteReview()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-800/70 bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deletingReview ? 'جاري الحذف...' : 'حذف تقييمي'}</span>
                  </button>
                )}
              </div>
            </form>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5">
              يمكن للطلاب المشتركين في هذه المادة إضافة تقييم بالنجوم وتعليق قصير بعد تفعيل اشتراكهم.
            </p>
          )}

          {/* Published Reviews List */}
          {reviews.length > 0 && (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pl-1">
              {reviews.map((rev) => {
                const isOwn = user?.uid === rev.studentUid;
                const revDate = rev.updatedAt?.toDate ? rev.updatedAt.toDate() : null;
                return (
                  <div
                    key={rev.id}
                    className={`p-3.5 rounded-xl border text-xs ${
                      isOwn
                        ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/70'
                        : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {rev.studentName}
                        </span>
                        {isOwn && (
                          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                            · تقييمك
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-0.5" aria-label={`${rev.rating} من 5 نجوم`}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                        {revDate && (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                            {formatArabicDate(revDate)}
                          </span>
                        )}
                      </div>
                    </div>
                    {rev.comment && (
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
