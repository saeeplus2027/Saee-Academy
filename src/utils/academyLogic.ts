import type {
  AppNotification,
  Course,
  CourseRating,
  DegreeLevel,
  Major,
  StudentSubscription,
} from '../types/academy';

export const ADMIN_EMAIL = 'aboodfakhri2004@gmail.com';

export const FIELD_LIMITS = {
  idMax: 128,
  nameMax: 120,
  titleMax: 160,
  lessonTitleMax: 200,
  descriptionMax: 1200,
  majorDescMax: 500,
  urlMax: 1000,
  notesMax: 1000,
  phoneMax: 40,
  adminNoteMax: 400,
  currencyMax: 20,
  maxLessons: 30,
  notifMessageMax: 500,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface SeasonalSubscriptionInfo {
  months: 4 | 2;
  label: string;
  periodDescription: string;
  monthNumber: number;
}

/**
 * Seasonal subscription rule:
 * - Months 10, 11, 12, 1, 2, 3, 4 => 4 months
 * - Months 5, 6, 7, 8 => 2 months
 * - Month 9 => 4 months (Fall academic term start)
 */
export function getSeasonalSubscriptionInfo(date: Date = new Date()): SeasonalSubscriptionInfo {
  const monthNumber = date.getMonth() + 1;
  if (monthNumber >= 5 && monthNumber <= 8) {
    return {
      months: 2,
      label: 'شهرين',
      periodDescription: 'مدة الاشتراك خلال الفترة الحالية (من شهر 5 إلى شهر 8) هي شهرين كاملين',
      monthNumber,
    };
  }
  return {
    months: 4,
    label: '4 أشهر',
    periodDescription: 'مدة الاشتراك خلال الفترة الحالية (من شهر 10 إلى شهر 4) هي 4 أشهر كاملة',
    monthNumber,
  };
}

export function calculateSubscriptionExpiry(startDate: Date, durationMonths: number): Date {
  const safeMonths = Math.max(1, Math.min(24, Math.floor(durationMonths)));
  const expiry = new Date(startDate.getTime());
  expiry.setMonth(expiry.getMonth() + safeMonths);
  return expiry;
}

export function toJsDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'object' && value !== null && 'seconds' in value && typeof (value as { seconds: number }).seconds === 'number') {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  return null;
}

export function isSubscriptionActive(
  subscription: StudentSubscription | undefined | null,
  now: Date = new Date(),
): boolean {
  if (!subscription || subscription.status !== 'approved') {
    return false;
  }
  const expiresAt = toJsDate(subscription.expiresAt);
  if (!expiresAt) return false;
  return expiresAt.getTime() > now.getTime();
}

export function canWatchLesson(
  lessonNumber: number,
  isAdmin: boolean,
  isSubscribed: boolean,
): boolean {
  if (isAdmin) return true;
  if (lessonNumber === 1) return true;
  return isSubscribed;
}

export function sanitizeTextInput(raw: string, maxLength: number): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return cleaned.slice(0, maxLength).trim();
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.length > FIELD_LIMITS.urlMax) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidEntityId(id: string): boolean {
  return id.length >= 1 && id.length <= FIELD_LIMITS.idMax && ID_PATTERN.test(id);
}

export function generateSafeId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${safePrefix}_${Date.now()}_${rand}`;
}

export function getDegreeLabel(degreeLevel: DegreeLevel): string {
  return degreeLevel === 'diploma' ? 'دبلوم' : 'بكالوريوس';
}

export function filterMajors(
  majors: Major[],
  degreeFilter: 'all' | DegreeLevel,
  searchQuery: string,
): Major[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return majors.filter((major) => {
    if (degreeFilter !== 'all' && major.degreeLevel !== degreeFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      major.name.toLowerCase().includes(normalizedQuery) ||
      major.description.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function filterCourses(
  courses: Course[],
  options: {
    query?: string;
    majorId?: string | 'all';
    degreeLevel?: 'all' | DegreeLevel;
  },
): Course[] {
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();
  const majorId = options.majorId ?? 'all';
  const degreeLevel = options.degreeLevel ?? 'all';

  return courses.filter((course) => {
    if (degreeLevel !== 'all' && course.degreeLevel !== degreeLevel) {
      return false;
    }
    if (majorId !== 'all' && course.majorId !== majorId) {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      course.title.toLowerCase().includes(normalizedQuery) ||
      course.instructorName.toLowerCase().includes(normalizedQuery) ||
      course.majorName.toLowerCase().includes(normalizedQuery) ||
      course.description.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function extractEmbedVideoUrl(rawUrl: string): { type: 'iframe' | 'video' | 'invalid'; src: string } {
  if (!isSafeHttpUrl(rawUrl)) {
    return { type: 'invalid', src: '' };
  }
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
      const vid = parsed.searchParams.get('v');
      if (vid && /^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return { type: 'iframe', src: `https://www.youtube.com/embed/${vid}?rel=0` };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return { type: 'iframe', src: trimmed };
      }
    }
    if (host === 'youtu.be') {
      const vid = parsed.pathname.replace(/^\//, '');
      if (/^[a-zA-Z0-9_-]{6,20}$/.test(vid)) {
        return { type: 'iframe', src: `https://www.youtube.com/embed/${vid}?rel=0` };
      }
    }
    if (host === 'player.vimeo.com' || host === 'vimeo.com') {
      const vimeoId = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (/^\d+$/.test(vimeoId)) {
        return { type: 'iframe', src: `https://player.vimeo.com/video/${vimeoId}` };
      }
    }
    if (trimmed.match(/\.(mp4|webm|ogg)(\?.*)?$/i)) {
      return { type: 'video', src: trimmed };
    }
    return { type: 'iframe', src: trimmed };
  } catch {
    return { type: 'invalid', src: '' };
  }
}

export function isAdminEmail(email: string | null | undefined, emailVerified: boolean | null | undefined): boolean {
  return Boolean(emailVerified && email && email.toLowerCase() === ADMIN_EMAIL);
}

export function isValidStarRating(rating: number): boolean {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
}

export function canRateCourse(isSubscribed: boolean): boolean {
  return Boolean(isSubscribed);
}

export interface CourseRatingStats {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function calculateCourseRatingStats(
  ratings: CourseRating[],
  courseId: string,
): CourseRatingStats {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let sum = 0;
  let count = 0;

  for (const item of ratings) {
    if (item.courseId !== courseId) continue;
    if (!isValidStarRating(item.rating)) continue;
    const star = item.rating as 1 | 2 | 3 | 4 | 5;
    distribution[star] += 1;
    sum += star;
    count += 1;
  }

  const average = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
  return { average, count, distribution };
}

export function buildSubscriptionApprovedNotificationData(params: {
  courseId: string;
  courseTitle: string;
  studentId: string;
  durationMonths: number;
}): Omit<AppNotification, 'id' | 'createdAt'> {
  const safeCourseTitle = sanitizeTextInput(params.courseTitle, FIELD_LIMITS.titleMax) || 'المادة';
  const safeMonths = Math.max(1, Math.min(24, Math.floor(params.durationMonths)));
  return {
    targetType: 'student',
    studentId: params.studentId,
    type: 'subscription_approved',
    title: sanitizeTextInput('تم قبول طلب اشتراكك', FIELD_LIMITS.titleMax),
    message: sanitizeTextInput(
      `تم تفعيل اشتراكك في مادة "${safeCourseTitle}" لمدة ${safeMonths} أشهر بنجاح، ويمكنك الآن مشاهدة كافة الدروس.`,
      FIELD_LIMITS.notifMessageMax,
    ),
    courseId: params.courseId,
    courseTitle: safeCourseTitle,
    isPublished: true,
  };
}

export function buildQuestionFileAddedNotificationData(params: {
  questionFileId: string;
  courseId: string;
  courseTitle: string;
  fileTitle: string;
  fileName: string;
}): Omit<AppNotification, 'id' | 'createdAt'> {
  const safeCourseTitle = sanitizeTextInput(params.courseTitle, FIELD_LIMITS.titleMax) || 'المادة';
  const safeFileTitle = sanitizeTextInput(params.fileTitle, FIELD_LIMITS.titleMax) || 'ملف جديد';
  const safeFileName = sanitizeTextInput(params.fileName, FIELD_LIMITS.nameMax);
  const fileLabel = safeFileName ? `${safeFileTitle} (${safeFileName})` : safeFileTitle;
  return {
    targetType: 'all_students',
    type: 'question_file_added',
    title: sanitizeTextInput('ملف جديد في مكتبة الأسئلة', FIELD_LIMITS.titleMax),
    message: sanitizeTextInput(
      `تمت إضافة "${fileLabel}" لمادة ${safeCourseTitle} في مكتبة الأسئلة.`,
      FIELD_LIMITS.notifMessageMax,
    ),
    courseId: params.courseId,
    courseTitle: safeCourseTitle,
    questionFileId: params.questionFileId,
    isPublished: true,
  };
}

export function mergeAndSortNotifications(
  personal: AppNotification[],
  broadcasts: AppNotification[],
  studentId?: string | null,
): AppNotification[] {
  const byId = new Map<string, AppNotification>();
  for (const item of [...broadcasts, ...personal]) {
    if (!item || !item.id || item.isPublished === false) continue;
    if (item.targetType === 'student' && (!studentId || item.studentId !== studentId)) {
      continue;
    }
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const timeA = toJsDate(a.createdAt)?.getTime() ?? 0;
    const timeB = toJsDate(b.createdAt)?.getTime() ?? 0;
    return timeB - timeA;
  });
}

export function countUnreadNotifications(
  notifications: AppNotification[],
  readIds: ReadonlySet<string> | readonly string[],
): number {
  const readSet = readIds instanceof Set ? readIds : new Set(readIds);
  let unread = 0;
  for (const item of notifications) {
    if (!readSet.has(item.id)) {
      unread += 1;
    }
  }
  return unread;
}

export interface CourseProgressSummary {
  watchedCount: number;
  totalCount: number;
  percentage: number;
}

export function normalizeWatchedLessons(
  watchedLessons: readonly number[],
  totalVideos: number,
): number[] {
  const maxLesson = Math.max(1, Math.min(FIELD_LIMITS.maxLessons, Math.floor(totalVideos || 30)));
  const unique = new Set<number>();
  for (const num of watchedLessons) {
    if (Number.isInteger(num) && num >= 1 && num <= maxLesson) {
      unique.add(num);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function toggleWatchedLesson(
  watchedLessons: readonly number[],
  lessonNumber: number,
  totalVideos: number,
  forceWatched?: boolean,
): number[] {
  const maxLesson = Math.max(1, Math.min(FIELD_LIMITS.maxLessons, Math.floor(totalVideos || 30)));
  const normalized = normalizeWatchedLessons(watchedLessons, maxLesson);
  if (!Number.isInteger(lessonNumber) || lessonNumber < 1 || lessonNumber > maxLesson) {
    return normalized;
  }
  const set = new Set(normalized);
  const shouldWatch = forceWatched !== undefined ? forceWatched : !set.has(lessonNumber);
  if (shouldWatch) {
    set.add(lessonNumber);
  } else {
    set.delete(lessonNumber);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function calculateCourseProgress(
  watchedLessons: readonly number[],
  totalVideos: number,
): CourseProgressSummary {
  const totalCount = Math.max(0, Math.min(FIELD_LIMITS.maxLessons, Math.floor(totalVideos || 0)));
  if (totalCount === 0) {
    return { watchedCount: 0, totalCount: 0, percentage: 0 };
  }
  const normalized = normalizeWatchedLessons(watchedLessons, totalCount);
  const watchedCount = normalized.length;
  const percentage = Math.min(100, Math.round((watchedCount / totalCount) * 100));
  return { watchedCount, totalCount, percentage };
}
