import { redirect } from 'next/navigation';

export default function LegacyAdminCoursePagesRedirect() {
  redirect('/edu-admin/exam-pages');
}
