'use client';

import React from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import ExpiringJobsSidebarWidget from '@/components/common/ExpiringJobsSidebarWidget';
import {
  resolveCanonicalStateInfo,
  getStatePortalTabs,
  formatStateDate,
  resolveStateTabData,
} from './statePortalConfig';
import { buildFaqSchemaFromItemsAndHtml } from '@/utils/seo';
import {
  Home,
  LayoutGrid,
  Ticket,
  BarChart3,
  HelpCircle,
  FileText,
  Newspaper,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';

const TAB_ICON_MAP = {
  overview: LayoutGrid,
  jobs: Briefcase,
  'admit-cards': Ticket,
  results: BarChart3,
  'mcq-question': HelpCircle,
  articles: FileText,
  news: Newspaper,
  syllabus: BookOpen,
  'exam-calendar': CalendarDays,
};

const TAB_THEME_MAP = {
  overview: {
    icon: 'text-violet-600',
    activeBox: 'bg-violet-50/90 border-violet-400 text-violet-700',
  },
  jobs: {
    icon: 'text-blue-600',
    activeBox: 'bg-blue-50/90 border-blue-400 text-blue-700',
  },
  'admit-cards': {
    icon: 'text-indigo-600',
    activeBox: 'bg-indigo-50/90 border-indigo-400 text-indigo-700',
  },
  results: {
    icon: 'text-emerald-600',
    activeBox: 'bg-emerald-50/90 border-emerald-400 text-emerald-700',
  },
  'mcq-question': {
    icon: 'text-orange-500',
    activeBox: 'bg-orange-50/90 border-orange-400 text-orange-700',
  },
  articles: {
    icon: 'text-teal-600',
    activeBox: 'bg-teal-50/90 border-teal-400 text-teal-700',
  },
  news: {
    icon: 'text-rose-500',
    activeBox: 'bg-rose-50/90 border-rose-400 text-rose-700',
  },
  syllabus: {
    icon: 'text-sky-600',
    activeBox: 'bg-sky-50/90 border-sky-400 text-sky-700',
  },
  'exam-calendar': {
    icon: 'text-amber-600',
    activeBox: 'bg-amber-50/90 border-amber-400 text-amber-800',
  },
};

const TAB_PAGE_TITLES = {
  overview: (name) => `${name} State Overview 2026`,
  jobs: (name) => `${name} Latest Government Jobs 2026`,
  'admit-cards': (name) => `${name} Latest Government Exams Admit Card & Hall Tickets 2026`,
  results: (name) => `${name} Latest Government Exam Results & Merit List 2026`,
  'mcq-question': (name) => `${name} General Knowledge & Exam MCQs`,
  articles: (name) => `${name} Preparation Articles & Guides`,
  news: (name) => `${name} Latest News & Updates 2026`,
  syllabus: (name) => `${name} Latest Government Exam Syllabus & Pattern 2026`,
  'exam-calendar': (name) => `${name} Exam Calendar & Recruitment Schedule 2026`,
};

const TAB_BREADCRUMB_LABELS = {
  overview: 'Overview',
  jobs: 'Jobs',
  'admit-cards': 'Admit Cards',
  results: 'Results',
  'mcq-question': 'MCQs',
  articles: 'Articles',
  news: 'News',
  syllabus: 'Syllabus',
  'exam-calendar': 'Exam Calendar',
};

/**
 * Shared State Portal Layout tuned to Education Masters' clean white-canvas editorial theme:
 * - Minimalist Hero Header + Horizontal Underline Sub-Navigation directly integrated on clean white surface
 * - Airy 8/4 Two-Column Layout without nested boxy cards
 */
export default function StatePortalShell({
  slug,
  activeTab = 'overview',
  stateData = null,
  stats = {},
  initialExpiringJobs = null,
  fullWidthBody = false,
  customTitle = '',
  customSubtitle = '',
  children,
}) {
  const stateInfo = resolveCanonicalStateInfo(slug, stateData);
  const stateName = stateInfo.name;
  const resolvedSlug = stateInfo.slug;

  const tabs = getStatePortalTabs(resolvedSlug, stats);
  const titleFn = TAB_PAGE_TITLES[activeTab] || TAB_PAGE_TITLES.overview;
  const pageTitle = customTitle || titleFn(stateName);
  const activeCrumb = TAB_BREADCRUMB_LABELS[activeTab] || 'Overview';

  const updatedDateLabel = formatStateDate(
    stateData?.updatedAt || stateData?.updated_at,
    '2026 Edition'
  );

  const activeTabData = resolveStateTabData(stateData, activeTab);
  const stateFaqSchema = buildFaqSchemaFromItemsAndHtml({
    faqs: [
      ...(Array.isArray(activeTabData?.faqs) ? activeTabData.faqs : []),
      ...(Array.isArray(stateData?.faqs) ? stateData.faqs : []),
    ],
    htmlBlocks: [
      activeTabData?.top_description,
      activeTabData?.bottom_description,
      activeTab === 'overview' ? stateData?.overview_content : '',
      activeTab === 'overview' ? stateData?.description : '',
    ],
  });

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans selection:bg-[#0b63b6] selection:text-white">
      {stateFaqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(stateFaqSchema) }}
        />
      ) : null}
      <Header />
      <LiveTicker />

      {/* Clean Subtle Brand Hero Band */}
      <div className="bg-gradient-to-b from-blue-50/45 via-white to-white border-b border-slate-200/90">
        <div className="max-w-[1360px] mx-auto px-2.5 sm:px-6 pt-3.5 sm:pt-5">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 font-medium pb-2.5 sm:pb-4"
          >
            <Link href="/" className="hover:text-[#0b63b6] inline-flex items-center gap-1 transition-colors">
              <Home size={13} className="text-slate-400" />
              <span>Home</span>
            </Link>
            <ChevronRight size={12} className="text-slate-300 shrink-0" />
            <Link href={`/state/${resolvedSlug}/overview`} className="hover:text-[#0b63b6] transition-colors">
              States
            </Link>
            <ChevronRight size={12} className="text-slate-300 shrink-0" />
            <Link
              href={`/state/${resolvedSlug}/overview`}
              className="hover:text-[#0b63b6] text-slate-700 font-semibold transition-colors"
            >
              {stateName}
            </Link>
            <ChevronRight size={12} className="text-slate-300 shrink-0" />
            <span className="text-[#0b63b6] font-semibold">
              {activeCrumb}
            </span>
          </nav>

          {/* Hero Title Row */}
          <div className="pb-3.5 sm:pb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
            <div className="min-w-0 flex-1">
              <h1 className="text-xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                {pageTitle}
              </h1>
              {customSubtitle && (
                <p className="text-xs sm:text-sm text-slate-600 mt-1 font-normal">
                  {customSubtitle}
                </p>
              )}
            </div>

            {/* Clean Harmonious Quick Action Group (Desktop / Tablet only) */}
            <div className="hidden sm:flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
              <Link
                href={`/state/${resolvedSlug}/jobs`}
                className="px-4 py-2.5 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-2 transition-colors shadow-2xs"
              >
                <Briefcase size={14} />
                <span>Latest Jobs{Number(stats.jobs) > 0 ? ` (${stats.jobs})` : ''}</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>

          {/* Mobile 3x3 Compact Card Tabs Grid with Colored Icons */}
          <div className="grid grid-cols-3 gap-2 pb-3.5 sm:hidden">
            {tabs.map((tab) => {
              const IconComp = TAB_ICON_MAP[tab.id] || LayoutGrid;
              const theme = TAB_THEME_MAP[tab.id] || TAB_THEME_MAP.overview;
              const isActive = activeTab === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`rounded-xl border px-1.5 py-2 flex flex-col items-center justify-center gap-1 text-center transition-all ${
                    isActive
                      ? `${theme.activeBox} shadow-2xs`
                      : 'bg-white border-slate-200/90 text-slate-800 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <IconComp size={17} strokeWidth={2} className={theme.icon} />
                  <span className="text-[11px] font-bold leading-tight truncate max-w-full">
                    {tab.label}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Desktop Horizontal Underline Menu Bar */}
          <div className="hidden sm:flex items-center gap-6 sm:gap-8 overflow-x-auto custom-scrollbar -mb-px">
            {tabs.map((tab) => {
              const IconComp = TAB_ICON_MAP[tab.id] || LayoutGrid;
              const theme = TAB_THEME_MAP[tab.id] || TAB_THEME_MAP.overview;
              const isActive = activeTab === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={tab.href}
                  className={`py-3 border-b-2 text-xs sm:text-[13.5px] whitespace-nowrap inline-flex items-center gap-1.5 transition-colors shrink-0 ${isActive
                    ? 'border-[#0b63b6] text-[#0b63b6] font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300 font-medium'
                    }`}
                >
                  <IconComp
                    size={14}
                    className={theme.icon}
                  />
                  <span>{tab.label}</span>
                  {tab.count !== null && tab.count > 0 && (
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${isActive ? 'text-[#0b63b6]' : 'text-slate-400'
                        }`}
                    >
                      ({tab.count})
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Workspace */}
      {fullWidthBody ? (
        <div className="flex-1 w-full">{children}</div>
      ) : (
        <div className="max-w-[1360px] mx-auto px-2.5 sm:px-6 py-3 sm:py-7 flex-1 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 xl:gap-9 items-start">
            {/* Open White-Canvas Editorial Column (Zero Boxy Outer Card) */}
            <main className="lg:col-span-8 xl:col-span-9 space-y-3 sm:space-y-6 min-w-0">
              {/* Author Stamp (Shown on State Overview only so listing tabs start immediately) */}
              {activeTab === 'overview' && (
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#0b63b6] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                      K
                    </div>
                    <div className="text-xs leading-tight">
                      <div className="font-semibold text-slate-900 inline-flex items-center gap-1">
                        <span>By <span className="text-[#0b63b6]">Kiran</span></span>
                        <CheckCircle2 size={12} className="text-emerald-600" />
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Verified State Portal &bull; {updatedDateLabel}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {children}
            </main>

            {/* Right Sidebar (Light, Structured & Balanced) */}
            <aside className="lg:col-span-4 xl:col-span-3 space-y-6 lg:sticky lg:top-20">
              <SidebarTopSquareAd />

              <ExpiringJobsSidebarWidget
                initialExpiringJobs={initialExpiringJobs}
                stateSlug={resolvedSlug}
                emptyMessage={`No jobs expiring in the next 30 days for ${stateName}.`}
                mcqTitle={`${stateName} GK & Exam MCQs`}
                mcqDescription={`Practice subject-wise objective questions for ${stateName} PCS, Police, Teaching & Clerical exams.`}
                mcqHref={`/state/${resolvedSlug}/mcq-question`}
              />
            </aside>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
