import React from 'react';
import { notFound } from 'next/navigation';
import TopicStudyPage from '@/components/TopicStudyPage';
import { buildTopicStudyMetadata, fetchTopicStudyView } from '@/utils/topicStudyServer';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { slug, subSlug, topicSlug } = await params;
  return buildTopicStudyMetadata({
    subjectSlug: slug,
    classSlug: subSlug,
    topicSlug,
    mode: 'topic',
  });
}

export default async function SubjectClassTopicPage({ params }) {
  const { slug, subSlug, topicSlug } = await params;
  const data = await fetchTopicStudyView({
    subjectSlug: slug,
    classSlug: subSlug,
    topicSlug,
  });

  if (!data?.subject || !data?.studyClass || !data?.currentTopic) {
    notFound();
  }

  return (
    <TopicStudyPage
      subject={data.subject}
      studyClass={data.studyClass}
      topicsInClass={data.topicsInClass || []}
      currentTopic={data.currentTopic}
      mcqs={data.mcqs || []}
    />
  );
}

