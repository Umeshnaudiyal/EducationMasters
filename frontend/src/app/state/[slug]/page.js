import { redirect } from 'next/navigation';

export default async function StateDefaultOverviewRedirectPage({ params }) {
  const { slug } = await params;
  const rawSlug = decodeURIComponent(slug || '').trim();
  redirect(`/state/${encodeURIComponent(rawSlug)}/overview`);
}
