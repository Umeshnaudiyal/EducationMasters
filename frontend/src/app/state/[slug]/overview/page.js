import React from 'react';
import StateOverviewClient from '@/components/state/StateOverviewClient';
import {
  fetchPublicStateServerData,
  buildStateSubpageMetadata,
} from '@/components/state/statePageServer';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildStateSubpageMetadata({ slug, tabType: 'overview' });
}

export default async function StateOverviewPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  const initialProfile = await fetchPublicStateServerData(rawSlug);
  return <StateOverviewClient slug={rawSlug} initialProfile={initialProfile} />;
}

