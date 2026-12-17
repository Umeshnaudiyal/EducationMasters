import React from 'react';
import { redirect } from 'next/navigation';
import CourseSectionClient from '@/components/course/CourseSectionClient';
import {
  buildCourseSectionMetadata,
  fetchPublicCourseSectionBundle,
} from '@/components/course/coursePageServer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug, section } = await params;
  return buildCourseSectionMetadata({
    courseSlug: slug,
    sectionSlug: section,
  });
}

export default async function ExamSectionPage({ params }) {
  const { slug, section } = await params;
  const rawExamSlug = decodeURIComponent(slug || '').trim().toLowerCase();
  const rawSectionSlug = decodeURIComponent(section || 'overview').trim().toLowerCase();

  const initialBundle = await fetchPublicCourseSectionBundle({
    courseSlug: rawExamSlug,
    sectionSlug: rawSectionSlug,
  });

  const canonicalSectionFromPage = initialBundle?.data?.page?.sectionSlug;
  const redirectTarget =
    initialBundle?.data?.redirectSectionSlug ||
    ((rawSectionSlug === 'overview' || rawSectionSlug === 'index' || rawSectionSlug === 'overveiw') &&
    canonicalSectionFromPage &&
    canonicalSectionFromPage !== 'overview'
      ? canonicalSectionFromPage
      : '');

  if (redirectTarget && redirectTarget !== rawSectionSlug) {
    redirect(`/exam/${encodeURIComponent(rawExamSlug)}/${encodeURIComponent(redirectTarget)}`);
  }

  return (
    <CourseSectionClient
      key={`${rawExamSlug}:${rawSectionSlug}`}
      courseSlug={rawExamSlug}
      sectionSlug={rawSectionSlug}
      initialBundle={initialBundle}
    />
  );
}

