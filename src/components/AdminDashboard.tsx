import {
  ArrowRight,
  BookOpen,
  Check,
  Database,
  FileText,
  Film,
  GraduationCap,
  Inbox,
  Moon,
  PhoneCall,
  Plus,
  ShieldCheck,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { buildThirtyLessonSummaries, SAMPLE_PREVIEW_VIDEO_URL } from '../data/seedCatalog';
import {
  decideSubscriptionRequest,
  deleteCourse,
  deleteMajor,
  deleteQuestionFile,
  listCourseLessonsAdmin,
  saveCourse,
  saveCourseLesson,
  saveInquirySettings,
  saveMajor,
  saveQuestionFile,
  seedInitialDatabase,
} from '../services/academyService';
import type {
  Course,
  CourseLesson,
  DegreeLevel,
  InquirySettings,
  Major,
  QuestionFile,
  SubscriptionRequest,
  UserProfile,
} from '../types/academy';
import { getDegreeLabel, isSafeHttpUrl } from '../utils/academyLogic';

type AdminTab = 'requests' | 'majors' | 'courses' | 'videos' | 'questions' | 'inquiry';

interface AdminDashboardProps {
  isAdmin: boolean;
  canQueryFirestore?: boolean;
  user: UserProfile | null;
  majors: Major[];
  courses: Course[];
  requests: SubscriptionRequest[];
  questionFiles: QuestionFile[];
  users: UserProfile[];
  inquirySettings: InquirySettings;
  isDark: boolean;
  onToggleDark: () => void;
  onExitAdmin: () => void;
  onOpenAuth: () => void;
}

export function AdminDashboard({
  isAdmin,
  canQueryFirestore = false,
  majors,
  courses,
  requests,
  questionFiles,
  users,
  inquirySettings,
  isDark,
  onToggleDark,
  onExitAdmin,
  onOpenAuth,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('requests');
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Request duration controls per request ID
  const [durationMap, setDurationMap] = useState<Record<string, number>>({});
  const [adminNoteMap, setAdminNoteMap] = useState<Record<string, string>>({});

  // Major Form
  const [majorName, setMajorName] = useState('');
  const [majorDegree, setMajorDegree] = useState<DegreeLevel>('bachelor');
  const [majorDesc, setMajorDesc] = useState('');

  // Course Form
  const [courseTitle, setCourseTitle] = useState('');
  const [instructorName, setInstructorName] = useState('');
  const [courseMajorId, setCourseMajorId] = useState(majors[0]?.id || '');
  const [coursePrice, setCoursePrice] = useState('25');
  const [courseVideoCount, setCourseVideoCount] = useState('30');
  const [courseDesc, setCourseDesc] = useState('');

  // Videos Manager (with scrollable course selector)
  const [selectedVideoCourseId, setSelectedVideoCourseId] = useState(courses[0]?.id || '');
  const [courseLessons, setCourseLessons] = useState<CourseLesson[]>([]);
  const [lessonNumber, setLessonNumber] = useState(1);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonVideoUrl, setLessonVideoUrl] = useState(SAMPLE_PREVIEW_VIDEO_URL);
  const [lessonDuration, setLessonDuration] = useState('20:00');
  const [lessonNotes, setLessonNotes] = useState('');

  // Question Bank Form
  const [qCourseId, setQCourseId] = useState(courses[0]?.id || '');
  const [qTitle, setQTitle] = useState('');
  const [qFileName, setQFileName] = useState('');
  const [qFileUrl, setQFileUrl] = useState('');

  // Inquiry Settings Form
  const [inqForm, setInqForm] = useState<InquirySettings>(inquirySettings);

  useEffect(() => {
    setInqForm(inquirySettings);
  }, [inquirySettings]);

  useEffect(() => {
    if (!courseMajorId && majors.length > 0) {
      setCourseMajorId(majors[0].id);
    }
  }, [majors, courseMajorId]);

  useEffect(() => {
    if (!selectedVideoCourseId && courses.length > 0) {
      setSelectedVideoCourseId(courses[0].id);
    }
    if (!qCourseId && courses.length > 0) {
      setQCourseId(courses[0].id);
    }
  }, [courses, selectedVideoCourseId, qCourseId]);

  useEffect(() => {
    if (!canQueryFirestore || !selectedVideoCourseId) return;
    let cancelled = false;
    listCourseLessonsAdmin(selectedVideoCourseId)
      .then((list) => {
        if (!cancelled) setCourseLessons(list);
      })
      .catch(() => {
        if (!cancelled) setCourseLessons([]);
      });
    return () => {
      cancelled = true;
    };
  }, [canQueryFirestore, selectedVideoCourseId]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-xl bg-blue-50 dark:bg-sky-950 text-blue-700 dark:text-sky-400 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            صفحة الإدارة المستقلة
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            هذه الصفحة مخصصة لمشرف منصة سعي أكاديمي فقط. يرجى تسجيل الدخول بحساب الإدارة المعتمد للمتابعة.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex-1 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
            >
              تسجيل دخول المشرف
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
            >
              العودة للموقع
            </button>
          </div>
        </div>
      </div>
    );
  }

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusBanner({ type, text });
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedInitialDatabase();
      notify('ok', 'تمت تهيئة قاعدة البيانات بالتخصصات والمواد (30 درساً لكل مادة) ومكتبة الأسئلة بنجاح.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'فشل تهيئة البيانات.');
    } finally {
      setSeeding(false);
    }
  };

  const handleAddMajor = async (e: FormEvent) => {
    e.preventDefault();
    if (majorName.trim().length < 2) {
      notify('err', 'يرجى إدخال اسم التخصص.');
      return;
    }
    try {
      await saveMajor(
        {
          id: '',
          name: majorName.trim(),
          degreeLevel: majorDegree,
          description: majorDesc.trim(),
          isPublished: true,
        },
        true,
      );
      setMajorName('');
      setMajorDesc('');
      notify('ok', 'تمت إضافة التخصص بنجاح.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذّر إضافة التخصص.');
    }
  };

  const handleAddCourse = async (e: FormEvent) => {
    e.preventDefault();
    const chosenMajor = majors.find((m) => m.id === courseMajorId);
    if (!chosenMajor) {
      notify('err', 'يرجى إضافة أو اختيار التخصص أولاً.');
      return;
    }
    if (courseTitle.trim().length < 2 || instructorName.trim().length < 2) {
      notify('err', 'يرجى إدخال اسم المادة واسم الشارح.');
      return;
    }
    try {
      const videoCount = Math.max(1, Math.min(30, Number(courseVideoCount) || 30));
      const newCourseId = await saveCourse(
        {
          id: '',
          title: courseTitle.trim(),
          instructorName: instructorName.trim(),
          majorId: chosenMajor.id,
          majorName: chosenMajor.name,
          degreeLevel: chosenMajor.degreeLevel,
          price: Math.max(0, Number(coursePrice) || 0),
          currency: 'د.أ',
          videoCount,
          description: courseDesc.trim(),
          thumbnailUrl: `${import.meta.env.BASE_URL}src/assets/images/course_cs_programming_1796041918907.jpg`,
          lessonSummaries: buildThirtyLessonSummaries(courseTitle.trim()).slice(0, videoCount),
          isPublished: true,
        },
        true,
      );
      setSelectedVideoCourseId(newCourseId);
      setCourseTitle('');
      setInstructorName('');
      setCourseDesc('');
      notify('ok', 'تمت إضافة المادة وتجهيز قائمة الـ 30 درساً بنجاح.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذّر حفظ المادة.');
    }
  };

  const handleSaveLesson = async (e: FormEvent) => {
    e.preventDefault();
    const selectedCourse = courses.find((c) => c.id === selectedVideoCourseId);
    if (!selectedCourse) {
      notify('err', 'اختر مادة أولاً من القائمة.');
      return;
    }
    if (!isSafeHttpUrl(lessonVideoUrl)) {
      notify('err', 'رابط الفيديو يجب أن يبدأ بـ https:// أو http://.');
      return;
    }
    if (!lessonTitle.trim()) {
      notify('err', 'يرجى إدخال عنوان الفيديو.');
      return;
    }
    try {
      const newLesson: CourseLesson = {
        id: `lesson_${lessonNumber}`,
        courseId: selectedCourse.id,
        lessonNumber,
        title: lessonTitle.trim(),
        videoUrl: lessonVideoUrl.trim(),
        duration: lessonDuration.trim() || '20:00',
        notes: lessonNotes.trim(),
      };
      await saveCourseLesson(selectedCourse, newLesson);
      const updatedList = await listCourseLessonsAdmin(selectedCourse.id);
      setCourseLessons(updatedList);
      notify('ok', `تم حفظ الفيديو رقم ${lessonNumber} لمادة "${selectedCourse.title}" بنجاح.`);
      if (lessonNumber < 30) {
        setLessonNumber(lessonNumber + 1);
      }
      setLessonTitle('');
      setLessonNotes('');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذّر حفظ الفيديو.');
    }
  };

  const handleAddQuestionFile = async (e: FormEvent) => {
    e.preventDefault();
    const chosenCourse = courses.find((c) => c.id === qCourseId);
    if (!chosenCourse) {
      notify('err', 'اختر المادة أولاً.');
      return;
    }
    if (!qTitle.trim() || !qFileName.trim() || !isSafeHttpUrl(qFileUrl)) {
      notify('err', 'يرجى إدخال عنوان الملف واسم الملف ورابط https:// صالح.');
      return;
    }
    try {
      await saveQuestionFile(
        {
          id: '',
          courseId: chosenCourse.id,
          courseTitle: chosenCourse.title,
          majorName: chosenCourse.majorName,
          title: qTitle.trim(),
          fileName: qFileName.trim(),
          fileUrl: qFileUrl.trim(),
          isPublished: true,
        },
        true,
      );
      setQTitle('');
      setQFileName('');
      setQFileUrl('');
      notify('ok', 'تمت إضافة ملف الأسئلة إلى مكتبة الأسئلة وإرسال إشعار للطلبة بنجاح.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذّر إضافة ملف الأسئلة.');
    }
  };

  const handleSaveInquiry = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await saveInquirySettings(inqForm);
      notify('ok', 'تم حفظ بيانات زر "للاستفسار والاشتراك" بنجاح.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذّر حفظ إعدادات التواصل.');
    }
  };

  const handleDecision = async (req: SubscriptionRequest, decision: 'approved' | 'rejected') => {
    const months = durationMap[req.id] ?? req.requestedMonths ?? 4;
    const note = adminNoteMap[req.id] ?? '';
    try {
      await decideSubscriptionRequest({
        request: req,
        decision,
        durationMonths: months,
        adminNote: note,
      });
      notify(
        'ok',
        decision === 'approved'
          ? `تم قبول اشتراك ${req.studentName} في مادة ${req.courseTitle} لمدة ${months} أشهر وإرسال إشعار للطالب.`
          : `تم رفض طلب ${req.studentName}.`,
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'تعذّر تحديث حالة الطلب.');
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const sidebarItems: { id: AdminTab; label: string; icon: typeof Inbox; count?: number }[] = [
    { id: 'requests', label: 'طلبات الاشتراك', icon: Inbox, count: pendingCount },
    { id: 'majors', label: 'التخصصات (دبلوم/بكالوريوس)', icon: GraduationCap },
    { id: 'courses', label: 'المواد الدراسية', icon: BookOpen },
    { id: 'videos', label: 'إضافة فيديوهات الشرح (30)', icon: Film },
    { id: 'questions', label: 'مكتبة الأسئلة', icon: FileText },
    { id: 'inquiry', label: 'إعدادات الاستفسار والدفع', icon: PhoneCall },
  ];

  const activeVideoCourse = courses.find((c) => c.id === selectedVideoCourseId);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Independent Admin Top Bar */}
      <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/sai_academy_logo_1796041918326.jpg`}
            alt="شعار سعي أكاديمي"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
          />
          <div>
            <div className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              لوحة تحكم الإدارة — سعي أكاديمي
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              صفحة مستقلة لإدارة التخصصات والمواد والفيديوهات وطلبات الطلبة
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono-tabular">
            <Users className="w-3.5 h-3.5" />
            <span>{users.length} حساب مسجل</span>
          </div>
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>عرض موقع الطلبة</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full text-right px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-700 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono-tabular text-xs px-1.5 py-0.5 rounded bg-white/20">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDatabase}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Database className="w-4 h-4 text-blue-700 dark:text-sky-400" />
              <span>{seeding ? 'جاري التهيئة...' : 'تعبئة بيانات البداية في القاعدة'}</span>
            </button>
          </div>
        </aside>

        {/* Main Admin Workspace */}
        <main className="lg:col-span-9 space-y-6">
          {statusBanner && (
            <div
              className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-4 ${
                statusBanner.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
              }`}
            >
              <span>{statusBanner.text}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                aria-label="إخفاء التنبيه"
                className="p-1 rounded hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: Subscription Requests */}
          {activeTab === 'requests' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    طلبات الاشتراك الواردة ({requests.length})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    راجع طلب الطالب، حدد مدة العرض المطلوبة، ثم اضغط قبول لتفعيل الدروس الـ 30 أو رفض.
                  </p>
                </div>
              </div>

              {requests.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  لا توجد طلبات اشتراك حالياً. عند ضغط الطالب على "طلب اشتراك" سيظهر طلبه هنا فوراً.
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((req) => {
                    const selectedMonths = durationMap[req.id] ?? req.approvedMonths ?? req.requestedMonths ?? 4;
                    return (
                      <div
                        key={req.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm text-slate-900 dark:text-white">
                              {req.studentName} — <span className="text-blue-700 dark:text-sky-400">{req.courseTitle}</span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-2 pt-0.5">
                              <span dir="ltr">{req.studentEmail}</span>
                              {req.studentPhone && (
                                <>
                                  <span>·</span>
                                  <span dir="ltr">{req.studentPhone}</span>
                                </>
                              )}
                              <span>·</span>
                              <span>{req.majorName}</span>
                              <span>·</span>
                              <span className="font-mono-tabular">{req.price} د.أ</span>
                            </div>
                          </div>

                          <span
                            className={`text-xs font-bold shrink-0 ${
                              req.status === 'approved'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : req.status === 'rejected'
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {req.status === 'approved'
                              ? `مقبول (${req.approvedMonths || req.requestedMonths} أشهر)`
                              : req.status === 'rejected'
                                ? 'مرفوض'
                                : 'قيد الانتظار'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                          <div className="sm:col-span-4">
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                              تحديد مدة العرض (بالأشهر)
                            </label>
                            <select
                              value={selectedMonths}
                              onChange={(e) =>
                                setDurationMap((prev) => ({ ...prev, [req.id]: Number(e.target.value) }))
                              }
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            >
                              <option value={1}>شهر واحد (1)</option>
                              <option value={2}>شهرين (2) — صيفي</option>
                              <option value={3}>3 أشهر</option>
                              <option value={4}>4 أشهر — فصلي</option>
                              <option value={6}>6 أشهر</option>
                              <option value={12}>سنة كاملة (12)</option>
                            </select>
                          </div>

                          <div className="sm:col-span-4">
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                              ملاحظة إدارية (اختياري)
                            </label>
                            <input
                              type="text"
                              value={adminNoteMap[req.id] ?? req.adminNote ?? ''}
                              onChange={(e) =>
                                setAdminNoteMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                              }
                              placeholder="تم التحقق من الحوالة..."
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                          </div>

                          <div className="sm:col-span-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDecision(req, 'approved')}
                              className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>قبول</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecision(req, 'rejected')}
                              className="flex-1 py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>رفض</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Majors */}
          {activeTab === 'majors' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddMajor}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  إضافة تخصص جامعي جديد
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      اسم التخصص
                    </label>
                    <input
                      type="text"
                      value={majorName}
                      onChange={(e) => setMajorName(e.target.value)}
                      placeholder="مثال: علم الحاسوب"
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      تصنيف التخصص (دبلوم أو بكالوريوس)
                    </label>
                    <select
                      value={majorDegree}
                      onChange={(e) => setMajorDegree(e.target.value as DegreeLevel)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="bachelor">بكالوريوس</option>
                      <option value="diploma">دبلوم</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    وصف التخصص
                  </label>
                  <textarea
                    rows={2}
                    value={majorDesc}
                    onChange={(e) => setMajorDesc(e.target.value)}
                    placeholder="نبذة مختصرة عن مواد التخصص..."
                    maxLength={500}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة التخصص</span>
                </button>
              </form>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  التخصصات المسجلة ({majors.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {majors.map((major) => (
                    <div key={major.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {major.name} ·{' '}
                          <span className="text-blue-700 dark:text-sky-400 font-semibold">
                            {getDegreeLabel(major.degreeLevel)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{major.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteMajor(major.id)}
                        aria-label={`حذف تخصص ${major.name}`}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Courses */}
          {activeTab === 'courses' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddCourse}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  إضافة مادة دراسية جديدة
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  اختر التخصص (دبلوم أو بكالوريوس) ثم أضف اسم المادة واسم الشارح وقيمة الاشتراك وعدد الفيديوهات (30 فيديو).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      التخصص والتصنيف
                    </label>
                    <select
                      value={courseMajorId}
                      onChange={(e) => setCourseMajorId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    >
                      {majors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({getDegreeLabel(m.degreeLevel)})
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
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="مثال: برمجة C++"
                      maxLength={160}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      اسم الشارح (المدرس)
                    </label>
                    <input
                      type="text"
                      value={instructorName}
                      onChange={(e) => setInstructorName(e.target.value)}
                      placeholder="مثال: د. طارق العلي"
                      maxLength={120}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        قيمة الاشتراك (د.أ)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={coursePrice}
                        onChange={(e) => setCoursePrice(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        عدد الفيديوهات
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={courseVideoCount}
                        onChange={(e) => setCourseVideoCount(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white font-mono-tabular"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    وصف المادة
                  </label>
                  <textarea
                    rows={2}
                    value={courseDesc}
                    onChange={(e) => setCourseDesc(e.target.value)}
                    placeholder="تفاصيل محاور المادة..."
                    maxLength={1200}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>حفظ المادة</span>
                </button>
              </form>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  المواد المضافة ({courses.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {courses.map((c) => (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {c.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap gap-2">
                          <span>{c.majorName} ({getDegreeLabel(c.degreeLevel)})</span>
                          <span>·</span>
                          <span>الشارح: {c.instructorName}</span>
                          <span>·</span>
                          <span className="font-mono-tabular">{c.videoCount} فيديو</span>
                          <span>·</span>
                          <span className="font-mono-tabular">{c.price} {c.currency}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCourse(c.id)}
                        aria-label={`حذف مادة ${c.title}`}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Videos Manager with Scrollable Course Selector */}
          {activeTab === 'videos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Scrollable Course Selection List */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    اختر المادة لإضافة الفيديوهات
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    قائمة قابلة للتمرير لجميع المواد المتاحة
                  </p>
                </div>
                <div
                  data-testid="admin-scrollable-course-list"
                  className="max-h-72 overflow-y-auto space-y-1.5 pl-1 border-t border-slate-100 dark:border-slate-800 pt-2"
                >
                  {courses.map((course) => {
                    const active = selectedVideoCourseId === course.id;
                    return (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => setSelectedVideoCourseId(course.id)}
                        className={`w-full text-right p-3 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 dark:bg-sky-950/60 border-blue-300 dark:border-sky-700 text-blue-900 dark:text-sky-100'
                            : 'bg-slate-50/50 dark:bg-slate-950/40 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="font-bold text-xs sm:text-sm truncate">{course.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {course.majorName} · {getDegreeLabel(course.degreeLevel)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Add Video Form & Saved Lessons */}
              <div className="lg:col-span-7 space-y-5">
                <form
                  onSubmit={handleSaveLesson}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
                >
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      إضافة / تحديث فيديو شرح (حتى 30 درساً)
                    </h2>
                    <p className="text-xs text-blue-700 dark:text-sky-400 font-semibold">
                      المادة المختارة: {activeVideoCourse ? activeVideoCourse.title : 'لم يتم الاختيار'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        رقم الدرس (1 - 30)
                      </label>
                      <select
                        value={lessonNumber}
                        onChange={(e) => setLessonNumber(Number(e.target.value))}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white font-mono-tabular"
                      >
                        {Array.from({ length: 30 }, (_, idx) => idx + 1).map((num) => (
                          <option key={num} value={num}>
                            الدرس {num} {num === 1 ? '(مجاني)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        عنوان الفيديو
                      </label>
                      <input
                        type="text"
                        value={lessonTitle}
                        onChange={(e) => setLessonTitle(e.target.value)}
                        placeholder="مثال: الدرس الأول - مقدمة في المتغيرات"
                        maxLength={200}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        رابط الفيديو (YouTube / Vimeo / MP4)
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={lessonVideoUrl}
                        onChange={(e) => setLessonVideoUrl(e.target.value)}
                        placeholder="https://..."
                        maxLength={1000}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        مدة الفيديو
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={lessonDuration}
                        onChange={(e) => setLessonDuration(e.target.value)}
                        placeholder="22:30"
                        maxLength={30}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left font-mono-tabular"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      ملاحظات الدرس (اختياري)
                    </label>
                    <input
                      type="text"
                      value={lessonNotes}
                      onChange={(e) => setLessonNotes(e.target.value)}
                      placeholder="ملخص سريع لمحتوى المحاضرة..."
                      maxLength={1000}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>حفظ الفيديو في المادة</span>
                  </button>
                </form>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    الدروس المرفوعة للمادة ({courseLessons.length} / 30)
                  </h3>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {courseLessons.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4">لا توجد فيديوهات محفوظة بعد في قاعدة البيانات لهذه المادة.</p>
                    ) : (
                      courseLessons.map((les) => (
                        <div key={les.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0">
                            <span className="font-mono-tabular font-bold text-blue-700 dark:text-sky-400 ml-2">
                              #{les.lessonNumber}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {les.title}
                            </span>
                          </div>
                          <span className="font-mono-tabular text-slate-500 shrink-0">{les.duration}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Question Bank */}
          {activeTab === 'questions' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddQuestionFile}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  إضافة ملف لمكتبة الأسئلة
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      المادة التابعة للملف
                    </label>
                    <select
                      value={qCourseId}
                      onChange={(e) => setQCourseId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} ({c.majorName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      عنوان الملف (يظهر للطالب)
                    </label>
                    <input
                      type="text"
                      value={qTitle}
                      onChange={(e) => setQTitle(e.target.value)}
                      placeholder="مثال: أسئلة سنوات سابقة منتصف الفصل"
                      maxLength={200}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      اسم الملف
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={qFileName}
                      onChange={(e) => setQFileName(e.target.value)}
                      placeholder="CPP_Midterm_2026.pdf"
                      maxLength={200}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      رابط تحميل الملف
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={qFileUrl}
                      onChange={(e) => setQFileUrl(e.target.value)}
                      placeholder="https://..."
                      maxLength={1000}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة لمكتبة الأسئلة</span>
                </button>
              </form>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  ملفات الأسئلة المنشورة ({questionFiles.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {questionFiles.map((qf) => (
                    <div key={qf.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {qf.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {qf.courseTitle} · <span dir="ltr">{qf.fileName}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteQuestionFile(qf.id)}
                        aria-label={`حذف ملف ${qf.title}`}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Inquiry & Payment Settings */}
          {activeTab === 'inquiry' && (
            <form
              onSubmit={handleSaveInquiry}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                تخصيص محتوى زر "للاستفسار والاشتراك"
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                كل ما تضيفه هنا يظهر للطلبة عند الضغط على زر "للاستفسار والاشتراك" في الموقع.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    العنوان الرئيسي
                  </label>
                  <input
                    type="text"
                    value={inqForm.title}
                    onChange={(e) => setInqForm((p) => ({ ...p, title: e.target.value }))}
                    maxLength={160}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    الوصف التوضيحي
                  </label>
                  <textarea
                    rows={2}
                    value={inqForm.description}
                    onChange={(e) => setInqForm((p) => ({ ...p, description: e.target.value }))}
                    maxLength={1000}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    رقم الواتساب
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={inqForm.whatsapp || ''}
                    onChange={(e) => setInqForm((p) => ({ ...p, whatsapp: e.target.value }))}
                    maxLength={100}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    حساب تيليجرام
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={inqForm.telegram || ''}
                    onChange={(e) => setInqForm((p) => ({ ...p, telegram: e.target.value }))}
                    maxLength={100}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    رقم الهاتف
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={inqForm.phone || ''}
                    onChange={(e) => setInqForm((p) => ({ ...p, phone: e.target.value }))}
                    maxLength={60}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    ساعات الرد والتواصل
                  </label>
                  <input
                    type="text"
                    value={inqForm.workingHours || ''}
                    onChange={(e) => setInqForm((p) => ({ ...p, workingHours: e.target.value }))}
                    maxLength={200}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    تعليمات الدفع وطريقة الاشتراك
                  </label>
                  <textarea
                    rows={4}
                    value={inqForm.paymentInstructions}
                    onChange={(e) => setInqForm((p) => ({ ...p, paymentInstructions: e.target.value }))}
                    maxLength={1500}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-sm font-semibold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>حفظ بيانات الاستفسار والاشتراك</span>
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
