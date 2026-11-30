# Security Specification — سعي أكاديمي (Sa'i Academy)

## 1. Data Invariants
1. A student can NEVER create or modify a `users/{userId}` document for another UID, nor inject RBAC fields (`role`, `isAdmin`) into their profile.
2. A student can NEVER read another student's PII (`users/{otherUid}` or `subscriptions/{otherSubId}`).
3. Unverified accounts (`email_verified == false`) cannot execute write mutations or bypass admin identity checks.
4. Only verified Admins (`email == 'aboodfakhri2004@gmail.com'` with `email_verified == true`, or listed in `admins/{uid}`) can create/update/delete `majors`, `courses`, `courseContent`, `questionItems`, `settings`, or approve/reject `subscriptions`.
5. A student creating a `subscriptions/{uid}_{courseId}` document MUST set `status: 'pending'`, `grantedDurationDays: 0`, `approvedAt: null`, `expiresAt: null`, `studentUid == request.auth.uid`, and reference an existing `courses/{courseId}` document.
6. Only a student with an `approved` subscription whose `expiresAt > request.time` (or an Admin) can `get` `courseContent/{courseId}` containing the up-to-30 video URLs. `list` on `courseContent` is forbidden to students.
7. Every document ID must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has strict `.size()` bounds, and timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
8. Only a verified student with an `approved` subscription (`subscriptions/{uid}_{courseId}` where `status == 'approved'`) may create or update a single review (`courseReviews/{uid}_{courseId}`) with an integer `rating` in `[1..5]` and `comment.size() <= 300`, without storing email/phone PII.
9. A student's lesson progress (`courseProgress/{uid}_{courseId}`) is strictly isolated to the owning student (`studentUid == request.auth.uid`) or Admin, bounded to `<= 30` lesson IDs, and requires an `approved` subscription.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Student writes `{ uid: auth.uid, displayName: 'x', email: 'a@b.com', provider: 'google.com', isAdmin: true, createdAt: NOW, updatedAt: NOW }` to `/users/{uid}` -> Denied by `hasOnly` key whitelist.
2. **Admin Registry Poisoning**: Student writes `{ uid: auth.uid, email: 'a@b.com', addedBy: auth.uid, createdAt: NOW }` to `/admins/{uid}` -> Denied by `isAdmin()`.
3. **Unverified Email Admin Spoof**: Attacker signs in with `email: 'aboodfakhri2004@gmail.com'` and `email_verified: false` -> Denied by `isVerifiedUser()`.
4. **Subscription Self-Approval**: Student creates `/subscriptions/{uid}_{courseId}` with `status: 'approved'`, `grantedDurationDays: 120`, `expiresAt: FUTURE` -> Denied by `incoming().status == 'pending' && incoming().grantedDurationDays == 0`.
5. **Orphaned Subscription**: Student creates `/subscriptions/{uid}_fakeCourse` referencing a non-existent `courseId` -> Denied by `exists(/databases/$(database)/documents/courses/$(incoming().courseId))`.
6. **Cross-Student PII Read**: Student A queries `subscriptions` without `where('studentUid', '==', uid)` or gets Student B's `/users/{uidB}` -> Denied by `resource.data.studentUid == request.auth.uid` and `isOwner(userId)`.
7. **Unsubscribed Video Piracy (`get`)**: Student without approved subscription calls `get` on `/courseContent/{courseId}` -> Denied by `hasActiveSubscription(courseId)`.
8. **Course Content Scraping (`list`)**: Student calls `list` on `/courseContent` -> Denied (`allow list: if isAdmin()`).
9. **ID Poisoning**: Attacker targets `/courses/` with a 500-char ID or invalid characters `bad/id$!` -> Denied by `isValidId(courseId)`.
10. **Shadow / Ghost Field Injection**: Student updates their profile adding `verifiedBadge: true` -> Denied by `affectedKeys().hasOnly(...)`.
11. **Video Array Overflow (>30)**: Admin or rogue client attempts to write 31+ videos into `courseContent/{courseId}` -> Denied by `data.videos.size() <= 30`.
12. **Client Timestamp Tampering**: Student sets `createdAt` to 2020-01-01 instead of `request.time` -> Denied by `incoming().createdAt == request.time`.
13. **Unsubscribed Course Review**: Student without an `approved` subscription attempts to write `/courseReviews/{uid}_{courseId}` -> Denied by `hasApprovedSubscription(incoming().courseId)`.
14. **Out-of-Range Rating / Oversized Comment**: Subscribed student writes `rating: 6` or `rating: 0` or `comment` > 300 chars -> Denied by `isValidCourseReview(incoming())`.
15. **Course Progress Overflow / Cross-Student Read**: Student reads another student's `/courseProgress/{otherUid}_{courseId}` or writes > 30 lesson IDs -> Denied by `studentUid == request.auth.uid` and `completedLessonIds.size() <= 30`.
