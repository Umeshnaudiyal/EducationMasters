'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Percent,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { API_BASE } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { getEffectiveCalculatorConfig } from '@/utils/toolCalculators';

export default function ToolsHubClient({
  categories = [],
  subCategories = [],
  tools: initialTools = [],
  pagination: initialPagination = { total: 0, page: 1, limit: 12, totalPages: 1 },
  activeCategory = null,
  activeSubCategory = null,
  initialSearch = '',
}) {
  const [tools, setTools] = useState(initialTools);
  const [pagination, setPagination] = useState(initialPagination);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const visibleSubCategories = useMemo(() => {
    if (!activeCategory) return subCategories;
    const catId = String(activeCategory._id || '');
    return subCategories.filter(
      (sc) => String(sc.category?._id || sc.category || '') === catId
    );
  }, [subCategories, activeCategory]);

  const pageHeading = activeSubCategory
    ? activeSubCategory.name
    : activeCategory
    ? activeCategory.name
    : 'Online Calculators & Tools';

  const pageDescription = activeSubCategory?.description
    ? activeSubCategory.description
    : activeCategory?.description
    ? activeCategory.description
    : 'Free, instant, and accurate online calculators for PPF, EMI, EPF, Home Loan, Car Loan, Education Loan, RD, and student financial planning.';

  const fetchToolsFromBackend = async ({ targetPage = 1, query = searchTerm } = {}) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: String(pagination?.limit || 12),
      });
      if (activeCategory?.slug) params.set('category', activeCategory.slug);
      if (activeSubCategory?.slug) params.set('subCategory', activeSubCategory.slug);
      if (query.trim()) params.set('search', query.trim());

      const res = await fetch(`${API_BASE}/tools/hub?${params.toString()}`);
      const json = await res.json();
      if (json?.success && json?.data) {
        setTools(json.data.tools || []);
        setPagination(
          json.data.pagination || {
            total: 0,
            page: targetPage,
            limit: 12,
            totalPages: 1,
          }
        );
      }
    } catch {
      // Keep existing list on transient error
    } finally {
      setIsLoading(false);
    }
  };

  const handlePageChange = async (targetPage) => {
    if (
      isLoading ||
      targetPage < 1 ||
      targetPage > (pagination?.totalPages || 1) ||
      targetPage === pagination?.page
    ) {
      return;
    }
    await fetchToolsFromBackend({ targetPage, query: searchTerm });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    await fetchToolsFromBackend({ targetPage: 1, query: searchTerm });
  };

  const clearSearch = async () => {
    setSearchTerm('');
    await fetchToolsFromBackend({ targetPage: 1, query: '' });
  };

  const pageNumbers = useMemo(() => {
    const totalPages = pagination?.totalPages || 1;
    const current = pagination?.page || 1;
    const pages = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(totalPages, start + 4);
    for (let p = start; p <= end; p += 1) {
      pages.push(p);
    }
    return pages;
  }, [pagination?.totalPages, pagination?.page]);

  return (
    <main className="min-h-screen bg-[#f8fafc] pb-8">
      <div className="max-w-[1320px] mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
        {/* Compact Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-2.5"
        >
          <Link href="/" className="hover:text-[#0b63b6] transition-colors">
            Home
          </Link>
          <span>/</span>
          {activeCategory ? (
            <Link href="/tools" className="hover:text-[#0b63b6] transition-colors">
              Tools
            </Link>
          ) : (
            <span className="font-semibold text-slate-800">Tools</span>
          )}

          {activeCategory ? (
            <>
              <span>/</span>
              {activeSubCategory ? (
                <Link
                  href={`/tools/${activeCategory.slug}`}
                  className="hover:text-[#0b63b6] transition-colors"
                >
                  {activeCategory.name}
                </Link>
              ) : (
                <span className="font-semibold text-slate-800">
                  {activeCategory.name}
                </span>
              )}
            </>
          ) : null}

          {activeSubCategory ? (
            <>
              <span>/</span>
              <span className="font-semibold text-slate-800">
                {activeSubCategory.name}
              </span>
            </>
          ) : null}
        </nav>

        {/* Compact Light Header + Search */}
        <section className="bg-white border border-slate-200 rounded-lg sm:rounded-xl p-3 sm:p-5 mb-4 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00896b] bg-[#ebf9f5] px-2.5 py-0.5 rounded-full mb-2">
                <Calculator size={12} />
                Free Financial & Student Calculators
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {pageHeading}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {pageDescription}
              </p>
            </div>

            {/* Search Box + Mobile Filter Trigger */}
            <div className="w-full lg:w-[340px] shrink-0 flex items-center gap-2">
              <form onSubmit={handleSearchSubmit} className="flex-1 min-w-0">
                <div className="relative flex items-center">
                  <Search
                    size={16}
                    className="absolute left-3 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search PPF, EMI, EPF, Loan..."
                    className="w-full pl-9 pr-20 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-[#00b386] transition-colors"
                  />
                  {searchTerm ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      aria-label="Clear search"
                      className="absolute right-16 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="absolute right-1.5 bg-[#00b386] hover:bg-[#009e76] disabled:opacity-60 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    Find
                  </button>
                </div>
              </form>

              {/* Mobile Filter Button */}
              {categories.length > 0 || visibleSubCategories.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setIsMobileFilterOpen(true)}
                  className={`sm:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border shrink-0 transition-colors cursor-pointer ${
                    activeCategory || activeSubCategory
                      ? 'bg-[#ebf9f5] text-[#00896b] border-[#00b386]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <SlidersHorizontal size={14} />
                  <span>Filter</span>
                  {activeCategory || activeSubCategory ? (
                    <span className="w-2 h-2 rounded-full bg-[#00b386]" />
                  ) : null}
                </button>
              ) : null}
            </div>
          </div>

          {/* Active Mobile Selection Chip Bar */}
          {activeCategory || activeSubCategory ? (
            <div className="sm:hidden mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                <span className="text-slate-400 font-medium">Active:</span>
                <span className="font-semibold text-[#00896b] bg-[#ebf9f5] px-2 py-0.5 rounded-md truncate">
                  {activeSubCategory?.name || activeCategory?.name}
                </span>
              </div>
              <Link
                href="/tools"
                className="text-slate-500 hover:text-slate-800 font-semibold shrink-0"
              >
                Reset
              </Link>
            </div>
          ) : null}

          {/* Category Tabs (Desktop / Tablet) */}
          {categories.length > 0 ? (
            <div className="hidden sm:flex mt-4 pt-3 border-t border-slate-100 flex-wrap items-center gap-2">
              <Link
                href="/tools"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  !activeCategory
                    ? 'bg-[#00896b] text-white border-[#00896b]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                All Tools
              </Link>
              {categories.map((cat) => {
                const isSelected = activeCategory?.slug === cat.slug;
                return (
                  <Link
                    key={cat._id}
                    href={`/tools/${cat.slug}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#00896b] text-white border-[#00896b]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {cat.name}
                  </Link>
                );
              })}
            </div>
          ) : null}

          {/* Sub-Category Filter Pills (Desktop / Tablet) */}
          {visibleSubCategories.length > 0 ? (
            <div className="hidden sm:flex mt-2.5 flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-400 mr-1">
                Filter:
              </span>
              {visibleSubCategories.map((sc) => {
                const catSlug = sc.category?.slug || activeCategory?.slug || 'calculator';
                const isSelected = activeSubCategory?.slug === sc.slug;
                return (
                  <Link
                    key={sc._id}
                    href={`/tools/${catSlug}/${sc.slug}`}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#ebf9f5] text-[#00896b] border-[#00b386]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-[#00b386]/50 hover:text-[#00896b]'
                    }`}
                  >
                    {sc.name}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </section>

        {/* Calculators Grid */}
        <div className="relative">
          {isLoading ? (
            <div className="absolute inset-0 z-10 bg-white/60 backdrop-blur-[1px] rounded-lg sm:rounded-xl flex items-center justify-center">
              <span className="inline-flex items-center gap-2 bg-white border border-slate-200 shadow-xs px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700">
                <Loader2 size={14} className="animate-spin text-[#00896b]" />
                Loading calculators...
              </span>
            </div>
          ) : null}

          {tools.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg sm:rounded-xl p-8 text-center">
              <Calculator size={32} className="mx-auto text-slate-300 mb-2" />
              <h2 className="text-base font-bold text-slate-800">
                No calculators matched your filter
              </h2>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Try clearing your search or switching to another category.
              </p>
              <button
                type="button"
                onClick={clearSearch}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#00b386] hover:bg-[#009e76] px-4 py-2 rounded-lg cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {tools.map((tool) => {
                const eff = getEffectiveCalculatorConfig(tool);
                const href =
                  tool.publicUrl ||
                  `/tools/${tool.category?.slug || 'calculator'}/${tool.slug}`;
                const hasImage = Boolean(tool.featuredImage?.trim());

                return (
                  <Link
                    key={tool._id}
                    href={href}
                    className="group bg-white border border-slate-200 hover:border-[#00b386] rounded-lg sm:rounded-xl overflow-hidden flex flex-col justify-between transition-all hover:shadow-sm"
                  >
                    <div>
                      {hasImage ? (
                        <div className="relative h-36 w-full bg-slate-100 border-b border-slate-100 overflow-hidden">
                          <img
                            src={getImageUrl(tool.featuredImage)}
                            alt={tool.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                          <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00896b] bg-white/95 backdrop-blur-xs shadow-2xs px-2.5 py-0.5 rounded-full">
                              {tool.badgeLabel ||
                                tool.subCategory?.name ||
                                tool.category?.name ||
                                'Calculator'}
                            </span>
                            {tool.isFeatured ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50/95 backdrop-blur-xs border border-amber-200 px-2 py-0.5 rounded-full shadow-2xs">
                                <Sparkles size={10} />
                                Popular
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ) : null}

                      <div className="p-3 sm:p-4 pb-0 sm:pb-0">
                        {!hasImage ? (
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00896b] bg-[#ebf9f5] px-2.5 py-0.5 rounded-full">
                              {tool.badgeLabel ||
                                tool.subCategory?.name ||
                                tool.category?.name ||
                                'Calculator'}
                            </span>

                            {tool.isFeatured ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                                <Sparkles size={10} />
                                Popular
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        <h2 className="text-[15px] font-bold text-slate-900 group-hover:text-[#00896b] transition-colors line-clamp-1">
                          {tool.name}
                        </h2>

                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {tool.shortDescription ||
                            `Calculate ${tool.name} returns, interest & complete schedule accurately.`}
                        </p>
                      </div>
                    </div>

                    <div className="px-3 sm:px-4 pb-3 sm:pb-4 mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      {tool.calculatorType !== 'age' &&
                      tool.calculatorType !== 'percentage' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                          <Percent size={11} className="text-[#00896b]" />
                          Default: {eff.defaultRate}% p.a.
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500">
                          Instant Result
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#00896b] group-hover:translate-x-0.5 transition-transform">
                        Calculate
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Backend Pagination Controls (Clean URL, no ?page= query param) */}
        {pagination?.totalPages > 1 ? (
          <nav
            aria-label="Pagination"
            className="mt-5 flex items-center justify-center gap-1.5"
          >
            <button
              type="button"
              disabled={isLoading || pagination.page <= 1}
              onClick={() => handlePageChange(pagination.page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-[#00b386] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft size={14} />
              Prev
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                disabled={isLoading}
                onClick={() => handlePageChange(num)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  num === pagination.page
                    ? 'bg-[#00b386] text-white border-[#00b386]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#00b386]'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              disabled={isLoading || pagination.page >= pagination.totalPages}
              onClick={() => handlePageChange(pagination.page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-[#00b386] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight size={14} />
            </button>
          </nav>
        ) : null}
      </div>

      {/* Mobile Bottom-to-Top Filter Sheet */}
      <div
        className={`sm:hidden fixed inset-0 z-50 transition-opacity duration-300 ${
          isMobileFilterOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isMobileFilterOpen}
      >
        <div
          onClick={() => setIsMobileFilterOpen(false)}
          className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
        />

        <div
          className={`absolute inset-x-0 bottom-0 bg-white rounded-t-2xl shadow-2xl border-t border-slate-200 max-h-[82vh] flex flex-col transition-transform duration-300 ease-out ${
            isMobileFilterOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          {/* Sheet Drag Handle & Header */}
          <div className="pt-2.5 pb-3 px-4 border-b border-slate-100">
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-[#00896b]" />
                <h2 className="text-base font-bold text-slate-900">
                  Filter Calculators
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                aria-label="Close filter sheet"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Scrollable Filter Options */}
          <div className="p-4 overflow-y-auto space-y-5">
            {categories.length > 0 ? (
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Category
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/tools"
                    onClick={() => setIsMobileFilterOpen(false)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      !activeCategory
                        ? 'bg-[#00896b] text-white border-[#00896b]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    All Tools
                  </Link>
                  {categories.map((cat) => {
                    const isSelected = activeCategory?.slug === cat.slug;
                    return (
                      <Link
                        key={cat._id}
                        href={`/tools/${cat.slug}`}
                        onClick={() => setIsMobileFilterOpen(false)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          isSelected
                            ? 'bg-[#00896b] text-white border-[#00896b]'
                            : 'bg-slate-50 text-slate-700 border-slate-200'
                        }`}
                      >
                        {cat.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {visibleSubCategories.length > 0 ? (
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Calculator Type
                </h3>
                <div className="flex flex-wrap gap-2">
                  {visibleSubCategories.map((sc) => {
                    const catSlug =
                      sc.category?.slug || activeCategory?.slug || 'calculator';
                    const isSelected = activeSubCategory?.slug === sc.slug;
                    return (
                      <Link
                        key={sc._id}
                        href={`/tools/${catSlug}/${sc.slug}`}
                        onClick={() => setIsMobileFilterOpen(false)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                          isSelected
                            ? 'bg-[#ebf9f5] text-[#00896b] border-[#00b386]'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {sc.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Sticky Footer Actions */}
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3">
            <Link
              href="/tools"
              onClick={() => setIsMobileFilterOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100"
            >
              Reset All
            </Link>
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(false)}
              className="flex-1 py-2.5 px-4 rounded-lg text-xs font-bold text-white bg-[#00b386] hover:bg-[#009e76] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
