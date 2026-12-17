import { redirect } from 'next/navigation';
import { getBackendUrl } from '@/utils/api';
import { fetchPublicCourseSectionBundle } from '@/components/course/coursePageServer';

export const dynamic = 'force-dynamic';

export default async function ExamRootRedirectPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim().toLowerCase();

  if (!rawSlug) {
    redirect('/exam');
  }

  // If someone visits /exam/overview directly without an exam slug, redirect to /exam unless an exam literally uses slug 'overview'
  if (rawSlug === 'overview' || rawSlug === 'overveiw') {
    let exists = false;
    try {
      const backendUrl = getBackendUrl();
      const res = await fetch(
        `${backendUrl}/apis/v1/course-pages/by-course/${encodeURIComponent(rawSlug)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        exists = Array.isArray(json?.data) && json.data.length > 0;
      }
    } catch {
      exists = false;
    }
    if (!exists) {
      redirect('/exam');
    }
  }

  const bundle = await fetchPublicCourseSectionBundle({
    courseSlug: rawSlug,
    sectionSlug: 'overview',
  });
  const targetSection =
    bundle?.data?.redirectSectionSlug ||
    bundle?.data?.page?.sectionSlug ||
    bundle?.data?.tabs?.[0]?.sectionSlug ||
    'overview';

  redirect(`/exam/${encodeURIComponent(rawSlug)}/${encodeURIComponent(targetSection)}`);
}

