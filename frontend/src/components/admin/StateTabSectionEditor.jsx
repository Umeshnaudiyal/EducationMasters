'use client';

import React, { useState } from 'react';
import {
  Briefcase,
  Ticket,
  BarChart3,
  BookOpen,
  FileText,
  Newspaper,
  GraduationCap,
  CalendarDays,
  Sparkles,
  ExternalLink,
  Image as ImageIcon,
  Trash2,
  Globe,
} from 'lucide-react';
import RichEditorWithMedia from '@/components/admin/RichEditorWithMedia';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';

export const STATE_PORTAL_TAB_CONFIGS = [
  {
    key: 'jobs',
    sectionId: 'jobs',
    tabLabel: 'Jobs',
    heading: 'Jobs State Page Content & SEO',
    routeSuffix: 'jobs',
    description:
      'Configure banner heading, featured image, top content (before search bar), bottom content (after job cards), and SEO for the state Jobs portal.',
    previewLabel: 'Preview Jobs Page',
    icon: Briefcase,
    theme: {
      border: 'border-blue-200/90',
      headerBg: 'from-blue-50/80 via-indigo-50/50 to-slate-50 border-blue-200',
      iconBg: 'bg-blue-600 text-white',
      routeBadge: 'bg-blue-100 text-blue-800 border-blue-200',
      suggestBtn: 'text-blue-700 border-blue-200 hover:bg-blue-50',
      suggestIcon: 'text-blue-600',
      previewBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
      mediaAccent: 'text-blue-600',
    },
    defaults: {
      title: (n) => `${n} Government Jobs 2026`,
      subtitle: (n) => `Latest Notifications, Online Application Forms & Vacancies in ${n}`,
      metaTitle: (n) => `${n} Government Jobs 2026 - Latest Recruitment Notifications`,
      metaDesc: (n) =>
        `Explore latest ${n} government jobs, recruitment notifications, admit cards, and application forms in 2026. Apply online for ${n} PSC, Police, Teaching, and State Department vacancies.`,
      metaKeywords: (n) =>
        `${n} government jobs, ${n} sarkari naukri, ${n} recruitment 2026, ${n} vacancy, ${n} PSC jobs`,
    },
    topPlaceholder: (n) =>
      `Write concise intro shown BEFORE the search bar on /state/${n.toLowerCase()}/jobs...`,
    bottomPlaceholder: (n) =>
      `Write comprehensive ${n} Govt Jobs guide, eligibility, selection process, departments & FAQs shown AFTER job cards...`,
  },
  {
    key: 'admit_cards',
    sectionId: 'admit_cards',
    tabLabel: 'Admit Cards',
    heading: 'Admit Cards State Page Content & SEO',
    routeSuffix: 'admit-cards',
    description:
      'Configure heading, featured image, top content (before search bar), bottom content (after admit card listings), and SEO for the state Admit Cards page.',
    previewLabel: 'Preview Admit Cards',
    icon: Ticket,
    theme: {
      border: 'border-indigo-200/90',
      headerBg: 'from-indigo-50/80 via-violet-50/50 to-slate-50 border-indigo-200',
      iconBg: 'bg-indigo-600 text-white',
      routeBadge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      suggestBtn: 'text-indigo-700 border-indigo-200 hover:bg-indigo-50',
      suggestIcon: 'text-indigo-600',
      previewBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
      mediaAccent: 'text-indigo-600',
    },
    defaults: {
      title: (n) => `${n} Government Exam Admit Cards & Hall Tickets 2026`,
      subtitle: (n) => `Download official exam call letters, city slips & exam dates for ${n} exams`,
      metaTitle: (n) => `${n} Admit Cards 2026 - Download State Exam Hall Tickets`,
      metaDesc: (n) =>
        `Download latest ${n} government recruitment admit cards, hall tickets, exam city intimation slips, and official exam schedules for 2026.`,
      metaKeywords: (n) =>
        `${n} admit card 2026, ${n} hall ticket, ${n} call letter download, ${n} exam date`,
    },
    topPlaceholder: (n) =>
      `Write concise intro shown BEFORE the search bar on ${n} Admit Cards page...`,
    bottomPlaceholder: (n) =>
      `Write step-by-step instructions to download ${n} hall tickets, exam day guidelines & FAQs shown AFTER cards...`,
  },
  {
    key: 'results',
    sectionId: 'results',
    tabLabel: 'Results',
    heading: 'Results State Page Content & SEO',
    routeSuffix: 'results',
    description:
      'Configure heading, featured image, top content (before search bar), bottom content (after result listings), and SEO for the state Results page.',
    previewLabel: 'Preview Results Page',
    icon: BarChart3,
    theme: {
      border: 'border-emerald-200/90',
      headerBg: 'from-emerald-50/80 via-teal-50/50 to-slate-50 border-emerald-200',
      iconBg: 'bg-emerald-600 text-white',
      routeBadge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      suggestBtn: 'text-emerald-700 border-emerald-200 hover:bg-emerald-50',
      suggestIcon: 'text-emerald-600',
      previewBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      mediaAccent: 'text-emerald-600',
    },
    defaults: {
      title: (n) => `${n} Government Exam Results & Merit List 2026`,
      subtitle: (n) => `Check declared scorecards, merit lists & cut-off marks for ${n} recruitments`,
      metaTitle: (n) => `${n} Exam Results 2026 - Merit Lists, Cut Offs & Scorecards`,
      metaDesc: (n) =>
        `Check declared ${n} state government exam results, merit lists, cut-off marks, and selection lists updated daily on Education Masters.`,
      metaKeywords: (n) =>
        `${n} result 2026, ${n} merit list, ${n} cut off marks, ${n} scorecard`,
    },
    topPlaceholder: (n) =>
      `Write concise intro shown BEFORE the search bar on ${n} Results page...`,
    bottomPlaceholder: (n) =>
      `Write how to check ${n} results, qualifying marks, cut-off trends & counselling details shown AFTER result cards...`,
  },
  {
    key: 'mcq',
    sectionId: 'mcq',
    tabLabel: 'MCQs',
    heading: 'State MCQ Page Content & SEO',
    routeSuffix: 'mcq-question',
    altPreviewSuffix: 'mcq-questions',
    supportsHindi: true,
    description:
      'Configure English & Hindi headings, featured image, top content (before search bar), bottom content (after MCQ cards), and bilingual SEO.',
    previewLabel: 'Preview MCQs Tab',
    altPreviewLabel: 'Preview All MCQs',
    icon: BookOpen,
    theme: {
      border: 'border-orange-200/90',
      headerBg: 'from-orange-50/80 via-amber-50/45 to-slate-50 border-orange-200',
      iconBg: 'bg-orange-500 text-white',
      routeBadge: 'bg-orange-100 text-orange-800 border-orange-200',
      suggestBtn: 'text-orange-700 border-orange-200 hover:bg-orange-50',
      suggestIcon: 'text-orange-600',
      previewBtn: 'bg-orange-500 hover:bg-orange-600 text-white',
      mediaAccent: 'text-orange-600',
    },
    defaults: {
      title: (n) => `Subject Wise ${n} General Knowledge & MCQs`,
      titleHi: (n) => `${n} सामान्य ज्ञान महत्वपूर्ण प्रश्नोत्तरी (MCQ) हिंदी में`,
      subtitle: (n) => `Practice chapter-wise objective questions with solutions for ${n} competitive exams`,
      metaTitle: (n) => `${n} GK MCQ Questions with Answers - Practice Test 2026`,
      metaDesc: (n) =>
        `Practice ${n} GK objective questions with answers and detailed explanations for ${n} PSC, Police, Clerk, and Teaching exams.`,
      metaKeywords: (n) =>
        `${n} gk mcq, ${n} general knowledge questions, ${n} objective quiz, ${n} previous year questions`,
      metaTitleHi: (n) => `${n} सामान्य ज्ञान प्रश्नोत्तरी (MCQ Hindi)`,
      metaDescHi: (n) =>
        `${n} प्रतियोगी परीक्षाओं के लिए विषय-वार सामान्य ज्ञान महत्वपूर्ण बहुविकल्पीय प्रश्न उत्तर एवं व्याख्या सहित।`,
      metaKeywordsHi: (n) =>
        `${n} जीके MCQ, ${n} सामान्य ज्ञान हिंदी, ${n} प्रतियोगी परीक्षा प्रश्नोत्तरी`,
    },
    topPlaceholder: (n) =>
      `Write introductory English guide shown BEFORE MCQ search & subject cards for ${n}...`,
    bottomPlaceholder: (n) =>
      `Write detailed English preparation tips, topic highlights & FAQs shown AFTER MCQ cards for ${n}...`,
    topPlaceholderHi: (n) =>
      `${n} सामान्य ज्ञान और प्रतियोगी परीक्षाओं का परिचय (शीर्ष अनुभाग) हिंदी में लिखें...`,
    bottomPlaceholderHi: (n) =>
      `${n} परीक्षा तैयारी सुझाव, महत्वपूर्ण विषय एवं FAQs (निचला अनुभाग) हिंदी में लिखें...`,
  },
  {
    key: 'articles',
    sectionId: 'articles',
    tabLabel: 'Articles',
    heading: 'Articles State Page Content & SEO',
    routeSuffix: 'articles',
    description:
      'Configure heading, featured image, top content (before search bar), bottom content (after articles), and SEO for the state Articles page.',
    previewLabel: 'Preview Articles',
    icon: FileText,
    theme: {
      border: 'border-teal-200/90',
      headerBg: 'from-teal-50/80 via-cyan-50/40 to-slate-50 border-teal-200',
      iconBg: 'bg-teal-600 text-white',
      routeBadge: 'bg-teal-100 text-teal-800 border-teal-200',
      suggestBtn: 'text-teal-700 border-teal-200 hover:bg-teal-50',
      suggestIcon: 'text-teal-600',
      previewBtn: 'bg-teal-600 hover:bg-teal-700 text-white',
      mediaAccent: 'text-teal-600',
    },
    defaults: {
      title: (n) => `${n} Preparation Articles & Exam Guides 2026`,
      subtitle: (n) => `State GK study notes, eligibility rules & preparation strategies for ${n} exams`,
      metaTitle: (n) => `${n} Preparation Articles, GK & Recruitment Guides 2026`,
      metaDesc: (n) =>
        `Read state-specific preparation articles, exam analysis, eligibility rules, and study guides for ${n} government job aspirants.`,
      metaKeywords: (n) =>
        `${n} preparation articles, ${n} study guides, ${n} gk notes, ${n} exam strategy`,
    },
    topPlaceholder: (n) =>
      `Write concise intro shown BEFORE the search bar on ${n} Articles page...`,
    bottomPlaceholder: (n) =>
      `Write curated study roadmap & topic resources shown AFTER article cards for ${n}...`,
  },
  {
    key: 'news',
    sectionId: 'news',
    tabLabel: 'News',
    heading: 'News State Page Content & SEO',
    routeSuffix: 'news',
    description:
      'Configure heading, featured image, top content (before search bar), bottom content (after news cards), and SEO for the state News page.',
    previewLabel: 'Preview News',
    icon: Newspaper,
    theme: {
      border: 'border-rose-200/90',
      headerBg: 'from-rose-50/80 via-pink-50/40 to-slate-50 border-rose-200',
      iconBg: 'bg-rose-600 text-white',
      routeBadge: 'bg-rose-100 text-rose-800 border-rose-200',
      suggestBtn: 'text-rose-700 border-rose-200 hover:bg-rose-50',
      suggestIcon: 'text-rose-600',
      previewBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
      mediaAccent: 'text-rose-600',
    },
    defaults: {
      title: (n) => `${n} Latest Education & Exam News 2026`,
      subtitle: (n) => `Breaking exam announcements, calendar revisions & official board notices in ${n}`,
      metaTitle: (n) => `${n} Latest News & Government Exam Updates 2026`,
      metaDesc: (n) =>
        `Read latest ${n} state news, government recruitment announcements, exam schedule updates, and official notifications on Education Masters.`,
      metaKeywords: (n) =>
        `${n} exam news 2026, ${n} recruitment updates, ${n} notification news`,
    },
    topPlaceholder: (n) =>
      `Write concise intro shown BEFORE the search bar on ${n} News page...`,
    bottomPlaceholder: (n) =>
      `Write news archive notes & official source guidance shown AFTER news cards for ${n}...`,
  },
  {
    key: 'syllabus',
    sectionId: 'syllabus',
    tabLabel: 'Syllabus',
    heading: 'Syllabus State Page Content & SEO',
    routeSuffix: 'syllabus',
    description:
      'Configure heading, featured image, top content (before search bar), bottom content (after syllabus cards), and SEO for the state Syllabus page.',
    previewLabel: 'Preview Syllabus',
    icon: GraduationCap,
    theme: {
      border: 'border-sky-200/90',
      headerBg: 'from-sky-50/80 via-blue-50/40 to-slate-50 border-sky-200',
      iconBg: 'bg-sky-600 text-white',
      routeBadge: 'bg-sky-100 text-sky-800 border-sky-200',
      suggestBtn: 'text-sky-700 border-sky-200 hover:bg-sky-50',
      suggestIcon: 'text-sky-600',
      previewBtn: 'bg-sky-600 hover:bg-sky-700 text-white',
      mediaAccent: 'text-sky-600',
    },
    defaults: {
      title: (n) => `${n} Latest Exam Syllabus & Pattern 2026`,
      subtitle: (n) => `Subject-wise exam patterns, marking schemes & syllabus PDFs for ${n} exams`,
      metaTitle: (n) => `${n} Exam Syllabus & Pattern 2026 - Subject-Wise PDF`,
      metaDesc: (n) =>
        `Download ${n} state government exam syllabus, tier-wise exam patterns, marking scheme, and topic weightage guides.`,
      metaKeywords: (n) =>
        `${n} syllabus 2026, ${n} exam pattern, ${n} syllabus pdf, ${n} psc syllabus`,
    },
    topPlaceholder: (n) =>
      `Write concise intro shown BEFORE the search bar on ${n} Syllabus page...`,
    bottomPlaceholder: (n) =>
      `Write syllabus highlights, marking rules & subject weightage tables shown AFTER syllabus cards for ${n}...`,
  },
  {
    key: 'exam_calendar',
    sectionId: 'exam_calendar',
    tabLabel: 'Exam Calendar',
    heading: 'Exam Calendar State Page Content & SEO',
    routeSuffix: 'exam-calendar',
    description:
      'Configure banner heading, featured image, top content editor, bottom content editor, and SEO for the state Exam Calendar page.',
    previewLabel: 'Preview Exam Calendar',
    topPlacementLabel: 'Top Section',
    bottomPlacementLabel: 'Bottom Section',
    topHint: 'Displayed at the top of the state Exam Calendar page',
    bottomHint: 'Displayed in the lower section of the Exam Calendar page',
    contentIntroNote: 'Top Content appears at the top of the page; Bottom Content renders below it',
    icon: CalendarDays,
    theme: {
      border: 'border-amber-200/90',
      headerBg: 'from-amber-50/80 via-yellow-50/45 to-slate-50 border-amber-200',
      iconBg: 'bg-amber-600 text-white',
      routeBadge: 'bg-amber-100 text-amber-800 border-amber-200',
      suggestBtn: 'text-amber-700 border-amber-200 hover:bg-amber-50',
      suggestIcon: 'text-amber-600',
      previewBtn: 'bg-amber-600 hover:bg-amber-700 text-white',
      mediaAccent: 'text-amber-600',
    },
    defaults: {
      title: (n) => `${n} Exam Calendar & Recruitment Schedule 2026`,
      subtitle: (n) => `Official PSC, Subordinate Board & Police exam dates calendar for ${n}`,
      metaTitle: (n) => `${n} Exam Calendar 2026 - Official State Exam Schedule & Dates`,
      metaDesc: (n) =>
        `Check complete ${n} government exam calendar 2026 with tentative notification dates, form deadlines, and exam schedule for PSC, Police & Teaching exams.`,
      metaKeywords: (n) =>
        `${n} exam calendar 2026, ${n} psc exam schedule, ${n} upcoming exam dates, ${n} govt exam calendar`,
    },
    topPlaceholder: (n) =>
      `Write top overview and exam schedule table for ${n} Exam Calendar...`,
    bottomPlaceholder: (n) =>
      `Write preparation timeline, important instructions, and FAQs in the bottom section of ${n} Exam Calendar...`,
  },
];

export default function StateTabSectionEditor({
  config,
  stateName = '',
  stateSlug = '',
  tabData = {},
  onFieldChange,
  onSeoChange,
  onAutoSuggest,
  onRequestMedia,
}) {
  const [contentLang, setContentLang] = useState('en');
  const [seoLang, setSeoLang] = useState('en');

  const displayState = stateName?.trim() || 'State';
  const cleanSlug = stateSlug?.trim() || 'state';
  const Icon = config.icon;
  const theme = config.theme;

  const activeSeo = seoLang === 'hi' && config.supportsHindi ? tabData.seo_hi || {} : tabData.seo || {};
  const activeSeoTitle =
    seoLang === 'hi' && config.supportsHindi
      ? activeSeo.meta_title || tabData.title_hi || config.defaults.metaTitleHi?.(displayState) || ''
      : activeSeo.meta_title || tabData.title || config.defaults.metaTitle(displayState);
  const activeSeoDesc =
    seoLang === 'hi' && config.supportsHindi
      ? activeSeo.meta_description ||
        (tabData.top_description_hi
          ? stripHtmlToPlainText(tabData.top_description_hi).slice(0, 160)
          : '') ||
        config.defaults.metaDescHi?.(displayState) ||
        ''
      : activeSeo.meta_description ||
        (tabData.top_description ? stripHtmlToPlainText(tabData.top_description).slice(0, 160) : '') ||
        (tabData.bottom_description ? stripHtmlToPlainText(tabData.bottom_description).slice(0, 160) : '') ||
        config.defaults.metaDesc(displayState);

  const featuredImgUrl = tabData.featured_image ? getImageUrl(tabData.featured_image, '') : '';

  return (
    <div className={`bg-white rounded-xl border ${theme.border} shadow-xs overflow-hidden`}>
      {/* Section Card Header */}
      <div
        className={`bg-gradient-to-r ${theme.headerBg} px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg ${theme.iconBg} flex items-center justify-center shadow-2xs shrink-0`}
          >
            <Icon size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                {config.heading}
              </h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${theme.routeBadge}`}>
                /state/{cleanSlug}/{config.routeSuffix}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">{config.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onAutoSuggest}
            className={`px-3 py-1.5 bg-white border rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer ${theme.suggestBtn}`}
            title="Auto-fill recommended title, subtitle and SEO metadata"
          >
            <Sparkles size={13} className={theme.suggestIcon} />
            <span>Auto-Suggest SEO</span>
          </button>

          {stateSlug && (
            <>
              <a
                href={`/state/${cleanSlug}/${config.routeSuffix}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer ${theme.previewBtn}`}
              >
                <ExternalLink size={13} />
                <span>{config.previewLabel}</span>
              </a>
              {config.altPreviewSuffix && (
                <a
                  href={`/state/${cleanSlug}/${config.altPreviewSuffix}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                >
                  <ExternalLink size={12} />
                  <span>{config.altPreviewLabel}</span>
                </a>
              )}
            </>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-6">
        {/* 1. Headings & Featured Image */}
        <div className="space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
              1. Banner Headings &amp; Featured Image
            </h3>
            <p className="text-[11px] text-slate-500">
              Custom H1 heading, tagline subtitle, and optional banner/OG featured image for this tab.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Page Title (H1 Headline{config.supportsHindi ? ' - English' : ''})
                </label>
                <input
                  type="text"
                  value={tabData.title || ''}
                  onChange={(e) => onFieldChange('title', e.target.value)}
                  placeholder={config.defaults.title(displayState)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Leave blank to use default state heading.
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subtitle / Short Tagline
                </label>
                <input
                  type="text"
                  value={tabData.subtitle || ''}
                  onChange={(e) => onFieldChange('subtitle', e.target.value)}
                  placeholder={config.defaults.subtitle(displayState)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 block mt-1">
                  Shown cleanly beneath the main banner H1.
                </span>
              </div>

              {config.supportsHindi && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Page Title (H1 Headline - Hindi)
                  </label>
                  <input
                    type="text"
                    value={tabData.title_hi || ''}
                    onChange={(e) => onFieldChange('title_hi', e.target.value)}
                    placeholder={config.defaults.titleHi?.(displayState) || ''}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">
                    Displayed on <code>/state/{cleanSlug}/hindi-language/mcq-questions/</code>.
                  </span>
                </div>
              )}
            </div>

            {/* Featured Image Picker */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Featured Image ({config.tabLabel} Banner / OG)
              </label>
              <div className="flex items-center gap-3">
                {featuredImgUrl ? (
                  <div className="relative w-16 h-14 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0 group">
                    <img
                      src={featuredImgUrl}
                      alt={`${config.tabLabel} featured`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onFieldChange('featured_image', '')}
                      className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Remove featured image"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="w-16 h-14 rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center text-slate-400 shrink-0">
                    <ImageIcon size={20} />
                  </div>
                )}

                <div className="flex-1 min-w-0 space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      onRequestMedia({
                        mode: 'featured',
                        onSelectUrl: (url) => onFieldChange('featured_image', url),
                      })
                    }
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <ImageIcon size={13} className={theme.mediaAccent} />
                    <span>{tabData.featured_image ? 'Change Image' : 'Select Image'}</span>
                  </button>
                  {tabData.featured_image ? (
                    <span className="text-[10px] text-slate-400 truncate block">
                      {tabData.featured_image}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 block">
                      Optional banner &amp; social share image
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Top & Bottom Rich Text Editors with Media Library Integration */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                2. Top &amp; Bottom Editorial Content
              </h3>
              <p className="text-[11px] text-slate-500">
                {config.contentIntroNote ? (
                  <>
                    {config.contentIntroNote} on /state/{cleanSlug}/{config.routeSuffix}.
                  </>
                ) : (
                  <>
                    Top Content renders <strong>before the search bar</strong>; Bottom Content renders{' '}
                    <strong>after the cards</strong> on /state/{cleanSlug}/{config.routeSuffix}.
                  </>
                )}
              </p>
            </div>

            {config.supportsHindi && (
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setContentLang('en')}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    contentLang === 'en'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🇬🇧</span>
                  <span>English Content</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContentLang('hi')}
                  className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                    contentLang === 'hi'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>🇮🇳</span>
                  <span>Hindi Content</span>
                </button>
              </div>
            )}
          </div>

          {contentLang === 'en' || !config.supportsHindi ? (
            <div className="space-y-5">
              <RichEditorWithMedia
                key={`${config.key}-top-en`}
                label={`${config.tabLabel} Top Description${config.supportsHindi ? ' (English)' : ''}`}
                placementBadge={config.topPlacementLabel || 'Before Search Bar'}
                badgeClass="bg-blue-50 text-blue-700 border-blue-200"
                hint={config.topHint || 'Displayed immediately above the search & filter bar'}
                accentClass={theme.mediaAccent}
                value={tabData.top_description || ''}
                onChange={(val) => onFieldChange('top_description', val)}
                height={300}
                placeholder={config.topPlaceholder(displayState)}
                onRequestMedia={onRequestMedia}
              />

              <RichEditorWithMedia
                key={`${config.key}-bottom-en`}
                label={`${config.tabLabel} Bottom Description${config.supportsHindi ? ' (English)' : ''}`}
                placementBadge={config.bottomPlacementLabel || 'After Cards'}
                badgeClass="bg-emerald-50 text-emerald-700 border-emerald-200"
                hint={config.bottomHint || 'Displayed below listings for detailed guides, tables & FAQs'}
                accentClass={theme.mediaAccent}
                value={tabData.bottom_description || ''}
                onChange={(val) => onFieldChange('bottom_description', val)}
                height={360}
                placeholder={config.bottomPlaceholder(displayState)}
                onRequestMedia={onRequestMedia}
              />
            </div>
          ) : (
            <div className="space-y-5">
              <RichEditorWithMedia
                key={`${config.key}-top-hi`}
                label="MCQ Top Description (Hindi)"
                placementBadge="Before Search / Questions"
                badgeClass="bg-blue-50 text-blue-700 border-blue-200"
                hint="Displayed at the top of Hindi MCQ routes"
                accentClass={theme.mediaAccent}
                value={tabData.top_description_hi || ''}
                onChange={(val) => onFieldChange('top_description_hi', val)}
                height={300}
                placeholder={config.topPlaceholderHi?.(displayState) || ''}
                onRequestMedia={onRequestMedia}
              />

              <RichEditorWithMedia
                key={`${config.key}-bottom-hi`}
                label="MCQ Bottom Description (Hindi)"
                placementBadge="After Cards / Questions"
                badgeClass="bg-emerald-50 text-emerald-700 border-emerald-200"
                hint="Displayed below Hindi MCQ cards & questions"
                accentClass={theme.mediaAccent}
                value={tabData.bottom_description_hi || ''}
                onChange={(val) => onFieldChange('bottom_description_hi', val)}
                height={360}
                placeholder={config.bottomPlaceholderHi?.(displayState) || ''}
                onRequestMedia={onRequestMedia}
              />
            </div>
          )}
        </div>

        {/* 3. SEO Metadata */}
        <div className="space-y-4 pt-3 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                <Globe size={13} className="text-[#2271b1]" />
                <span>3. {config.tabLabel} Search Engine Optimization (SEO &amp; Meta Tags)</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Meta title, keywords, description &amp; indexing controls for /state/{cleanSlug}/{config.routeSuffix}.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {config.supportsHindi && (
                <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setSeoLang('en')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 ${
                      seoLang === 'en' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                    }`}
                  >
                    <span>🇬🇧</span>
                    <span>English SEO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeoLang('hi')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer flex items-center gap-1 ${
                      seoLang === 'hi' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                    }`}
                  >
                    <span>🇮🇳</span>
                    <span>Hindi SEO</span>
                  </button>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={activeSeo.allow_indexing ?? true}
                  onChange={(e) => onSeoChange(seoLang, 'allow_indexing', e.target.checked)}
                  className="w-4 h-4 text-[#2271b1] rounded border-slate-300 focus:ring-[#2271b1] cursor-pointer"
                />
                <span>Allow Indexing (index, follow)</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Meta Title{config.supportsHindi ? ` (${seoLang === 'hi' ? 'Hindi' : 'English'})` : ''}
                </label>
                <span
                  className={`text-[10px] font-mono font-semibold ${
                    (activeSeo.meta_title || '').length > 65 ? 'text-amber-600' : 'text-slate-400'
                  }`}
                >
                  {(activeSeo.meta_title || '').length} / 60 chars
                </span>
              </div>
              <input
                type="text"
                value={activeSeo.meta_title || ''}
                onChange={(e) => onSeoChange(seoLang, 'meta_title', e.target.value)}
                placeholder={
                  seoLang === 'hi' && config.supportsHindi
                    ? config.defaults.metaTitleHi?.(displayState) || ''
                    : config.defaults.metaTitle(displayState)
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Meta Keywords{config.supportsHindi ? ` (${seoLang === 'hi' ? 'Hindi' : 'English'})` : ''}
              </label>
              <input
                type="text"
                value={activeSeo.meta_keywords || ''}
                onChange={(e) => onSeoChange(seoLang, 'meta_keywords', e.target.value)}
                placeholder={
                  seoLang === 'hi' && config.supportsHindi
                    ? config.defaults.metaKeywordsHi?.(displayState) || ''
                    : config.defaults.metaKeywords(displayState)
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">
                Meta Description{config.supportsHindi ? ` (${seoLang === 'hi' ? 'Hindi' : 'English'})` : ''}
              </label>
              <span
                className={`text-[10px] font-mono font-semibold ${
                  (activeSeo.meta_description || '').length > 165 ? 'text-amber-600' : 'text-slate-400'
                }`}
              >
                {(activeSeo.meta_description || '').length} / 160 chars
              </span>
            </div>
            <textarea
              rows={2}
              value={activeSeo.meta_description || ''}
              onChange={(e) => onSeoChange(seoLang, 'meta_description', e.target.value)}
              placeholder={
                seoLang === 'hi' && config.supportsHindi
                  ? config.defaults.metaDescHi?.(displayState) || ''
                  : config.defaults.metaDesc(displayState)
              }
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none resize-none"
            />
          </div>

          {/* Live Google Search Snippet Preview */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-left">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
              <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold flex items-center justify-center">
                G
              </span>
              <span className="truncate">
                https://educationmasters.in &gt; state &gt; {cleanSlug} &gt;{' '}
                {seoLang === 'hi' && config.supportsHindi ? `hindi-language > mcq-questions` : config.routeSuffix}
              </span>
            </div>
            <div className="text-sm font-semibold text-[#1a0dab] leading-snug line-clamp-1">
              {activeSeoTitle}
            </div>
            <p className="text-xs text-[#4d5156] line-clamp-2 leading-relaxed">{activeSeoDesc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

