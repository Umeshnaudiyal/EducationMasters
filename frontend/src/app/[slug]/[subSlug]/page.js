import React from 'react';
import { notFound } from 'next/navigation';
import TopicStudyPage from '@/components/TopicStudyPage';
import { buildTopicStudyMetadata, fetchTopicStudyView } from '@/utils/topicStudyServer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug, subSlug } = await params;
  return buildTopicStudyMetadata({
    subjectSlug: slug,
    classSlug: subSlug,
    mode: 'class',
  });
}

export default async function SubjectClassOverviewPage({ params }) {
  const { slug, subSlug } = await params;
  const data = await fetchTopicStudyView({
    subjectSlug: slug,
    classSlug: subSlug,
  });

  if (!data?.subject || !data?.studyClass) {
    notFound();
  }

  const topics = Array.isArray(data.topicsInClass) ? data.topicsInClass : [];
  const defaultTopicSummary =
    topics.find((t) => /^overview$/i.test(String(t?.name || '').trim())) ||
    topics[0] ||
    null;

  let resolvedTopicData = null;
  if (defaultTopicSummary?.slug) {
    resolvedTopicData = await fetchTopicStudyView({
      subjectSlug: slug,
      classSlug: subSlug,
      topicSlug: defaultTopicSummary.slug,
    });
  }

  return (
    <TopicStudyPage
      subject={resolvedTopicData?.subject || data.subject}
      studyClass={resolvedTopicData?.studyClass || data.studyClass}
      topicsInClass={resolvedTopicData?.topicsInClass || topics}
      currentTopic={resolvedTopicData?.currentTopic || null}
      mcqs={resolvedTopicData?.mcqs || []}
    />
  );
}

