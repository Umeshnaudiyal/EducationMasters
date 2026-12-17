'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import GlobalLoader from '@/components/GlobalLoader';
import { API_BASE } from '@/utils/api';
import StatePortalShell from './StatePortalShell';
import { resolveCanonicalStateInfo, resolveStateTabData } from './statePortalConfig';
import {
  StateTabFeaturedBanner,
  formatEditorRichHtml,
  hasVisibleRichContent,
} from './StateTabContentBlocks';
import { CalendarDays, Briefcase, Ticket } from 'lucide-react';

export default function StateExamCalendarClient({ slug, initialProfile = null }) {
  const [profile, setProfile] = useState(initialProfile);
  const [loading, setLoading] = useState(!initialProfile);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    fetch(`${API_BASE}/states/public/${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json.data) {
          setProfile(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const stateDoc = useMemo(() => profile?.state || {}, [profile]);
  const stats = useMemo(() => profile?.stats || {}, [profile]);
  const stateInfo = resolveCanonicalStateInfo(slug, stateDoc);
  const stateName = stateInfo.name;
  const resolvedSlug = stateInfo.slug;

  const calendarTab = useMemo(
    () => resolveStateTabData(stateDoc, 'exam_calendar'),
    [stateDoc]
  );

  const hasTop = hasVisibleRichContent(calendarTab.top_description);
  const hasBottom = hasVisibleRichContent(calendarTab.bottom_description);
  const hasBanner = Boolean(calendarTab.featured_image);

  return (
    <StatePortalShell
      slug={slug}
      activeTab="exam-calendar"
      stateData={stateDoc}
      stats={stats}
      customTitle={calendarTab.title}
      customSubtitle={calendarTab.subtitle}
    >
      {loading && !hasTop && !hasBottom && !hasBanner ? (
        <GlobalLoader
          text={`Loading ${stateName} Exam Calendar...`}
          subtext="Fetching upcoming exam schedule and key recruitment dates"
          minHeight="min-h-[320px]"
        />
      ) : hasBanner || hasTop || hasBottom ? (
        <div className="space-y-5">
          <StateTabFeaturedBanner
            image={calendarTab.featured_image}
            alt={calendarTab.title || `${stateName} Exam Calendar`}
          />

          {hasTop && (
            <div
              className="state-about-editor-content"
              dangerouslySetInnerHTML={{
                __html: formatEditorRichHtml(calendarTab.top_description),
              }}
            />
          )}

          {hasBottom && (
            <section
              className={
                hasTop ? 'pt-5 border-t border-slate-200/80 state-about-editor-content' : 'state-about-editor-content'
              }
              dangerouslySetInnerHTML={{
                __html: formatEditorRichHtml(calendarTab.bottom_description),
              }}
            />
          )}
        </div>
      ) : (
        <div className="py-12 px-4 text-center space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50">
          <CalendarDays size={34} className="mx-auto text-amber-500" />
          <h2 className="text-base font-bold text-slate-900">
            {stateName} Exam Calendar 2026 Coming Soon
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Official {stateName} PSC and Subordinate Board exam schedule updates will be published here. Meanwhile, explore active jobs and admit cards.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Link
              href={`/state/${resolvedSlug}/jobs`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition"
            >
              <Briefcase size={13} />
              <span>View {stateName} Jobs</span>
            </Link>
            <Link
              href={`/state/${resolvedSlug}/admit-cards`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold rounded-lg transition"
            >
              <Ticket size={13} />
              <span>Admit Cards</span>
            </Link>
          </div>
        </div>
      )}
    </StatePortalShell>
  );
}

