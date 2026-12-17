import { Suspense } from 'react';
import McqQuestionPage from '@/components/McqQuestionPage';
import { resolveMultiSegmentMcqRoute } from '@/utils/mcqTaxonomies';
import { generateMcqJsonLd } from '@/utils/seo';

export default async function MultiSegmentMcqRouteView({
  slug = '',
  subSlug = '',
  topicSlug = '',
  forceHindi = false,
}) {
  const {
    seoData,
    questionCount,
    taxInfo,
    canonicalUrl,
    initialProps,
  } = await resolveMultiSegmentMcqRoute({
    slug,
    subSlug,
    topicSlug,
    forceHindi,
  });

  const seo = seoData?.seo;
  const jsonLdSlug = [slug, subSlug, topicSlug].filter(Boolean).join('-');
  const jsonLd = generateMcqJsonLd({ slug: jsonLdSlug, taxInfo, canonicalUrl });

  const faqJsonLd =
    Array.isArray(seo?.faqs) && seo.faqs.length > 0
      ? {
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
        }
      : null;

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
          {...initialProps}
          taxInfo={taxInfo}
          seoOverride={seo}
          initialQuestionCount={questionCount}
        />
      </Suspense>
    </>
  );
}

