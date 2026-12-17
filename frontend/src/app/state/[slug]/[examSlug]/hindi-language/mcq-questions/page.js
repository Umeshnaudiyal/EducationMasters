import { Suspense } from 'react';
import McqQuestionPage from '@/components/McqQuestionPage';
import {
  getStateExamTaxonomyInfo,
  getStateTopicTaxonomyInfo,
  fetchMcqPageSeo,
  EXAMS_LIST,
} from '@/utils/mcqTaxonomies';
import { generateMcqJsonLd } from '@/utils/seo';

export async function generateMetadata({ params }) {
  const { slug, examSlug } = await params;
  const cleanSecond = (examSlug || '').toLowerCase().trim();
  const isKnownExam = EXAMS_LIST.some((e) => e.slug === cleanSecond);

  let seoData = null;
  let taxInfo = null;

  if (isKnownExam) {
    seoData = await fetchMcqPageSeo({ stateSlug: slug, examSlug, language: 'Hindi' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateExamTaxonomyInfo(slug, examSlug, 'Hindi', count);
  } else {
    // State Topic page in Hindi (e.g. /state/uttarakhand/river/hindi-language/mcq-questions)
    seoData = await fetchMcqPageSeo({ stateSlug: slug, topicSlug: examSlug, language: 'Hindi' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateTopicTaxonomyInfo(slug, examSlug, 'Hindi', count);
  }

  const seo = seoData?.seo;
  const metaTitle = seo?.meta_title || taxInfo.title;
  const metaDesc = seo?.meta_description || taxInfo.description;
  const metaKeywords =
    seo?.meta_keywords ||
    (taxInfo.type === 'state_topic'
      ? `${taxInfo.stateName} ${taxInfo.topicName} प्रश्नोत्तरी, ${taxInfo.stateName} GK प्रश्न उत्तर हिन्दी में, state GK quiz in Hindi`
      : `${taxInfo.stateName} ${taxInfo.examName} परीक्षा प्रश्नोत्तरी हिन्दी, ${taxInfo.examName} previous papers Hindi, state GK quiz`);

  const canonicalUrl =
    seo?.canonical_url ||
    `https://educationmasters.in/state/${slug}/${examSlug}/hindi-language/mcq-questions/`;

  return {
    title: metaTitle,
    description: metaDesc,
    keywords: metaKeywords,
    openGraph: {
      title: metaTitle,
      description: metaDesc,
      url: canonicalUrl,
      siteName: 'Education Masters',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: metaDesc,
    },
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `https://educationmasters.in/state/${slug}/${examSlug}/mcq-questions/`,
        hi: canonicalUrl,
      },
    },
  };
}

export default async function StateExamOrTopicHindiMcqPage({ params }) {
  const { slug, examSlug } = await params;
  const cleanSecond = (examSlug || '').toLowerCase().trim();
  const isKnownExam = EXAMS_LIST.some((e) => e.slug === cleanSecond);

  let seoData = null;
  let taxInfo = null;

  if (isKnownExam) {
    seoData = await fetchMcqPageSeo({ stateSlug: slug, examSlug, language: 'Hindi' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateExamTaxonomyInfo(slug, examSlug, 'Hindi', count);
  } else {
    // State Topic page in Hindi
    seoData = await fetchMcqPageSeo({ stateSlug: slug, topicSlug: examSlug, language: 'Hindi' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateTopicTaxonomyInfo(slug, examSlug, 'Hindi', count);
  }

  const seo = seoData?.seo;
  const count = seoData?.question_count || 0;
  const canonicalUrl =
    seo?.canonical_url ||
    `https://educationmasters.in/state/${slug}/${examSlug}/hindi-language/mcq-questions/`;
  const jsonLd = generateMcqJsonLd({ slug: `${slug}-${examSlug}-hindi`, taxInfo, canonicalUrl });

  let faqJsonLd = null;
  if (Array.isArray(seo?.faqs) && seo.faqs.length > 0) {
    faqJsonLd = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: seo.faqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    };
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#f0f2f5]">
            <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        <McqQuestionPage
          initialSlug={slug}
          initialExamSlug={taxInfo.type === 'state_exam' ? examSlug : undefined}
          initialTopicSlug={taxInfo.type === 'state_topic' ? examSlug : undefined}
          initialSubjectName={taxInfo.name}
          initialLanguage="Hindi"
          taxInfo={taxInfo}
          seoOverride={seo}
          initialQuestionCount={count}
        />
      </Suspense>
    </>
  );
}

