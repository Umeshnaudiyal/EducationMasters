import React from 'react';
import { getBackendUrl } from '@/utils/api';
import CourseDirectoryClient from '@/components/course/CourseDirectoryClient';

export const metadata = {
  title: 'Exam Portals & Preparation Hubs 2026 - Overview, Admit Cards, Pattern & Live Updates',
  description:
    'Explore complete exam portals like NDA, SSC, UPSC and state exams with Overview, Admit Cards, Exam Pattern, Results, Mock Tests, Institutes & Live Updates.',
  alternates: {
    canonical: 'https://educationmasters.in/exam',
  },
};

export default async function ExamsDirectoryPage() {
  let initialData = null;
  try {
    const backendUrl = getBackendUrl();
    const res = await fetch(
      `${backendUrl}/apis/v1/course-pages/groups?publicOnly=true&page=1&limit=12`,
      {
        next: { revalidate: 60 },
        headers: { 'Content-Type': 'application/json' },
      }
    );
    if (res.ok) {
      const json = await res.json();
      if (json?.success) initialData = json;
    }
  } catch {
    initialData = null;
  }

  return <CourseDirectoryClient initialData={initialData} />;
}

