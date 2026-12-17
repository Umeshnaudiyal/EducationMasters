import React from 'react';
import StateExamCalendarClient from '@/components/state/StateExamCalendarClient';
import {
  fetchPublicStateServerData,
  buildStateSubpageMetadata,
} from '@/components/state/statePageServer';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return buildStateSubpageMetadata({ slug, tabType: 'exam-calendar' });
}

export default async function StateExamCalendarPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  const initialProfile = await fetchPublicStateServerData(rawSlug);
  return (
    <StateExamCalendarClient slug={rawSlug} initialProfile={initialProfile} />
  );
}

