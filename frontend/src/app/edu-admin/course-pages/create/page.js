import { redirect } from 'next/navigation';

export default function LegacyAdminCreateCoursePagesRedirect() {
  redirect('/edu-admin/exam-pages/create');
}
