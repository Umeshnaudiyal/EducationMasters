import { getBackendUrl } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { stripTitleBrandSuffix } from '@/utils/seo';

export async function fetchPublicCourseSectionBundle({
  courseSlug,
  sectionSlug = 'overview',
  preview = false,
}) {
  const cleanCourse = decodeURIComponent(courseSlug || '').trim().toLowerCase();
  const cleanSection = decodeURIComponent(sectionSlug || 'overview').trim().toLowerCase();
  if (!cleanCourse) return null;

  try {
    const backendUrl = getBackendUrl();
    const qs = preview ? '?preview=true' : '';
    const res = await fetch(
      `${backendUrl}/apis/v1/course-pages/public/${encodeURIComponent(cleanCourse)}/${encodeURIComponent(cleanSection)}${qs}`,
      {
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? json : null;
  } catch {
    return null;
  }
}

export async function buildCourseSectionMetadata({
  courseSlug,
  sectionSlug = 'overview',
}) {
  const bundle = await fetchPublicCourseSectionBundle({
    courseSlug,
    sectionSlug,
    preview: false,
  });

  const page = bundle?.data?.page || null;
  if (!page) {
    const label = decodeURIComponent(courseSlug || 'Exam')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      title: `${label} Guide`,
      description: `Explore ${label} overview, admit cards, exam pattern, results, mock tests, institutes, and live updates on Education Masters.`,
    };
  }

  const courseName = page.courseName || 'Exam';
  const sectionName = page.sectionName || 'Overview';
  const title = stripTitleBrandSuffix(
    page.seo?.metaTitle?.trim() ||
    page.title ||
    `${courseName} ${sectionName}`
  );

  const fallbackDesc =
    stripHtmlToPlainText(page.summary || page.content || '').slice(0, 160) ||
    `${courseName} ${sectionName}: check dates, official updates, pattern, admit cards, results, mock tests, and top institutes on Education Masters.`;

  const description = page.seo?.metaDescription?.trim() || fallbackDesc;
  const canonical = `https://educationmasters.in/exam/${page.courseSlug}/${page.sectionSlug}`;

  return {
    title,
    description,
    keywords:
      page.seo?.metaKeywords?.trim() ||
      `${courseName}, ${courseName} ${sectionName}, ${courseName} live updates, Education Masters`,
    robots:
      page.seo?.allowIndexing === false
        ? { index: false, follow: false }
        : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Education Masters',
      type: 'website',
    },
    alternates: {
      canonical,
    },
  };
}

