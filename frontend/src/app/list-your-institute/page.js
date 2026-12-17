import React, { Suspense } from 'react';
import ListYourInstituteClient from './ListYourInstituteClient';
import AdminLoader from '@/components/admin/AdminLoader';

export const metadata = {
  title: 'List Your Institute & Coaching Academy',
  description:
    'Register your coaching institute, classes, and degree academy on Education Masters. Showcase your courses, reach verified students, and grow student admissions.',
  keywords: 'list coaching institute, register institute, education masters coaching directory, add academy listing',
};

export default function ListYourInstitutePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center py-20">
          <AdminLoader
            text="Preparing Institute Listing Portal..."
            subtext="Loading categories, courses, and verified admission tools"
            minHeight="min-h-[340px]"
          />
        </div>
      }
    >
      <ListYourInstituteClient />
    </Suspense>
  );
}

