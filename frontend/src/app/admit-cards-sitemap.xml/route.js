import { generateSubSitemap } from '@/utils/sitemapGenerator';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  return generateSubSitemap('admit-cards', 1, request);
}
