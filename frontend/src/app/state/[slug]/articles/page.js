import React from 'react';
import StateSubTabClient from '@/components/state/StateSubTabClient';
import {
  fetchPublicStateServerData,
  buildStateSubpageMetadata,
} from '@/components/state/statePageServer';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildStateSubpageMetadata({ slug, tabType: 'articles' });
}

export default async function StateArticlesPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  const initialProfile = await fetchPublicStateServerData(rawSlug);
  return (
    <StateSubTabClient
      slug={rawSlug}
      tabType="articles"
      initialProfile={initialProfile}
    />
  );
}

