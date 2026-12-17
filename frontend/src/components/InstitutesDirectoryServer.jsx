import React, { Suspense } from 'react';
import { notFound, redirect } from 'next/navigation';
import InstitutesDirectoryClient from '@/components/InstitutesDirectoryClient';
import {
  fetchDirectoryPageData,
  resolveInstitutesSeo,
  buildInstituteBottomSections,
  buildInstitutesJsonLd,
} from '@/utils/instituteSeo';

export default async function InstitutesDirectoryServer({ segments = [] }) {
  const data = await fetchDirectoryPageData(segments);

  if (data?.redirectTo) {
    redirect(data.redirectTo);
  }
  if (data?.notFound) {
    notFound();
  }

  const hasInitialServerData = Boolean(data && data.success);
  const mode = data?.mode || 'all';
  const canonicalPath = data?.canonicalPath || '/institutes';
  const seo = resolveInstitutesSeo({
    mode,
    state: data?.state || null,
    city: data?.city || null,
    course: data?.course || null,
    coursePage: data?.coursePage || null,
    canonicalPath,
  });
  const bottomSections = buildInstituteBottomSections({
    mode,
    state: data?.state || null,
    city: data?.city || null,
    course: data?.course || null,
    coursePage: data?.coursePage || null,
    coursePageResolved: Boolean(data?.coursePageResolved),
  });
  const jsonLd = buildInstitutesJsonLd({ seo, data });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
          </div>
        }
      >
        <InstitutesDirectoryClient
          key={canonicalPath}
          initialMode={mode}
          initialState={data?.state || null}
          initialCity={data?.city || null}
          initialCourse={data?.course || null}
          initialInstitutes={data?.institutes || []}
          initialTotal={data?.total || 0}
          initialTotalPages={data?.pages || 1}
          initialShuffleSeed={data?.shuffleSeed || ''}
          canonicalPath={canonicalPath}
          seoData={seo}
          bottomSections={bottomSections}
          hasInitialServerData={hasInitialServerData}
        />
      </Suspense>
    </>
  );
}

