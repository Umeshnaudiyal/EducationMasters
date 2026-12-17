import React from 'react';
import { notFound } from 'next/navigation';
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
  const resolved = await resolveToolRouteServer({ category, limit: 1 });
  return buildToolSeoMetadata({
    resolved,
    canonicalPath: `/tools/${category}`,
  });
}

export default async function ToolCategoryPage({ params, searchParams }) {
  const resolvedParams = (await params) || {};
  const sp = (await searchParams) || {};
  const category = String(resolvedParams.category || '').toLowerCase();
  const page = Math.max(1, parseInt(sp.page, 10) || 1);
  const search = String(sp.search || '').trim();

  const [resolved, hubData] = await Promise.all([
    resolveToolRouteServer({ category, page, limit: 12 }),
    fetchToolsHubServer({
      category,
      page,
      limit: 12,
      search,
    }),
  ]);

  if (!resolved) {
    notFound();
  }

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
      activeSubCategory={null}
      initialSearch={search}
    />
  );
}

