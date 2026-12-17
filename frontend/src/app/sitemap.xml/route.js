import { generateSitemapIndex } from '@/utils/sitemapGenerator';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  return generateSitemapIndex(request);
}
