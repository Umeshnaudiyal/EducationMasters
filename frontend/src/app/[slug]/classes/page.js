import { redirect } from 'next/navigation';
import { safeDecodeSlug } from '@/utils/topicStudyServer';

export default async function SubjectClassesRedirectPage({ params }) {
  const { slug } = await params;
  const cleanSlug = safeDecodeSlug(slug);
  redirect(`/subjects/${encodeURIComponent(cleanSlug)}`);
}

