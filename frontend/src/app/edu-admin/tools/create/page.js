'use client';

import React, { Suspense } from 'react';
import ToolWorkspaceForm from '@/components/admin/ToolWorkspaceForm';
import AdminLoader from '@/components/admin/AdminLoader';

export default function CreateToolAdminPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-[calc(100vh-5.5rem)] flex items-center justify-center">
          <AdminLoader text="Opening Create Tool Workspace..." minHeight="min-h-[360px]" />
        </div>
      }
    >
      <ToolWorkspaceForm />
    </Suspense>
  );
}

