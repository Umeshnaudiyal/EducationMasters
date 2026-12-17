import { getBackendUrl } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { stripTitleBrandSuffix } from '@/utils/seo';
import { resolveCanonicalStateInfo, resolveStateTabData } from './statePortalConfig';

export async function fetchPublicStateServerData(slug) {
  const rawSlug = decodeURIComponent(slug || '').trim();
  if (!rawSlug) return null;
  try {
    const backendUrl = getBackendUrl();
    const res = await fetch(`${backendUrl}/apis/v1/states/public/${encodeURIComponent(rawSlug)}`, {
      next: { revalidate: 60 },
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? json.data : null;
  } catch {
    return null;
  }
}

const META_TEMPLATES = {
  overview: {
    title: (n) => `${n} Overview & Govt Jobs 2026 - GK MCQs, Admit Cards & Syllabus`,
    desc: (n) =>
      `Complete ${n} government exam guide 2026: latest recruitment jobs, subject-wise GK MCQs, admit cards, results, articles, districts, and official syllabus.`,
    path: 'overview',
  },
  'admit-cards': {
    title: (n) => `${n} Admit Cards 2026 - Download State Exam Hall Tickets`,
    desc: (n) =>
      `Download latest ${n} government recruitment admit cards, hall tickets, exam city intimation slips, and official exam schedules for 2026.`,
    path: 'admit-cards',
  },
  results: {
    title: (n) => `${n} Exam Results 2026 - Merit Lists, Cut Offs & Scorecards`,
    desc: (n) =>
      `Check declared ${n} state government exam results, merit lists, cut-off marks, and selection lists updated daily on Education Masters.`,
    path: 'results',
  },
  articles: {
    title: (n) => `${n} Preparation Articles, GK & Recruitment Guides 2026`,
    desc: (n) =>
      `Read state-specific preparation articles, exam analysis, eligibility rules, and study guides for ${n} government job aspirants.`,
    path: 'articles',
  },
  news: {
    title: (n) => `${n} Latest News & Government Exam Updates 2026`,
    desc: (n) =>
      `Read latest ${n} state news, government recruitment announcements, exam schedule updates, and official notifications on Education Masters.`,
    path: 'news',
  },
  syllabus: {
    title: (n) => `${n} Exam Syllabus & Pattern 2026 - Subject-Wise PDF`,
    desc: (n) =>
      `Download ${n} state government exam syllabus, tier-wise exam patterns, marking scheme, and topic weightage guides.`,
    path: 'syllabus',
  },
  'exam-calendar': {
    title: (n) => `${n} Exam Calendar 2026 - Official State Exam Schedule & Dates`,
    desc: (n) =>
      `Check complete ${n} government exam calendar 2026 with official recruitment exam dates, form deadlines, and schedule updates on Education Masters.`,
    path: 'exam-calendar',
  },
};

const TAB_TYPE_TO_CONTENT_KEY = {
  overview: 'overview',
  'admit-cards': 'admit_cards',
  results: 'results',
  articles: 'articles',
  news: 'news',
  syllabus: 'syllabus',
  'exam-calendar': 'exam_calendar',
};

export async function buildStateSubpageMetadata({ slug, tabType = 'overview' }) {
  const rawSlug = decodeURIComponent(slug || '').trim();
  const profile = await fetchPublicStateServerData(rawSlug);
  const stateDoc = profile?.state || null;
  const { name, slug: canonicalSlug } = resolveCanonicalStateInfo(rawSlug, stateDoc);
  const tpl = META_TEMPLATES[tabType] || META_TEMPLATES.overview;
  const contentKey = TAB_TYPE_TO_CONTENT_KEY[tabType] || 'overview';
  const tabData = resolveStateTabData(stateDoc, contentKey);

  const customOverviewDesc =
    tabType === 'overview' && stateDoc?.about_state
      ? stripHtmlToPlainText(stateDoc.about_state).slice(0, 160)
      : '';
  const tabExcerptRaw =
    stripHtmlToPlainText(tabData.top_description || '') ||
    stripHtmlToPlainText(tabData.bottom_description || '');
  const tabExcerpt =
    tabExcerptRaw.length > 160 ? `${tabExcerptRaw.slice(0, 157)}...` : tabExcerptRaw;

  const title = stripTitleBrandSuffix(
    tabData.seo?.meta_title?.trim() ||
    tabData.title?.trim() ||
    tpl.title(name)
  );
  const description =
    tabData.seo?.meta_description?.trim() ||
    tabExcerpt ||
    customOverviewDesc ||
    tpl.desc(name);
  const keywords =
    tabData.seo?.meta_keywords?.trim() ||
    `${name} government jobs, ${name} ${tabType}, ${name} PSC, ${name} exam updates 2026`;
  const allowIndexing = tabData.seo?.allow_indexing ?? true;
  const canonical = `https://educationmasters.in/state/${canonicalSlug}/${tpl.path}`;
  const ogImg = getImageUrl(tabData.featured_image || stateDoc?.image, '');

  return {
    title,
    description,
    keywords,
    robots: {
      index: allowIndexing,
      follow: allowIndexing,
      googleBot: {
        index: allowIndexing,
        follow: allowIndexing,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Education Masters',
      type: 'website',
      ...(ogImg ? { images: [{ url: ogImg, alt: title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(ogImg ? { images: [ogImg] } : {}),
    },
    alternates: {
      canonical,
    },
  };
}

