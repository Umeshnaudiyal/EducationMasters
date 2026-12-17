import MultiSegmentMcqRouteView from '@/components/MultiSegmentMcqRouteView';
import { buildMultiSegmentMcqMetadata } from '@/utils/mcqTaxonomies';

export async function generateMetadata({ params }) {
  const { slug, subSlug, topicSlug } = await params;
  return buildMultiSegmentMcqMetadata({ slug, subSlug, topicSlug, forceHindi: true });
}

export default async function Page({ params }) {
  const { slug, subSlug, topicSlug } = await params;
  return (
    <MultiSegmentMcqRouteView
      slug={slug}
      subSlug={subSlug}
      topicSlug={topicSlug}
      forceHindi
    />
  );
}

