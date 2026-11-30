export type DegreeLevel = 'bachelor' | 'diploma';

export type AuthProviderType = 'google' | 'apple' | 'password';

export type SubscriptionRequestStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  provider: AuthProviderType;
  role: 'student' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Major {
  id: string;
  name: string;
  degreeLevel: DegreeLevel;
  description: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonSummary {
  lessonNumber: number;
  title: string;
  duration: string;
  isFreePreview: boolean;
}

export interface Course {
  id: string;
  title: string;
  instructorName: string;
  majorId: string;
  majorName: string;
  degreeLevel: DegreeLevel;
  price: number;
  currency: string;
  videoCount: number;
  description: string;
  thumbnailUrl?: string;
  lessonSummaries: LessonSummary[];
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseLesson {
  id: string;
  courseId: string;
  lessonNumber: number;
  title: string;
  videoUrl: string;
  duration: string;
  notes?: string;
  updatedAt?: unknown;
}

export interface SubscriptionRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone?: string;
  courseId: string;
  courseTitle: string;
  majorName: string;
  price: number;
  requestedMonths: number;
  approvedMonths?: number;
  status: SubscriptionRequestStatus;
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentSubscription {
  id: string;
  studentId: string;
  courseId: string;
  courseTitle: string;
  status: 'approved' | 'revoked';
  durationMonths: number;
  approvedAt?: unknown;
  expiresAt?: unknown;
  updatedAt?: unknown;
}

export interface QuestionFile {
  id: string;
  courseId: string;
  courseTitle: string;
  majorName: string;
  title: string;
  fileName: string;
  fileUrl: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquirySettings {
  title: string;
  description: string;
  whatsapp?: string;
  telegram?: string;
  phone?: string;
  email?: string;
  paymentInstructions: string;
  workingHours?: string;
  isPublished: boolean;
  updatedAt?: unknown;
}

export interface CourseRating {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  rating: number;
  comment?: string;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NotificationTargetType = 'student' | 'all_students';

export type NotificationType = 'subscription_approved' | 'question_file_added';

export interface AppNotification {
  id: string;
  targetType: NotificationTargetType;
  studentId?: string;
  type: NotificationType;
  title: string;
  message: string;
  courseId?: string;
  courseTitle?: string;
  questionFileId?: string;
  isPublished: boolean;
  createdAt?: unknown;
}

export interface CourseProgress {
  courseId: string;
  watchedLessons: number[];
  updatedAt?: unknown;
}
