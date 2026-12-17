'use client';

import React, { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import StateEditorForm from '@/components/admin/StateEditorForm';

function EditStateContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const stateId = params?.id;
  const section = searchParams?.get('section') || 'all';

  return <StateEditorForm key={`${stateId}-${section}`} isEdit={true} stateId={stateId} initialSection={section} />;
}

export default function EditStatePage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading editor...</div>}>
      <EditStateContent />
    </Suspense>
  );
}
