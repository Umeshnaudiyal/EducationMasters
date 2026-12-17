'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import CourseGuideWorkspace from '@/components/admin/CourseGuideWorkspace';
import AdminLoader from '@/components/admin/AdminLoader';

function CreateExamHubInner() {
  const searchParams = useSearchParams();
  const initialCourseSlug = searchParams?.get('courseSlug') || '';
  const initialSectionSlug = searchParams?.get('section') || '';

  return (
    <CourseGuideWorkspace
      initialCourseSlug={initialCourseSlug}
      initialSectionSlug={initialSectionSlug}
    />
  );
}

export default function CreateExamHubPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[calc(100vh-5.5rem)] flex items-center justify-center">
          <AdminLoader text="Opening Exam Hub Workspace..." minHeight="min-h-[380px]" />
        </div>
      }
    >
      <CreateExamHubInner />
    </Suspense>
  );
}

