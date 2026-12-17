import { INDIAN_STATES_DATA } from '@/utils/indianStatesData';

export function resolveCanonicalStateInfo(slug = '', stateDoc = null) {
  const cleanSlug = decodeURIComponent(String(slug || '')).trim().toLowerCase();
  const dictMatch = INDIAN_STATES_DATA.find(
    (s) =>
      s.slug === cleanSlug ||
      s.name.toLowerCase() === cleanSlug ||
      (Array.isArray(s.aliases) && s.aliases.includes(cleanSlug))
  );

  const name =
    stateDoc?.name ||
    dictMatch?.name ||
    cleanSlug.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ||
    'State';

  const resolvedSlug = stateDoc?.slug || dictMatch?.slug || cleanSlug || 'india';

  return {
    name,
    slug: resolvedSlug,
  };
}

export function isValidStateInfo(val, placeholders = []) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  const genericPlaceholders = ['n/a', 'na', 'none', 'null', 'undefined', '-', '--', 'not available'];
  if (genericPlaceholders.includes(lower)) return false;
  if (placeholders.some((p) => lower === p.toLowerCase())) return false;
  return true;
}

export function formatStateDate(dateStr, fallback = 'Active Now') {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? dateStr
      : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export function formatShortStateDate(dateStr, fallback = 'Open') {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? dateStr
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

export const STATE_GK_SUBJECTS = [
  { name: 'General Knowledge', slug: 'general-knowledge', iconSrc: '/gk.png', aliases: ['general knowledge', 'gk', 'uttarakhand gk'] },
  { name: 'History', slug: 'history', iconSrc: '/history.png', aliases: ['history'] },
  { name: 'Geography', slug: 'geography', iconSrc: '/geography.png', aliases: ['geography'] },
  { name: 'Politics & Polity', slug: 'polity', iconSrc: '/politics.png', aliases: ['polity', 'politics', 'politics & polity', 'indian polity'] },
  { name: 'Economics', slug: 'economics', iconSrc: '/economics.png', aliases: ['economics', 'economy'] },
  { name: 'Science', slug: 'science', iconSrc: '/science.png', aliases: ['science', 'general science', 'biology'] },
  { name: 'Mathematics', slug: 'mathematics', iconSrc: '/maths.png', aliases: ['mathematics', 'maths'] },
  { name: 'English', slug: 'english', iconSrc: '/english.png', aliases: ['english'] },
  { name: 'Hindi', slug: 'hindi', iconSrc: '/hindi.png', aliases: ['hindi'] },
  { name: 'Computer & IT', slug: 'computer', iconSrc: '/computer.png', aliases: ['computer', 'computer & it'] },
  { name: 'Agriculture', slug: 'agriculture', iconSrc: '/agriculture.png', aliases: ['agriculture'] },
  { name: 'Reasoning', slug: 'reasoning', iconSrc: '/reasoning.png', aliases: ['reasoning'] },
  { name: 'Sociology', slug: 'sociology', iconSrc: '/sociology.png', aliases: ['sociology'] },
  { name: 'Humanities', slug: 'humanities', iconSrc: '/humanities.png', aliases: ['humanities'] },
  { name: 'Philosophy', slug: 'philosophy', iconSrc: '/philosophy.png', aliases: ['philosophy'] },
  { name: 'General Awareness', slug: 'knowledge', iconSrc: '/knowledge.png', aliases: ['general awareness', 'knowledge'] },
];

export function getStatePortalTabs(slug, stats = {}) {
  const base = `/state/${encodeURIComponent(slug)}`;
  return [
    {
      id: 'overview',
      label: 'Overview',
      href: `${base}/overview`,
      count: null,
    },
    {
      id: 'jobs',
      label: 'Jobs',
      href: `${base}/jobs`,
      count: Number(stats.jobs) || 0,
    },
    {
      id: 'admit-cards',
      label: 'Admit Card',
      href: `${base}/admit-cards`,
      count: Number(stats.admitCards) || 0,
    },
    {
      id: 'results',
      label: 'Results',
      href: `${base}/results`,
      count: Number(stats.results) || 0,
    },
    {
      id: 'mcq-question',
      label: 'MCQs',
      href: `${base}/mcq-question`,
      count: Number(stats.mcqs) || 0,
    },
    {
      id: 'articles',
      label: 'Articles',
      href: `${base}/articles`,
      count: Number(stats.articles) || 0,
    },
    {
      id: 'news',
      label: 'News',
      href: `${base}/news`,
      count: Number(stats.news) || 0,
    },
    {
      id: 'syllabus',
      label: 'Syllabus',
      href: `${base}/syllabus`,
      count: Number(stats.syllabuses) || 0,
    },
    {
      id: 'exam-calendar',
      label: 'Exam Calendar',
      href: `${base}/exam-calendar`,
      count: null,
    },
  ];
}

/**
 * Resolves unified state tab data from `stateDoc.tab_contents[tabKey]`
 * with transparent fallback to legacy fields (`jobs_title`, `job_description`, `description`, etc.).
 * Safe to import from both Server Components and Client Components.
 */
export function resolveStateTabData(stateDoc = {}, tabKey = 'jobs') {
  const safeDoc = stateDoc && typeof stateDoc === 'object' ? stateDoc : {};
  const tabs = safeDoc.tab_contents || {};
  const raw = tabs[tabKey] || {};
  const fallbackSeo = raw.seo || {};

  if (tabKey === 'overview') {
    const hasCustomOverviewSeo = Boolean(
      fallbackSeo.meta_title || fallbackSeo.meta_description || fallbackSeo.meta_keywords
    );
    const seo = hasCustomOverviewSeo ? fallbackSeo : safeDoc.seo || {};
    return {
      title: raw.title || '',
      subtitle: raw.subtitle || '',
      featured_image: raw.featured_image || safeDoc.image || '',
      top_description: raw.top_description || '',
      bottom_description: raw.bottom_description || '',
      seo,
    };
  }

  if (tabKey === 'jobs') {
    const legacySeo = safeDoc.jobs_seo || {};
    return {
      title: raw.title || safeDoc.jobs_title || '',
      subtitle: raw.subtitle || safeDoc.jobs_subtitle || '',
      featured_image: raw.featured_image || '',
      top_description: raw.top_description || '',
      bottom_description: raw.bottom_description || safeDoc.job_description || '',
      seo: {
        allow_indexing: fallbackSeo.allow_indexing ?? legacySeo.allow_indexing ?? true,
        custom_h1: fallbackSeo.custom_h1 || raw.title || safeDoc.jobs_title || '',
        meta_title: fallbackSeo.meta_title || legacySeo.meta_title || '',
        meta_keywords: fallbackSeo.meta_keywords || legacySeo.meta_keywords || '',
        meta_description: fallbackSeo.meta_description || legacySeo.meta_description || '',
      },
    };
  }

  if (tabKey === 'mcq') {
    const legacySeo = safeDoc.seo || {};
    const legacySeoHi = safeDoc.seo_hi || {};
    return {
      title: raw.title || safeDoc.mcq_title || legacySeo.custom_h1 || '',
      title_hi: raw.title_hi || safeDoc.mcq_title_hi || legacySeoHi.custom_h1 || '',
      subtitle: raw.subtitle || '',
      featured_image: raw.featured_image || '',
      top_description: raw.top_description || safeDoc.description || '',
      bottom_description: raw.bottom_description || '',
      top_description_hi: raw.top_description_hi || safeDoc.description_hi || '',
      bottom_description_hi: raw.bottom_description_hi || '',
      seo: {
        allow_indexing: fallbackSeo.allow_indexing ?? legacySeo.allow_indexing ?? true,
        custom_h1:
          fallbackSeo.custom_h1 || raw.title || safeDoc.mcq_title || legacySeo.custom_h1 || '',
        meta_title: fallbackSeo.meta_title || legacySeo.meta_title || '',
        meta_keywords: fallbackSeo.meta_keywords || legacySeo.meta_keywords || '',
        meta_description: fallbackSeo.meta_description || legacySeo.meta_description || '',
      },
      seo_hi: {
        allow_indexing: raw.seo_hi?.allow_indexing ?? true,
        custom_h1:
          raw.seo_hi?.custom_h1 || raw.title_hi || safeDoc.mcq_title_hi || legacySeoHi.custom_h1 || '',
        meta_title: raw.seo_hi?.meta_title || legacySeoHi.meta_title || '',
        meta_keywords: raw.seo_hi?.meta_keywords || legacySeoHi.meta_keywords || '',
        meta_description: raw.seo_hi?.meta_description || legacySeoHi.meta_description || '',
      },
    };
  }

  if (tabKey === 'institute') {
    return {
      title: raw.title || '',
      subtitle: raw.subtitle || '',
      featured_image: raw.featured_image || '',
      top_description: raw.top_description || '',
      bottom_description: raw.bottom_description || safeDoc.institute_description || '',
      seo: fallbackSeo,
    };
  }

  return {
    title: raw.title || '',
    subtitle: raw.subtitle || '',
    featured_image: raw.featured_image || '',
    top_description: raw.top_description || '',
    bottom_description: raw.bottom_description || '',
    seo: fallbackSeo,
  };
}

