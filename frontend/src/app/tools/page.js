import React from 'react';
import ToolsHubClient from '@/components/tools/ToolsHubClient';
import { fetchToolsHubServer } from '@/utils/toolCalculators';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Online Calculators & Tools - PPF, EMI, EPF, Home Loan, RD',
  description:
    'Use free, instant online calculators on Education Masters including PPF Calculator, EMI Calculator, EPF Calculator, Home Loan, Car Loan, Education Loan, and RD Calculator.',
  alternates: { canonical: 'https://educationmasters.in/tools' },
  openGraph: {
    title: 'Online Calculators & Tools - PPF, EMI, EPF, Home Loan, RD',
    description:
      'Use free, instant online calculators on Education Masters including PPF, EMI, EPF, Home Loan, Car Loan, Education Loan & RD.',
    url: 'https://educationmasters.in/tools',
    siteName: 'Education Masters',
    type: 'website',
  },
};

export default async function ToolsHubPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const page = Math.max(1, parseInt(sp.page, 10) || 1);
  const category = String(sp.category || '').trim();
  const subCategory = String(sp.subCategory || '').trim();
  const search = String(sp.search || '').trim();

  const data = await fetchToolsHubServer({
    page,
    limit: 12,
    category,
    subCategory,
    search,
  });

  const categories = data?.categories || [];
  const subCategories = data?.subCategories || [];
  const activeCategory = category
    ? categories.find((c) => c.slug === category.toLowerCase()) || null
    : null;
  const activeSubCategory = subCategory
    ? subCategories.find((s) => s.slug === subCategory.toLowerCase()) || null
    : null;

  return (
    <ToolsHubClient
      categories={categories}
      subCategories={subCategories}
      tools={data?.tools || []}
      pagination={
        data?.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 }
      }
      activeCategory={activeCategory}
      activeSubCategory={activeSubCategory}
      initialSearch={search}
    />
  );
}

