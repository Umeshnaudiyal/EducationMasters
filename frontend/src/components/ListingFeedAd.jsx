'use client';

import React from 'react';
import Link from 'next/link';
import DynamicAdSlot from '@/components/DynamicAdSlot';

/**
 * Reusable In-Feed Listing Ad Banner
 *
 * Placed before the 1st card, after the 5th card, and every 7 continuous cards.
 * If dynamic carousel or AdSense code is active for `listing_in_feed`, it renders dynamically.
 * Otherwise, it shows a clean, native education alert banner.
 */
export default function ListingFeedAd({ position = 'feed', className = '' }) {
  return (
    <div className={`w-full my-5 first:mt-2 last:mb-2 ${className}`} data-ad-position={position}>
      <DynamicAdSlot
        slotKey="listing_in_feed"
        dimensions="800 x 120"
        formatName="In-Feed Sponsored Carousel / Banner"
        minHeight="120px"
      >
        {/* Default Static Fallback Banner */}
        <div className="w-full bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-sm p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs border border-slate-800 transition hover:border-blue-900">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 bg-blue-600 text-white font-bold rounded-sm flex items-center justify-center text-xl shadow-xs shrink-0">
              📢
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-amber-400 tracking-wider uppercase bg-amber-400/10 px-1.5 py-0.5 rounded-xs">
                  Sponsored Alert
                </span>
                <span className="text-[10px] text-slate-400">Featured Career Opportunity</span>
              </div>
              <h4 className="text-sm sm:text-base font-bold text-white mt-1 truncate">
                Prepare for Upcoming Central &amp; State Govt Exams 2026
              </h4>
              <p className="text-xs text-slate-300 line-clamp-1 mt-0.5">
                Join 150,000+ aspirants for daily free mock tests, syllabus breakdowns, and cut-off alerts.
              </p>
            </div>
          </div>
          <Link
            href="/mock-tests"
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-5 py-2.5 rounded-sm transition shrink-0 shadow-xs text-center whitespace-nowrap"
          >
            Practice Tests &rarr;
          </Link>
        </div>
      </DynamicAdSlot>
    </div>
  );
}
