import InstitutesDirectoryServer from '@/components/InstitutesDirectoryServer';
import { generateDirectoryMetadata } from '@/utils/instituteSeo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const resolved = await params;
  const segments = Array.isArray(resolved?.slug) ? resolved.slug : resolved?.slug ? [resolved.slug] : [];
  return generateDirectoryMetadata(segments);
}

export default async function InstitutesDynamicPage({ params }) {
  const resolved = await params;
  const segments = Array.isArray(resolved?.slug) ? resolved.slug : resolved?.slug ? [resolved.slug] : [];
  return <InstitutesDirectoryServer segments={segments} />;
}

