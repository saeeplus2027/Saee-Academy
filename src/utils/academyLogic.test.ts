import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuestionFileAddedNotificationData,
  buildSubscriptionApprovedNotificationData,
  calculateCourseProgress,
  calculateCourseRatingStats,
  calculateSubscriptionExpiry,
  canRateCourse,
  canWatchLesson,
  countUnreadNotifications,
  extractEmbedVideoUrl,
  filterCourses,
  getDegreeLabel,
  getSeasonalSubscriptionInfo,
  isAdminEmail,
  isSafeHttpUrl,
  isSubscriptionActive,
  isValidEntityId,
  isValidStarRating,
  mergeAndSortNotifications,
  sanitizeTextInput,
  toggleWatchedLesson,
} from './academyLogic';
import type { AppNotification, Course, CourseRating, StudentSubscription } from '../types/academy';

test('getSeasonalSubscriptionInfo returns 4 months for months 10..12 and 1..4, and 2 months for 5..8', () => {
  const fourMonthIndices = [9, 10, 11, 0, 1, 2, 3]; // Oct, Nov, Dec, Jan, Feb, Mar, Apr
  for (const monthIdx of fourMonthIndices) {
    const info = getSeasonalSubscriptionInfo(new Date(2026, monthIdx, 15));
    assert.equal(info.months, 4, `Expected 4 months for month index ${monthIdx}`);
    assert.equal(info.label, '4 أشهر');
  }

  const twoMonthIndices = [4, 5, 6, 7]; // May, Jun, Jul, Aug
  for (const monthIdx of twoMonthIndices) {
    const info = getSeasonalSubscriptionInfo(new Date(2026, monthIdx, 15));
    assert.equal(info.months, 2, `Expected 2 months for month index ${monthIdx}`);
    assert.equal(info.label, 'شهرين');
  }
});

test('canWatchLesson allows lesson 1 preview for all, and gates lessons 2..30 behind subscription or admin', () => {
  assert.equal(canWatchLesson(1, false, false), true);
  assert.equal(canWatchLesson(2, false, false), false);
  assert.equal(canWatchLesson(30, false, false), false);
  assert.equal(canWatchLesson(15, false, true), true);
  assert.equal(canWatchLesson(25, true, false), true);
});

test('isSubscriptionActive validates approved status and future expiry date', () => {
  const now = new Date('2026-11-30T10:00:00Z');
  const activeSub: StudentSubscription = {
    id: 'u1_c1',
    studentId: 'u1',
    courseId: 'c1',
    courseTitle: 'C++',
    status: 'approved',
    durationMonths: 4,
    expiresAt: '2027-03-30T10:00:00Z',
  };
  assert.equal(isSubscriptionActive(activeSub, now), true);

  const expiredSub: StudentSubscription = {
    ...activeSub,
    expiresAt: '2026-10-01T10:00:00Z',
  };
  assert.equal(isSubscriptionActive(expiredSub, now), false);

  const revokedSub: StudentSubscription = {
    ...activeSub,
    status: 'revoked',
  };
  assert.equal(isSubscriptionActive(revokedSub, now), false);
});

test('calculateSubscriptionExpiry adds exact calendar months safely', () => {
  const start = new Date('2026-11-30T00:00:00Z');
  const exp4 = calculateSubscriptionExpiry(start, 4);
  assert.equal(exp4.getUTCFullYear(), 2027);
  assert.equal(exp4.getUTCMonth(), 2); // March (0-indexed)
});

test('isSafeHttpUrl blocks XSS javascript/data schemes and allows https', () => {
  assert.equal(isSafeHttpUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), true);
  assert.equal(isSafeHttpUrl('http://example.com/video.mp4'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeHttpUrl('not a url'), false);
});

test('extractEmbedVideoUrl safely parses YouTube links and rejects unsafe links', () => {
  const yt = extractEmbedVideoUrl('https://www.youtube.com/watch?v=abc123XYZ');
  assert.equal(yt.type, 'iframe');
  assert.equal(yt.src, 'https://www.youtube.com/embed/abc123XYZ?rel=0');

  const bad = extractEmbedVideoUrl('javascript:alert(document.cookie)');
  assert.equal(bad.type, 'invalid');
});

test('sanitizeTextInput strips angle brackets and bounds max length', () => {
  const sanitized = sanitizeTextInput('  <script>C++</script>  ', 50);
  assert.equal(sanitized, 'scriptC++/script');
  assert.equal(sanitizeTextInput('abcdef', 3), 'abc');
});

test('isValidEntityId rejects path traversal and oversized IDs', () => {
  assert.equal(isValidEntityId('course_cpp_101'), true);
  assert.equal(isValidEntityId('../admin'), false);
  assert.equal(isValidEntityId('a'.repeat(130)), false);
});

test('filterCourses filters by degree level, majorId, and Arabic/English search query', () => {
  const sampleCourses: Course[] = [
    {
      id: 'c_cpp',
      title: 'برمجة C++ الكائنية',
      instructorName: 'م. أحمد الخطيب',
      majorId: 'm_cs',
      majorName: 'علم الحاسوب',
      degreeLevel: 'bachelor',
      price: 25,
      currency: 'د.أ',
      videoCount: 30,
      description: 'شرح شامل للغة سي بلس بلس',
      lessonSummaries: [],
      isPublished: true,
    },
    {
      id: 'c_net',
      title: 'أساسيات الشبكات CCNA',
      instructorName: 'م. سارة منصور',
      majorId: 'm_net',
      majorName: 'الشبكات وأمن المعلومات',
      degreeLevel: 'diploma',
      price: 20,
      currency: 'د.أ',
      videoCount: 30,
      description: 'دبلوم تقني في الشبكات',
      lessonSummaries: [],
      isPublished: true,
    },
  ];

  assert.equal(filterCourses(sampleCourses, { query: 'C++' }).length, 1);
  assert.equal(filterCourses(sampleCourses, { degreeLevel: 'diploma' }).length, 1);
  assert.equal(filterCourses(sampleCourses, { majorId: 'm_cs' }).length, 1);
  assert.equal(getDegreeLabel('diploma'), 'دبلوم');
  assert.equal(getDegreeLabel('bachelor'), 'بكالوريوس');
  assert.equal(isAdminEmail('aboodfakhri2004@gmail.com', true), true);
  assert.equal(isAdminEmail('aboodfakhri2004@gmail.com', false), false);
});

test('5-star rating helpers enforce 1..5 stars, subscribed-only gating, and accurate average', () => {
  assert.equal(isValidStarRating(1), true);
  assert.equal(isValidStarRating(5), true);
  assert.equal(isValidStarRating(0), false);
  assert.equal(isValidStarRating(6), false);
  assert.equal(isValidStarRating(3.5), false);

  assert.equal(canRateCourse(false), false);
  assert.equal(canRateCourse(true), true);

  const sampleRatings: CourseRating[] = [
    {
      id: 'u1_c1',
      courseId: 'c1',
      studentId: 'u1',
      studentName: 'سارة',
      rating: 5,
      isPublished: true,
    },
    {
      id: 'u2_c1',
      courseId: 'c1',
      studentId: 'u2',
      studentName: 'أحمد',
      rating: 4,
      isPublished: true,
    },
    {
      id: 'u3_c2',
      courseId: 'c2',
      studentId: 'u3',
      studentName: 'خالد',
      rating: 1,
      isPublished: true,
    },
  ];

  const stats = calculateCourseRatingStats(sampleRatings, 'c1');
  assert.equal(stats.count, 2);
  assert.equal(stats.average, 4.5);
  assert.equal(stats.distribution[5], 1);
  assert.equal(stats.distribution[4], 1);
  assert.equal(stats.distribution[1], 0);

  const emptyStats = calculateCourseRatingStats(sampleRatings, 'c_empty');
  assert.equal(emptyStats.count, 0);
  assert.equal(emptyStats.average, 0);
});

test('in-app notifications build sanitized payloads, isolate student notifications, sort newest-first, and count unread', () => {
  const subNotif = buildSubscriptionApprovedNotificationData({
    courseId: 'course_cpp',
    courseTitle: '<برمجة C++>',
    studentId: 'stu_1',
    durationMonths: 4,
  });
  assert.equal(subNotif.targetType, 'student');
  assert.equal(subNotif.type, 'subscription_approved');
  assert.equal(subNotif.courseTitle, 'برمجة C++');
  assert.ok(subNotif.message.includes('4 أشهر'));

  const qNotif = buildQuestionFileAddedNotificationData({
    questionFileId: 'qf_1',
    courseId: 'course_cpp',
    courseTitle: 'برمجة C++',
    fileTitle: 'أسئلة فاينل 2026',
    fileName: 'cpp_final.pdf',
  });
  assert.equal(qNotif.targetType, 'all_students');
  assert.equal(qNotif.type, 'question_file_added');
  assert.ok(qNotif.message.includes('أسئلة فاينل 2026'));

  const n1: AppNotification = {
    id: 'n_old',
    ...subNotif,
    createdAt: '2026-11-29T10:00:00Z',
  };
  const n2: AppNotification = {
    id: 'n_new',
    ...qNotif,
    createdAt: '2026-11-30T12:00:00Z',
  };
  const otherStudentNotif: AppNotification = {
    id: 'n_other',
    ...subNotif,
    studentId: 'stu_2',
    createdAt: '2026-11-30T15:00:00Z',
  };

  const merged = mergeAndSortNotifications([n1, otherStudentNotif], [n2, n2], 'stu_1');
  assert.deepEqual(
    merged.map((n) => n.id),
    ['n_new', 'n_old'],
  );
  assert.equal(countUnreadNotifications(merged, ['n_old']), 1);
  assert.equal(countUnreadNotifications(merged, ['n_old', 'n_new']), 0);
});

test('course watch progress toggles lessons safely and computes accurate percentages', () => {
  let watched: number[] = [];
  watched = toggleWatchedLesson(watched, 1, 30);
  watched = toggleWatchedLesson(watched, 3, 30);
  watched = toggleWatchedLesson(watched, 2, 30);
  assert.deepEqual(watched, [1, 2, 3]);

  // Force watched is idempotent, out-of-range lessons are ignored
  watched = toggleWatchedLesson(watched, 3, 30, true);
  watched = toggleWatchedLesson(watched, 31, 30, true);
  assert.deepEqual(watched, [1, 2, 3]);

  const progress10 = calculateCourseProgress(watched, 30);
  assert.equal(progress10.watchedCount, 3);
  assert.equal(progress10.totalCount, 30);
  assert.equal(progress10.percentage, 10);

  // Toggle lesson 2 off
  watched = toggleWatchedLesson(watched, 2, 30);
  assert.deepEqual(watched, [1, 3]);

  const all30 = Array.from({ length: 30 }, (_, i) => i + 1);
  assert.equal(calculateCourseProgress(all30, 30).percentage, 100);
  assert.equal(calculateCourseProgress([1, 1, 99], 10).watchedCount, 1);
});
