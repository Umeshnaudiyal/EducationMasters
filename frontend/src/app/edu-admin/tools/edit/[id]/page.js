'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import ToolWorkspaceForm from '@/components/admin/ToolWorkspaceForm';
import AdminLoader from '@/components/admin/AdminLoader';

function EditToolInner() {
  const params = useParams();
  return <ToolWorkspaceForm toolId={params?.id || null} />;
}

export default function EditToolAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[calc(100vh-5.5rem)] flex items-center justify-center">
          <AdminLoader text="Loading Tool Editor..." minHeight="min-h-[360px]" />
        </div>
      }
    >
      <EditToolInner />
    </Suspense>
  );
}

