'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import GlobalLoader from '@/components/GlobalLoader';
import StateMobileViewToggle from '@/components/state/StateMobileViewToggle';
import StateMobileListingCard from '@/components/state/StateMobileListingCard';
import CoursePortalShell from './CoursePortalShell';
import CourseLiveUpdatesPanel from './CourseLiveUpdatesPanel';
import CourseAuthorCard from './CourseAuthorCard';
import CourseAgeCalculator from './CourseAgeCalculator';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import {
  DEFAULT_COURSE_YEAR,
  formatCourseDate,
  prepareCourseHtmlAndToc,
  resolveCourseYearTokens,
} from '@/utils/courseGuideConfig';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  ExternalLink,
  ListOrdered,
  Loader2,
  MapPin,
  Megaphone,
  Search,
  Star,
  Ticket,
  X,
} from 'lucide-react';

const TABLE_PAGE_SIZE = 10;

export default function CourseSectionClient({
  courseSlug,
  sectionSlug = 'overview',
  initialBundle = null,
}) {
  const router = useRouter();
  const [bundle, setBundle] = useState(initialBundle?.data || null);
  const [globalYear, setGlobalYear] = useState(
    initialBundle?.globalYear || DEFAULT_COURSE_YEAR
  );
  const [loading, setLoading] = useState(!initialBundle?.data);
  const [error, setError] = useState('');

  // Interactive UI States
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [openFaqMap, setOpenFaqMap] = useState({});
  const [tablePage, setTablePage] = useState(1);

  // Linked DB Listings (admit-cards, results, mock-tests, institutes)
  const [linkedItems, setLinkedItems] = useState(
    initialBundle?.data?.linkedResources?.items || []
  );
  const [linkedTotal, setLinkedTotal] = useState(
    Number(initialBundle?.data?.linkedResources?.total || 0)
  );
  const [linkedPage, setLinkedPage] = useState(
    Number(initialBundle?.data?.linkedResources?.page || 1)
  );
  const [linkedTotalPages, setLinkedTotalPages] = useState(
    Number(initialBundle?.data?.linkedResources?.totalPages || 1)
  );
  const [linkedSearchInput, setLinkedSearchInput] = useState('');
  const [linkedActiveSearch, setLinkedActiveSearch] = useState('');
  const [loadingMoreLinked, setLoadingMoreLinked] = useState(false);
  const [searchingLinked, setSearchingLinked] = useState(false);
  const [mobileView, setMobileView] = useState('list');

  const fetchBundle = useCallback(
    async ({ pageNum = 1, searchStr = '', append = false, background = false } = {}) => {
      if (!courseSlug) return;
      try {
        if (!append && !background) setLoading(true);
        if (append) setLoadingMoreLinked(true);
        if (background && !append) setSearchingLinked(true);

        const params = new URLSearchParams({
          itemsPage: String(pageNum),
          itemsLimit: '12',
        });
        if (searchStr) params.set('itemsSearch', searchStr);

        const res = await fetch(
          `${API_BASE}/course-pages/public/${encodeURIComponent(
            courseSlug
          )}/${encodeURIComponent(sectionSlug)}?${params.toString()}`,
          { cache: 'no-store' }
        );
        const json = await res.json();

        if (!res.ok || !json?.success || !json?.data) {
          throw new Error(json?.message || 'Course page not found');
        }

        const redirectTarget = json.data.redirectSectionSlug;
        if (redirectTarget && redirectTarget !== sectionSlug) {
          router.replace(`/exam/${encodeURIComponent(courseSlug)}/${encodeURIComponent(redirectTarget)}`);
          return;
        }

        setBundle(json.data);
        if (json.globalYear) setGlobalYear(json.globalYear);

        const lr = json.data.linkedResources || {};
        const incoming = Array.isArray(lr.items) ? lr.items : [];
        if (append) {
          setLinkedItems((prev) => {
            const seen = new Set(prev.map((x) => String(x._id)));
            return [...prev, ...incoming.filter((x) => !seen.has(String(x._id)))];
          });
        } else {
          setLinkedItems(incoming);
        }
        setLinkedTotal(Number(lr.total || incoming.length));
        setLinkedPage(Number(lr.page || pageNum));
        setLinkedTotalPages(Number(lr.totalPages || 1));
        setError('');
      } catch (err) {
        if (!append && !initialBundle?.data) {
          setError(err?.message || 'Failed to load course section');
        }
      } finally {
        setLoading(false);
        setLoadingMoreLinked(false);
        setSearchingLinked(false);
      }
    },
    [courseSlug, sectionSlug, initialBundle, router]
  );

  // If SSR had no bundle, fetch on client cleanly
  useEffect(() => {
    if (initialBundle?.data) return undefined;
    const timer = window.setTimeout(() => {
      fetchBundle({ pageNum: 1, searchStr: '', append: false, background: false });
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseSlug, sectionSlug]);

  // Trigger linked resource search cleanly
  useEffect(() => {
    const t = setTimeout(() => {
      if (linkedActiveSearch !== '') {
        fetchBundle({ pageNum: 1, searchStr: linkedActiveSearch, append: false, background: true });
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedActiveSearch]);

  const page = bundle?.page || null;
  const tabs = bundle?.tabs || [];
  const latestLiveUpdates = bundle?.latestLiveUpdates || [];

  const isLiveUpdatesTab =
    page?.sectionSlug === 'live-updates' ||
    page?.sectionSlug === 'live-news' ||
    page?.sectionType === 'live-updates' ||
    sectionSlug === 'live-updates' ||
    sectionSlug === 'live-news';

  const isOverviewSection =
    page?.sectionSlug === 'overview' ||
    page?.sectionType === 'overview' ||
    sectionSlug === 'overview';

  const { html: contentHtml, toc } = useMemo(() => {
    if (!page?.content) return { html: '', toc: [] };
    const resolved = resolveCourseYearTokens(page.content, globalYear);
    const cleaned = cleanHtmlContent(resolved);
    return prepareCourseHtmlAndToc(cleaned);
  }, [page, globalYear]);

  const hasContentBody = useMemo(() => {
    if (!contentHtml) return false;
    return stripHtmlToPlainText(contentHtml).length > 0 || /<(img|table|iframe)\b/i.test(contentHtml);
  }, [contentHtml]);

  const tableRows = useMemo(
    () => (Array.isArray(page?.tableData) ? page.tableData : []),
    [page]
  );
  const tableTotalPages = Math.max(1, Math.ceil(tableRows.length / TABLE_PAGE_SIZE));
  const safeTablePage = Math.min(tablePage, tableTotalPages);
  const paginatedTableRows = tableRows.slice(
    (safeTablePage - 1) * TABLE_PAGE_SIZE,
    safeTablePage * TABLE_PAGE_SIZE
  );

  const faqsList = useMemo(() => (Array.isArray(page?.faqs) ? page.faqs : []), [page]);

  if (loading) {
    return (
      <CoursePortalShell
        courseSlug={courseSlug}
        activeSectionSlug={sectionSlug}
        tabs={tabs}
        globalYear={globalYear}
      >
        <GlobalLoader
          text="Loading Course Guide..."
          subtext="Fetching syllabus, highlights, updates & preparation links"
          minHeight="min-h-[380px]"
        />
      </CoursePortalShell>
    );
  }

  if (error || !page) {
    return (
      <CoursePortalShell
        courseSlug={courseSlug}
        activeSectionSlug={sectionSlug}
        tabs={tabs}
        globalYear={globalYear}
      >
        <div className="py-12 px-4 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
            ✕
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {error || 'Exam page section not found'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            This exam page is unavailable or pending publication. Browse all exam hubs or return home.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/exam"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition"
            >
              <span>Browse All Exams</span>
              <ArrowRight size={13} />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </CoursePortalShell>
    );
  }

  const courseName = resolveCourseYearTokens(page.courseName, globalYear);
  const summaryHtml = cleanHtmlContent(resolveCourseYearTokens(page.summary || '', globalYear));
  const summaryPlain = stripHtmlToPlainText(summaryHtml);
  const hasLongSummary = summaryPlain.length > 360;

  const updatedLabel = formatCourseDate(page.updatedAt || page.createdAt, `${globalYear} Edition`);
  const announcementText = resolveCourseYearTokens(page.announcementText || '', globalYear);
  const dateRangeText = resolveCourseYearTokens(page.dateRangeText || '', globalYear);
  const ctaLabel = resolveCourseYearTokens(page.ctaLabel || '', globalYear) || 'View Notification';
  const ctaUrl = resolveCourseYearTokens(page.ctaUrl || '', globalYear);
  const featuredImgUrl = page.featuredImage ? getImageUrl(page.featuredImage, '') : '';

  const isInstitutesSection =
    page.sectionSlug === 'institutes' ||
    page.sectionSlug === 'institute' ||
    page.sectionType === 'institutes' ||
    /institutes?/i.test(String(page.sectionSlug || '')) ||
    (Array.isArray(page.selectedInstitutes) && page.selectedInstitutes.length > 0);
  const isLinkedResourceTab =
    ['admit-cards', 'results', 'mock-tests', 'institutes', 'institute'].includes(
      page.sectionSlug
    ) || isInstitutesSection;
  const showLinkedSection =
    isLinkedResourceTab && (linkedItems.length > 0 || linkedActiveSearch.length > 0);

  return (
    <CoursePortalShell
      courseSlug={courseSlug}
      activeSectionSlug={page.sectionSlug || sectionSlug}
      page={page}
      tabs={tabs}
      latestLiveUpdates={latestLiveUpdates}
      globalYear={globalYear}
    >
      {/* Optional Course Banner Image */}
      {featuredImgUrl && (
        <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 shadow-2xs">
          <img
            src={featuredImgUrl}
            alt={resolveCourseYearTokens(page.title || courseName, globalYear)}
            className="w-full max-h-[260px] object-cover"
          />
        </div>
      )}

      {/* Executive Intro Summary Card */}
      {summaryPlain && (
        <div className="rounded-xl border border-slate-200/90 border-l-4 border-l-[#0b63b6] bg-gradient-to-br from-blue-50/40 via-white to-slate-50/50 p-3.5 sm:p-5 shadow-2xs space-y-2">
          <div className="text-xs sm:text-[13px] font-extrabold uppercase tracking-wide text-[#0b63b6]">
            {courseName} {resolveCourseYearTokens(page.sectionName, globalYear)} Highlights
          </div>
          <div className="relative">
            <div
              className={`text-[13.5px] sm:text-[15px] font-semibold text-slate-800 leading-relaxed [&_strong]:font-black [&_strong]:text-slate-950 [&_b]:font-black [&_b]:text-slate-950 [&_p]:mb-2 [&_p:last-child]:mb-0 [&_a]:text-[#0b63b6] [&_a]:font-bold [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 ${
                !summaryExpanded && hasLongSummary ? 'max-h-[112px] overflow-hidden' : ''
              }`}
              dangerouslySetInnerHTML={{ __html: summaryHtml }}
            />
            {!summaryExpanded && hasLongSummary && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white/95 via-white/70 to-transparent" />
            )}
          </div>
          {hasLongSummary && (
            <button
              type="button"
              onClick={() => setSummaryExpanded((p) => !p)}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0b63b6] hover:text-[#095195] hover:underline cursor-pointer pt-0.5"
            >
              <span>{summaryExpanded ? 'Read Less' : 'Read More'}</span>
              {summaryExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>
      )}

      {/* Optional Highlighted Announcement & CTA Box */}
      {(announcementText || (ctaUrl && ctaLabel)) && (
        <div className="rounded-xl border border-blue-200/80 bg-gradient-to-r from-blue-50/70 via-white to-blue-50/40 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-[#0b63b6]/10 text-[#0b63b6] flex items-center justify-center shrink-0">
              <Megaphone size={17} />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                {announcementText || `${courseName} Latest Notification & Dates`}
              </div>
              {dateRangeText && (
                <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                  <Calendar size={11} className="text-[#0b63b6]" />
                  <span>{dateRangeText}</span>
                </div>
              )}
            </div>
          </div>

          {ctaUrl && (
            <a
              href={ctaUrl}
              target={/^https?:\/\//i.test(ctaUrl) ? '_blank' : '_self'}
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white shadow-2xs transition shrink-0"
            >
              <span>{ctaLabel}</span>
              <ExternalLink size={12} />
            </a>
          )}
        </div>
      )}

      {/* Live Updates View OR Standard Section Content */}
      {isLiveUpdatesTab ? (
        <CourseLiveUpdatesPanel
          liveNews={page.liveNews}
          courseName={courseName}
          globalYear={globalYear}
        />
      ) : (
        <>
          {/* Interactive Table of Contents (H2 headings only, one per row, compact row spacing) */}
          {toc.length >= 2 && (
            <nav
              aria-label="Table of Contents"
              className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs"
            >
              <button
                type="button"
                aria-expanded={tocOpen}
                onClick={() => setTocOpen((o) => !o)}
                className={`w-full px-3.5 sm:px-4 py-2.5 flex items-center justify-between text-sm sm:text-[15px] font-extrabold tracking-wide text-slate-900 bg-slate-50/90 hover:bg-slate-100/80 cursor-pointer transition ${
                  tocOpen ? 'border-b border-slate-200/70' : ''
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <ListOrdered size={17} className="text-[#0b63b6] shrink-0" />
                  <span>Table of Contents</span>
                  <span className="text-xs font-bold text-[#0b63b6] bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-full tabular-nums">
                    {toc.length}
                  </span>
                </span>
                {tocOpen ? <ChevronUp size={17} className="text-slate-500" /> : <ChevronDown size={17} className="text-slate-500" />}
              </button>
              {tocOpen && (
                <div className="divide-y divide-slate-100">
                  {toc.map((heading, idx) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      onClick={(e) => {
                        const targetEl = document.getElementById(heading.id);
                        if (targetEl) {
                          e.preventDefault();
                          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          if (typeof window !== 'undefined' && window.history?.replaceState) {
                            window.history.replaceState(null, '', `#${heading.id}`);
                          }
                        }
                      }}
                      className="group flex items-center justify-between gap-3 px-3.5 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-[15px] font-semibold text-slate-800 hover:bg-blue-50/60 hover:text-[#0b63b6] transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-blue-50 text-[#0b63b6] group-hover:bg-[#0b63b6] group-hover:text-white text-[11px] sm:text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="leading-snug">{heading.text}</span>
                      </span>
                      <ChevronRight
                        size={15}
                        className="text-slate-300 group-hover:text-[#0b63b6] group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </a>
                  ))}
                </div>
              )}
            </nav>
          )}

          {/* Compact Course Age Eligibility Calculator (Overview Section Only) */}
          {isOverviewSection && (
            <CourseAgeCalculator
              courseName={courseName}
              ageEligibility={page.ageEligibility}
              details={page.details}
            />
          )}

          {/* Year-wise / Key Highlights Data Table matching State Highlights */}
          {tableRows.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <BookOpen size={18} className="text-[#0b63b6] shrink-0" />
                <span>
                  {courseName} {resolveCourseYearTokens(page.sectionName, globalYear)} Highlights &amp; Links
                </span>
              </h2>
              <div className="rounded-xl border border-slate-300/90 bg-white overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#0b63b6] text-white border-b border-slate-300/90">
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-bold uppercase tracking-wider text-[11px] sm:text-xs w-1/3 border-r border-white/20">
                          Particulars / Year
                        </th>
                        <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-bold uppercase tracking-wider text-[11px] sm:text-xs border-r border-white/20">
                          Details
                        </th>
                        {tableRows.some((r) => Boolean(r.file)) && (
                          <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-right font-bold uppercase tracking-wider text-[11px] sm:text-xs w-28">
                            Action
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {paginatedTableRows.map((row, idx) => (
                        <tr
                          key={row.clientId || idx}
                          className="odd:bg-white even:bg-slate-50/65 hover:bg-blue-50/40 transition-colors"
                        >
                          <td className="py-1.5 sm:py-2 px-3 sm:px-4 font-semibold text-slate-700 border-r border-slate-200">
                            {resolveCourseYearTokens(row.year, globalYear)}
                          </td>
                          <td className="py-1.5 sm:py-2 px-3 sm:px-4 text-slate-900 font-medium border-r border-slate-200">
                            {resolveCourseYearTokens(row.description, globalYear)}
                          </td>
                          {tableRows.some((r) => Boolean(r.file)) && (
                            <td className="py-1.5 sm:py-2 px-3 sm:px-4 text-right whitespace-nowrap">
                              {row.file ? (
                                <a
                                  href={row.file}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 hover:bg-[#0b63b6] px-2.5 py-1 text-xs font-bold text-[#0b63b6] hover:text-white transition"
                                >
                                  <span>Open</span>
                                  <ExternalLink size={11} />
                                </a>
                              ) : (
                                <span className="text-slate-400 text-xs">&mdash;</span>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {tableTotalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-500 font-medium">
                      Page {safeTablePage} of {tableTotalPages} ({tableRows.length} entries)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeTablePage <= 1}
                        onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={safeTablePage >= tableTotalPages}
                        onClick={() => setTablePage((p) => Math.min(tableTotalPages, p + 1))}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <p className="text-[11.5px] sm:text-xs text-slate-500 flex items-center gap-1.5">
                <Clock size={12} className="text-slate-400 shrink-0" />
                <span>
                  Last updated on <strong className="font-semibold text-slate-700">{updatedLabel}</strong>
                </span>
              </p>
            </section>
          )}

          {/* Rich Editor Body Content styled cleanly with State Portal CSS */}
          {hasContentBody && (
            <section className="space-y-3 pt-2 border-t border-slate-100">
              <div
                className="state-about-editor-content course-guide-content"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />
            </section>
          )}

          {/* Dynamic Matched Database Resources (Admit Cards / Results / Mock Tests / Institutes) */}
          {showLinkedSection && (
            <section className="space-y-3 pt-4 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {courseName} {resolveCourseYearTokens(page.sectionName, globalYear)} ({linkedTotal})
                </h2>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-64">
                    {searchingLinked ? (
                      <Loader2
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0b63b6] animate-spin"
                      />
                    ) : (
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                    )}
                    <input
                      value={linkedSearchInput}
                      onChange={(e) => {
                        setLinkedSearchInput(e.target.value);
                        setLinkedActiveSearch(e.target.value.trim());
                        if (!e.target.value.trim()) {
                          fetchBundle({ pageNum: 1, searchStr: '', append: false, background: true });
                        }
                      }}
                      placeholder={`Filter ${courseName} ${page.sectionName.toLowerCase()}...`}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white py-1.5 pl-8 pr-8 text-xs outline-none focus:border-[#0b63b6]"
                    />
                    {linkedSearchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setLinkedSearchInput('');
                          setLinkedActiveSearch('');
                          fetchBundle({ pageNum: 1, searchStr: '', append: false, background: true });
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  <StateMobileViewToggle view={mobileView} onChange={setMobileView} />
                </div>
              </div>

              {linkedItems.length > 0 ? (
                <div
                  className={
                    isInstitutesSection
                      ? mobileView === 'list'
                        ? 'space-y-3 sm:space-y-4'
                        : 'space-y-4'
                      : mobileView === 'list'
                        ? 'space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-slate-200/80'
                        : 'divide-y divide-slate-200/80'
                  }
                >
                  {linkedItems.map((item) => {
                    const href =
                      page.sectionSlug === 'admit-cards'
                        ? `/admit-card/${item.slug || item._id}`
                        : page.sectionSlug === 'results'
                          ? `/result/${item.slug || item._id}`
                          : page.sectionSlug === 'mock-tests'
                            ? `/mock-test/${item.slug || item._id}`
                            : `/institute/${item.slug || item._id}`;

                    const itemTitle = item.title || item.name || '';
                    const itemMedia = item.featured_media || item.image || item.cover || item.logo;
                    const fallbackImg =
                      page.sectionSlug === 'admit-cards'
                        ? '/id-card.png'
                        : page.sectionSlug === 'results'
                          ? '/exam-results.png'
                          : page.sectionSlug === 'mock-tests'
                            ? '/mcq-practice.png'
                            : '/university-building.png';

                    const metaPrimary = isInstitutesSection
                      ? [item.locality, item.city, item.state?.name].filter(Boolean).join(', ') ||
                        'Verified Coaching Institute'
                      : item.dept || item.post || item.examination_name || courseName;

                    const scheduleVal = formatCourseDate(
                      item.exam_date ||
                        item.result_date ||
                        item.exam_rdate ||
                        item.updatedAt ||
                        item.createdAt,
                      globalYear
                    );

                    const ctaText =
                      page.sectionSlug === 'admit-cards'
                        ? 'Download'
                        : page.sectionSlug === 'results'
                          ? 'Check Result'
                          : page.sectionSlug === 'mock-tests'
                            ? 'Attempt Tests'
                            : 'View Institute Profile';

                    const instituteExcerpt = isInstitutesSection
                      ? stripHtmlToPlainText(item.about || '').slice(0, 180) ||
                        `${itemTitle} offers structured ${courseName} coaching, mock practice, and expert faculty guidance.`
                      : '';

                    return (
                      <React.Fragment key={item._id}>
                        {mobileView === 'list' && (
                          <div className="sm:hidden">
                            <StateMobileListingCard
                              href={href}
                              media={itemMedia}
                              fallbackImg={fallbackImg}
                              badgeLabel={page.sectionName}
                              title={itemTitle}
                              metaPrimary={metaPrimary}
                              stateName={courseName}
                              datePrefix="Updated:"
                              scheduleDate={scheduleVal}
                              ctaLabel={isInstitutesSection ? 'View Institute' : ctaText}
                            />
                          </div>
                        )}

                        {isInstitutesSection ? (
                          <article
                            className={`rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs hover:border-blue-300 hover:shadow-md transition-all ${
                              mobileView === 'list' ? 'hidden sm:flex' : 'flex'
                            } flex-col sm:flex-row gap-4 sm:gap-5 group`}
                          >
                            <Link
                              href={href}
                              className="w-full sm:w-48 h-40 sm:h-32 rounded-xl border border-slate-200/90 overflow-hidden bg-slate-50 shrink-0 block relative"
                            >
                              <img
                                src={getImageUrl(itemMedia, fallbackImg)}
                                alt={itemTitle}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                onError={(e) => {
                                  if (!e.currentTarget.dataset.fb) {
                                    e.currentTarget.dataset.fb = '1';
                                    e.currentTarget.src = fallbackImg;
                                  }
                                }}
                              />
                              {item.verified !== false && (
                                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow-xs">
                                  <CheckCircle2 size={10} className="text-emerald-600" />
                                  <span>Verified</span>
                                </span>
                              )}
                            </Link>

                            <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <Link href={href} className="block min-w-0 flex-1">
                                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-[#0b63b6] transition-colors leading-snug">
                                      {itemTitle}
                                    </h3>
                                  </Link>

                                  {Number(item.rating) > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-extrabold text-amber-800 shrink-0">
                                      <Star size={11} className="fill-amber-500 text-amber-500" />
                                      <span>{Number(item.rating).toFixed(1)}</span>
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 font-semibold">
                                  <span className="inline-flex items-center gap-1 text-slate-700">
                                    <MapPin size={13} className="text-[#0b63b6] shrink-0" />
                                    <span>{metaPrimary}</span>
                                  </span>
                                </div>

                                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed line-clamp-2">
                                  {instituteExcerpt}
                                </p>

                                {Array.isArray(item.courses) && item.courses.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                    {item.courses.slice(0, 3).map((c) => (
                                      <span
                                        key={c._id || c.name}
                                        className="rounded-md bg-blue-50/80 border border-blue-100 px-2 py-0.5 text-[10.5px] font-bold text-[#0b63b6]"
                                      >
                                        {c.name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                                <span className="text-slate-500 font-medium inline-flex items-center gap-1.5">
                                  <Building2 size={13} className="text-slate-400" />
                                  <span>{courseName} Coaching</span>
                                </span>
                                <Link
                                  href={href}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white shadow-2xs transition"
                                >
                                  <span>{ctaText}</span>
                                  <ArrowRight size={13} />
                                </Link>
                              </div>
                            </div>
                          </article>
                        ) : (
                          <article
                            className={`py-4 first:pt-1 last:pb-1 ${
                              mobileView === 'list' ? 'hidden sm:flex' : 'flex'
                            } flex-col sm:flex-row gap-4 group`}
                          >
                            <Link
                              href={href}
                              className="w-full sm:w-44 h-28 rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shrink-0 block"
                            >
                              <img
                                src={getImageUrl(itemMedia, fallbackImg)}
                                alt={itemTitle}
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                onError={(e) => {
                                  if (!e.currentTarget.dataset.fb) {
                                    e.currentTarget.dataset.fb = '1';
                                    e.currentTarget.src = fallbackImg;
                                  }
                                }}
                              />
                            </Link>

                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <Link href={href} className="block">
                                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#0b63b6] transition-colors leading-snug">
                                    {itemTitle}
                                  </h3>
                                </Link>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 font-semibold">
                                  <span>{metaPrimary}</span>
                                  {page.sectionSlug === 'mock-tests' && item.total_tests > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-orange-700">
                                      <ClipboardList size={11} />
                                      {item.total_tests} Tests
                                    </span>
                                  )}
                                  {page.sectionSlug === 'results' && item.result_status && (
                                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                      <Award size={11} />
                                      {item.result_status}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="mt-2.5 flex items-center justify-between text-xs">
                                <span className="text-slate-500 font-medium">
                                  Updated: <strong className="text-slate-800">{scheduleVal}</strong>
                                </span>
                                <Link
                                  href={href}
                                  className="inline-flex items-center gap-1 font-bold text-[#0b63b6] hover:underline"
                                >
                                  <span>{ctaText}</span>
                                  <ArrowRight size={12} />
                                </Link>
                              </div>
                            </div>
                          </article>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  No records matched &ldquo;{linkedSearchInput}&rdquo;.
                </div>
              )}

              {linkedPage < linkedTotalPages && (
                <div className="pt-3 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    disabled={loadingMoreLinked}
                    onClick={() =>
                      fetchBundle({
                        pageNum: linkedPage + 1,
                        searchStr: linkedActiveSearch,
                        append: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 px-5 py-2.5 text-xs font-bold text-[#0b63b6] cursor-pointer disabled:opacity-50 transition"
                  >
                    <span>
                      {loadingMoreLinked
                        ? 'Loading...'
                        : `Load More (${Math.max(0, linkedTotal - linkedItems.length)} Remaining)`}
                    </span>
                    <ChevronDown size={14} />
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* FAQs Accordion Section (Single unified card matching SingleArticlePage) */}
      {faqsList.length > 0 && (
        <section className="pt-3 border-t border-slate-200">
          <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-2xs">
            <div className="flex items-center gap-2 pb-2 mb-0.5 border-b border-slate-100">
              <div className="inline-flex items-center justify-center w-5 h-5 rounded bg-gradient-to-br from-amber-400 to-orange-500 text-white font-black text-[9px] shadow-2xs shrink-0 select-none">
                QA
              </div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="divide-y divide-slate-100">
              {faqsList.map((faq, idx) => {
                const isOpen = Boolean(openFaqMap[idx]);
                const rawQ = resolveCourseYearTokens(faq.question, globalYear);
                const questionText =
                  String(rawQ || '').replace(/^(?:Q\d*|Question)\s*[:.\-]\s*/i, '').trim() || rawQ;
                const rawA = cleanHtmlContent(resolveCourseYearTokens(faq.answer, globalYear));
                const answerText =
                  String(rawA || '').replace(/^(?:A|Ans|Answer)\s*[:.\-]\s*/i, '').trim() || rawA;

                return (
                  <div key={faq.clientId || idx} className="transition-colors">
                    <button
                      type="button"
                      onClick={() => setOpenFaqMap((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                      aria-expanded={isOpen}
                      className="w-full py-2 sm:py-2.5 flex items-center justify-between text-left group cursor-pointer gap-2.5 transition-colors"
                    >
                      <span
                        className={`text-sm sm:text-base font-bold transition-colors leading-snug ${
                          isOpen ? 'text-blue-600' : 'text-slate-900 group-hover:text-blue-600'
                        }`}
                      >
                        <span className="font-bold mr-1.5">Q:</span>
                        {questionText}
                      </span>
                      <span className="shrink-0 p-0.5 text-slate-400 group-hover:text-slate-700 transition-colors">
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-blue-600' : ''
                          }`}
                        />
                      </span>
                    </button>

                    {isOpen && (
                      <div className="pb-2.5 sm:pb-3 pt-0 text-slate-700 text-sm sm:text-base leading-relaxed font-normal animate-in fade-in duration-150">
                        {/<[a-z][\s\S]*>/i.test(answerText) ? (
                          <div className="flex items-start gap-1.5">
                            <span className="font-bold text-slate-900 shrink-0 select-none">Ans:</span>
                            <div
                              className="article-raw-html state-about-editor-content flex-1 min-w-0 text-slate-700 text-sm sm:text-base leading-relaxed"
                              dangerouslySetInnerHTML={{ __html: answerText }}
                            />
                          </div>
                        ) : (
                          <p className="whitespace-pre-line text-slate-700 text-sm sm:text-base leading-relaxed font-normal">
                            <span className="font-bold text-slate-900 mr-1.5 select-none">Ans:</span>
                            {answerText}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Editorial Author Card */}
      <CourseAuthorCard page={page} courseName={courseName} updatedLabel={updatedLabel} />
    </CoursePortalShell>
  );
}
