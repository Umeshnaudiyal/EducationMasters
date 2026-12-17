import React from 'react';
import StateSubTabClient from '@/components/state/StateSubTabClient';
import {
  fetchPublicStateServerData,
  buildStateSubpageMetadata,
} from '@/components/state/statePageServer';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildStateSubpageMetadata({ slug, tabType: 'admit-cards' });
}

export default async function StateAdmitCardsPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  const initialProfile = await fetchPublicStateServerData(rawSlug);
  return (
    <StateSubTabClient
      slug={rawSlug}
      tabType="admit-cards"
      initialProfile={initialProfile}
    />
  );
}

