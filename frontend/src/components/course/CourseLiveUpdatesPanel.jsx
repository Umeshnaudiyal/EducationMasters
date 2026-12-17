'use client';

import React, { useState } from 'react';
import { ChevronDown, RefreshCw, ExternalLink } from 'lucide-react';
import { resolveCourseYearTokens } from '@/utils/courseGuideConfig';

const UPDATES_PAGE_SIZE = 10;

export default function CourseLiveUpdatesPanel({
  liveNews = [],
  courseName = '',
  globalYear = '2026',
}) {
  const [expandedMap, setExpandedMap] = useState({});
  const [visibleCount, setVisibleCount] = useState(UPDATES_PAGE_SIZE);

  const toggleExpand = (idx) => {
    setExpandedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  if (!Array.isArray(liveNews) || liveNews.length === 0) {
    return (
      <div className="rounded-xl border border-rose-100 bg-gradient-to-b from-rose-50/40 to-white p-6 sm:p-8 text-center shadow-2xs space-y-2">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
          <span className="relative flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-600" />
          </span>
        </div>
        <h3 className="text-base font-bold text-slate-900">No Live Updates Posted Yet</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Stay tuned for breaking exam announcements, schedule revisions, and live updates for{' '}
          {courseName || 'this course'}.
        </p>
      </div>
    );
  }

  const latestItem = liveNews[0];
  const visibleItems = liveNews.slice(0, visibleCount);
  const remainingCount = Math.max(0, liveNews.length - visibleItems.length);

  return (
    <div className="rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-6 shadow-2xs space-y-4 sm:space-y-5">
      {/* Live Top Strip */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 gap-3">
        <div className="flex items-center flex-wrap gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white uppercase tracking-wider shadow-2xs">
            <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
          {latestItem?.time && (
            <span className="text-xs font-semibold text-slate-500">
              {resolveCourseYearTokens(latestItem.time, globalYear)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => typeof window !== 'undefined' && window.location.reload()}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-[#0b63b6] cursor-pointer transition"
          title="Refresh Live Updates"
        >
          <RefreshCw size={12} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Featured Latest Headline */}
      {latestItem?.title && (
        <div className="pb-1">
          {latestItem.link ? (
            <a
              href={latestItem.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-base sm:text-lg font-extrabold leading-snug text-[#0b63b6] hover:underline transition"
            >
              {resolveCourseYearTokens(latestItem.title, globalYear)}
            </a>
          ) : (
            <h2 className="text-base sm:text-lg font-extrabold leading-snug text-[#0b63b6]">
              {resolveCourseYearTokens(latestItem.title, globalYear)}
            </h2>
          )}
        </div>
      )}

      {/* Chronological Vertical Timeline */}
      <div className="relative pl-5 sm:pl-7 border-l-2 border-slate-200/90 space-y-5 pt-1">
        {visibleItems.map((item, idx) => {
          const isExpanded = Boolean(expandedMap[idx]);
          return (
            <div key={item.clientId || idx} className="relative group">
              {/* Crimson Dot on Timeline Axis */}
              <span className="absolute -left-[27px] sm:-left-[35px] top-4 h-3.5 w-3.5 rounded-full border-2 border-white bg-rose-600 shadow-2xs" />

              <div className="rounded-xl sm:rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-blue-200 p-3.5 sm:p-5 shadow-2xs transition-all">
                <div className="mb-1.5 text-xs font-bold text-rose-600">
                  {resolveCourseYearTokens(item.time || 'JUST NOW', globalYear)}
                </div>

                <h3 className="text-sm sm:text-base font-bold leading-snug text-slate-900">
                  {resolveCourseYearTokens(item.title, globalYear)}
                </h3>

                {item.description && (
                  <div className="mt-2.5">
                    {isExpanded && (
                      <p className="text-xs sm:text-sm leading-relaxed text-slate-700 border-t border-slate-200/80 pt-2.5 mb-2.5">
                        {resolveCourseYearTokens(item.description, globalYear)}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleExpand(idx)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-[#0b63b6] cursor-pointer transition"
                    >
                      <span>{isExpanded ? 'Show less' : 'Read more details'}</span>
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                )}

                {item.link && (
                  <div className="mt-3 border-t border-slate-100 pt-2.5">
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0b63b6] hover:underline"
                    >
                      <span>Official Link</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination / Load More */}
      {remainingCount > 0 && (
        <div className="pt-2 border-t border-slate-100 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + UPDATES_PAGE_SIZE)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 px-5 py-2.5 text-xs font-bold text-[#0b63b6] cursor-pointer transition"
          >
            <span>Load More Updates ({remainingCount} Remaining)</span>
            <ChevronDown size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

