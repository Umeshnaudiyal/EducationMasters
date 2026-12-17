import { BACKEND_URL } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { getImageUrl } from '@/utils/image';
import { stripTitleBrandSuffix } from '@/utils/seo';

const RESERVED_ROOT_SEGMENTS = new Set([
  'api',
  'apis',
  '_next',
  'static',
  'assets',
  'uploads',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

export function safeDecodeSlug(segment) {
  if (!segment || typeof segment !== 'string') return '';
  try {
    return decodeURIComponent(segment).trim();
  } catch {
    return segment.trim();
  }
}

export async function fetchTopicStudyView({
  subjectSlug,
  classSlug = '',
  topicSlug = '',
}) {
  const cleanSubject = safeDecodeSlug(subjectSlug);
  const cleanClass = safeDecodeSlug(classSlug);
  const cleanTopic = safeDecodeSlug(topicSlug);

  if (
    !cleanSubject ||
    cleanSubject.startsWith('.') ||
    RESERVED_ROOT_SEGMENTS.has(cleanSubject.toLowerCase())
  ) {
    return null;
  }

  try {
    const params = new URLSearchParams();
    params.set('subject', cleanSubject);
    if (cleanClass) params.set('class', cleanClass);
    if (cleanTopic) params.set('topic', cleanTopic);

    const res = await fetch(`${BACKEND_URL}/apis/v1/topics/study-view?${params.toString()}`, {
      cache: 'no-store',
    });

    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.success || !json?.data?.subject) return null;

    return json.data;
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error fetching topic study view:', err);
    return null;
  }
}

export async function buildTopicStudyMetadata({
  subjectSlug,
  classSlug = '',
  topicSlug = '',
  mode = 'topic',
}) {
  const data = await fetchTopicStudyView({ subjectSlug, classSlug, topicSlug });

  if (
    !data?.subject ||
    (mode === 'class' && !data?.studyClass) ||
    (mode === 'topic' && !data?.currentTopic)
  ) {
    return {
      title: 'Study Page Not Found',
      description: 'The requested class or topic study page could not be found.',
    };
  }

  const { subject, studyClass, currentTopic, mcqs = [] } = data;
  const activeClassSlug = studyClass?.slug || safeDecodeSlug(classSlug);

  if (mode === 'topic' && currentTopic) {
    const seo = currentTopic.seo || {};
    const title = stripTitleBrandSuffix(
      seo.meta_title ||
      `${currentTopic.name}${studyClass ? ` - ${studyClass.title}` : ''} (${subject.name})`
    );

    const plainTopicDesc = stripHtmlToPlainText(currentTopic.description || '').slice(0, 160);
    const description =
      seo.meta_description ||
      plainTopicDesc ||
      `Read ${currentTopic.name} study notes${studyClass ? ` for ${studyClass.title}` : ''} in ${subject.name}${mcqs.length > 0 ? ` and practice ${mcqs.length} integrated MCQs` : ''} on Education Masters.`;

    const canonical = activeClassSlug
      ? `https://educationmasters.in/${subject.slug}/${activeClassSlug}/topic/${currentTopic.slug}`
      : `https://educationmasters.in/${subject.slug}/topic/${currentTopic.slug}`;

    const imageSource = currentTopic.image || studyClass?.image || subject.image;
    const ogImage = imageSource ? getImageUrl(imageSource) : undefined;

    const metadata = {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        title,
        description,
        url: canonical,
        type: 'article',
        ...(ogImage ? { images: [{ url: ogImage }] } : {}),
      },
    };

    if (seo.meta_keywords) {
      metadata.keywords = seo.meta_keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
    }

    if (seo.allow_indexing === false) {
      metadata.robots = { index: false, follow: false };
    }

    return metadata;
  }

  const title = `${studyClass.title} - ${subject.name} Topics & Study Material`;
  const plainClassDesc = stripHtmlToPlainText(
    studyClass.description || subject.description || ''
  ).slice(0, 160);
  const description =
    plainClassDesc ||
    `Explore ${subject.name} topics, structured study notes, and topic-wise practice MCQs in ${studyClass.title} on Education Masters.`;
  const canonical = `https://educationmasters.in/${subject.slug}/${studyClass.slug}`;
  const ogImage = (studyClass.image || subject.image)
    ? getImageUrl(studyClass.image || subject.image)
    : undefined;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

