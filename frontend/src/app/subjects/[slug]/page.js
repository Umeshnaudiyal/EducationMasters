import React from 'react';
import { notFound } from 'next/navigation';
import SubjectClassesClient from '@/components/SubjectClassesClient';
import { BACKEND_URL } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';

export const dynamic = 'force-dynamic';

async function getSubjectClassesData(slug) {
  try {
    const [subRes, clsRes] = await Promise.all([
      fetch(`${BACKEND_URL}/apis/v1/subjects/${encodeURIComponent(slug)}`, { cache: 'no-store' }),
      fetch(`${BACKEND_URL}/apis/v1/classes?subject=${encodeURIComponent(slug)}&limit=200`, {
        cache: 'no-store',
      }),
    ]);

    if (!subRes.ok) return null;
    const subJson = await subRes.json();
    const subject = subJson?.success ? subJson.data : null;
    if (!subject) return null;

    const clsJson = clsRes.ok ? await clsRes.json() : null;
    const classes = clsJson?.success && Array.isArray(clsJson.data) ? clsJson.data : [];

    let directTopics = [];
    if (classes.length === 0) {
      const topRes = await fetch(
        `${BACKEND_URL}/apis/v1/topics?subject=${encodeURIComponent(slug)}&limit=60`,
        { cache: 'no-store' }
      );
      if (topRes.ok) {
        const topJson = await topRes.json();
        if (topJson?.success && Array.isArray(topJson.data)) {
          directTopics = topJson.data;
        }
      }
    }

    return { subject, classes, directTopics };
  } catch (err) {
    if (err?.digest === 'DYNAMIC_SERVER_USAGE') throw err;
    console.error('Error loading subject classes:', err);
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getSubjectClassesData(slug);
  if (!data?.subject) {
    return {
      title: 'Subject Classes Not Found',
      description: 'The requested subject classes page could not be found.',
    };
  }

  const { subject } = data;
  const cleanDesc =
    stripHtmlToPlainText(subject.description || '').slice(0, 155) ||
    `Browse structured ${subject.name} classes, study notes, and topic-wise MCQ practice on Education Masters.`;

  return {
    title: `${subject.name} Classes & Topics Study Guide`,
    description: cleanDesc,
    alternates: {
      canonical: `https://educationmasters.in/subjects/${subject.slug}`,
    },
  };
}

export default async function SubjectClassesPage({ params }) {
  const { slug } = await params;
  const data = await getSubjectClassesData(slug);

  if (!data?.subject) {
    notFound();
  }

  return (
    <SubjectClassesClient
      subject={data.subject}
      classes={data.classes}
      directTopics={data.directTopics}
    />
  );
}
