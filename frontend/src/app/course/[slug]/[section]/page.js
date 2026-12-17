import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function LegacyCourseSectionRedirectPage({ params }) {
  const { slug, section } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim().toLowerCase();
  const rawSection = decodeURIComponent(section || 'overview').trim().toLowerCase();
  if (!rawSlug) redirect('/exam');
  redirect(`/exam/${encodeURIComponent(rawSlug)}/${encodeURIComponent(rawSection)}`);
}
