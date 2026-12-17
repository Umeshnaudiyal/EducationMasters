'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, BookOpen, ShieldCheck, Award } from 'lucide-react';

/**
 * NativeAdFallback Component
 *
 * Rendered when Google AdSense has no inventory (unfilled) or when ad blockers are active.
 * Guarantees that NO ad slot ever displays an awkward, ugly blank space.
 * Matches exact slot dimensions (Leaderboard 728x90, Square 300x250, Skyscraper 160x600, Billboard 970x250).
 */
export default function NativeAdFallback({
  dimensions = '728 x 90',
  formatName = 'Sponsored Update',
  className = '',
  minHeight = 'auto',
  style = {},
  compact = false,
}) {
  const isLeaderboard =
    dimensions.includes('728 x 90') ||
    dimensions.includes('1200 x') ||
    dimensions.includes('Leaderboard') ||
    compact;

  const isSquare =
    dimensions.includes('300 x 250') ||
    dimensions.includes('336 x 280') ||
    dimensions.includes('Square') ||
    dimensions.includes('Rectangle');

  const isLeft160x400 =
    dimensions.includes('160 x 400') ||
    dimensions.includes('160x400');

  const isSkyscraper =
    isLeft160x400 ||
    dimensions.includes('160 x 600') ||
    dimensions.includes('300 x 600') ||
    dimensions.includes('Skyscraper');

  const isBillboard =
    dimensions.includes('970 x 250') ||
    dimensions.includes('Billboard');

  // =========================================================================
  // 1. HORIZONTAL LEADERBOARD / IN-FEED BANNER (728 x 90, 1200 x 120)
  // =========================================================================
  if (isLeaderboard && !isSquare && !isSkyscraper) {
    return (
      <div
        className={`w-full bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl p-3 sm:p-4 border border-blue-900/60 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-left transition hover:border-blue-700 ${className}`}
        style={{ minHeight: minHeight !== 'auto' ? minHeight : undefined, ...style }}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-[9px] font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded border border-blue-400/30">
                Aspirant Alert
              </span>
              <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
                Education Masters 2026-27
              </span>
            </div>
            <h4 className="text-xs sm:text-sm font-bold text-white truncate">
              Crack Central &amp; State Competitive Exams with 100% Free Mock Tests
            </h4>
            <p className="text-[10.5px] text-slate-300 line-clamp-1">
              Bilingual Test Series, Instant Scorecard, State Rankings &amp; Verified Question Banks.
            </p>
          </div>
        </div>

        <Link
          href="/mock-tests"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0 shadow-xs transition whitespace-nowrap"
        >
          <span>Start Free Test</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  // =========================================================================
  // 2. VERTICAL SKYSCRAPER (160 x 400, 160 x 600, 300 x 600)
  // =========================================================================
  if (isSkyscraper) {
    const resolvedHeight = isLeft160x400 ? '400px' : minHeight !== 'auto' ? minHeight : '600px';
    return (
      <div
        className={`${isLeft160x400 ? 'w-[160px] h-[400px] mx-auto p-2.5' : 'w-full p-3.5'} bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl border border-blue-900/60 shadow-xs flex flex-col justify-between text-center transition hover:border-blue-700 overflow-hidden ${className}`}
        style={
          isLeft160x400
            ? { width: '160px', height: '400px', minHeight: '400px', ...style }
            : { minHeight: resolvedHeight, ...style }
        }
      >
        <div className={isLeft160x400 ? 'space-y-2' : 'space-y-3'}>
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-[9px] font-bold text-blue-300 uppercase tracking-wider mx-auto">
            <Sparkles className="w-3 h-3 text-amber-400" />
            Verified Portal
          </div>

          <div>
            <h4 className="text-xs font-bold text-white leading-tight">
              Education Masters Prep Network
            </h4>
            {!isLeft160x400 && (
              <p className="text-[10px] text-slate-400 mt-1">
                India&apos;s Premier Career &amp; Exam Ecosystem
              </p>
            )}
          </div>

          <div className="w-full h-px bg-slate-800 my-1.5" />

          {/* Value Highlights */}
          <div className="space-y-1.5 text-left text-[10.5px]">
            <div className="bg-slate-800/60 p-1.5 rounded-lg border border-slate-700/60 flex items-start gap-1.5">
              <span className="text-emerald-400 text-xs mt-0.5 font-bold">✓</span>
              <div>
                <strong className="text-white block text-[10px] leading-tight">Free CBT Mock Tests</strong>
                <span className="text-slate-400 text-[9px]">Bilingual (Eng + Hindi)</span>
              </div>
            </div>

            <div className="bg-slate-800/60 p-1.5 rounded-lg border border-slate-700/60 flex items-start gap-1.5">
              <span className="text-sky-400 text-xs mt-0.5 font-bold">✓</span>
              <div>
                <strong className="text-white block text-[10px] leading-tight">Top Coaching Hub</strong>
                <span className="text-slate-400 text-[9px]">Direct institute callbacks</span>
              </div>
            </div>

            {!isLeft160x400 && (
              <div className="bg-slate-800/60 p-2 rounded-lg border border-slate-700/60 flex items-start gap-2">
                <span className="text-amber-400 text-xs mt-0.5 font-bold">✓</span>
                <div>
                  <strong className="text-white block text-[10.5px]">Admit Cards &amp; Results</strong>
                  <span className="text-slate-400 text-[9.5px]">Daily 100% verified alerts</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
          <Link
            href="/mock-tests"
            className="block w-full py-1.5 px-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] rounded-lg transition shadow-xs text-center"
          >
            Practice Tests →
          </Link>
          <span className="text-[8.5px] text-slate-500 block uppercase tracking-wider">
            Sponsored Alert
          </span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. SQUARE / RECTANGLE (300 x 250, 336 x 280)
  // =========================================================================
  if (isSquare) {
    return (
      <div
        className={`w-full bg-gradient-to-b from-slate-900 to-blue-950 text-white rounded-xl p-4 border border-blue-900/60 shadow-xs flex flex-col justify-between text-left transition hover:border-blue-700 ${className}`}
        style={{ minHeight: minHeight !== 'auto' ? minHeight : '250px', ...style }}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded border border-emerald-400/20">
              Coaching Directory
            </span>
            <span className="text-[9px] text-slate-400 font-mono">Verified 2026</span>
          </div>

          <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
            Find Best Coaching Institutes for IAS, SSC, NEET &amp; JEE
          </h4>

          <p className="text-[11px] text-slate-300 leading-relaxed">
            Compare verified fees, batch timings, student ratings, and request direct callbacks from official faculty.
          </p>
        </div>

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
          <Link
            href="/institutes"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition shadow-xs"
          >
            <span>Explore Institutes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <span className="text-[9px] text-slate-400 font-medium">Free Counseling</span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. LARGE BILLBOARD (970 x 250) OR DEFAULT WIDE BANNER
  // =========================================================================
  return (
    <div
      className={`w-full bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-2xl p-5 sm:p-6 border border-blue-900/60 shadow-xs flex flex-col md:flex-row items-center justify-between gap-5 text-left transition hover:border-blue-700 ${className}`}
      style={{ minHeight: minHeight !== 'auto' ? minHeight : undefined, ...style }}
    >
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-bold tracking-wider uppercase border border-blue-400/30">
          <Award className="w-3.5 h-3.5 text-amber-400" />
          Education Masters Career Ecosystem 2026-27
        </div>
        <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
          Supercharge Your Exam Preparation with 100+ Free Online CBT Mock Tests
        </h3>
        <p className="text-xs text-slate-300 leading-relaxed">
          Comprehensive bilingual question papers, section-wise analysis, instant scorecard, and direct coaching admissions across 25+ states in India.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-2.5 shrink-0 w-full md:w-auto">
        <Link
          href="/mock-tests"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold shadow-xs transition"
        >
          <span>Explore Mock Tests</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/institutes"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold border border-slate-700 transition"
        >
          <span>Browse Institutes</span>
        </Link>
      </div>
    </div>
  );
}

