import { Suspense } from 'react';
import StateMcqShellClient from '@/components/state/StateMcqShellClient';
import { fetchPublicStateServerData } from '@/components/state/statePageServer';
import { getTaxonomyInfo, fetchMcqPageSeo } from '@/utils/mcqTaxonomies';
import { getImageUrl } from '@/utils/image';
import { generateMcqJsonLd } from '@/utils/seo';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const seoData = await fetchMcqPageSeo({ stateSlug: slug, language: 'English' });
  const seo = seoData?.seo;
  const count = seoData?.question_count || 0;
  const taxInfo = getTaxonomyInfo(slug, 'English', count);

  const canonicalUrl = seo?.canonical_url || `https://educationmasters.in/state/${slug}/mcq-question/`;
  const metaTitle = seo?.meta_title || taxInfo.title;
  const metaDesc = seo?.meta_description || taxInfo.description;
  const metaKeywords = seo?.meta_keywords || `${taxInfo.name} MCQ questions, ${taxInfo.name} objective questions, ${taxInfo.name} previous year questions, ${taxInfo.name} competitive exam GK test`;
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
        en: canonicalUrl,
        hi: `https://educationmasters.in/state/${slug}/hindi-language/mcq-questions/`,
      },
    },
  };
}

export default async function StateMcqPage({ params }) {
  const { slug } = await params;
  const [seoData, initialProfile] = await Promise.all([
    fetchMcqPageSeo({ stateSlug: slug, language: 'English' }),
    fetchPublicStateServerData(slug),
  ]);
  const seo = seoData?.seo;
  const count = seoData?.question_count || 0;
  const taxInfo = getTaxonomyInfo(slug, 'English', count);

  const canonicalUrl = seo?.canonical_url || `https://educationmasters.in/state/${slug}/mcq-question/`;
  const jsonLd = generateMcqJsonLd({ slug, taxInfo, canonicalUrl });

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
        <StateMcqShellClient
          slug={slug}
          initialProfile={initialProfile}
          initialSubjectName={taxInfo.name}
          taxInfo={taxInfo}
          seoOverride={seo}
          initialQuestionCount={count}
        />
      </Suspense>
    </>
  );
}
