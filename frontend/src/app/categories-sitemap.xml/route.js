import { generateSubSitemap } from '@/utils/sitemapGenerator';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  return generateSubSitemap('categories', 1, request);
}
