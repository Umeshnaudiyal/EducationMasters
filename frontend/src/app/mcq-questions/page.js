import { Suspense } from 'react';
import McqQuestionPage from '@/components/McqQuestionPage';
import { getTaxonomyInfo, fetchMcqPageSeo } from '@/utils/mcqTaxonomies';
import { generateMcqJsonLd, stripTitleBrandSuffix } from '@/utils/seo';

export async function generateMetadata() {
  const seoData = await fetchMcqPageSeo({ slug: 'general-knowledge', language: 'English' });
  const seo = seoData?.seo;
  const count = seoData?.question_count || 0;
  const taxInfo = getTaxonomyInfo('general-knowledge', 'English', count);

  const canonicalUrl = seo?.canonical_url || 'https://educationmasters.in/mcq-questions/';
  const metaTitle = stripTitleBrandSuffix(
    seo?.meta_title || taxInfo.title || 'Subject Wise MCQ Questions with Answers | Practice 15,000+ MCQs'
  );
  const metaDesc = seo?.meta_description || taxInfo.description || 'Subject-wise MCQ questions with answers in English and Hindi for competitive exams like SSC, UPSC, State PCS, Railway, Bank, and Teaching exams.';
  const metaKeywords = seo?.meta_keywords || 'Subject wise MCQ questions, GK questions MCQ, previous year questions, competitive exam MCQ test';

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
        hi: 'https://educationmasters.in/general-knowledge/hindi-language/mcq-questions/',
      },
    },
  };
}

export default async function Page() {
  const seoData = await fetchMcqPageSeo({ slug: 'general-knowledge', language: 'English' });
  const seo = seoData?.seo;
  const count = seoData?.question_count || 0;
  const taxInfo = getTaxonomyInfo('general-knowledge', 'English', count);

  const canonicalUrl = seo?.canonical_url || 'https://educationmasters.in/mcq-questions/';
  const jsonLd = generateMcqJsonLd({
    slug: 'general-knowledge',
    taxInfo,
    canonicalUrl,
  });

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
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
          initialSlug="general-knowledge"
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
