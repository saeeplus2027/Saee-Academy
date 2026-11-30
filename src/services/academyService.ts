import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AppNotification,
  AuthProviderType,
  Course,
  CourseLesson,
  CourseProgress,
  CourseRating,
  InquirySettings,
  LessonSummary,
  Major,
  QuestionFile,
  StudentSubscription,
  SubscriptionRequest,
  SubscriptionRequestStatus,
  UserProfile,
} from '../types/academy';
import {
  buildQuestionFileAddedNotificationData,
  buildSubscriptionApprovedNotificationData,
  calculateSubscriptionExpiry,
  FIELD_LIMITS,
  generateSafeId,
  isSafeHttpUrl,
  isValidEntityId,
  isValidStarRating,
  mergeAndSortNotifications,
  normalizeWatchedLessons,
  sanitizeTextInput,
} from '../utils/academyLogic';
import {
  buildSeedLessonsForCourse,
  buildThirtyLessonSummaries,
  DEFAULT_INQUIRY_SETTINGS,
  SEED_COURSES,
  SEED_MAJORS,
  SEED_QUESTION_FILES,
} from '../data/seedCatalog';

function resolveProviderType(user: User): AuthProviderType {
  const pid = user.providerData[0]?.providerId || '';
  if (pid.includes('apple')) return 'apple';
  if (pid.includes('google')) return 'google';
  return 'password';
}

export async function syncUserProfile(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(userRef);
    const displayName = sanitizeTextInput(
      user.displayName || user.email?.split('@')[0] || 'طالب سعي',
      FIELD_LIMITS.nameMax,
    );
    const email = sanitizeTextInput(user.email || `${user.uid}@user.local`, 254);
    const photoURL = user.photoURL && isSafeHttpUrl(user.photoURL) ? user.photoURL.slice(0, FIELD_LIMITS.urlMax) : '';
    const provider = resolveProviderType(user);

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        provider,
        role: 'student',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        payload.photoURL = photoURL;
      }
      await setDoc(userRef, payload);
    } else {
      const updates: Record<string, unknown> = {
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        updates.photoURL = photoURL;
      }
      await updateDoc(userRef, updates);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePublicCatalog(callbacks: {
  onMajors: (majors: Major[]) => void;
  onCourses: (courses: Course[]) => void;
  onInquirySettings: (settings: InquirySettings | null) => void;
  onCourseRatings?: (ratings: CourseRating[]) => void;
}): Unsubscribe {
  const unsubMajors = onSnapshot(
    query(collection(db, 'majors'), where('isPublished', '==', true), limit(100)),
    (snap) => {
      callbacks.onMajors(snap.docs.map((d) => d.data() as Major));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'majors'),
  );

  const unsubCourses = onSnapshot(
    query(collection(db, 'courses'), where('isPublished', '==', true), limit(200)),
    (snap) => {
      callbacks.onCourses(snap.docs.map((d) => d.data() as Course));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'courses'),
  );

  const unsubInquiry = onSnapshot(
    query(collection(db, 'appSettings'), where('isPublished', '==', true), limit(5)),
    (snap) => {
      const inquiryDoc = snap.docs.find((d) => d.id === 'inquiry') ?? snap.docs[0];
      callbacks.onInquirySettings(inquiryDoc ? (inquiryDoc.data() as InquirySettings) : null);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'appSettings'),
  );

  const unsubRatings = callbacks.onCourseRatings
    ? onSnapshot(
        query(collection(db, 'courseRatings'), where('isPublished', '==', true), limit(500)),
        (snap) => {
          callbacks.onCourseRatings?.(snap.docs.map((d) => d.data() as CourseRating));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'courseRatings'),
      )
    : () => {};

  return () => {
    unsubMajors();
    unsubCourses();
    unsubInquiry();
    unsubRatings();
  };
}

export function subscribeStudentData(
  studentId: string,
  callbacks: {
    onRequests: (requests: SubscriptionRequest[]) => void;
    onSubscriptions: (subs: StudentSubscription[]) => void;
    onQuestionFiles: (files: QuestionFile[]) => void;
    onNotifications?: (notifications: AppNotification[]) => void;
    onReadNotificationIds?: (ids: string[]) => void;
    onCourseProgress?: (progressByCourse: Record<string, number[]>) => void;
  },
): Unsubscribe {
  const unsubRequests = onSnapshot(
    query(
      collection(db, 'subscriptionRequests'),
      where('studentId', '==', studentId),
      limit(100),
    ),
    (snap) => {
      callbacks.onRequests(snap.docs.map((d) => d.data() as SubscriptionRequest));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptionRequests'),
  );

  const unsubSubs = onSnapshot(
    query(
      collection(db, 'subscriptions'),
      where('studentId', '==', studentId),
      limit(100),
    ),
    (snap) => {
      callbacks.onSubscriptions(snap.docs.map((d) => d.data() as StudentSubscription));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptions'),
  );

  const unsubQuestions = onSnapshot(
    query(
      collection(db, 'questionFiles'),
      where('isPublished', '==', true),
      limit(300),
    ),
    (snap) => {
      callbacks.onQuestionFiles(snap.docs.map((d) => d.data() as QuestionFile));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'questionFiles'),
  );

  let personalNotifs: AppNotification[] = [];
  let broadcastNotifs: AppNotification[] = [];

  const emitNotifications = () => {
    callbacks.onNotifications?.(
      mergeAndSortNotifications(personalNotifs, broadcastNotifs, studentId),
    );
  };

  const unsubPersonalNotifs = callbacks.onNotifications
    ? onSnapshot(
        query(collection(db, 'notifications'), where('studentId', '==', studentId), limit(50)),
        (snap) => {
          personalNotifs = snap.docs.map((d) => d.data() as AppNotification);
          emitNotifications();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'),
      )
    : () => {};

  const unsubBroadcastNotifs = callbacks.onNotifications
    ? onSnapshot(
        query(
          collection(db, 'notifications'),
          where('targetType', '==', 'all_students'),
          limit(50),
        ),
        (snap) => {
          broadcastNotifs = snap.docs.map((d) => d.data() as AppNotification);
          emitNotifications();
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'notifications'),
      )
    : () => {};

  const unsubNotifReads = callbacks.onReadNotificationIds
    ? onSnapshot(
        query(collection(db, 'users', studentId, 'notificationReads'), limit(200)),
        (snap) => {
          callbacks.onReadNotificationIds?.(snap.docs.map((d) => d.id));
        },
        (error) =>
          handleFirestoreError(
            error,
            OperationType.LIST,
            `users/${studentId}/notificationReads`,
          ),
      )
    : () => {};

  const unsubCourseProgress = callbacks.onCourseProgress
    ? onSnapshot(
        query(collection(db, 'users', studentId, 'courseProgress'), limit(100)),
        (snap) => {
          const map: Record<string, number[]> = {};
          for (const d of snap.docs) {
            const data = d.data() as CourseProgress;
            if (data.courseId && Array.isArray(data.watchedLessons)) {
              map[data.courseId] = data.watchedLessons;
            }
          }
          callbacks.onCourseProgress?.(map);
        },
        (error) =>
          handleFirestoreError(
            error,
            OperationType.LIST,
            `users/${studentId}/courseProgress`,
          ),
      )
    : () => {};

  return () => {
    unsubRequests();
    unsubSubs();
    unsubQuestions();
    unsubPersonalNotifs();
    unsubBroadcastNotifs();
    unsubNotifReads();
    unsubCourseProgress();
  };
}

export function subscribeAdminData(callbacks: {
  onRequests: (requests: SubscriptionRequest[]) => void;
  onSubscriptions: (subs: StudentSubscription[]) => void;
  onQuestionFiles: (files: QuestionFile[]) => void;
  onUsers: (users: UserProfile[]) => void;
}): Unsubscribe {
  const unsubRequests = onSnapshot(
    query(collection(db, 'subscriptionRequests'), orderBy('createdAt', 'desc'), limit(200)),
    (snap) => {
      callbacks.onRequests(snap.docs.map((d) => d.data() as SubscriptionRequest));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptionRequests'),
  );

  const unsubSubs = onSnapshot(
    query(collection(db, 'subscriptions'), limit(200)),
    (snap) => {
      callbacks.onSubscriptions(snap.docs.map((d) => d.data() as StudentSubscription));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'subscriptions'),
  );

  const unsubQuestions = onSnapshot(
    query(collection(db, 'questionFiles'), limit(300)),
    (snap) => {
      callbacks.onQuestionFiles(snap.docs.map((d) => d.data() as QuestionFile));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'questionFiles'),
  );

  const unsubUsers = onSnapshot(
    query(collection(db, 'users'), limit(100)),
    (snap) => {
      callbacks.onUsers(snap.docs.map((d) => d.data() as UserProfile));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'users'),
  );

  return () => {
    unsubRequests();
    unsubSubs();
    unsubQuestions();
    unsubUsers();
  };
}

export async function fetchCourseLesson(
  courseId: string,
  lessonNumber: number,
): Promise<CourseLesson | null> {
  if (!isValidEntityId(courseId)) return null;
  const lessonId = `lesson_${lessonNumber}`;
  const path = `courses/${courseId}/lessons/${lessonId}`;
  try {
    const snap = await getDoc(doc(db, 'courses', courseId, 'lessons', lessonId));
    if (!snap.exists()) return null;
    return snap.data() as CourseLesson;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function listCourseLessonsAdmin(courseId: string): Promise<CourseLesson[]> {
  if (!isValidEntityId(courseId)) return [];
  const path = `courses/${courseId}/lessons`;
  try {
    const snap = await getDocs(
      query(collection(db, 'courses', courseId, 'lessons'), orderBy('lessonNumber', 'asc'), limit(30)),
    );
    return snap.docs.map((d) => d.data() as CourseLesson);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSubscriptionRequest(params: {
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  course: Course;
  requestedMonths: number;
}): Promise<void> {
  const id = generateSafeId('req');
  const path = `subscriptionRequests/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      studentId: params.studentId,
      studentName: sanitizeTextInput(params.studentName, FIELD_LIMITS.nameMax) || 'طالب',
      studentEmail: sanitizeTextInput(params.studentEmail, 254),
      courseId: params.course.id,
      courseTitle: sanitizeTextInput(params.course.title, FIELD_LIMITS.titleMax),
      majorName: sanitizeTextInput(params.course.majorName, FIELD_LIMITS.nameMax),
      price: Number(params.course.price) || 0,
      requestedMonths: Math.max(1, Math.min(24, Math.floor(params.requestedMonths))),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const cleanPhone = sanitizeTextInput(params.studentPhone || '', FIELD_LIMITS.phoneMax);
    if (cleanPhone) {
      payload.studentPhone = cleanPhone;
    }
    await setDoc(doc(db, 'subscriptionRequests', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function decideSubscriptionRequest(params: {
  request: SubscriptionRequest;
  decision: Extract<SubscriptionRequestStatus, 'approved' | 'rejected'>;
  durationMonths: number;
  adminNote?: string;
}): Promise<void> {
  const { request, decision, durationMonths, adminNote } = params;
  const safeMonths = Math.max(1, Math.min(24, Math.floor(durationMonths)));
  const batch = writeBatch(db);

  const reqRef = doc(db, 'subscriptionRequests', request.id);
  const reqUpdates: Record<string, unknown> = {
    status: decision,
    approvedMonths: safeMonths,
    updatedAt: serverTimestamp(),
  };
  const cleanNote = sanitizeTextInput(adminNote || '', FIELD_LIMITS.adminNoteMax);
  if (cleanNote) {
    reqUpdates.adminNote = cleanNote;
  }
  batch.update(reqRef, reqUpdates);

  const subId = `${request.studentId}_${request.courseId}`;
  const subRef = doc(db, 'subscriptions', subId);
  const now = new Date();
  const expiresDate = calculateSubscriptionExpiry(now, safeMonths);

  if (decision === 'approved') {
    batch.set(subRef, {
      id: subId,
      studentId: request.studentId,
      courseId: request.courseId,
      courseTitle: sanitizeTextInput(request.courseTitle, FIELD_LIMITS.titleMax),
      status: 'approved',
      durationMonths: safeMonths,
      approvedAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(expiresDate),
      updatedAt: serverTimestamp(),
    });

    const notifId = generateSafeId('notif_sub');
    const notifData = buildSubscriptionApprovedNotificationData({
      courseId: request.courseId,
      courseTitle: request.courseTitle,
      studentId: request.studentId,
      durationMonths: safeMonths,
    });
    batch.set(doc(db, 'notifications', notifId), {
      id: notifId,
      ...notifData,
      createdAt: serverTimestamp(),
    });
  } else {
    const existingSub = await getDoc(subRef);
    if (existingSub.exists()) {
      batch.update(subRef, {
        status: 'revoked',
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subscriptionRequests/${request.id}`);
  }
}

export async function saveMajor(major: Omit<Major, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const id = major.id && isValidEntityId(major.id) ? major.id : generateSafeId('major');
  const path = `majors/${id}`;
  try {
    const ref = doc(db, 'majors', id);
    const payload = {
      id,
      name: sanitizeTextInput(major.name, FIELD_LIMITS.nameMax),
      degreeLevel: major.degreeLevel,
      description: sanitizeTextInput(major.description, FIELD_LIMITS.majorDescMax),
      isPublished: Boolean(major.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMajor(majorId: string): Promise<void> {
  const path = `majors/${majorId}`;
  try {
    await deleteDoc(doc(db, 'majors', majorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCourse(
  course: Omit<Course, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<string> {
  const id = course.id && isValidEntityId(course.id) ? course.id : generateSafeId('course');
  const path = `courses/${id}`;
  const videoCount = Math.max(1, Math.min(30, Math.floor(course.videoCount || 30)));
  const summaries: LessonSummary[] =
    course.lessonSummaries.length > 0
      ? course.lessonSummaries.slice(0, 30)
      : buildThirtyLessonSummaries(course.title);

  try {
    const ref = doc(db, 'courses', id);
    const payload: Record<string, unknown> = {
      id,
      title: sanitizeTextInput(course.title, FIELD_LIMITS.titleMax),
      instructorName: sanitizeTextInput(course.instructorName, FIELD_LIMITS.nameMax),
      majorId: course.majorId,
      majorName: sanitizeTextInput(course.majorName, FIELD_LIMITS.nameMax),
      degreeLevel: course.degreeLevel,
      price: Math.max(0, Number(course.price) || 0),
      currency: sanitizeTextInput(course.currency || 'د.أ', FIELD_LIMITS.currencyMax) || 'د.أ',
      videoCount,
      description: sanitizeTextInput(course.description, FIELD_LIMITS.descriptionMax),
      lessonSummaries: summaries,
      isPublished: Boolean(course.isPublished),
      updatedAt: serverTimestamp(),
    };
    if (course.thumbnailUrl && (course.thumbnailUrl.startsWith('/') || isSafeHttpUrl(course.thumbnailUrl))) {
      payload.thumbnailUrl = course.thumbnailUrl.slice(0, FIELD_LIMITS.urlMax);
    }

    if (isNew) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCourse(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCourseLesson(course: Course, lesson: CourseLesson): Promise<void> {
  const safeNum = Math.max(1, Math.min(30, Math.floor(lesson.lessonNumber)));
  const lessonId = `lesson_${safeNum}`;
  const path = `courses/${course.id}/lessons/${lessonId}`;
  if (!isSafeHttpUrl(lesson.videoUrl)) {
    throw new Error('رابط الفيديو يجب أن يبدأ بـ https:// أو http://');
  }

  const batch = writeBatch(db);
  const lessonRef = doc(db, 'courses', course.id, 'lessons', lessonId);
  const cleanTitle = sanitizeTextInput(lesson.title, FIELD_LIMITS.lessonTitleMax);
  const cleanDuration = sanitizeTextInput(lesson.duration || '20:00', 30) || '20:00';
  const cleanNotes = sanitizeTextInput(lesson.notes || '', FIELD_LIMITS.notesMax);

  const lessonPayload: Record<string, unknown> = {
    id: lessonId,
    courseId: course.id,
    lessonNumber: safeNum,
    title: cleanTitle,
    videoUrl: lesson.videoUrl.trim().slice(0, FIELD_LIMITS.urlMax),
    duration: cleanDuration,
    updatedAt: serverTimestamp(),
  };
  if (cleanNotes) {
    lessonPayload.notes = cleanNotes;
  }
  batch.set(lessonRef, lessonPayload);

  // Sync summary inside course doc
  const updatedSummaries = [...course.lessonSummaries];
  const existingIdx = updatedSummaries.findIndex((s) => s.lessonNumber === safeNum);
  const summaryItem: LessonSummary = {
    lessonNumber: safeNum,
    title: cleanTitle,
    duration: cleanDuration,
    isFreePreview: safeNum === 1,
  };
  if (existingIdx >= 0) {
    updatedSummaries[existingIdx] = summaryItem;
  } else {
    updatedSummaries.push(summaryItem);
    updatedSummaries.sort((a, b) => a.lessonNumber - b.lessonNumber);
  }

  const courseRef = doc(db, 'courses', course.id);
  batch.update(courseRef, {
    lessonSummaries: updatedSummaries.slice(0, 30),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveQuestionFile(qFile: Omit<QuestionFile, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  if (!isSafeHttpUrl(qFile.fileUrl)) {
    throw new Error('رابط الملف يجب أن يبدأ بـ https:// أو http://');
  }
  const id = qFile.id && isValidEntityId(qFile.id) ? qFile.id : generateSafeId('qfile');
  const path = `questionFiles/${id}`;
  try {
    const ref = doc(db, 'questionFiles', id);
    const cleanCourseTitle = sanitizeTextInput(qFile.courseTitle, FIELD_LIMITS.titleMax);
    const cleanTitle = sanitizeTextInput(qFile.title, FIELD_LIMITS.lessonTitleMax);
    const cleanFileName = sanitizeTextInput(qFile.fileName, FIELD_LIMITS.lessonTitleMax);
    const isPublished = Boolean(qFile.isPublished);
    const payload = {
      id,
      courseId: qFile.courseId,
      courseTitle: cleanCourseTitle,
      majorName: sanitizeTextInput(qFile.majorName, FIELD_LIMITS.nameMax),
      title: cleanTitle,
      fileName: cleanFileName,
      fileUrl: qFile.fileUrl.trim().slice(0, FIELD_LIMITS.urlMax),
      isPublished,
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      if (isPublished) {
        const batch = writeBatch(db);
        batch.set(ref, { ...payload, createdAt: serverTimestamp() });
        const notifId = generateSafeId('notif_qf');
        const notifData = buildQuestionFileAddedNotificationData({
          questionFileId: id,
          courseId: qFile.courseId,
          courseTitle: cleanCourseTitle,
          fileTitle: cleanTitle,
          fileName: cleanFileName,
        });
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          ...notifData,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
    } else {
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteQuestionFile(fileId: string): Promise<void> {
  const path = `questionFiles/${fileId}`;
  try {
    await deleteDoc(doc(db, 'questionFiles', fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveInquirySettings(settings: InquirySettings): Promise<void> {
  const path = 'appSettings/inquiry';
  try {
    await setDoc(doc(db, 'appSettings', 'inquiry'), {
      title: sanitizeTextInput(settings.title, FIELD_LIMITS.titleMax),
      description: sanitizeTextInput(settings.description, 1000),
      whatsapp: sanitizeTextInput(settings.whatsapp || '', 100),
      telegram: sanitizeTextInput(settings.telegram || '', 100),
      phone: sanitizeTextInput(settings.phone || '', 60),
      email: sanitizeTextInput(settings.email || '', 254),
      paymentInstructions: sanitizeTextInput(settings.paymentInstructions, 1500),
      workingHours: sanitizeTextInput(settings.workingHours || '', 200),
      isPublished: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialDatabase(): Promise<void> {
  // Phase 1: Write majors + inquiry settings first so course parent existence checks pass
  const phase1Batch = writeBatch(db);
  for (const major of SEED_MAJORS) {
    phase1Batch.set(doc(db, 'majors', major.id), {
      ...major,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  phase1Batch.set(doc(db, 'appSettings', 'inquiry'), {
    ...DEFAULT_INQUIRY_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  await phase1Batch.commit();

  // Phase 2: Write courses
  const phase2Batch = writeBatch(db);
  for (const course of SEED_COURSES) {
    phase2Batch.set(doc(db, 'courses', course.id), {
      ...course,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await phase2Batch.commit();

  // Phase 3: Write 30 lessons per course + question bank files
  for (const course of SEED_COURSES) {
    const lessonBatch = writeBatch(db);
    const lessons = buildSeedLessonsForCourse(course);
    for (const lesson of lessons) {
      lessonBatch.set(doc(db, 'courses', course.id, 'lessons', lesson.id), {
        ...lesson,
        updatedAt: serverTimestamp(),
      });
    }
    await lessonBatch.commit();
  }

  const qBatch = writeBatch(db);
  for (const qFile of SEED_QUESTION_FILES) {
    qBatch.set(doc(db, 'questionFiles', qFile.id), {
      ...qFile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await qBatch.commit();
}

export async function submitCourseRating(params: {
  courseId: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment?: string;
}): Promise<void> {
  if (!isValidEntityId(params.courseId) || !isValidEntityId(params.studentId)) {
    throw new Error('معرّف المادة أو الطالب غير صالح.');
  }
  if (!isValidStarRating(params.rating)) {
    throw new Error('التقييم يجب أن يكون من 1 إلى 5 نجوم.');
  }
  const ratingId = `${params.studentId}_${params.courseId}`;
  const path = `courseRatings/${ratingId}`;
  const ref = doc(db, 'courseRatings', ratingId);

  try {
    const existing = await getDoc(ref);
    const cleanName = sanitizeTextInput(params.studentName, FIELD_LIMITS.nameMax) || 'طالب مشترك';
    const cleanComment = sanitizeTextInput(params.comment || '', 500);

    if (existing.exists()) {
      const updates: Record<string, unknown> = {
        rating: params.rating,
        studentName: cleanName,
        comment: cleanComment,
        updatedAt: serverTimestamp(),
      };
      await updateDoc(ref, updates);
    } else {
      const payload: Record<string, unknown> = {
        id: ratingId,
        courseId: params.courseId,
        studentId: params.studentId,
        studentName: cleanName,
        rating: params.rating,
        isPublished: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanComment) {
        payload.comment = cleanComment;
      }
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markNotificationAsRead(
  studentId: string,
  notificationId: string,
): Promise<void> {
  if (!isValidEntityId(studentId) || !isValidEntityId(notificationId)) return;
  const path = `users/${studentId}/notificationReads/${notificationId}`;
  try {
    await setDoc(doc(db, 'users', studentId, 'notificationReads', notificationId), {
      notificationId,
      readAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markAllNotificationsAsRead(
  studentId: string,
  notificationIds: string[],
): Promise<void> {
  if (!isValidEntityId(studentId) || notificationIds.length === 0) return;
  const validIds = notificationIds.filter((id) => isValidEntityId(id)).slice(0, 100);
  if (validIds.length === 0) return;
  const batch = writeBatch(db);
  for (const notificationId of validIds) {
    batch.set(doc(db, 'users', studentId, 'notificationReads', notificationId), {
      notificationId,
      readAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${studentId}/notificationReads`);
  }
}

export async function saveCourseProgress(
  studentId: string,
  courseId: string,
  watchedLessons: number[],
  totalVideos: number,
): Promise<void> {
  if (!isValidEntityId(studentId) || !isValidEntityId(courseId)) return;
  const cleanList = normalizeWatchedLessons(watchedLessons, totalVideos);
  const path = `users/${studentId}/courseProgress/${courseId}`;
  try {
    await setDoc(doc(db, 'users', studentId, 'courseProgress', courseId), {
      courseId,
      watchedLessons: cleanList,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
