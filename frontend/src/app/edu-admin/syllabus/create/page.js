import React from 'react';
import SyllabusEditorForm from '@/components/admin/SyllabusEditorForm';

export const metadata = {
  title: 'Add New Syllabus Post | Education Masters Admin',
};

export default function CreateSyllabusPage() {
  return <SyllabusEditorForm isEdit={false} />;
}

