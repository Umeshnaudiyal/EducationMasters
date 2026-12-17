import React, { Suspense } from 'react';
import StateJobsClient from './StateJobsClient';
import { getStateNameBySlug } from '@/utils/indianStatesData';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { stripTitleBrandSuffix } from '@/utils/seo';
import { getImageUrl } from '@/utils/image';
import { resolveStateTabData } from '@/components/state/statePortalConfig';
import { fetchPublicStateServerData } from '@/components/state/statePageServer';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  const profile = await fetchPublicStateServerData(rawSlug);
  const state = profile?.state || null;

  const stateName = state?.name || getStateNameBySlug(rawSlug);
  const jobsTab = resolveStateTabData(state, 'jobs');

  const title = stripTitleBrandSuffix(
    jobsTab.seo?.meta_title?.trim() ||
    jobsTab.title?.trim() ||
    `${stateName} Government Jobs 2026 - Latest Recruitment Notifications`
  );

  const plainJobDesc =
    stripHtmlToPlainText(jobsTab.top_description || '') ||
    stripHtmlToPlainText(jobsTab.bottom_description || '');
  const description =
    jobsTab.seo?.meta_description?.trim() ||
    (plainJobDesc ? (plainJobDesc.length > 160 ? `${plainJobDesc.slice(0, 157)}...` : plainJobDesc) : null) ||
    `Explore latest ${stateName} government jobs, recruitment notifications, admit cards, and application forms in 2026. Apply online for ${stateName} PSC, Police, Teaching, and State Department vacancies.`;

  const keywords =
    jobsTab.seo?.meta_keywords?.trim() ||
    `${stateName} government jobs, ${stateName} sarkari naukri, ${stateName} recruitment 2026, ${stateName} vacancy, ${stateName} PSC jobs, ${stateName} police bharti`;

  const allowIndexing = jobsTab.seo?.allow_indexing ?? true;
  const canonical = `https://educationmasters.in/state/${rawSlug}/jobs/`;
  const featuredImgUrl = getImageUrl(jobsTab.featured_image || state?.image, '');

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
      ...(featuredImgUrl ? { images: [{ url: featuredImgUrl, alt: `${stateName} Govt Jobs` }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(featuredImgUrl ? { images: [featuredImgUrl] } : {}),
    },
    alternates: {
      canonical,
    },
  };
}

export default async function StateJobsPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  const initialProfile = await fetchPublicStateServerData(rawSlug);

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <StateJobsClient
        stateSlug={rawSlug}
        initialState={initialProfile?.state || null}
        initialProfile={initialProfile}
      />
    </Suspense>
  );
}
