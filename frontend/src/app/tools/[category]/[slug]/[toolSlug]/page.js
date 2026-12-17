import React from 'react';
import { notFound } from 'next/navigation';
import ToolDetailClient from '@/components/tools/ToolDetailClient';
import {
  buildToolSeoMetadata,
  resolveToolRouteServer,
} from '@/utils/toolCalculators';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const resolvedParams = (await params) || {};
  const category = String(resolvedParams.category || '').toLowerCase();
  const subCategory = String(resolvedParams.slug || '').toLowerCase();
  const slug = String(resolvedParams.toolSlug || '').toLowerCase();
  const resolved = await resolveToolRouteServer({
    category,
    subCategory,
    slug,
  });
  return buildToolSeoMetadata({
    resolved,
    canonicalPath: `/tools/${category}/${subCategory}/${slug}`,
  });
}

export default async function ToolSubCategoryDetailPage({ params }) {
  const resolvedParams = (await params) || {};
  const category = String(resolvedParams.category || '').toLowerCase();
  const subCategory = String(resolvedParams.slug || '').toLowerCase();
  const slug = String(resolvedParams.toolSlug || '').toLowerCase();

  const resolved = await resolveToolRouteServer({
    category,
    subCategory,
    slug,
  });

  if (!resolved || resolved.mode !== 'tool' || !resolved.tool) {
    notFound();
  }

  return (
    <ToolDetailClient
      category={resolved.category}
      subCategory={resolved.subCategory}
      tool={resolved.tool}
      sidebar={resolved.sidebar}
    />
  );
}

