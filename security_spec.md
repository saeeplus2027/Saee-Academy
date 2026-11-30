# Sa'i Academy Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. A user profile in `/users/{userId}` can only be created with `role == 'student'` and `uid == request.auth.uid`; users cannot self-promote to `admin`.
2. Users cannot read or list another student's profile, email, phone, or subscription requests (PII isolation).
3. Lesson videos `lessonNumber > 1` in `/courses/{courseId}/lessons/{lessonId}` cannot be read unless `isAdmin()` or the student has an approved, non-expired `/subscriptions/{uid}_{courseId}` document (`expiresAt > request.time`).
4. A student can only create `/subscriptionRequests/{requestId}` with `studentId == request.auth.uid`, `status == 'pending'`, and `exists(/databases/$(database)/documents/courses/$(courseId))`.
5. Only an authenticated verified Admin (`aboodfakhri2004@gmail.com` with `email_verified == true` or `/admins/{uid}`) can write majors, courses, lessons, questionFiles, appSettings, or approve/reject subscription requests and grant `/subscriptions/{subId}`.
6. All timestamps (`createdAt`, `updatedAt`, `approvedAt`) are validated against `request.time`.
7. All strings, IDs, and arrays are strictly bounded by type, regex (`^[a-zA-Z0-9_\-]+$`), and `.size()`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Student creates `/users/stu1` with `role: "admin"`.
2. **Ghost Field Injection**: Student creates `/users/stu1` with extra field `isPremium: true`.
3. **PII Cross-Read**: Student A reads `/users/stu2` or lists `/users`.
4. **Unauthenticated Spoof**: Unauthenticated client creates `/subscriptionRequests/req1`.
5. **Self-Approval State Shortcut**: Student creates `/subscriptionRequests/req2` with `status: "approved"`.
6. **Impersonated Request**: Student A creates `/subscriptionRequests/req3` with `studentId: "stu2"`.
7. **Direct Subscription Forgery**: Student creates `/subscriptions/stu1_course1` with `status: "approved"`.
8. **Paid Video Scraping**: Unsubscribed student reads `/courses/c1/lessons/lesson_2`.
9. **Orphaned Request**: Student submits `/subscriptionRequests/req4` for non-existent `courseId: "fake_999"`.
10. **ID Poisoning**: Client writes to `/courses/${"a".repeat(200)}` or invalid characters `../admin`.
11. **Timestamp Forgery**: Student submits `createdAt` set to year 2099 instead of `request.time`.
12. **Unverified Admin Email Spoof**: User with `email: "aboodfakhri2004@gmail.com"` and `email_verified: false` tries to create a course.
