'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getImageUrl } from '@/utils/image';
import { API_BASE } from '@/utils/api';

const formatShortExpiryDate = (dateStr, fallback = 'Open') => {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime())
      ? dateStr
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

/**
 * Shared right-sidebar tabbed widget:
 * - "Jobs Expiring Soon" (up to 6 upcoming deadlines with thumbnails & dates)
 * - "MCQ Practice" CTA card
 */
export default function ExpiringJobsSidebarWidget({
  initialExpiringJobs = null,
  stateSlug = '',
  emptyMessage = 'No jobs expiring in the next 30 days.',
  mcqTitle = 'GK & Exam MCQs',
  mcqDescription = 'Practice subject-wise objective questions for competitive exams.',
  mcqHref = '/mcq-questions',
  mcqCtaLabel = 'Start Practice',
}) {
  const [sidebarTab, setSidebarTab] = useState('expiring');
  const [expiringJobs, setExpiringJobs] = useState(
    Array.isArray(initialExpiringJobs) ? initialExpiringJobs : []
  );

  useEffect(() => {
    if (Array.isArray(initialExpiringJobs)) return;
    let cancelled = false;
    const query = stateSlug
      ? `limit=6&days=30&state=${encodeURIComponent(stateSlug)}`
      : 'limit=6&days=30';

    fetch(`${API_BASE}/jobs/expiring-soon?${query}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && Array.isArray(json.data)) {
          setExpiringJobs(json.data);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [stateSlug, initialExpiringJobs]);

  const viewAllHref = stateSlug
    ? `/jobs-expiring-in-30-days?state=${encodeURIComponent(stateSlug)}`
    : '/jobs-expiring-in-30-days';

  return (
    <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl overflow-hidden">
      <div className="flex items-center border-b border-slate-200/80 bg-slate-100/70">
        <button
          type="button"
          onClick={() => setSidebarTab('expiring')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold transition cursor-pointer ${
            sidebarTab === 'expiring'
              ? 'bg-white text-[#0b63b6] border-b-2 border-[#0b63b6]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Jobs Expiring Soon
        </button>
        <button
          type="button"
          onClick={() => setSidebarTab('mcq')}
          className={`flex-1 py-2.5 px-3 text-center text-xs font-bold transition cursor-pointer ${
            sidebarTab === 'mcq'
              ? 'bg-white text-[#0b63b6] border-b-2 border-[#0b63b6]'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          MCQ Practice
        </button>
      </div>

      <div className="p-4 bg-white">
        {sidebarTab === 'expiring' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
              <span className="font-semibold text-slate-700">
                {expiringJobs.length} Expiring in 30 Days
              </span>
              <Link href={viewAllHref} className="text-[#0b63b6] font-bold hover:underline">
                View All
              </Link>
            </div>

            {expiringJobs.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {expiringJobs.map((item) => (
                  <Link
                    key={item._id}
                    href={`/job/${item.slug || item._id}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5 group"
                  >
                    <div className="w-16 h-12 rounded-lg border border-slate-200 overflow-hidden bg-slate-50 shrink-0">
                      <img
                        src={getImageUrl(item.featured_media || item.image)}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fallback) {
                            e.currentTarget.dataset.fallback = 'true';
                            e.currentTarget.src = '/job-search.png';
                          }
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-slate-800 group-hover:text-[#0b63b6] line-clamp-2 leading-snug">
                        {item.title}
                      </h4>
                      <span className="text-[10.5px] text-slate-500 mt-0.5 block">
                        Last Date: {formatShortExpiryDate(item.app_ends)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-3 text-center">{emptyMessage}</p>
            )}
          </div>
        ) : (
          <div className="text-center py-3 space-y-2.5">
            <p className="font-bold text-slate-900 text-sm">{mcqTitle}</p>
            <p className="text-xs text-slate-500 leading-relaxed">{mcqDescription}</p>
            <Link
              href={mcqHref}
              className="inline-flex items-center gap-1.5 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold px-4 py-2 rounded-lg transition"
            >
              <span>{mcqCtaLabel}</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

