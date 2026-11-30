import React, { useEffect, useMemo, useState } from 'react';
import academyLogo from '../assets/images/sai_academy_logo_1796038160323.jpg';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  Layers,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ACADEMY_LIMITS,
  type Course,
  type CourseContent,
  type CourseVideoItem,
  type DegreeType,
  type InquirySettings,
  type Major,
  type QuestionItem,
  type QuestionSubject,
  type SubscriptionRequest,
  type UserProfile,
} from '../types/academy';
import {
  formatArabicDate,
  formatDegreeLabel,
  getSeasonalSubscriptionInfo,
  makeSafeDocId,
  sanitizeSafeUrl,
  sanitizeText,
} from '../utils/subscriptionSeason';

type AdminSection = 'requests' | 'catalog' | 'videos' | 'questions' | 'inquiry' | 'users';

interface AdminDashboardProps {
  majors: Major[];
  courses: Course[];
  questionItems: QuestionItem[];
  questionSubjects: QuestionSubject[];
  inquirySettings: InquirySettings | null;
  onExitAdmin: () => void;
}

export function AdminDashboard({
  majors,
  courses,
  questionItems,
  questionSubjects,
  inquirySettings,
  onExitAdmin,
}: AdminDashboardProps) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [section, setSection] = useState<AdminSection>('requests');
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Admin live data: Subscriptions & Users
  const [allSubscriptions, setAllSubscriptions] = useState<SubscriptionRequest[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // Request approval controls
  const [reqFilter, setReqFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [durationChoiceBySub, setDurationChoiceBySub] = useState<Record<string, string>>({});
  const [customDaysBySub, setCustomDaysBySub] = useState<Record<string, string>>({});
  const [noteBySub, setNoteBySub] = useState<Record<string, string>>({});

  // Major form
  const [majorName, setMajorName] = useState('');
  const [majorDegree, setMajorDegree] = useState<DegreeType>('bachelor');
  const [majorDesc, setMajorDesc] = useState('');

  // Course form
  const [courseTitle, setCourseTitle] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [courseMajorId, setCourseMajorId] = useState('');
  const [coursePrice, setCoursePrice] = useState('15');
  const [courseCurrency, setCourseCurrency] = useState('دينار');
  const [courseDesc, setCourseDesc] = useState('');

  // Video manager (Scrollable course list -> up to 30 videos)
  const [videoCourseSearch, setVideoCourseSearch] = useState('');
  const [selectedVideoCourseId, setSelectedVideoCourseId] = useState<string>('');
  const [courseVideos, setCourseVideos] = useState<CourseVideoItem[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoDuration, setVideoDuration] = useState('15:00');

  // Question library form
  const [qCourseId, setQCourseId] = useState('');
  const [newQuestionSubjectTitle, setNewQuestionSubjectTitle] = useState('');
  const [newQuestionSubjectMajor, setNewQuestionSubjectMajor] = useState('عام');
  const [newQuestionSubjectDegree, setNewQuestionSubjectDegree] = useState<DegreeType>('bachelor');
  const [qFileTitle, setQFileTitle] = useState('');
  const [qFileName, setQFileName] = useState('');
  const [qFileUrl, setQFileUrl] = useState('');

  // Inquiry settings form
  const [inqTitle, setInqTitle] = useState(
    inquirySettings?.title || 'للاستفسار والاشتراك في المواد',
  );
  const [inqInstructions, setInqInstructions] = useState(
    inquirySettings?.instructions ||
      'تواصل معنا عبر الواتساب بعد إرسال طلب الاشتراك من صفحة المادة لإتمام الدفع وتفعيل الشرح على حسابك مباشرة.',
  );
  const [inqWhatsapp, setInqWhatsapp] = useState(inquirySettings?.whatsappNumber || '');
  const [inqPhone, setInqPhone] = useState(inquirySettings?.phoneNumber || '');
  const [inqPayments, setInqPayments] = useState(
    inquirySettings?.paymentMethods || 'كليك / زين كاش / تحويل بنكي',
  );
  const [inqLink, setInqLink] = useState(inquirySettings?.contactLink || '');
  const [inqHours, setInqHours] = useState(
    inquirySettings?.workingHours || 'يومياً من 9 صباحاً حتى 10 مساءً',
  );

  // User search & Admin promotion
  const [userSearch, setUserSearch] = useState('');
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (inquirySettings) {
      setInqTitle(inquirySettings.title);
      setInqInstructions(inquirySettings.instructions);
      setInqWhatsapp(inquirySettings.whatsappNumber);
      setInqPhone(inquirySettings.phoneNumber);
      setInqPayments(inquirySettings.paymentMethods);
      setInqLink(inquirySettings.contactLink);
      setInqHours(inquirySettings.workingHours);
    }
  }, [inquirySettings]);

  // Listen to all subscriptions for Admin
  useEffect(() => {
    const q = query(
      collection(db, 'subscriptions'),
      orderBy('updatedAt', 'desc'),
      limit(200),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SubscriptionRequest, 'id'>),
        }));
        setAllSubscriptions(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'subscriptions'),
    );
    return () => unsub();
  }, []);

  // Listen to user accounts directory (indexed query supporting 10,000+ accounts)
  useEffect(() => {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(200));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => d.data() as UserProfile);
        setAllUsers(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users'),
    );
    return () => unsub();
  }, []);

  // Load course videos when selecting a course in Video Manager
  useEffect(() => {
    if (!selectedVideoCourseId) {
      setCourseVideos([]);
      return;
    }
    let active = true;
    async function fetchCourseVideos() {
      setLoadingVideos(true);
      try {
        const snap = await getDoc(doc(db, 'courseContent', selectedVideoCourseId));
        if (!active) return;
        if (snap.exists()) {
          const content = snap.data() as CourseContent;
          const sorted = [...(content.videos || [])].sort((a, b) => a.orderIndex - b.orderIndex);
          setCourseVideos(sorted);
          const parentCourse = courses.find((c) => c.id === selectedVideoCourseId);
          if (parentCourse && sorted[0] && !parentCourse.previewVideo) {
            void updateDoc(doc(db, 'courses', selectedVideoCourseId), {
              previewVideo: { ...sorted[0], orderIndex: 1 },
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          setCourseVideos([]);
        }
      } catch (err) {
        if (active) {
          handleFirestoreError(err, OperationType.GET, `courseContent/${selectedVideoCourseId}`);
        }
      } finally {
        if (active) setLoadingVideos(false);
      }
    }
    void fetchCourseVideos();
    return () => {
      active = false;
    };
  }, [selectedVideoCourseId]);

  const showSuccess = (text: string) => setStatusNotice({ type: 'success', text });
  const showError = (text: string) => setStatusNotice({ type: 'error', text });

  const season = getSeasonalSubscriptionInfo();
  const pendingCount = allSubscriptions.filter((s) => s.status === 'pending').length;

  const filteredRequests = useMemo(() => {
    if (reqFilter === 'all') return allSubscriptions;
    return allSubscriptions.filter((s) => s.status === reqFilter);
  }, [allSubscriptions, reqFilter]);

  const filteredVideoCourses = useMemo(() => {
    const q = videoCourseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.majorName.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q),
    );
  }, [courses, videoCourseSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return allUsers;
    return allUsers.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q),
    );
  }, [allUsers, userSearch]);

  // --- Handlers ---
  const handleAddMajor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const name = sanitizeText(majorName, ACADEMY_LIMITS.MAX_NAME_LEN);
    if (name.length < 2) {
      showError('اسم التخصص يجب أن يكون حرفين على الأقل.');
      return;
    }
    setBusy(true);
    const id = makeSafeDocId('major');
    try {
      await setDoc(doc(db, 'majors', id), {
        name,
        degreeType: majorDegree,
        description: sanitizeText(majorDesc, ACADEMY_LIMITS.MAX_MAJOR_DESC_LEN),
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setMajorName('');
      setMajorDesc('');
      setCourseMajorId(id);
      showSuccess(`تمت إضافة التخصص "${name}" (${formatDegreeLabel(majorDegree)}) بنجاح.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `majors/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMajor = async (majorId: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'majors', majorId));
      showSuccess('تم حذف التخصص.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `majors/${majorId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const selectedMajor = majors.find((m) => m.id === courseMajorId);
    if (!selectedMajor) {
      showError('يرجى اختيار التخصص أولاً (أضف تخصصاً إن لم يكن موجوداً).');
      return;
    }
    const title = sanitizeText(courseTitle, ACADEMY_LIMITS.MAX_TITLE_LEN);
    const instructor = sanitizeText(instructorName, ACADEMY_LIMITS.MAX_NAME_LEN);
    const priceNum = Number(coursePrice);
    if (title.length < 2 || instructor.length < 2 || Number.isNaN(priceNum) || priceNum < 0) {
      showError('يرجى التأكد من إدخال اسم المادة واسم المحاضر وقيمة اشتراك صحيحة.');
      return;
    }

    setBusy(true);
    const id = makeSafeDocId('course');
    try {
      await setDoc(doc(db, 'courses', id), {
        title,
        instructorName: instructor,
        majorId: selectedMajor.id,
        majorName: selectedMajor.name,
        degreeType: selectedMajor.degreeType,
        description: sanitizeText(courseDesc, ACADEMY_LIMITS.MAX_DESC_LEN),
        subscriptionPrice: priceNum,
        currency: sanitizeText(courseCurrency || 'دينار', 20),
        videoCount: 0,
        maxVideos: ACADEMY_LIMITS.MAX_VIDEOS_PER_COURSE,
        previewVideo: null,
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCourseTitle('');
      setInstructorName('');
      setCourseDesc('');
      setSelectedVideoCourseId(id);
      showSuccess(`تمت إضافة مادة "${title}" تحت تخصص ${selectedMajor.name}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `courses/${id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'courses', courseId));
      showSuccess('تم حذف المادة.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courses/${courseId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedVideoCourseId) {
      showError('اختر المادة من القائمة أولاً.');
      return;
    }
    if (courseVideos.length >= ACADEMY_LIMITS.MAX_VIDEOS_PER_COURSE) {
      showError('تم الوصول للحد الأقصى (30 فيديو) لهذه المادة.');
      return;
    }
    const cleanUrl = sanitizeSafeUrl(videoUrl);
    if (!cleanUrl) {
      showError('رابط الفيديو يجب أن يبدأ بـ https:// أو http://');
      return;
    }
    const title = sanitizeText(videoTitle, 160);
    if (!title) {
      showError('يرجى إدخال عنوان الفيديو.');
      return;
    }

    setBusy(true);
    const nextOrder = courseVideos.length + 1;
    const newItem: CourseVideoItem = {
      id: makeSafeDocId('vid'),
      title,
      url: cleanUrl,
      durationLabel: sanitizeText(videoDuration || '15:00', 40),
      orderIndex: nextOrder,
    };
    const updatedVideos = [...courseVideos, newItem];

    try {
      await setDoc(doc(db, 'courseContent', selectedVideoCourseId), {
        courseId: selectedVideoCourseId,
        videos: updatedVideos,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'courses', selectedVideoCourseId), {
        videoCount: updatedVideos.length,
        previewVideo: updatedVideos[0] ? { ...updatedVideos[0], orderIndex: 1 } : null,
        updatedAt: serverTimestamp(),
      });
      setCourseVideos(updatedVideos);
      setVideoTitle('');
      setVideoUrl('');
      showSuccess(`تمت إضافة الدرس رقم ${nextOrder} إلى المادة (${updatedVideos.length}/30).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `courseContent/${selectedVideoCourseId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!user || !selectedVideoCourseId) return;
    setBusy(true);
    const updatedVideos = courseVideos
      .filter((v) => v.id !== videoId)
      .map((v, idx) => ({ ...v, orderIndex: idx + 1 }));

    try {
      await setDoc(doc(db, 'courseContent', selectedVideoCourseId), {
        courseId: selectedVideoCourseId,
        videos: updatedVideos,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'courses', selectedVideoCourseId), {
        videoCount: updatedVideos.length,
        previewVideo: updatedVideos[0] ? { ...updatedVideos[0], orderIndex: 1 } : null,
        updatedAt: serverTimestamp(),
      });
      setCourseVideos(updatedVideos);
      showSuccess('تم حذف الفيديو وتحديث الترتيب.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `courseContent/${selectedVideoCourseId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleDecision = async (sub: SubscriptionRequest, decision: 'approved' | 'rejected') => {
    setBusy(true);
    const subRef = doc(db, 'subscriptions', sub.id);
    const adminNote = sanitizeText(noteBySub[sub.id] || '', ACADEMY_LIMITS.MAX_NOTE_LEN);

    try {
      if (decision === 'rejected') {
        await updateDoc(subRef, {
          status: 'rejected',
          grantedDurationDays: 0,
          grantedDurationLabel: '',
          adminNote,
          approvedAt: null,
          expiresAt: null,
          updatedAt: serverTimestamp(),
        });
        showSuccess(`تم رفض طلب الطالب ${sub.studentName}.`);
      } else {
        const choice = durationChoiceBySub[sub.id] || String(sub.requestedDurationMonths === 2 ? 60 : 120);
        let days = 120;
        let label = '4 أشهر (120 يوم)';
        if (choice === 'custom') {
          const parsed = parseInt(customDaysBySub[sub.id] || '30', 10);
          days = Math.min(Math.max(Number.isNaN(parsed) ? 30 : parsed, 1), 1000);
          label = `${days} يوم`;
        } else {
          days = parseInt(choice, 10) || 120;
          if (days === 60) label = 'شهرين (60 يوم)';
          else if (days === 90) label = '3 أشهر (90 يوم)';
          else if (days === 120) label = '4 أشهر (120 يوم)';
          else if (days === 14) label = 'أسبوعين (14 يوم)';
          else if (days === 365) label = 'سنة كاملة (365 يوم)';
          else label = `${days} يوم`;
        }

        const expireDate = new Date();
        expireDate.setDate(expireDate.getDate() + days);

        await updateDoc(subRef, {
          status: 'approved',
          grantedDurationDays: days,
          grantedDurationLabel: label,
          adminNote,
          approvedAt: serverTimestamp(),
          expiresAt: Timestamp.fromDate(expireDate),
          updatedAt: serverTimestamp(),
        });
        showSuccess(`تم قبول اشتراك ${sub.studentName} في "${sub.courseTitle}" لمدة ${label}.`);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${sub.id}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateQuestionSubject = async () => {
    if (!user) return;
    const title = sanitizeText(newQuestionSubjectTitle, ACADEMY_LIMITS.MAX_TITLE_LEN);
    if (title.length < 2) { showError('اكتب اسم مادة صحيحاً.'); return; }
    setBusy(true);
    const id = makeSafeDocId('qsubject');
    try {
      await setDoc(doc(db, 'questionSubjects', id), {
        title, majorName: sanitizeText(newQuestionSubjectMajor || 'عام', 120), degreeType: newQuestionSubjectDegree,
        createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      setQCourseId(id); setNewQuestionSubjectTitle('');
      showSuccess(`تمت إضافة مادة ${title} إلى مكتبة الأسئلة فقط.`);
    } catch (err) {
      console.error('Failed to create question subject:', err);
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
      if (code.includes('permission-denied')) {
        showError('تعذرت إضافة المادة بسبب صلاحيات Firestore. انشر قواعد قاعدة البيانات المرفقة بالأمر: firebase deploy --only firestore:rules ثم حدّث الموقع.');
      } else {
        const message = err instanceof Error ? err.message : String(err);
        showError(`لم تتم إضافة المادة. ${message.slice(0, 180)}`);
      }
    } finally { setBusy(false); }
  };

  const handleAddQuestionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const targetSubject = questionSubjects.find((subject) => subject.id === qCourseId);
    if (!targetSubject) { showError('اختر مادة من مكتبة الأسئلة أو أنشئ مادة جديدة أولاً.'); return; }
    const cleanUrl = sanitizeSafeUrl(qFileUrl);
    if (!cleanUrl) { showError('رابط الملف يجب أن يكون رابطاً صحيحاً يبدأ بـ https:// أو http://'); return; }
    const fileTitle = sanitizeText(qFileTitle, ACADEMY_LIMITS.MAX_FILE_TITLE_LEN);
    const fileName = sanitizeText(qFileName, ACADEMY_LIMITS.MAX_FILE_NAME_LEN);
    if (fileTitle.length < 2 || fileName.length < 2) { showError('أدخل عنوان الملف واسم الملف.'); return; }
    setBusy(true);
    const id = makeSafeDocId('qitem');
    try {
      await setDoc(doc(db, 'questionItems', id), {
        subjectId: targetSubject.id, subjectTitle: targetSubject.title,
        courseId: targetSubject.id, courseTitle: targetSubject.title,
        majorName: targetSubject.majorName, degreeType: targetSubject.degreeType,
        fileTitle, fileName, fileUrl: cleanUrl, isPublished: true,
        createdBy: user.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      setQFileTitle(''); setQFileName(''); setQFileUrl('');
      showSuccess(`تمت إضافة ملف الأسئلة "${fileTitle}" لمادة ${targetSubject.title}.`);
    } catch (err) {
      console.error('Failed to add question library file:', err);
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
      if (code.includes('permission-denied')) {
        showError('تعذرت إضافة الملف بسبب صلاحيات Firestore. انشر قواعد قاعدة البيانات بالأمر: firebase deploy --only firestore:rules ثم حدّث الموقع.');
      } else {
        const message = err instanceof Error ? err.message : String(err);
        showError(`لم تتم إضافة الملف. ${message.slice(0, 180)}`);
      }
    } finally { setBusy(false); }
  };

  const handleDeleteQuestionItem = async (itemId: string) => {
    setBusy(true);
    try {
      await deleteDoc(doc(db, 'questionItems', itemId));
      showSuccess('تم حذف الملف من مكتبة الأسئلة.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `questionItems/${itemId}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveInquirySettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (inqLink.trim() && !sanitizeSafeUrl(inqLink)) {
      showError('رابط التواصل الإضافي يجب أن يبدأ بـ https:// أو http:// أو اتركه فارغاً.');
      return;
    }
    setBusy(true);
    try {
      await setDoc(doc(db, 'settings', 'inquiry'), {
        title: sanitizeText(inqTitle || 'للاستفسار والاشتراك في المواد', 150),
        instructions: sanitizeText(inqInstructions || 'تواصل معنا لإتمام الاشتراك.', 2000),
        whatsappNumber: sanitizeText(inqWhatsapp, 40),
        phoneNumber: sanitizeText(inqPhone, 40),
        paymentMethods: sanitizeText(inqPayments, 1000),
        contactLink: inqLink.trim() ? sanitizeSafeUrl(inqLink) || '' : '',
        workingHours: sanitizeText(inqHours, 200),
        isPublic: true,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      showSuccess('تم حفظ إعدادات زر "للاستفسار والاشتراك" بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/inquiry');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const uid = newAdminUid.trim();
    const email = newAdminEmail.trim();
    if (!ACADEMY_LIMITS.ID_REGEX.test(uid) || uid.length > 128 || !email.includes('@')) {
      showError('تأكد من صحة معرف المستخدم (UID) والبريد الإلكتروني.');
      return;
    }
    setBusy(true);
    try {
      await setDoc(doc(db, 'admins', uid), {
        uid,
        email: sanitizeText(email, 200),
        addedBy: user.uid,
        createdAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      showSuccess('تمت إضافة المشرف الجديد بنجاح.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${uid}`);
    } finally {
      setBusy(false);
    }
  };

  const handleSeedStarterData = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const csMajorId = makeSafeDocId('major_cs');
      const misMajorId = makeSafeDocId('major_mis');
      const dipMajorId = makeSafeDocId('major_dip');

      await setDoc(doc(db, 'majors', csMajorId), {
        name: 'علم الحاسوب',
        degreeType: 'bachelor',
        description: 'مواد البرمجة الأساسية، الخوارزميات، وتراكيب البيانات لتخصص علم الحاسوب.',
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'majors', misMajorId), {
        name: 'نظم المعلومات الحاسوبية',
        degreeType: 'bachelor',
        description: 'تحليل النظم وقواعد البيانات وتطوير تطبيقات الأعمال.',
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'majors', dipMajorId), {
        name: 'دبلوم البرمجة وتطوير الويب',
        degreeType: 'diploma',
        description: 'شروحات عملية مكثفة لطلبة الدبلوم التقني.',
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const cppId = makeSafeDocId('course_cpp');
      const dsId = makeSafeDocId('course_ds');
      const webDipId = makeSafeDocId('course_web');

      const firstCppVideo = {
        id: 'v1',
        title: 'الدرس 1: المتغيرات والإدخال والإخراج في C++',
        url: 'https://www.youtube.com/watch?v=vLnPwxZdW4Y',
        durationLabel: '22:30',
        orderIndex: 1,
      };

      await setDoc(doc(db, 'courses', cppId), {
        title: 'أساسيات البرمجة بلغة C++',
        instructorName: 'أ. عبد الله فخري',
        majorId: csMajorId,
        majorName: 'علم الحاسوب',
        degreeType: 'bachelor',
        description: 'شرح شامل من الصفر حتى الدوال والمصفوفات والمؤشرات مع حل أسئلة امتحانات.',
        subscriptionPrice: 15,
        currency: 'دينار',
        videoCount: 3,
        maxVideos: 30,
        previewVideo: firstCppVideo,
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'courseContent', cppId), {
        courseId: cppId,
        videos: [
          firstCppVideo,
          {
            id: 'v2',
            title: 'الدرس 2: الجمل الشرطية والحلقات التكرارية',
            url: 'https://www.youtube.com/watch?v=vLnPwxZdW4Y',
            durationLabel: '28:15',
            orderIndex: 2,
          },
          {
            id: 'v3',
            title: 'الدرس 3: المصفوفات والدوال وحل نماذج فيرست',
            url: 'https://www.youtube.com/watch?v=vLnPwxZdW4Y',
            durationLabel: '31:00',
            orderIndex: 3,
          },
        ],
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'courses', dsId), {
        title: 'تراكيب البيانات (Data Structures)',
        instructorName: 'أ. عبد الله فخري',
        majorId: csMajorId,
        majorName: 'علم الحاسوب',
        degreeType: 'bachelor',
        description: 'شرح Linked Lists و Stacks و Queues والأشجار مع التطبيق العملي.',
        subscriptionPrice: 20,
        currency: 'دينار',
        videoCount: 0,
        maxVideos: 30,
        previewVideo: null,
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'courses', webDipId), {
        title: 'مقدمة في تصميم صفحات الويب',
        instructorName: 'م. سامي العلي',
        majorId: dipMajorId,
        majorName: 'دبلوم البرمجة وتطوير الويب',
        degreeType: 'diploma',
        description: 'أساسيات HTML5 و CSS3 وبناء المشاريع الجامعية لطلبة الدبلوم.',
        subscriptionPrice: 12,
        currency: 'دينار',
        videoCount: 0,
        maxVideos: 30,
        previewVideo: null,
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'questionItems', makeSafeDocId('q_cpp')), {
        courseId: cppId,
        courseTitle: 'أساسيات البرمجة بلغة C++',
        majorName: 'علم الحاسوب',
        degreeType: 'bachelor',
        fileTitle: 'بنك أسئلة الفيرست والميد مع الحلول النموذجية',
        fileName: 'CPP_Midterm_Bank_2026.pdf',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        isPublished: true,
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'settings', 'inquiry'), {
        title: 'للاستفسار والاشتراك في المواد',
        instructions:
          'لإتمام الاشتراك في أي مادة: أرسل طلب الاشتراك من صفحة المادة، ثم تواصل معنا عبر الواتساب مع إرسال صورة الحوالة ليتم تفعيل الشرح على حسابك مباشرة.',
        whatsappNumber: '+962790000000',
        phoneNumber: '+962790000000',
        paymentMethods: 'تحويل CliQ / محفظة زين كاش / تحويل بنكي',
        contactLink: '',
        workingHours: 'يومياً من الساعة 9:00 صباحاً حتى 10:00 مساءً',
        isPublic: true,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });

      showSuccess('تم إنشاء التخصصات والمواد النموذجية وإعدادات الاستفسار بنجاح!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Independent Admin Console Top Header */}
      <div className="bg-slate-900 dark:bg-slate-900/95 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={academyLogo}
              alt="شعار سعي أكاديمي"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-contain bg-white"
            />
            <div>
              <h1 className="text-lg font-bold">لوحة إدارة سعي أكاديمي</h1>
              <p className="text-xs text-slate-400">
                إدارة مستقلة للتخصصات والمواد والفيديوهات وطلبات الاشتراك
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'التبديل للنمط الفاتح' : 'التبديل للنمط المظلم'}
              title={theme === 'dark' ? 'النمط الفاتح' : 'النمط المظلم'}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-200" />
              )}
            </button>
            {majors.length === 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSeedStarterData()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>تعبئة بيانات بداية جاهزة</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة لموقع الطلاب</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPI Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">طلبات قيد الانتظار</p>
            <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {pendingCount}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">التخصصات والمواد</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {majors.length} تخصص · {courses.length} مادة
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">ملفات مكتبة الأسئلة</p>
            <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {questionItems.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
              الحسابات المسجلة (سعة 10,000+)
            </p>
            <p className="text-2xl font-extrabold text-blue-700 dark:text-blue-400 tabular-nums">
              {allUsers.length}
            </p>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-slate-200 dark:border-slate-800 mb-6">
          {[
            { id: 'requests', label: `طلبات الاشتراك (${pendingCount})`, icon: ClipboardList },
            { id: 'catalog', label: 'التخصصات والمواد', icon: Layers },
            { id: 'videos', label: 'إضافة الفيديوهات (30/مادة)', icon: Video },
            { id: 'questions', label: 'مكتبة الأسئلة', icon: FileText },
            { id: 'inquiry', label: 'زر الاستفسار والاشتراك', icon: MessageSquare },
            { id: 'users', label: 'الحسابات والمشرفين', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSection(tab.id as AdminSection);
                  setStatusNotice(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 dark:bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {statusNotice && (
          <div
            className={`mb-6 p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
              statusNotice.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/70 text-red-800 dark:text-red-300'
            }`}
          >
            <span>{statusNotice.text}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-xs underline shrink-0"
            >
              إخفاء
            </button>
          </div>
        )}

        {/* SECTION 1: Subscription Requests */}
        {section === 'requests' && (
          <div className="pb-12 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  طلبات اشتراك الطلاب
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  اختر قبول أو رفض وحدد مدة العرض المناسبة للطالب بعد تأكيد الدفع (المدة الموسمية
                  الحالية: {season.label}).
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl">
                {(
                  [
                    ['pending', 'قيد الانتظار'],
                    ['approved', 'مقبولة'],
                    ['rejected', 'مرفوضة'],
                    ['all', 'الكل'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setReqFilter(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      reqFilter === key
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredRequests.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                لا توجد طلبات في هذا القسم حالياً.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((sub) => {
                  const defaultDuration = String(
                    sub.requestedDurationMonths === 2 ? 60 : 120,
                  );
                  const selectedDuration = durationChoiceBySub[sub.id] || defaultDuration;
                  const expiresDate = sub.expiresAt?.toDate ? sub.expiresAt.toDate() : null;

                  return (
                    <div
                      key={sub.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                            <span
                              className={`font-semibold ${
                                sub.status === 'approved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : sub.status === 'rejected'
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {sub.status === 'approved'
                                ? 'مفعل'
                                : sub.status === 'rejected'
                                  ? 'مرفوض'
                                  : 'بانتظار التأكيد'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDegreeLabel(sub.degreeType)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{sub.majorName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              المدة الموسمية المطلوبة: {sub.requestedDurationLabel}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                            {sub.courseTitle} — {sub.studentName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mt-1">
                            <span dir="ltr">{sub.studentEmail}</span>
                            {sub.studentPhone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span dir="ltr">هاتف/واتساب: {sub.studentPhone}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">قيمة الاشتراك: {sub.price}</span>
                          </div>
                          {sub.status === 'approved' && expiresDate && (
                            <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums">
                              مدة العرض المحددة: {sub.grantedDurationLabel} (ينتهي في{' '}
                              {formatArabicDate(expiresDate)})
                            </p>
                          )}
                        </div>

                        {/* Admin Decision Controls */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                          <select
                            value={selectedDuration}
                            onChange={(e) =>
                              setDurationChoiceBySub((prev) => ({
                                ...prev,
                                [sub.id]: e.target.value,
                              }))
                            }
                            aria-label="تحديد مدة العرض"
                            className="px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                          >
                            <option value="120">4 أشهر (120 يوم)</option>
                            <option value="60">شهرين (60 يوم)</option>
                            <option value="90">3 أشهر (90 يوم)</option>
                            <option value="14">أسبوعين (14 يوم)</option>
                            <option value="365">سنة (365 يوم)</option>
                            <option value="custom">مدة مخصصة بالأيام</option>
                          </select>

                          {selectedDuration === 'custom' && (
                            <input
                              type="number"
                              min={1}
                              max={1000}
                              value={customDaysBySub[sub.id] || '45'}
                              onChange={(e) =>
                                setCustomDaysBySub((prev) => ({
                                  ...prev,
                                  [sub.id]: e.target.value,
                                }))
                              }
                              placeholder="عدد الأيام"
                              className="w-24 px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl tabular-nums"
                            />
                          )}

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDecision(sub, 'approved')}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 dark:bg-emerald-600 hover:bg-emerald-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>قبول وتفعيل</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDecision(sub, 'rejected')}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/70 text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>رفض</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          maxLength={400}
                          value={noteBySub[sub.id] ?? sub.adminNote ?? ''}
                          onChange={(e) =>
                            setNoteBySub((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder="ملاحظة للطالب (اختياري، مثلاً سبب الرفض أو تفاصيل التفعيل)..."
                          className="w-full px-3.5 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/70 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: Majors & Courses */}
        {section === 'catalog' && (
          <div className="pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Add Major Form */}
            <div className="lg:col-span-5 space-y-6">
              <form
                onSubmit={handleAddMajor}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  1. إضافة تخصص جديد (دبلوم أو بكالوريوس)
                </h2>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    اسم التخصص
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={majorName}
                    onChange={(e) => setMajorName(e.target.value)}
                    placeholder="مثال: علم الحاسوب"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    تصنيف التخصص
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMajorDegree('bachelor')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        majorDegree === 'bachelor'
                          ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-700 dark:border-blue-600'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      بكالوريوس
                    </button>
                    <button
                      type="button"
                      onClick={() => setMajorDegree('diploma')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                        majorDegree === 'diploma'
                          ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-700 dark:border-blue-600'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      دبلوم
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    وصف التخصص (اختياري)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={majorDesc}
                    onChange={(e) => setMajorDesc(e.target.value)}
                    placeholder="وصف مختصر للتخصص والمواد المشمولة..."
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة التخصص</span>
                </button>
              </form>

              {/* Add Course Form */}
              <form
                onSubmit={handleAddCourse}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  2. إضافة مادة جديدة تحت تخصص
                </h2>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    اختر التخصص والتصنيف
                  </label>
                  <select
                    required
                    value={courseMajorId}
                    onChange={(e) => setCourseMajorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="">-- اختر التخصص (دبلوم / بكالوريوس) --</option>
                    {majors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({formatDegreeLabel(m.degreeType)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    اسم المادة
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder="مثال: برمجة C++"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    اسم المحاضر (الذي يشرح المادة)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    placeholder="مثال: أ. محمد أحمد"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      قيمة الاشتراك
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      step="0.5"
                      required
                      value={coursePrice}
                      onChange={(e) => setCoursePrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      العملة
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      required
                      value={courseCurrency}
                      onChange={(e) => setCourseCurrency(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    وصف المادة (الحد الأقصى للفيديوهات: 30)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={courseDesc}
                    onChange={(e) => setCourseDesc(e.target.value)}
                    placeholder="محاور الشرح وما يغطيه الاشتراك..."
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة المادة</span>
                </button>
              </form>
            </div>

            {/* Majors & Courses Lists */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
                  التخصصات المضافة ({majors.length})
                </h3>
                {majors.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد تخصصات بعد.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {majors.map((m) => (
                      <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                            {m.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            التصنيف: {formatDegreeLabel(m.degreeType)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMajor(m.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                          title="حذف التخصص"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
                  المواد المضافة ({courses.length})
                </h3>
                {courses.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">لا توجد مواد بعد.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {courses.map((c) => (
                      <div key={c.id} className="py-3.5 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {c.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            <span>{c.majorName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDegreeLabel(c.degreeType)}</span>
                            <span aria-hidden="true">·</span>
                            <span>المحاضر: {c.instructorName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {c.videoCount}/30 فيديو
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {c.subscriptionPrice} {c.currency}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVideoCourseId(c.id);
                              setSection('videos');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-medium hover:bg-blue-100 dark:hover:bg-blue-900/60"
                          >
                            الفيديوهات
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCourse(c.id)}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                            title="حذف المادة"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 3: Video Manager (Scrollable Course Picker -> 30 Videos per Course) */}
        {section === 'videos' && (
          <div className="pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Scrollable Course Selector */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                  اختر اسم المادة (قائمة قابلة للتمرير)
                </h2>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    value={videoCourseSearch}
                    onChange={(e) => setVideoCourseSearch(e.target.value)}
                    placeholder="تصفية المواد..."
                    className="w-full pr-9 pl-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {filteredVideoCourses.length === 0 ? (
                  <p className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    لا توجد مواد متاحة.
                  </p>
                ) : (
                  filteredVideoCourses.map((c) => {
                    const selected = selectedVideoCourseId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedVideoCourseId(c.id)}
                        className={`w-full text-right px-4 py-3.5 transition-colors flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-100'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{c.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {c.majorName} · {formatDegreeLabel(c.degreeType)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                          {c.videoCount}/30
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Video Add + List */}
            <div className="lg:col-span-8 space-y-6">
              {!selectedVideoCourseId ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
                  <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    اختر اسم المادة من القائمة الجانبية لإضافة وإدارة فيديوهات الشرح (حتى 30 فيديو)
                  </p>
                </div>
              ) : (
                <>
                  <form
                    onSubmit={handleAddVideo}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                        إضافة فيديو شرح —{' '}
                        {courses.find((c) => c.id === selectedVideoCourseId)?.title}
                      </h3>
                      <span className="text-xs font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
                        {courseVideos.length} / 30 فيديو
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          عنوان الدرس
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={160}
                          value={videoTitle}
                          onChange={(e) => setVideoTitle(e.target.value)}
                          placeholder="مثال: الدرس الأول - مقدمة في المؤشرات"
                          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                          المدة
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={videoDuration}
                          onChange={(e) => setVideoDuration(e.target.value)}
                          placeholder="25:00"
                          className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        رابط الفيديو (YouTube أو Vimeo أو Google Drive أو MP4)
                      </label>
                      <input
                        type="url"
                        required
                        dir="ltr"
                        maxLength={1000}
                        value={videoUrl}
                        onChange={(e) => setVideoUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={busy || courseVideos.length >= ACADEMY_LIMITS.MAX_VIDEOS_PER_COURSE}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة الفيديو لقائمة المادة</span>
                    </button>
                  </form>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
                      فيديوهات المادة الحالية ({courseVideos.length} / 30)
                    </h3>
                    {loadingVideos ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        جاري تحميل الدروس...
                      </p>
                    ) : courseVideos.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        لم تُضف فيديوهات لهذه المادة بعد.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {courseVideos.map((vid) => (
                          <div
                            key={vid.id}
                            className="py-3 flex items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center justify-center tabular-nums shrink-0">
                                {vid.orderIndex}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {vid.title}
                                </p>
                                <p
                                  dir="ltr"
                                  className="text-xs text-slate-500 dark:text-slate-400 truncate text-right"
                                >
                                  {vid.durationLabel} · {vid.url}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteVideo(vid.id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors shrink-0"
                              title="حذف الفيديو"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* SECTION 4: Question Library */}
        {section === 'questions' && (
          <div className="pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddQuestionItem}
              className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                إضافة ملف إلى مكتبة الأسئلة
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  اسم المادة
                </label>
                <select
                  required
                  value={qCourseId}
                  onChange={(e) => setQCourseId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="">-- اختر المادة --</option>
                  {questionSubjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>{subject.title} ({subject.majorName})</option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">أو إضافة مادة جديدة إلى مكتبة الأسئلة</p>
                <input value={newQuestionSubjectTitle} onChange={(e) => setNewQuestionSubjectTitle(e.target.value)} placeholder="اسم المادة الجديدة" className="w-full px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 dark:border-slate-700" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={newQuestionSubjectMajor} onChange={(e) => setNewQuestionSubjectMajor(e.target.value)} placeholder="التخصص أو عام" className="min-w-0 px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 dark:border-slate-700" />
                  <select value={newQuestionSubjectDegree} onChange={(e) => setNewQuestionSubjectDegree(e.target.value as DegreeType)} className="min-w-0 px-3 py-2 text-sm border rounded-lg bg-white dark:bg-slate-800 dark:border-slate-700"><option value="bachelor">بكالوريوس</option><option value="diploma">دبلوم</option></select>
                </div>
                <button type="button" disabled={busy || !newQuestionSubjectTitle.trim()} onClick={() => void handleCreateQuestionSubject()} className="w-full py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold disabled:opacity-50">إنشاء مادة في مكتبة الأسئلة</button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  عنوان الملف
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={qFileTitle}
                  onChange={(e) => setQFileTitle(e.target.value)}
                  placeholder="مثال: أسئلة سنوات سابقة مع الحلول - ميد"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  اسم الملف
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  maxLength={180}
                  value={qFileName}
                  onChange={(e) => setQFileName(e.target.value)}
                  placeholder="CS101_Midterm_Questions.pdf"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  رابط الملف (Google Drive أو رابط مباشر https://)
                </label>
                <input
                  type="url"
                  required
                  dir="ltr"
                  maxLength={1000}
                  value={qFileUrl}
                  onChange={(e) => setQFileUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة للمكتبة</span>
              </button>
            </form>

            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
                مواد المكتبة: {questionSubjects.length} · الملفات المضافة: {questionItems.length}
              </h3>
              {questionItems.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  لا توجد ملفات في مكتبة الأسئلة بعد.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {questionItems.map((item) => (
                    <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.fileTitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{item.subjectTitle || item.courseTitle || 'مادة قديمة'}</span>
                          <span aria-hidden="true">·</span>
                          <span dir="ltr" className="font-mono-nums">
                            {item.fileName}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteQuestionItem(item.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors shrink-0"
                        title="حذف الملف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 5: Inquiry & Subscription Contact Settings */}
        {section === 'inquiry' && (
          <div className="pb-12 max-w-2xl">
            <form
              onSubmit={handleSaveInquirySettings}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  محتوى زر &quot;للاستفسار والاشتراك&quot;
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  هذه البيانات تظهر مباشرة للطلاب عند الضغط على زر الاستفسار والاشتراك.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  العنوان
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={inqTitle}
                  onChange={(e) => setInqTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  التعليمات والتفاصيل للطلاب
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={2000}
                  value={inqInstructions}
                  onChange={(e) => setInqInstructions(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    رقم الواتساب (مع رمز الدولة)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={40}
                    value={inqWhatsapp}
                    onChange={(e) => setInqWhatsapp(e.target.value)}
                    placeholder="+962790000000"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    رقم الهاتف للاتصال
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    maxLength={40}
                    value={inqPhone}
                    onChange={(e) => setInqPhone(e.target.value)}
                    placeholder="+962790000000"
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  وسائل الدفع المتاحة
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={inqPayments}
                  onChange={(e) => setInqPayments(e.target.value)}
                  placeholder="مثال: تحويل CliQ الاسم المستعار (...) / زين كاش / تحويل بنكي"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ساعات العمل والرد
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={inqHours}
                    onChange={(e) => setInqHours(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    رابط تواصل إضافي (تيليجرام/انستغرام)
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={500}
                    value={inqLink}
                    onChange={(e) => setInqLink(e.target.value)}
                    placeholder="https://t.me/..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
              >
                حفظ إعدادات الاستفسار والاشتراك
              </button>
            </form>
          </div>
        )}

        {/* SECTION 6: Users & Admins (10,000+ Accounts Capacity) */}
        {section === 'users' && (
          <div className="pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Database className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    <span>قاعدة بيانات حسابات الطلاب</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    مبنية على بنية Firestore السحابية القابلة للتوسع لأكثر من 10,000 حساب طالب.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="بحث بالاسم أو البريد..."
                    className="w-full pr-9 pl-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 font-semibold">الاسم</th>
                      <th className="py-2.5 font-semibold">البريد الإلكتروني</th>
                      <th className="py-2.5 font-semibold">مزود الدخول</th>
                      <th className="py-2.5 font-semibold">معرف الحساب (UID)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 font-medium text-slate-900 dark:text-slate-100">
                          {u.displayName}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-400" dir="ltr">
                          {u.email}
                        </td>
                        <td className="py-3 text-slate-600 dark:text-slate-400">{u.provider}</td>
                        <td
                          className="py-3 font-mono-nums text-slate-400 dark:text-slate-500"
                          dir="ltr"
                        >
                          {u.uid.slice(0, 12)}...
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredUsers.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    لا توجد حسابات مطابقة.
                  </p>
                )}
              </div>
            </div>

            <form
              onSubmit={handleAddAdmin}
              className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                إضافة مشرف إضافي (Admin)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                يمكنك منح صلاحية الإدارة الكاملة لحساب آخر باستخدام معرف الحساب (UID) الخاص به.
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  معرف الحساب (UID)
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left font-mono-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl text-left"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors"
              >
                منح صلاحية الأدمن
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
