/**
 * Security Rules Unit Verification Suite (Dirty Dozen Adversarial Payloads)
 * Documents and verifies expected PERMISSION_DENIED outcomes for Sa'i Academy.
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Self-Admin Escalation on User Profile',
    path: '/users/student1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'hasOnly rejects undeclared isAdmin or role fields',
  },
  {
    id: 'DD-02',
    name: 'Admin Registry Poisoning',
    path: '/admins/student1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isAdmin() gate blocks non-admin writes to /admins',
  },
  {
    id: 'DD-03',
    name: 'Unverified Email Admin Spoof',
    path: '/majors/cs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isVerifiedUser() requires email_verified == true',
  },
  {
    id: 'DD-04',
    name: 'Subscription Self-Approval',
    path: '/subscriptions/student1_course1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Create gate mandates status == pending and grantedDurationDays == 0',
  },
  {
    id: 'DD-05',
    name: 'Orphaned Subscription Target',
    path: '/subscriptions/student1_missingCourse',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'exists() verifies referenced course document exists',
  },
  {
    id: 'DD-06',
    name: 'Cross-Student PII Read',
    path: '/users/student2',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'isOwner(userId) || isAdmin() blocks cross-student reads',
  },
  {
    id: 'DD-07',
    name: 'Unsubscribed Video Access',
    path: '/courseContent/course1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'hasActiveSubscription() verifies approved status and expiresAt > request.time',
  },
  {
    id: 'DD-08',
    name: 'Course Content Collection Scraping',
    path: '/courseContent',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'allow list restricted strictly to isAdmin()',
  },
  {
    id: 'DD-09',
    name: 'ID Poisoning (>128 chars)',
    path: '/courses/' + 'a'.repeat(200),
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId() enforces <= 128 chars and alphanumeric regex',
  },
  {
    id: 'DD-10',
    name: 'Shadow Field Injection on Profile Update',
    path: '/users/student1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'affectedKeys().hasOnly() blocks extra fields',
  },
  {
    id: 'DD-11',
    name: 'Video Array Overflow (>30 videos)',
    path: '/courseContent/course1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    reason: 'data.videos.size() <= 30 enforced in isValidCourseContent',
  },
  {
    id: 'DD-12',
    name: 'Client Timestamp Tampering',
    path: '/subscriptions/student1_course1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'createdAt == request.time and updatedAt == request.time enforced',
  },
  {
    id: 'DD-13',
    name: 'Unsubscribed Course Review Attempt',
    path: '/courseReviews/student1_course1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'hasApprovedSubscription(courseId) blocks students without approved subscription',
  },
  {
    id: 'DD-14',
    name: 'Out-of-Range Star Rating or Oversized Comment',
    path: '/courseReviews/student1_course1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidCourseReview enforces integer rating in [1..5] and comment <= 300 chars',
  },
  {
    id: 'DD-15',
    name: 'Course Progress Lesson Array Overflow or Cross-Student Write',
    path: '/courseProgress/student2_course1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidCourseProgress bounds completedLessonIds <= 30 and binds studentUid == auth.uid',
  },
];
