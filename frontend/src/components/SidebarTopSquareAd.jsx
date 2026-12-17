'use client';

import React from 'react';
import DynamicAdSlot from '@/components/DynamicAdSlot';

/**
 * SidebarTopSquareAd Component
 * High-visibility square ad space positioned at the very top of the right section
 * right above the "Jobs Expiring Soon" widget.
 *
 * Connected to DynamicAdSlot with slotKey="sidebar_top_square".
 * Displays the default static verified career alert card until an admin
 * configures and activates a dynamic image banner or custom script.
 */
export default function SidebarTopSquareAd({ className = '' }) {
  return (
    <div className={`w-full ${className}`}>
      <DynamicAdSlot
        slotKey="sidebar_top_square"
        dimensions="300 x 250"
        formatName="Right Sidebar Top Square"
        minHeight="250px"
        className="w-full"
      >
        {/* Default Static Square Ad matching website aesthetics */}
        <div className="w-full bg-slate-900 text-white rounded-lg p-3.5 border border-slate-800 shadow-2xs relative overflow-hidden text-center group">
          {/* Subtle sponsored header disclosure */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
            <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">
              Sponsored Ad
            </span>
            <span className="text-[9px] font-mono font-medium text-slate-400 bg-slate-800/80 px-1.5 py-0.5 rounded">
              300 x 250
            </span>
          </div>

          <div className="space-y-2.5 py-1">
            <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
              Latest Government Exam &amp; Career Updates 2026
            </h4>
            <div className="w-full h-24 bg-gradient-to-b from-blue-950 to-slate-900 rounded border border-blue-900/50 flex items-center justify-center p-2.5">
              <span className="text-[11px] text-blue-200 font-medium leading-tight text-center">
                100% Verified Job Alerts, Syllabus &amp; Preparation
              </span>
            </div>
            <p className="text-[10px] text-slate-300 line-clamp-1">
              Daily Sarkari Result, Hall Tickets &amp; Free Study Materials
            </p>
            <a
              href="https://educationmasters.in"
              target="_blank"
              rel="noreferrer"
              className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3 rounded transition shadow-2xs no-underline text-center"
            >
              Explore Updates →
            </a>
          </div>
        </div>
      </DynamicAdSlot>
    </div>
  );
}
