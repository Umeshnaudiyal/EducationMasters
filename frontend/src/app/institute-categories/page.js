import React, { Suspense } from 'react';
import InstituteCategoriesClient from './InstituteCategoriesClient';
import AdminLoader from '@/components/admin/AdminLoader';

export const metadata = {
  title: 'List Your Institute Online in 60 Seconds ',
  description:
    'List your coaching or training institute on Education Masters in just 60 seconds. Showcase courses, increase online visibility and connect with students.',
  keywords:
    'list your institute online, coaching institute registration, explore institute categories, education masters, government coaching, computer training, private coaching, training academy listing',
  alternates: {
    canonical: 'https://educationmasters.in/institute-categories',
  },
  openGraph: {
    title: 'List Your Institute Online in 60 Seconds ',
    description:
      'List your coaching or training institute on Education Masters in just 60 seconds. Showcase courses, increase online visibility and connect with students.',
    url: 'https://educationmasters.in/institute-categories',
    type: 'website',
  },
};

export default function InstituteCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center py-24">
          <AdminLoader
            text="Loading Institute Categories..."
            subtext="Preparing coaching categories and listing portal"
            minHeight="min-h-[320px]"
          />
        </div>
      }
    >
      <InstituteCategoriesClient />
    </Suspense>
  );
}

