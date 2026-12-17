'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import GlobalLoader from '@/components/GlobalLoader';
import { API_BASE } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { DEFAULT_COURSE_YEAR, resolveCourseYearTokens } from '@/utils/courseGuideConfig';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Home,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';

const EXAMS_PER_PAGE = 12;

export default function CourseDirectoryClient({ initialData = null }) {
  const [exams, setExams] = useState(initialData?.data || []);
  const [globalYear, setGlobalYear] = useState(initialData?.globalYear || DEFAULT_COURSE_YEAR);
  const [total, setTotal] = useState(Number(initialData?.total || 0));
  const [page, setPage] = useState(Number(initialData?.page || 1));
  const [totalPages, setTotalPages] = useState(Math.max(1, Number(initialData?.totalPages || 1)));
  const [loading, setLoading] = useState(!initialData);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  const hasSSRData = Boolean(initialData);

  const fetchExams = useCallback(async (pageNum = 1, searchStr = '') => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        publicOnly: 'true',
        page: String(pageNum),
        limit: String(EXAMS_PER_PAGE),
      });
      if (searchStr) params.set('search', searchStr);

      const res = await fetch(`${API_BASE}/course-pages/groups?${params.toString()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (json?.success) {
        setExams(Array.isArray(json.data) ? json.data : []);
        setTotal(Number(json.total || 0));
        setTotalPages(Math.max(1, Number(json.totalPages || 1)));
        if (json.globalYear) setGlobalYear(json.globalYear);
      }
    } catch (err) {
      console.error('Error loading exams directory:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const cleaned = searchInput.trim();
      setActiveSearch((prev) => {
        if (prev !== cleaned) setPage(1);
        return cleaned;
      });
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (hasSSRData && page === 1 && !activeSearch) return undefined;
    const timer = window.setTimeout(() => {
      fetchExams(page, activeSearch);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hasSSRData, page, activeSearch, fetchExams]);

  const handlePageChange = (nextPage) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === page) return;
    setPage(clamped);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const pageNumbers = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    const list = [];
    for (let p = start; p <= end; p += 1) list.push(p);
    return list;
  }, [page, totalPages]);

  const rangeStart = total > 0 ? (page - 1) * EXAMS_PER_PAGE + 1 : 0;
  const rangeEnd = Math.min(page * EXAMS_PER_PAGE, total);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40 text-slate-900 font-sans">
      <Header />
      <LiveTicker />

      {/* Compact Brand Hero Header Band */}
      <div className="bg-gradient-to-b from-blue-50/60 via-white to-white border-b border-slate-200/90">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-6 py-3.5 sm:py-5 space-y-2.5">
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-slate-500 flex items-center gap-1.5 font-medium"
          >
            <Link href="/" className="hover:text-[#0b63b6] inline-flex items-center gap-1 transition-colors">
              <Home size={13} className="text-slate-400" />
              <span>Home</span>
            </Link>
            <ChevronRight size={12} className="text-slate-300" />
            <span className="text-[#0b63b6] font-semibold">Exams</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">

              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
                Exam Portals &amp; Preparation Hubs
              </h1>
              <p className="text-xs sm:text-[13px] text-slate-600 max-w-2xl">
                Select any competitive exam for complete Overview, Admit Cards, Exam Pattern, Results, Mock Tests, Coaching Institutes &amp; Live Updates.
              </p>
            </div>

            <div className="relative w-full md:w-80 shrink-0">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search exam (e.g., NDA, SSC, UPSC)..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-2.5 text-xs sm:text-sm outline-none focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/15 shadow-2xs"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Directory Grid */}
      <main className="max-w-[1360px] mx-auto px-3 sm:px-6 py-4 sm:py-5 flex-1 w-full">
        {loading ? (
          <GlobalLoader
            text="Loading Exam Hubs..."
            subtext="Fetching published exam portals & preparation guides"
            minHeight="min-h-[300px]"
          />
        ) : exams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 px-4 text-center space-y-2.5">
            <BookOpen size={30} className="mx-auto text-slate-300" />
            <h2 className="text-base font-bold text-slate-800">No Exam Hubs Found</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {activeSearch
                ? `No published exams matched "${activeSearch}".`
                : 'No exam portals are currently published. Check back soon or explore our latest jobs & mock tests.'}
            </p>
            {activeSearch && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0b63b6] px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer hover:bg-[#095195] transition"
              >
                Clear Search
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Compact Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1  text-xs">
              <div className="inline-flex items-center gap-2 font-semibold text-slate-600">
                <GraduationCap size={15} className="text-[#0b63b6]" />
                <span>
                  Showing <strong className="text-slate-900">{rangeStart}&ndash;{rangeEnd}</strong> of{' '}
                  <strong className="text-slate-900">{total}</strong> exam hubs
                </span>
              </div>
              {totalPages > 1 && (
                <span className="text-[11px] font-bold text-slate-500">
                  Page {page} of {totalPages}
                </span>
              )}
            </div>

            {/* Responsive Exam Hub Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
              {exams.map((exam) => {
                const targetHref = `/exam/${encodeURIComponent(
                  exam.courseSlug
                )}/${encodeURIComponent(exam.primarySectionSlug || 'overview')}`;
                const thumb = exam.featuredImage ? getImageUrl(exam.featuredImage, '') : '';
                const visibleSections = (exam.sections || []).slice(0, 2);
                const extraCount = Math.max(0, (exam.sections || []).length - 2);

                return (
                  <article
                    key={exam.courseGroupId || exam.courseSlug}
                    className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs hover:border-[#0b63b6]/45 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      <Link href={targetHref} className="block h-32 bg-slate-100 overflow-hidden relative">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt={exam.courseName}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-[#0b63b6] via-blue-700 to-indigo-800 flex flex-col items-center justify-center gap-1 p-3 text-center">
                            <span className="text-xl font-black tracking-tight text-white line-clamp-1">
                              {resolveCourseYearTokens(exam.courseName, globalYear)}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-blue-100/90">
                              Official Exam Guide
                            </span>
                          </div>
                        )}
                        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-slate-950/75 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                          <Layers size={10} />
                          <span>{exam.sectionsCount} Guides</span>
                        </span>
                      </Link>

                      <div className="p-3.5 space-y-2.5">
                        <Link href={targetHref} className="block">
                          <h2 className="text-[15px] font-extrabold text-slate-900 group-hover:text-[#0b63b6] transition-colors line-clamp-1 leading-snug">
                            {resolveCourseYearTokens(exam.courseName, globalYear)}
                          </h2>
                        </Link>

                        <div className="flex items-center gap-1.5 flex-nowrap overflow-hidden">
                          {visibleSections.map((sec) => (
                            <Link
                              key={sec._id}
                              href={`/exam/${encodeURIComponent(
                                exam.courseSlug
                              )}/${encodeURIComponent(sec.sectionSlug)}`}
                              className="rounded-md border border-slate-200 bg-slate-50/90 hover:border-blue-300 hover:bg-blue-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:text-[#0b63b6] transition whitespace-nowrap truncate"
                            >
                              {resolveCourseYearTokens(sec.sectionName, globalYear)}
                            </Link>
                          ))}
                          {extraCount > 0 && (
                            <Link
                              href={targetHref}
                              className="rounded-md border border-dashed border-slate-300 hover:border-blue-300 hover:bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 hover:text-[#0b63b6] shrink-0 whitespace-nowrap transition"
                            >
                              +{extraCount}
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50/60 flex items-center justify-end">
                      <Link
                        href={targetHref}
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0b63b6] hover:underline shrink-0"
                      >
                        <span>Explore Exam</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Crisp Numbered Pagination Bar */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs">
                <p className="text-xs font-medium text-slate-500">
                  Showing <strong className="text-slate-800">{rangeStart}&ndash;{rangeEnd}</strong> of{' '}
                  <strong className="text-slate-800">{total}</strong> exams
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => handlePageChange(page - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition"
                  >
                    <ChevronLeft size={14} />
                    <span>Prev</span>
                  </button>

                  {pageNumbers[0] > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handlePageChange(1)}
                        className="h-8 min-w-[32px] px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition"
                      >
                        1
                      </button>
                      {pageNumbers[0] > 2 && (
                        <span className="px-1 text-xs font-bold text-slate-400">&hellip;</span>
                      )}
                    </>
                  )}

                  {pageNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handlePageChange(num)}
                      className={`h-8 min-w-[32px] px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${page === num
                        ? 'bg-[#0b63b6] text-white shadow-2xs'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                      {num}
                    </button>
                  ))}

                  {pageNumbers[pageNumbers.length - 1] < totalPages && (
                    <>
                      {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                        <span className="px-1 text-xs font-bold text-slate-400">&hellip;</span>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePageChange(totalPages)}
                        className="h-8 min-w-[32px] px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition"
                      >
                        {totalPages}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => handlePageChange(page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition"
                  >
                    <span>Next</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
