import React, { Suspense } from 'react';
import CourseEditorForm from '@/components/admin/CourseEditorForm';

export default async function EditCoursePage({ params }) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 text-sm">Loading course editor...</div>
      }
    >
      <CourseEditorForm isEdit={true} courseId={id} />
    </Suspense>
  );
}

