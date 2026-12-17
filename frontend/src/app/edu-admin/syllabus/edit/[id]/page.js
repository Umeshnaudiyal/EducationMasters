import React from 'react';
import SyllabusEditorForm from '@/components/admin/SyllabusEditorForm';

export const metadata = {
  title: 'Edit Syllabus Post | Education Masters Admin',
};

export default async function EditSyllabusPage({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams.id;
  return <SyllabusEditorForm slugOrId={id} isEdit={true} />;
}

