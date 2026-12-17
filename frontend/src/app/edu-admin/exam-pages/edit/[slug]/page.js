'use client';

import React, { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import CourseGuideWorkspace from '@/components/admin/CourseGuideWorkspace';
import AdminLoader from '@/components/admin/AdminLoader';

function EditExamHubInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = decodeURIComponent(params?.slug || '');
  const section = searchParams?.get('section') || '';

  return (
    <CourseGuideWorkspace
      initialCourseSlug={slug}
      initialSectionSlug={section}
    />
  );
}

export default function EditExamHubPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[calc(100vh-5.5rem)] flex items-center justify-center">
          <AdminLoader text="Loading Exam Hub Editor..." minHeight="min-h-[380px]" />
        </div>
      }
    >
      <EditExamHubInner />
    </Suspense>
  );
}

