import React, { Suspense } from 'react';
import CourseEditorForm from '@/components/admin/CourseEditorForm';

export default function CreateCoursePage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 text-sm">Loading course form...</div>
      }
    >
      <CourseEditorForm isEdit={false} />
    </Suspense>
  );
}

