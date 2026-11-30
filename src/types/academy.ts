import type { Timestamp } from 'firebase/firestore';

export type DegreeType = 'diploma' | 'bachelor';
export type AuthProviderType = 'google.com' | 'apple.com' | 'password';
export type SubscriptionStatus = 'pending' | 'approved' | 'rejected';

export const ACADEMY_LIMITS = {
  MAX_VIDEOS_PER_COURSE: 30,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  MAX_ID_LEN: 128,
  MAX_NAME_LEN: 120,
  MAX_TITLE_LEN: 150,
  MAX_FILE_TITLE_LEN: 160,
  MAX_FILE_NAME_LEN: 180,
  MAX_DESC_LEN: 1000,
  MAX_MAJOR_DESC_LEN: 400,
  MAX_URL_LEN: 1000,
  MAX_PHONE_LEN: 40,
  MAX_NOTE_LEN: 400,
  MAX_INSTRUCTIONS_LEN: 2000,
  MAX_REVIEW_COMMENT_LEN: 300,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  universityMajor?: string;
  degreeType?: DegreeType | '';
  provider: AuthProviderType;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Major {
  id: string;
  name: string;
  degreeType: DegreeType;
  description: string;
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Course {
  id: string;
  title: string;
  instructorName: string;
  majorId: string;
  majorName: string;
  degreeType: DegreeType;
  description: string;
  subscriptionPrice: number;
  currency: string;
  videoCount: number;
  maxVideos: number;
  previewVideo?: CourseVideoItem | null;
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FavoriteCourse {
  id: string;
  studentUid: string;
  courseId: string;
  courseTitle: string;
  majorName: string;
  instructorName: string;
  createdAt?: Timestamp | null;
}

export interface CourseReview {
  id: string;
  studentUid: string;
  studentName: string;
  courseId: string;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CourseProgress {
  id: string;
  studentUid: string;
  courseId: string;
  completedLessonIds: string[];
  isCompleted: boolean;
  updatedAt?: Timestamp | null;
}

export interface CourseVideoItem {
  id: string;
  title: string;
  url: string;
  durationLabel: string;
  orderIndex: number;
}

export interface CourseContent {
  courseId: string;
  videos: CourseVideoItem[];
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export interface SubscriptionRequest {
  id: string;
  studentUid: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  courseId: string;
  courseTitle: string;
  majorId: string;
  majorName: string;
  degreeType: DegreeType;
  instructorName: string;
  price: number;
  requestedDurationMonths: 2 | 4;
  requestedDurationLabel: string;
  status: SubscriptionStatus;
  grantedDurationDays: number;
  grantedDurationLabel: string;
  adminNote: string;
  approvedAt: Timestamp | null;
  expiresAt: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuestionSubject {
  id: string;
  title: string;
  majorName: string;
  degreeType: DegreeType;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface QuestionItem {
  id: string;
  subjectId: string;
  subjectTitle: string;
  courseId?: string;
  courseTitle?: string;
  majorName: string;
  degreeType: DegreeType;
  fileTitle: string;
  fileName: string;
  fileUrl: string;
  isPublished: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InquirySettings {
  title: string;
  instructions: string;
  whatsappNumber: string;
  phoneNumber: string;
  paymentMethods: string;
  contactLink: string;
  workingHours: string;
  isPublic: boolean;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}
