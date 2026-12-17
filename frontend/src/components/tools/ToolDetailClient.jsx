'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { buildFaqSchemaFromItemsAndHtml } from '@/utils/seo';
import InteractiveCalculatorWidget from './InteractiveCalculatorWidget';

export default function ToolDetailClient({
  category,
  subCategory,
  tool,
  sidebar = { moreInSubCategory: [], otherUsefulTools: [] },
}) {
  const [openFaqMap, setOpenFaqMap] = useState({ 0: true });

  const moreInSubCategory = sidebar?.moreInSubCategory || [];
  const otherUsefulTools = sidebar?.otherUsefulTools || [];
  const faqs = Array.isArray(tool?.faqs)
    ? tool.faqs.filter((f) => f?.question && f?.answer)
    : [];
  const faqSchema = buildFaqSchemaFromItemsAndHtml({
    faqs,
    htmlBlocks: tool?.content ? [tool.content] : [],
  });
  const hasEditorialOrFaq = Boolean(tool?.content) || faqs.length > 0;

  return (
    <main className="min-h-screen bg-[#f8fafc] pb-8">
      {faqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      ) : null}
      <div className="max-w-[1320px] mx-auto px-2 sm:px-6 pt-3 sm:pt-4">
        {/* Compact Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-2"
        >
          <Link href="/" className="hover:text-[#0b63b6] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/tools" className="hover:text-[#0b63b6] transition-colors">
            Tools
          </Link>
          {category ? (
            <>
              <span>/</span>
              <Link
                href={`/tools/${category.slug}`}
                className="hover:text-[#0b63b6] transition-colors"
              >
                {category.name}
              </Link>
            </>
          ) : null}
          {subCategory && category && tool?.slug !== subCategory.slug ? (
            <>
              <span>/</span>
              <Link
                href={`/tools/${category.slug}/${subCategory.slug}`}
                className="hover:text-[#0b63b6] transition-colors"
              >
                {subCategory.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="font-semibold text-slate-800 truncate">
            {tool?.name}
          </span>
        </nav>

        {/* Compact Page Title */}
        <header className="mb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {tool?.name}
            </h1>
            {tool?.badgeLabel ? (
              <span className="text-[11px] font-bold text-[#00896b] bg-[#ebf9f5] px-2.5 py-0.5 rounded-full">
                {tool.badgeLabel}
              </span>
            ) : null}
          </div>
          {tool?.shortDescription ? (
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
              {tool.shortDescription}
            </p>
          ) : null}
        </header>

        {/* Main 8/4 Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
          {/* Left Main Content */}
          <div className="lg:col-span-8 space-y-4 min-w-0">
            <InteractiveCalculatorWidget tool={tool} />

            {/* Unified Editorial Guide + SingleArticle-style FAQs Container */}
            {hasEditorialOrFaq ? (
              <article className="bg-white border border-slate-200 rounded-lg sm:rounded-xl p-3 sm:p-5 shadow-xs space-y-4">
                {tool?.content ? (
                  <div
                    className="state-about-editor-content tool-editor-green-table overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: tool.content }}
                  />
                ) : null}

                {faqs.length > 0 ? (
                  <section
                    className={
                      tool?.content ? 'pt-4 border-t border-slate-200' : ''
                    }
                  >
                    <div className="flex items-center gap-2 pb-2 mb-0.5 border-b border-slate-100">
                      <div className="inline-flex items-center justify-center w-5 h-5 rounded bg-gradient-to-br from-amber-400 to-orange-500 text-white font-black text-[9px] shadow-2xs shrink-0 select-none">
                        QA
                      </div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                        Frequently Asked Questions
                      </h2>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {faqs.map((faq, idx) => {
                        const isOpen = Boolean(openFaqMap[idx]);
                        const questionText =
                          String(faq.question || '')
                            .replace(/^(?:Q\d*|Question)\s*[:.\-]\s*/i, '')
                            .trim() || faq.question;
                        const answerText =
                          String(faq.answer || '')
                            .replace(/^(?:A|Ans|Answer)\s*[:.\-]\s*/i, '')
                            .trim() || faq.answer;

                        return (
                          <div key={idx} className="transition-colors">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenFaqMap((prev) => ({
                                  ...prev,
                                  [idx]: !prev[idx],
                                }))
                              }
                              aria-expanded={isOpen}
                              className="w-full py-2.5 flex items-center justify-between text-left group cursor-pointer gap-2.5 transition-colors"
                            >
                              <span
                                className={`text-sm sm:text-base font-bold transition-colors leading-snug ${
                                  isOpen
                                    ? 'text-blue-600'
                                    : 'text-slate-900 group-hover:text-blue-600'
                                }`}
                              >
                                <span className="font-bold mr-1.5">Q:</span>
                                {questionText}
                              </span>
                              <span className="shrink-0 p-0.5 text-slate-400 group-hover:text-slate-700 transition-colors">
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform duration-200 ${
                                    isOpen ? 'rotate-180 text-blue-600' : ''
                                  }`}
                                />
                              </span>
                            </button>

                            {isOpen ? (
                              <div className="pb-3 pt-0 text-slate-700 text-sm sm:text-base leading-relaxed font-normal">
                                {/<[a-z][\s\S]*>/i.test(answerText) ? (
                                  <div
                                    className="state-about-editor-content"
                                    dangerouslySetInnerHTML={{ __html: answerText }}
                                  />
                                ) : (
                                  <p className="whitespace-pre-line">{answerText}</p>
                                )}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null}
              </article>
            ) : null}
          </div>

          {/* Strict Minimal Right Sidebar: ONLY Sub-Category Siblings & Other Useful Calculators */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
            {subCategory && moreInSubCategory.length > 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg sm:rounded-xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                  <h2 className="text-sm font-bold text-slate-900">
                    More {subCategory.name} Calculators
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {moreInSubCategory.map((item) => (
                    <Link
                      key={item._id}
                      href={item.publicUrl}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-medium text-slate-700 hover:text-[#00896b] hover:bg-[#ebf9f5]/40 transition-colors"
                    >
                      <span className="truncate">{item.name}</span>
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-slate-400"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}

            {otherUsefulTools.length > 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg sm:rounded-xl overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                  <h2 className="text-sm font-bold text-slate-900">
                    Other Useful Calculators
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {otherUsefulTools.map((item) => (
                    <Link
                      key={item._id}
                      href={item.publicUrl}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-medium text-slate-700 hover:text-[#00896b] hover:bg-[#ebf9f5]/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="truncate">{item.name}</div>
                        {item.subCategory?.name ? (
                          <span className="text-[10px] font-semibold text-slate-400">
                            {item.subCategory.name}
                          </span>
                        ) : null}
                      </div>
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-slate-400"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      </div>
    </main>
  );
}
