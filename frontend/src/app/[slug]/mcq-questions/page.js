import { Suspense } from 'react';
import McqQuestionPage from '@/components/McqQuestionPage';
import { getTaxonomyInfo, fetchMcqPageSeo } from '@/utils/mcqTaxonomies';
import { generateMcqJsonLd } from '@/utils/seo';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const seoData = await fetchMcqPageSeo({ slug, language: 'English' });
  const seo = seoData?.seo;
  const questionCount = seoData?.question_count || 0;
  const taxInfo = getTaxonomyInfo(slug, 'English', questionCount);

  const canonicalUrl = seo?.canonical_url || (
    taxInfo.type === 'state'
      ? `https://educationmasters.in/state/${slug}/mcq-questions/`
      : `https://educationmasters.in/${slug}/mcq-questions/`
  );

  const metaTitle = seo?.meta_title || taxInfo.title;
  const metaDesc = seo?.meta_description || taxInfo.description;
  const metaKeywords = seo?.meta_keywords || `${taxInfo.rawName || taxInfo.name} MCQ questions, ${taxInfo.rawName || taxInfo.name} objective questions, ${taxInfo.rawName || taxInfo.name} previous year questions, competitive exam MCQ test`;

  const hindiCanonical = taxInfo.type === 'state'
    ? `https://educationmasters.in/state/${slug}/hindi-language/mcq-questions/`
    : `https://educationmasters.in/${slug}/hindi-language/mcq-questions/`;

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
        hi: hindiCanonical,
      },
    },
  };
}

export default async function Page({ params }) {
  const { slug } = await params;
  const seoData = await fetchMcqPageSeo({ slug, language: 'English' });
  const seo = seoData?.seo;
  const questionCount = seoData?.question_count || 0;
  const taxInfo = getTaxonomyInfo(slug, 'English', questionCount);

  const canonicalUrl = seo?.canonical_url || (
    taxInfo.type === 'state'
      ? `https://educationmasters.in/state/${slug}/mcq-questions/`
      : `https://educationmasters.in/${slug}/mcq-questions/`
  );

  const jsonLd = generateMcqJsonLd({ slug, taxInfo, canonicalUrl });

  const faqJsonLd = Array.isArray(seo?.faqs) && seo.faqs.length > 0 ? {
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
  } : null;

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
          initialLanguage="English"
          taxInfo={taxInfo}
          seoOverride={seo}
          initialQuestionCount={questionCount}
        />
      </Suspense>
    </>
  );
}
