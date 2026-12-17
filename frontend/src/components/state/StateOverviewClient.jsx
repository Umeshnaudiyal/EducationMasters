'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import GlobalLoader from '@/components/GlobalLoader';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';
import StatePortalShell from './StatePortalShell';
import {
  isValidStateInfo,
  resolveCanonicalStateInfo,
  resolveStateTabData,
} from './statePortalConfig';
import { ChevronDown, ChevronUp, MapPin, Landmark, Clock } from 'lucide-react';

export default function StateOverviewClient({ slug, initialProfile = null }) {
  const [data, setData] = useState(initialProfile);
  const [loading, setLoading] = useState(!initialProfile);
  const [error, setError] = useState('');
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let isMounted = true;
    async function fetchProfile() {
      try {
        if (!initialProfile) setLoading(true);
        const res = await fetch(`${API_BASE}/states/public/${encodeURIComponent(slug)}`);
        const json = await res.json();
        if (isMounted) {
          if (json?.success && json.data) {
            setData(json.data);
            setError('');
          } else if (!initialProfile) {
            setError(json?.message || 'State profile information not found');
          }
        }
      } catch (err) {
        console.error('Error fetching state overview:', err);
        if (isMounted && !initialProfile) {
          setError('Failed to load state profile. Please try again.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchProfile();
    return () => {
      isMounted = false;
    };
  }, [slug, initialProfile]);

  const state = useMemo(() => data?.state || {}, [data]);
  const stateInfo = resolveCanonicalStateInfo(slug, state);
  const stateName = stateInfo.name;

  const stats = data?.stats || {
    jobs: 0,
    admitCards: 0,
    results: 0,
    mcqs: 0,
    articles: 0,
    syllabuses: 0,
    districts: 0,
  };
  const districts = useMemo(() => data?.districts || [], [data]);

  const highlightRows = useMemo(() => {
    const rows = [{ label: 'State Name', value: stateName }];
    if (isValidStateInfo(state.capital, ['capital city', 'capital'])) {
      rows.push({ label: 'Capital', value: state.capital });
    }
    if (isValidStateInfo(state.chief_minister, ['hon’ble cm', "hon'ble cm", 'honble cm', 'cm', 'chief minister'])) {
      rows.push({ label: 'Chief Minister', value: state.chief_minister });
    }
    if (isValidStateInfo(state.governor, ['hon’ble governor', "hon'ble governor", 'honble governor', 'governor'])) {
      rows.push({ label: 'Governor', value: state.governor });
    }
    const distCount = districts.length > 0 ? districts.length : Number(state.districts_count) || null;
    if (distCount) {
      rows.push({ label: 'Total Districts', value: `${distCount} Districts` });
    }
    if (isValidStateInfo(state.population, ['8.45+ cr', 'population'])) {
      rows.push({ label: 'Population', value: state.population });
    }
    if (isValidStateInfo(state.land_area, ['land area', 'area'])) {
      rows.push({ label: 'Geographical Area', value: state.land_area });
    }
    return rows;
  }, [stateName, state, districts.length]);

  const lastUpdatedLabel = useMemo(() => {
    const candidates = [
      state.updatedAt,
      state.updated_at,
      state.createdAt,
      state.created_at,
      data?.jobs?.[0]?.updatedAt || data?.jobs?.[0]?.createdAt || data?.jobs?.[0]?.created_at,
      data?.admitCards?.[0]?.updatedAt || data?.admitCards?.[0]?.createdAt || data?.admitCards?.[0]?.created_at,
      data?.results?.[0]?.updatedAt || data?.results?.[0]?.createdAt || data?.results?.[0]?.created_at,
      data?.articles?.[0]?.updatedAt || data?.articles?.[0]?.createdAt || data?.articles?.[0]?.created_at,
      data?.syllabuses?.[0]?.updatedAt || data?.syllabuses?.[0]?.createdAt || data?.syllabuses?.[0]?.created_at,
    ];
    let latestMs = 0;
    candidates.forEach((raw) => {
      if (!raw) return;
      const ms = new Date(raw).getTime();
      if (!isNaN(ms) && ms > latestMs) {
        latestMs = ms;
      }
    });
    if (!latestMs) return '';
    return new Date(latestMs).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, [state, data]);

  if (loading) {
    return (
      <StatePortalShell slug={slug} activeTab="overview">
        <GlobalLoader
          text={`Loading ${stateName} Overview...`}
          subtext="Fetching state highlights, key facts, and district profile"
          minHeight="min-h-[380px]"
        />
      </StatePortalShell>
    );
  }

  if (error) {
    return (
      <StatePortalShell slug={slug} activeTab="overview">
        <div className="py-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
            ✕
          </div>
          <h2 className="text-lg font-bold text-slate-900">{error}</h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            The state portal requested could not be found. Check the URL spelling or browse all jobs.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition"
          >
            Back to Home
          </Link>
        </div>
      </StatePortalShell>
    );
  }

  const rawAbout = state.about_state ? stripHtmlToPlainText(state.about_state) : '';
  const aboutText =
    rawAbout ||
    `${stateName} state overview including capital, administrative leadership, district structure, exam conducting bodies, and key recruitment portal highlights for 2026 aspirants.`;
  const TRUNCATE_LIMIT = 360;
  const hasLongAbout = aboutText.length > TRUNCATE_LIMIT;
  const shortAbout = hasLongAbout ? aboutText.slice(0, TRUNCATE_LIMIT).replace(/\s+\S*$/, '') : aboutText;

  const rawOverviewHtml = state.overview_content
    ? cleanHtmlContent(state.overview_content)
    : '';
  const overviewContentHtml = rawOverviewHtml
    ? rawOverviewHtml.replace(
      /<table\b[^>]*>[\s\S]*?<\/table>/gi,
      (tableHtml) =>
        `<div class="state-about-table-wrap"><div class="state-about-table-scroll">${tableHtml}</div></div>`
    )
    : '';
  const hasOverviewContent = Boolean(
    rawOverviewHtml &&
    (stripHtmlToPlainText(rawOverviewHtml).length > 0 || /<img\b/i.test(rawOverviewHtml))
  );

  const overviewTab = useMemo(() => resolveStateTabData(state, 'overview'), [state]);

  return (
    <StatePortalShell
      slug={slug}
      activeTab="overview"
      stateData={state}
      stats={stats}
      customTitle={overviewTab.title}
      customSubtitle={overviewTab.subtitle}
    >
      {/* 1. Clean Editorial State Summary */}
      <div className="border-l-[3px] border-[#0b63b6] pl-3 sm:pl-5 py-0.5 text-sm text-slate-700 leading-relaxed">
        <p>
          <strong className="text-slate-900">{stateName} Overview 2026:</strong>{' '}
          {isDescriptionExpanded || !hasLongAbout ? aboutText : `${shortAbout}...`}
          {hasLongAbout && (
            <button
              type="button"
              onClick={() => setIsDescriptionExpanded((p) => !p)}
              className="inline-flex items-center gap-0.5 font-bold text-[#0b63b6] hover:underline ml-1.5 cursor-pointer"
            >
              <span>{isDescriptionExpanded ? 'Read Less' : 'Read More'}</span>
              {isDescriptionExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
        </p>
      </div>

      {/* 2. Open Editorial State Highlights Table */}
      <section className="space-y-3">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
          <Landmark size={18} className="text-[#0b63b6] shrink-0" />
          <span>{stateName} 2026 Highlights</span>
        </h2>
        <div className="rounded-xl border border-slate-300/90 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#0b63b6] text-white border-b border-slate-300/90">
                  <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-bold uppercase tracking-wider text-[11px] sm:text-xs w-2/5 border-r border-white/20">
                    Particulars
                  </th>
                  <th className="py-2.5 sm:py-3 px-3 sm:px-4 text-left font-bold uppercase tracking-wider text-[11px] sm:text-xs">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {highlightRows.map((row) => (
                  <tr key={row.label} className="odd:bg-white even:bg-slate-50/65 hover:bg-blue-50/40 transition-colors">
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 font-semibold text-slate-700 border-r border-slate-200">
                      {row.label}
                    </td>
                    <td className="py-2.5 sm:py-3 px-3 sm:px-4 text-slate-900 font-medium">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {lastUpdatedLabel && (
          <p className="text-[11.5px] sm:text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
            <Clock size={12} className="text-slate-400 shrink-0" />
            <span>
              Last updated on <strong className="font-semibold text-slate-700">{lastUpdatedLabel}</strong>
            </span>
          </p>
        )}
      </section>

      {/* 3. Districts Overview */}
      {districts.length > 0 && (
        <section id="districts-section" className="space-y-2.5 pt-3 border-t border-slate-100">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="text-[#ea580c]" size={18} />
            <span>Districts of {stateName} ({districts.length})</span>
          </h2>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {districts.map((dist) => (
              <span
                key={dist._id || dist.name}
                className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0b63b6] font-medium text-xs rounded-md transition"
              >
                {dist.name}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* 4. Custom Rich About State Section (from State Page Content Rich Editor — hidden if empty) */}
      {hasOverviewContent && (
        <section className="space-y-3.5 pt-4 border-t border-slate-100">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
            <Landmark size={18} className="text-[#0b63b6] shrink-0" />
            <span>About {stateName}</span>
          </h2>
          <div
            className="state-about-editor-content"
            dangerouslySetInnerHTML={{ __html: overviewContentHtml }}
          />
        </section>
      )}
    </StatePortalShell>
  );
}
