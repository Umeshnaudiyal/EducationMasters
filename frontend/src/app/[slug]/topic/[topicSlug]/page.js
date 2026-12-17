import React from 'react';
import { notFound } from 'next/navigation';
import TopicStudyPage from '@/components/TopicStudyPage';
import { buildTopicStudyMetadata, fetchTopicStudyView } from '@/utils/topicStudyServer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug, topicSlug } = await params;
  return buildTopicStudyMetadata({
    subjectSlug: slug,
    topicSlug,
    mode: 'topic',
  });
}

export default async function SubjectTopicFallbackPage({ params }) {
  const { slug, topicSlug } = await params;
  const data = await fetchTopicStudyView({
    subjectSlug: slug,
    topicSlug,
  });

  if (!data?.subject || !data?.currentTopic) {
    notFound();
  }

  return (
    <TopicStudyPage
      subject={data.subject}
      studyClass={data.studyClass || null}
      topicsInClass={data.topicsInClass || []}
      currentTopic={data.currentTopic}
      mcqs={data.mcqs || []}
    />
  );
}

