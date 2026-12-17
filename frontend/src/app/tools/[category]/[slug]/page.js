import React from 'react';
import { notFound } from 'next/navigation';
import ToolDetailClient from '@/components/tools/ToolDetailClient';
import ToolsHubClient from '@/components/tools/ToolsHubClient';
import {
  buildToolSeoMetadata,
  fetchToolsHubServer,
  resolveToolRouteServer,
} from '@/utils/toolCalculators';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const resolvedParams = (await params) || {};
  const category = String(resolvedParams.category || '').toLowerCase();
  const slug = String(resolvedParams.slug || '').toLowerCase();
  const resolved = await resolveToolRouteServer({ category, slug, limit: 1 });
  return buildToolSeoMetadata({
    resolved,
    canonicalPath: `/tools/${category}/${slug}`,
  });
}

export default async function ToolCategoryOrDetailPage({ params, searchParams }) {
  const resolvedParams = (await params) || {};
  const sp = (await searchParams) || {};
  const category = String(resolvedParams.category || '').toLowerCase();
  const slug = String(resolvedParams.slug || '').toLowerCase();
  const page = Math.max(1, parseInt(sp.page, 10) || 1);
  const search = String(sp.search || '').trim();

  const resolved = await resolveToolRouteServer({
    category,
    slug,
    page,
    limit: 12,
  });

  if (!resolved) {
    notFound();
  }

  if (resolved.mode === 'tool' && resolved.tool) {
    return (
      <ToolDetailClient
        category={resolved.category}
        subCategory={resolved.subCategory}
        tool={resolved.tool}
        sidebar={resolved.sidebar}
      />
    );
  }

  const hubData = await fetchToolsHubServer({
    category,
    subCategory: slug,
    page,
    limit: 12,
    search,
  });

  return (
    <ToolsHubClient
      categories={hubData?.categories || [resolved.category].filter(Boolean)}
      subCategories={resolved.subCategories || hubData?.subCategories || []}
      tools={search ? hubData?.tools || [] : resolved.tools || []}
      pagination={
        search
          ? hubData?.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 }
          : resolved.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 }
      }
      activeCategory={resolved.category}
      activeSubCategory={resolved.subCategory}
      initialSearch={search}
    />
  );
}

