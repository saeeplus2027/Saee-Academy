import { ArrowRight, BookOpen, Download, FileText, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Course, QuestionFile } from '../types/academy';
import { getDegreeLabel, isSafeHttpUrl } from '../utils/academyLogic';

interface QuestionBankViewProps {
  courses: Course[];
  questionFiles: QuestionFile[];
  onBack: () => void;
}

export function QuestionBankView({ courses, questionFiles, onBack }: QuestionBankViewProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(
    courses[0]?.id ?? null,
  );
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.majorName.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q),
    );
  }, [courses, searchQuery]);

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) || filteredCourses[0] || null;

  const filesForActiveCourse = useMemo(() => {
    if (!activeCourse) return [];
    return questionFiles.filter((f) => f.courseId === activeCourse.id);
  }, [activeCourse, questionFiles]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للرئيسية</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            مكتبة الأسئلة والملخصات
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            اختر المادة من القائمة لعرض الملفات وأسئلة السنوات السابقة المتاحة مع العنوان واسم الملف.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن مادة..."
            aria-label="ابحث في مكتبة الأسئلة"
            className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-2 focus:outline-blue-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Course Names List */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 max-h-[540px] overflow-y-auto">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white px-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            المواد المتاحة ({filteredCourses.length})
          </h2>
          {filteredCourses.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              لا توجد مواد مطابقة لبحثك.
            </p>
          ) : (
            filteredCourses.map((course) => {
              const count = questionFiles.filter((f) => f.courseId === course.id).length;
              const isSelected = activeCourse?.id === course.id;
              return (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => setSelectedCourseId(course.id)}
                  className={`w-full text-right p-3.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-sky-950/60 border-blue-300 dark:border-sky-700 text-blue-900 dark:text-sky-100'
                      : 'bg-slate-50/50 dark:bg-slate-950/40 border-transparent hover:border-slate-200 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-semibold text-sm truncate">{course.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <span>{course.majorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{getDegreeLabel(course.degreeLevel)}</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                    {count} ملف
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Course Question Files */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          {activeCourse ? (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {activeCourse.majorName} · {getDegreeLabel(activeCourse.degreeLevel)}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                    {activeCourse.title}
                  </h2>
                </div>
                <BookOpen className="w-5 h-5 text-blue-700 dark:text-sky-400 shrink-0" />
              </div>

              {filesForActiveCourse.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    لم يتم إضافة ملفات أسئلة لهذه المادة بعد.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filesForActiveCourse.map((file) => (
                    <div
                      key={file.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {file.title}
                        </h3>
                        <p
                          dir="ltr"
                          className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 truncate text-right"
                        >
                          {file.fileName}
                        </p>
                      </div>
                      {isSafeHttpUrl(file.fileUrl) && (
                        <a
                          href={file.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                        >
                          <Download className="w-4 h-4" />
                          <span>فتح / تحميل الملف</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500 text-center py-12">
              اختر مادة من القائمة لعرض ملفات الأسئلة الخاصة بها.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
