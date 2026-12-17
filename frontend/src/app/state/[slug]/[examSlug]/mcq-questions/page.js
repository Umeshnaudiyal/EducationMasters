import { Suspense } from 'react';
import McqQuestionPage from '@/components/McqQuestionPage';
import {
  getStateExamTaxonomyInfo,
  getStateTopicTaxonomyInfo,
  getTaxonomyInfo,
  fetchMcqPageSeo,
  EXAMS_LIST,
} from '@/utils/mcqTaxonomies';
import { getImageUrl } from '@/utils/image';
import { generateMcqJsonLd } from '@/utils/seo';

export async function generateMetadata({ params }) {
  const { slug, examSlug } = await params;
  const isHindi = examSlug === 'hindi-language' || examSlug === 'hindi';
  const language = isHindi ? 'Hindi' : 'English';

  if (isHindi) {
    const seoData = await fetchMcqPageSeo({ stateSlug: slug, language: 'Hindi' });
    const seo = seoData?.seo;
    const count = seoData?.question_count || 0;
    const taxInfo = getTaxonomyInfo(slug, 'Hindi', count);

    const canonicalUrl = seo?.canonical_url || `https://educationmasters.in/state/${slug}/hindi-language/mcq-questions/`;
    const metaTitle = seo?.meta_title || taxInfo.title;
    const metaDesc = seo?.meta_description || taxInfo.description;
    const metaKeywords = seo?.meta_keywords || `${taxInfo.name} Hindi MCQ, ${taxInfo.name} questions in Hindi, state GK quiz Hindi`;
    const allowIndexing = seo?.allow_indexing ?? true;
    const ogImg = getImageUrl(seo?.featured_image, '');

    return {
      title: metaTitle,
      description: metaDesc,
      keywords: metaKeywords,
      robots: {
        index: allowIndexing,
        follow: allowIndexing,
      },
      openGraph: {
        title: metaTitle,
        description: metaDesc,
        url: canonicalUrl,
        siteName: 'Education Masters',
        type: 'website',
        ...(ogImg ? { images: [{ url: ogImg, alt: metaTitle }] } : {}),
      },
      twitter: {
        card: 'summary_large_image',
        title: metaTitle,
        description: metaDesc,
        ...(ogImg ? { images: [ogImg] } : {}),
      },
      alternates: {
        canonical: canonicalUrl,
        languages: {
          en: `https://educationmasters.in/state/${slug}/mcq-questions/`,
          hi: canonicalUrl,
        },
      },
    };
  }

  // Differentiate between State Exam and State Topic
  const cleanSecond = (examSlug || '').toLowerCase().trim();
  const isKnownExam = EXAMS_LIST.some((e) => e.slug === cleanSecond);

  let seoData = null;
  let taxInfo = null;

  if (isKnownExam) {
    seoData = await fetchMcqPageSeo({ stateSlug: slug, examSlug, language: 'English' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateExamTaxonomyInfo(slug, examSlug, 'English', count);
  } else {
    // Treat as State Topic page (e.g. /state/uttarakhand/river/mcq-questions)
    seoData = await fetchMcqPageSeo({ stateSlug: slug, topicSlug: examSlug, language: 'English' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateTopicTaxonomyInfo(slug, examSlug, 'English', count);
  }

  const seo = seoData?.seo;
  const metaTitle = seo?.meta_title || taxInfo.title;
  const metaDesc = seo?.meta_description || taxInfo.description;
  const metaKeywords =
    seo?.meta_keywords ||
    (taxInfo.type === 'state_topic'
      ? `${taxInfo.stateName} ${taxInfo.topicName} MCQ questions, ${taxInfo.topicName} of ${taxInfo.stateName} questions with answers, ${taxInfo.stateName} GK objective test, solved papers`
      : `${taxInfo.stateName} ${taxInfo.examName} MCQ questions, ${taxInfo.examName} previous year questions, ${taxInfo.stateName} GK objective test, solved papers`);

  const canonicalUrl = seo?.canonical_url || `https://educationmasters.in/state/${slug}/${examSlug}/mcq-questions/`;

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
        en: canonicalUrl,
        hi: `https://educationmasters.in/state/${slug}/${examSlug}/hindi-language/mcq-questions/`,
      },
    },
  };
}

export default async function StateExamOrTopicMcqPage({ params }) {
  const { slug, examSlug } = await params;
  const isHindi = examSlug === 'hindi-language' || examSlug === 'hindi';

  if (isHindi) {
    const seoData = await fetchMcqPageSeo({ stateSlug: slug, language: 'Hindi' });
    const seo = seoData?.seo;
    const count = seoData?.question_count || 0;
    const taxInfo = getTaxonomyInfo(slug, 'Hindi', count);

    const canonicalUrl = seo?.canonical_url || `https://educationmasters.in/state/${slug}/hindi-language/mcq-questions/`;
    const jsonLd = generateMcqJsonLd({ slug: `${slug}-hindi`, taxInfo, canonicalUrl });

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

  // Differentiate between State Exam and State Topic
  const cleanSecond = (examSlug || '').toLowerCase().trim();
  const isKnownExam = EXAMS_LIST.some((e) => e.slug === cleanSecond);

  let seoData = null;
  let taxInfo = null;

  if (isKnownExam) {
    seoData = await fetchMcqPageSeo({ stateSlug: slug, examSlug, language: 'English' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateExamTaxonomyInfo(slug, examSlug, 'English', count);
  } else {
    // State Topic page (e.g. /state/uttarakhand/river/mcq-questions)
    seoData = await fetchMcqPageSeo({ stateSlug: slug, topicSlug: examSlug, language: 'English' });
    const count = seoData?.question_count || 0;
    taxInfo = getStateTopicTaxonomyInfo(slug, examSlug, 'English', count);
  }

  const seo = seoData?.seo;
  const count = seoData?.question_count || 0;
  const canonicalUrl = seo?.canonical_url || `https://educationmasters.in/state/${slug}/${examSlug}/mcq-questions/`;
  const jsonLd = generateMcqJsonLd({ slug: `${slug}-${examSlug}`, taxInfo, canonicalUrl });

  // FAQ Schema if FAQs exist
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
          initialLanguage="English"
          taxInfo={taxInfo}
          seoOverride={seo}
          initialQuestionCount={count}
        />
      </Suspense>
    </>
  );
}
