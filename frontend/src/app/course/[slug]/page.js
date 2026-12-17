import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function LegacyCourseSlugRedirectPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim().toLowerCase();
  if (!rawSlug) redirect('/exam');
  redirect(`/exam/${encodeURIComponent(rawSlug)}`);
}
