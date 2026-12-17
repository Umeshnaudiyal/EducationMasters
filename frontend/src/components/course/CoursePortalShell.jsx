'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import ExpiringJobsSidebarWidget from '@/components/common/ExpiringJobsSidebarWidget';
import { EXAMS_LIST } from '@/utils/mcqTaxonomies';
import {
  formatCourseDate,
  getCourseTabTheme,
  resolveCourseAuthorProfile,
  resolveCourseYearTokens,
} from '@/utils/courseGuideConfig';
import {
  Home,
  LayoutGrid,
  Ticket,
  BarChart3,
  BookOpen,
  FileText,
  Radio,
  ClipboardList,
  Building2,
  Award,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

const SECTION_ICON_MAP = {
  overview: LayoutGrid,
  'live-updates': Radio,
  'live-news': Radio,
  'admit-cards': Ticket,
  'admit-card': Ticket,
  'exam-pattern': BookOpen,
  pattern: BookOpen,
  results: BarChart3,
  result: BarChart3,
  'mock-tests': ClipboardList,
  'mock-test': ClipboardList,
  institutes: Building2,
  institute: Building2,
  syllabus: BookOpen,
  'cut-off': Award,
  default: FileText,
};

const getSectionIcon = (sectionSlug = '') => {
  const s = String(sectionSlug || '').toLowerCase().trim();
  return SECTION_ICON_MAP[s] || SECTION_ICON_MAP.default;
};

/**
 * Shared Course Portal Layout matching Education Masters Single State Page (/state/uttarakhand/overview):
 * - Hero band with Breadcrumbs + Desktop Quick Action
 * - Mobile 4-column colored icon card grid + Desktop horizontal underline tabs
 * - Clean white-canvas 8/4 layout with sticky right sidebar
 */
export default function CoursePortalShell({
  courseSlug,
  activeSectionSlug = 'overview',
  page = null,
  tabs = [],
  globalYear = '2026',
  customTitle = '',
  children,
}) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');

  const resolvedCourseSlug = page?.courseSlug || courseSlug || '';
  const matchingMcqExam = EXAMS_LIST.find(
    (ex) => ex.slug === String(resolvedCourseSlug || '').toLowerCase()
  );
  const mcqPracticeHref = matchingMcqExam
    ? `/${encodeURIComponent(matchingMcqExam.slug)}/mcq-questions`
    : '/mcq-questions';
  const courseName = resolveCourseYearTokens(
    page?.courseName ||
      resolvedCourseSlug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ||
      'Exam',
    globalYear
  );

  const normalizedTabs =
    tabs && tabs.length > 0
      ? tabs
      : [
          {
            sectionName: 'Overview',
            sectionSlug: 'overview',
          },
        ];

  const activeTabObj =
    normalizedTabs.find((t) => t.sectionSlug === activeSectionSlug) || normalizedTabs[0];
  const activeCrumb = resolveCourseYearTokens(
    page?.sectionName || activeTabObj?.sectionName || 'Overview',
    globalYear
  );
  const pageTitle = resolveCourseYearTokens(
    customTitle || page?.title || `${courseName} ${activeCrumb}`,
    globalYear
  );

  const authorProfile = resolveCourseAuthorProfile(page, courseName);

  const updatedDateLabel = formatCourseDate(
    page?.updatedAt || page?.createdAt,
    `${globalYear} Edition`
  );

  const liveTabObj = normalizedTabs.find(
    (t) => t.sectionSlug === 'live-updates' || t.sectionSlug === 'live-news'
  );
  const quickActionHref = page?.ctaUrl?.trim()
    ? page.ctaUrl.trim()
    : liveTabObj
      ? `/exam/${encodeURIComponent(resolvedCourseSlug)}/${liveTabObj.sectionSlug}`
      : `/exam/${encodeURIComponent(resolvedCourseSlug)}/overview`;
  const quickActionIsExternal = /^https?:\/\//i.test(quickActionHref);
  const quickActionLabel =
    resolveCourseYearTokens(page?.ctaLabel, globalYear) ||
    (liveTabObj ? 'Live Updates' : 'Explore Mock Tests');

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans selection:bg-[#0b63b6] selection:text-white">
      <Header />
      <LiveTicker />

      {/* Clean Subtle Brand Hero Band Matching State Portal Header */}
      <div className="bg-gradient-to-b from-blue-50/45 via-white to-white border-b border-slate-200/90">
        <div className="max-w-[1360px] mx-auto px-2.5 sm:px-6 pt-3.5 sm:pt-5">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 font-medium pb-2.5 sm:pb-4"
          >
            <Link
              href="/"
              className="hover:text-[#0b63b6] inline-flex items-center gap-1 transition-colors"
            >
              <Home size={13} className="text-slate-400" />
              <span>Home</span>
            </Link>
            <ChevronRight size={12} className="text-slate-300 shrink-0" />
            <Link href="/exam" className="hover:text-[#0b63b6] transition-colors">
              Exams
            </Link>
            <ChevronRight size={12} className="text-slate-300 shrink-0" />
            <Link
              href={`/exam/${encodeURIComponent(resolvedCourseSlug)}/overview`}
              className="hover:text-[#0b63b6] text-slate-700 font-semibold transition-colors"
            >
              {courseName}
            </Link>
            <ChevronRight size={12} className="text-slate-300 shrink-0" />
            <span className="text-[#0b63b6] font-semibold">{activeCrumb}</span>
          </nav>

          {/* Hero Title Row */}
          <div className="pb-3.5 sm:pb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                {pageTitle}
              </h1>
            </div>

            {/* Desktop / Tablet Quick CTA */}
            {(page?.ctaUrl || liveTabObj) && (
              <div className="hidden sm:flex items-center gap-2.5 shrink-0">
                {quickActionIsExternal ? (
                  <a
                    href={quickActionHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-2 transition-colors shadow-2xs"
                  >
                    <span>{quickActionLabel}</span>
                    <ExternalLink size={13} />
                  </a>
                ) : (
                  <Link
                    href={quickActionHref}
                    className="px-4 py-2.5 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-2 transition-colors shadow-2xs"
                  >
                    {liveTabObj && !page?.ctaUrl && (
                      <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
                    )}
                    <span>{quickActionLabel}</span>
                    <ArrowRight size={13} />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Mobile 4-Column Card Tabs Grid with Colored Icons */}
          <div className="grid grid-cols-4 gap-2 pb-3.5 sm:hidden">
            {normalizedTabs.map((tab) => {
              const IconComp = getSectionIcon(tab.sectionSlug);
              const theme = getCourseTabTheme(tab.sectionSlug);
              const isActive = activeSectionSlug === tab.sectionSlug;
              const isLiveTab =
                tab.sectionSlug === 'live-updates' || tab.sectionSlug === 'live-news';

              return (
                <Link
                  key={tab.sectionSlug}
                  href={`/exam/${encodeURIComponent(resolvedCourseSlug)}/${encodeURIComponent(
                    tab.sectionSlug
                  )}`}
                  className={`relative rounded-xl border px-1.5 py-2 flex flex-col items-center justify-center gap-1 text-center transition-all ${
                    isActive
                      ? `${theme.activeBox} shadow-2xs`
                      : 'bg-white border-slate-200/90 text-slate-800 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  {isLiveTab && (
                    <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                  )}
                  <IconComp size={17} strokeWidth={2} className={theme.icon} />
                  <span className="text-[11px] font-bold leading-tight truncate max-w-full">
                    {resolveCourseYearTokens(tab.sectionName, globalYear)}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Desktop Horizontal Underline Menu Bar (Identical to State Page) */}
          <div className="hidden sm:flex items-center gap-6 sm:gap-8 overflow-x-auto custom-scrollbar -mb-px">
            {normalizedTabs.map((tab) => {
              const IconComp = getSectionIcon(tab.sectionSlug);
              const theme = getCourseTabTheme(tab.sectionSlug);
              const isActive = activeSectionSlug === tab.sectionSlug;
              const isLiveTab =
                tab.sectionSlug === 'live-updates' || tab.sectionSlug === 'live-news';

              return (
                <Link
                  key={tab.sectionSlug}
                  href={`/exam/${encodeURIComponent(resolvedCourseSlug)}/${encodeURIComponent(
                    tab.sectionSlug
                  )}`}
                  className={`py-3 border-b-2 text-xs sm:text-[13.5px] whitespace-nowrap inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                    isActive
                      ? 'border-[#0b63b6] text-[#0b63b6] font-bold'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 font-medium'
                  }`}
                >
                  {isLiveTab ? (
                    <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                  ) : (
                    <IconComp size={14} className={theme.icon} />
                  )}
                  <span>{resolveCourseYearTokens(tab.sectionName, globalYear)}</span>
                  {isLiveTab && Number(tab.liveNewsCount) > 0 && (
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded-full">
                      {tab.liveNewsCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Open White-Canvas 8/4 Editorial Grid */}
      <div className="max-w-[1360px] mx-auto px-2.5 sm:px-6 pt-3 sm:pt-5 pb-4 sm:pb-5 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-8 items-start">
          <main className="lg:col-span-8 xl:col-span-9 space-y-3 sm:space-y-4 min-w-0">
            {/* Author & Updated Date Stamp */}
            {page && (
              <div className="flex items-center justify-between gap-3 pb-0.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0b63b6] to-indigo-700 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 overflow-hidden shadow-2xs ring-1 ring-blue-200/70">
                    {authorProfile.avatarUrl && failedAvatarUrl !== authorProfile.avatarUrl ? (
                      <img
                        src={authorProfile.avatarUrl}
                        alt={authorProfile.name}
                        className="w-full h-full object-cover"
                        onError={() => setFailedAvatarUrl(authorProfile.avatarUrl)}
                      />
                    ) : (
                      <span>{authorProfile.initials}</span>
                    )}
                  </div>
                  <div className="text-xs leading-tight">
                    <div className="font-semibold text-slate-900 inline-flex items-center gap-1">
                      <span>
                        By{' '}
                        {authorProfile.profileHref ? (
                          <Link
                            href={authorProfile.profileHref}
                            className="text-[#0b63b6] hover:underline"
                          >
                            {authorProfile.name}
                          </Link>
                        ) : (
                          <span className="text-[#0b63b6]">{authorProfile.name}</span>
                        )}
                      </span>
                      <CheckCircle2 size={12} className="text-emerald-600" />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Updated on {updatedDateLabel}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {children}
          </main>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-6 lg:sticky lg:top-20">
            <SidebarTopSquareAd />

            <ExpiringJobsSidebarWidget
              emptyMessage="No jobs expiring in the next 30 days."
              mcqTitle={`${courseName} GK & Exam MCQs`}
              mcqDescription={`Practice subject-wise objective questions and mock tests for ${courseName} & competitive exams.`}
              mcqHref={mcqPracticeHref}
            />
          </aside>
        </div>
      </div>

      <Footer />
    </div>
  );
}

