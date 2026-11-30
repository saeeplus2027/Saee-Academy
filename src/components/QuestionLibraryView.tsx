import React, { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, FileText, FolderOpen, Search } from 'lucide-react';
import type { DegreeType, QuestionItem, QuestionSubject } from '../types/academy';
import libraryExamPrepImage from '../assets/images/library_exam_prep_1796038162223.jpg';
import { formatDegreeLabel, sanitizeSafeUrl } from '../utils/subscriptionSeason';

interface QuestionLibraryViewProps {
  subjects: QuestionSubject[];
  questionItems: QuestionItem[];
}

export function QuestionLibraryView({ subjects, questionItems }: QuestionLibraryViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [degreeFilter, setDegreeFilter] = useState<'all' | DegreeType>('all');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Group question files by courseId
  const courseGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        courseId: string;
        courseTitle: string;
        majorName: string;
        degreeType: DegreeType;
        files: QuestionItem[];
      }
    >();

    for (const item of questionItems) {
      const subjectId = item.subjectId || item.courseId || item.id;
      const existing = map.get(subjectId);
      if (existing) {
        existing.files.push(item);
      } else {
        map.set(subjectId, {
          courseId: subjectId,
          courseTitle: item.subjectTitle || item.courseTitle || 'مادة غير محددة',
          majorName: item.majorName,
          degreeType: item.degreeType,
          files: [item],
        });
      }
    }

    // Only subjects explicitly created in the question library appear here.
    for (const subject of subjects) {
      if (!map.has(subject.id)) map.set(subject.id, { courseId: subject.id, courseTitle: subject.title, majorName: subject.majorName, degreeType: subject.degreeType, files: [] });
    }
    return Array.from(map.values()).sort((a, b) => b.files.length - a.files.length);
  }, [subjects, questionItems]);

  const filteredGroups = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return courseGroups.filter((group) => {
      if (degreeFilter !== 'all' && group.degreeType !== degreeFilter) return false;
      if (!q) return true;
      return (
        group.courseTitle.toLowerCase().includes(q) ||
        group.majorName.toLowerCase().includes(q) ||
        group.files.some(
          (f) =>
            f.fileTitle.toLowerCase().includes(q) ||
            f.fileName.toLowerCase().includes(q),
        )
      );
    });
  }, [courseGroups, degreeFilter, searchTerm]);

  const selectedGroup = useMemo(() => {
    if (!selectedCourseId) return filteredGroups[0] || null;
    return filteredGroups.find((g) => g.courseId === selectedCourseId) || filteredGroups[0] || null;
  }, [filteredGroups, selectedCourseId]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 mb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8">
          <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 mb-2">
            بنك الاختبارات والملخصات
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 mb-3 text-balance">
            مكتبة الأسئلة الجامعية
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
            اختر اسم المادة من القائمة لعرض كافة ملفات الأسئلة والسنوات السابقة المرفقة مع اسم
            الملف وعنوانه الكامل.
          </p>
        </div>
        <div className="lg:col-span-4">
          <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
            <img
              src={libraryExamPrepImage}
              alt="مكتبة الأسئلة والامتحانات الجامعية"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث باسم المادة أو عنوان الملف..."
            className="w-full pr-10 pl-4 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-xl placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl self-start">
          {(['all', 'bachelor', 'diploma'] as const).map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => setDegreeFilter(deg)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                degreeFilter === deg
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {deg === 'all' ? 'جميع الدرجات' : deg === 'bachelor' ? 'بكالوريوس' : 'دبلوم'}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Course List + File Viewer */}
      {filteredGroups.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center">
          <FolderOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
            لا توجد مواد مطابقة للبحث
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            جرّب البحث بكلمة أخرى أو تصفح جميع الدرجات.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Course List */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                المواد المتوفرة في المكتبة
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {filteredGroups.length} مادة
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto">
              {filteredGroups.map((group) => {
                const isActive = selectedGroup?.courseId === group.courseId;
                return (
                  <button
                    key={group.courseId}
                    type="button"
                    onClick={() => setSelectedCourseId(group.courseId)}
                    className={`w-full text-right px-5 py-4 flex items-center justify-between gap-3 transition-colors ${
                      isActive
                        ? 'bg-blue-50/80 dark:bg-blue-950/50'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          isActive
                            ? 'text-blue-900 dark:text-blue-200'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {group.courseTitle}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span>{group.majorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDegreeLabel(group.degreeType)}</span>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                      {group.files.length} ملف
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Course Files */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
            {selectedGroup ? (
              <>
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span>{formatDegreeLabel(selectedGroup.degreeType)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedGroup.majorName}</span>
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span>{selectedGroup.courseTitle}</span>
                  </h2>
                </div>

                {selectedGroup.files.length === 0 ? (
                  <div className="py-12 text-center">
                    <FileText className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      لم تتم إضافة ملفات أسئلة لهذه المادة بعد.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedGroup.files.map((file) => {
                      const safeHref = sanitizeSafeUrl(file.fileUrl);
                      return (
                        <div
                          key={file.id}
                          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                                {file.fileTitle}
                              </h3>
                              <p
                                dir="ltr"
                                className="text-xs font-mono-nums text-slate-500 dark:text-slate-400 mt-1 truncate text-right"
                              >
                                {file.fileName}
                              </p>
                            </div>
                          </div>

                          {safeHref ? (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 dark:bg-blue-600 text-white text-xs font-medium hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                            >
                              <span>فتح / تحميل الملف</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <span className="text-xs text-red-600 dark:text-red-400">
                              رابط غير صالح
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
