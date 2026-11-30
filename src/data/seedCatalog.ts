import type { Course, CourseLesson, InquirySettings, LessonSummary, Major, QuestionFile } from '../types/academy';

export function buildThirtyLessonSummaries(coursePrefix: string, lessonTitles?: string[]): LessonSummary[] {
  const summaries: LessonSummary[] = [];
  for (let i = 1; i <= 30; i += 1) {
    const customTitle = lessonTitles && lessonTitles[i - 1];
    summaries.push({
      lessonNumber: i,
      title: customTitle || `الدرس ${i}: ${coursePrefix} - المحاضرة رقم ${i}`,
      duration: `${18 + (i % 15)}:00`,
      isFreePreview: i === 1,
    });
  }
  return summaries;
}

export const SEED_MAJORS: Major[] = [
  {
    id: 'major_cs_bachelor',
    name: 'علم الحاسوب',
    degreeLevel: 'bachelor',
    description: 'مساقات البرمجة وهياكل البيانات والخوارزميات وهندسة البرمجيات لتخصص البكالوريوس.',
    isPublished: true,
  },
  {
    id: 'major_eng_bachelor',
    name: 'الهندسة والرياضيات التطبيقية',
    degreeLevel: 'bachelor',
    description: 'شروحات التفاضل والتكامل، الجبر الخطي، والفيزياء الهندسية لطلبة كليات الهندسة.',
    isPublished: true,
  },
  {
    id: 'major_networks_diploma',
    name: 'الشبكات وأمن المعلومات',
    degreeLevel: 'diploma',
    description: 'مواد الدبلوم التقني في إدارة الشبكات، أنظمة التشغيل، وأمن الشبكات.',
    isPublished: true,
  },
  {
    id: 'major_accounting_diploma',
    name: 'المحاسبة والإدارة المالية',
    degreeLevel: 'diploma',
    description: 'مبادئ المحاسبة المالية والمحاسبة الإدارية لتخصصات الدبلوم التطبيقي.',
    isPublished: true,
  },
];

const CPP_TITLES = [
  'مدخل إلى لغة C++ وبنية البرنامج الأول (معاينة مجانية)',
  'المتغيرات وأنواع البيانات والثوابت',
  'جمل الإدخال والإخراج والعمليات الحسابية',
  'الجمل الشرطية if / else و switch',
  'حلقات التكرار for و while و do-while',
  'الدوال Functions وتمرير المعاملات',
  'نطاق المتغيرات والاستدعاء الذاتي Recursion',
  'المصفوفات أحادية البعد Arrays',
  'المصفوفات ثنائية البعد وتطبيقاتها',
  'السلاسل النصية Strings ومعالجة النصوص',
  'المؤشرات Pointers وإدارة الذاكرة',
  'العلاقة بين المؤشرات والمصفوفات',
  'تخصيص الذاكرة الديناميكي new و delete',
  'التراكيب Structures والبيانات المركبة',
  'مقدمة في البرمجة الكائنية OOP',
  'الفئات Classes والكائنات Objects',
  'البناءات Constructors والهدم Destructors',
  'مفهوم التغليف Encapsulation ومحددات الوصول',
  'تحمّل الدوال Overloading والمعاملات الافتراضية',
  'الوراثة Inheritance وأنواعها في C++',
  'تعدد الأشكال Polymorphism والدوال الافتراضية',
  'الفئات المجردة Abstract Classes',
  'التعامل مع الملفات File Handling',
  'القوالب Templates والبرمجة العامة',
  'مقدمة في مكتبة القوالب القياسية STL',
  'المتجهات Vectors والقوائم Lists',
  'معالجة الاستثناءات Exception Handling',
  'تطبيق عملي متكامل: نظام إدارة طلبة',
  'حل أسئلة سنوات سابقة — الجزء الأول',
  'مراجعة شاملة وحل نموذج الامتحان النهائي',
];

export const SEED_COURSES: Course[] = [
  {
    id: 'course_cpp_101',
    title: 'برمجة C++ والبرمجة الكائنية',
    instructorName: 'د. طارق العلي',
    majorId: 'major_cs_bachelor',
    majorName: 'علم الحاسوب',
    degreeLevel: 'bachelor',
    price: 25,
    currency: 'د.أ',
    videoCount: 30,
    description: 'شرح تأسيسي ومتقدم للغة C++ بدءاً من المتغيرات والمؤشرات وصولاً إلى البرمجة الكائنية وحل أسئلة الامتحانات.',
    thumbnailUrl: `${import.meta.env.BASE_URL}src/assets/images/course_cs_programming_1796041918907.jpg`,
    lessonSummaries: buildThirtyLessonSummaries('C++', CPP_TITLES),
    isPublished: true,
  },
  {
    id: 'course_ds_201',
    title: 'تراكيب البيانات والخوارزميات',
    instructorName: 'م. عمر الشهابي',
    majorId: 'major_cs_bachelor',
    majorName: 'علم الحاسوب',
    degreeLevel: 'bachelor',
    price: 30,
    currency: 'د.أ',
    videoCount: 30,
    description: 'فهم عميق للقوائم المترابطة، المكدسات، الطوابير، الأشجار، والرسوم البيانية مع تحليل التعقيد الزمني.',
    thumbnailUrl: `${import.meta.env.BASE_URL}src/assets/images/course_cs_programming_1796041918907.jpg`,
    lessonSummaries: buildThirtyLessonSummaries('تراكيب البيانات'),
    isPublished: true,
  },
  {
    id: 'course_calc_101',
    title: 'التفاضل والتكامل 1 (Calculus I)',
    instructorName: 'أ. لينا الحسن',
    majorId: 'major_eng_bachelor',
    majorName: 'الهندسة والرياضيات التطبيقية',
    degreeLevel: 'bachelor',
    price: 22,
    currency: 'د.أ',
    videoCount: 30,
    description: 'شرح مبسط للنهايات والاتصال والمشتقات وتطبيقات التكامل مع أوراق عمل محلولة لكل فصل.',
    thumbnailUrl: `${import.meta.env.BASE_URL}src/assets/images/course_math_engineering_1796041919769.jpg`,
    lessonSummaries: buildThirtyLessonSummaries('التفاضل والتكامل'),
    isPublished: true,
  },
  {
    id: 'course_net_diploma',
    title: 'أساسيات الشبكات والتوجيه (دبلوم)',
    instructorName: 'م. يزن القضاة',
    majorId: 'major_networks_diploma',
    majorName: 'الشبكات وأمن المعلومات',
    degreeLevel: 'diploma',
    price: 20,
    currency: 'د.أ',
    videoCount: 30,
    description: 'شرح عملي لبروتوكولات الشبكات، العنونة IPv4/IPv6، وإعداد الموجهات والمبدلات لطلبة الدبلوم.',
    thumbnailUrl: `${import.meta.env.BASE_URL}src/assets/images/course_cs_programming_1796041918907.jpg`,
    lessonSummaries: buildThirtyLessonSummaries('أساسيات الشبكات'),
    isPublished: true,
  },
  {
    id: 'course_acc_diploma',
    title: 'مبادئ المحاسبة المالية (دبلوم)',
    instructorName: 'أ. ريم الكيلاني',
    majorId: 'major_accounting_diploma',
    majorName: 'المحاسبة والإدارة المالية',
    degreeLevel: 'diploma',
    price: 18,
    currency: 'د.أ',
    videoCount: 30,
    description: 'الدورة المحاسبية الكاملة، قيود اليومية، ميزان المراجعة، وإعداد القوائم المالية بأمثلة عملية.',
    thumbnailUrl: `${import.meta.env.BASE_URL}src/assets/images/course_math_engineering_1796041919769.jpg`,
    lessonSummaries: buildThirtyLessonSummaries('المحاسبة المالية'),
    isPublished: true,
  },
];

// Public educational sample MP4 videos for free preview lesson #1
export const SAMPLE_PREVIEW_VIDEO_URL = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

export function buildSeedLessonsForCourse(course: Course): CourseLesson[] {
  return course.lessonSummaries.map((summary) => ({
    id: `lesson_${summary.lessonNumber}`,
    courseId: course.id,
    lessonNumber: summary.lessonNumber,
    title: summary.title,
    videoUrl: SAMPLE_PREVIEW_VIDEO_URL,
    duration: summary.duration,
    notes: summary.lessonNumber === 1
      ? 'الدرس الأول متاح مجاناً للمعاينة لجميع الطلبة. للاشتراك وفتح باقي الـ 29 درساً اضغط على طلب اشتراك.'
      : `محتوى الدرس رقم ${summary.lessonNumber} من مادة ${course.title}.`,
  }));
}

export const SEED_QUESTION_FILES: QuestionFile[] = [
  {
    id: 'q_cpp_midterm',
    courseId: 'course_cpp_101',
    courseTitle: 'برمجة C++ والبرمجة الكائنية',
    majorName: 'علم الحاسوب',
    title: 'بنك أسئلة امتحان منتصف الفصل مع الحلول النموذجية',
    fileName: 'CPP_Midterm_Questions_2026.pdf',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    isPublished: true,
  },
  {
    id: 'q_cpp_final',
    courseId: 'course_cpp_101',
    courseTitle: 'برمجة C++ والبرمجة الكائنية',
    majorName: 'علم الحاسوب',
    title: 'تجميع أسئلة سنوات سابقة للبرمجة الكائنية OOP',
    fileName: 'CPP_OOP_PastPapers.pdf',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    isPublished: true,
  },
  {
    id: 'q_calc_sheet1',
    courseId: 'course_calc_101',
    courseTitle: 'التفاضل والتكامل 1 (Calculus I)',
    majorName: 'الهندسة والرياضيات التطبيقية',
    title: 'ورقة عمل النهايات والمشتقات — نماذج امتحانية',
    fileName: 'Calculus1_Derivatives_Bank.pdf',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    isPublished: true,
  },
  {
    id: 'q_net_ccna',
    courseId: 'course_net_diploma',
    courseTitle: 'أساسيات الشبكات والتوجيه (دبلوم)',
    majorName: 'الشبكات وأمن المعلومات',
    title: 'تمارين تقسيم الشبكات Subnetting محلولة خطوة بخطوة',
    fileName: 'Networking_Subnetting_Practice.pdf',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    isPublished: true,
  },
];

export const DEFAULT_INQUIRY_SETTINGS: InquirySettings = {
  title: 'للاستفسار والاشتراك في المواد',
  description: 'يتم تفعيل الاشتراك بعد إرسال طلب الاشتراك من داخل المادة والتواصل المباشر لإتمام الدفع، ثم يقوم المشرف بتفعيل المادة لحسابك فوراً.',
  whatsapp: '+962790000000',
  telegram: '@sai_academy_support',
  phone: '+962790000000',
  email: 'aboodfakhri2004@gmail.com',
  paymentInstructions: '1. اختر المادة واضغط على "طلب اشتراك".\n2. تواصل معنا عبر واتساب أو تيليجرام مع ذكر اسمك وبريدك الإلكتروني واسم المادة.\n3. أتمم الدفع عبر المحفظة الإلكترونية أو التحويل البنكي وأرسل إيصال الدفع.\n4. سيتم قبول الطلب وتحديد مدة الاشتراك وتفعيل جميع الفيديوهات الـ 30 فوراً.',
  workingHours: 'يومياً من الساعة 9:00 صباحاً حتى 10:00 مساءً',
  isPublished: true,
};
