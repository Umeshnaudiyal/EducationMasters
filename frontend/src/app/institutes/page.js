import InstitutesDirectoryServer from '@/components/InstitutesDirectoryServer';
import { generateDirectoryMetadata } from '@/utils/instituteSeo';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return generateDirectoryMetadata([]);
}

export default async function InstitutesPage() {
  return <InstitutesDirectoryServer segments={[]} />;
}
