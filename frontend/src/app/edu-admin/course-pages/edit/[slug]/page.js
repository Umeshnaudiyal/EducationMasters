import { redirect } from 'next/navigation';

export default async function LegacyAdminEditCoursePagesRedirect({ params }) {
  const { slug } = await params;
  const clean = encodeURIComponent(decodeURIComponent(slug || '').trim());
  if (!clean) redirect('/edu-admin/exam-pages');
  redirect(`/edu-admin/exam-pages/edit/${clean}`);
}
