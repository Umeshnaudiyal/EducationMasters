'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock } from 'lucide-react';
import { getImageUrl } from '@/utils/image';

export function formatMobileListingDate(dateStr, fallback = 'Updated') {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime())
      ? String(dateStr)
      : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return fallback;
  }
}

export function resolveListingStateName(item, fallback = 'All India') {
  if (!item) return fallback;
  if (typeof item.state === 'object' && item.state?.name) return item.state.name;
  if (typeof item.state === 'string' && item.state.trim()) return item.state.trim();
  if (typeof item.location === 'string' && item.location.trim()) return item.location.trim();
  return fallback;
}

function CardMediaThumb({ media, title, fallbackImg, badgeLabel }) {
  const resolvedUrl = getImageUrl(media, '');
  const [imgFailed, setImgFailed] = useState(false);

  if (resolvedUrl && !imgFailed) {
    return (
      <img
        src={resolvedUrl}
        alt={title}
        className="w-full h-full object-cover"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 via-blue-50/60 to-indigo-50/50 flex flex-col items-center justify-center p-2 gap-1">
      <div className="w-8 h-8 rounded-lg bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center p-1.5">
        <img src={fallbackImg} alt={badgeLabel} className="w-full h-full object-contain" />
      </div>
      <span className="text-[8.5px] font-bold uppercase tracking-wider text-[#0b63b6] truncate max-w-full px-1">
        {badgeLabel}
      </span>
    </div>
  );
}

/**
 * Premium Mobile-only List View Card:
 * - Image on the left
 * - 2-line truncated title + meta/footer content on the right
 * - Description intentionally omitted
 */
export default function StateMobileListingCard({
  href = '#',
  media = null,
  fallbackImg = '/job-search.png',
  badgeLabel = 'Update',
  title = '',
  metaPrimary = '',
  stateName = '',
  datePrefix = 'Date:',
  scheduleDate = '',
  ctaLabel = 'View',
}) {
  return (
    <article className="rounded-lg border border-slate-200/90 bg-white p-2.5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] hover:border-blue-300/80 transition-all flex items-stretch gap-3">
      <Link
        href={href}
        className="w-[104px] h-[84px] rounded-md overflow-hidden border border-slate-200/80 bg-slate-50 shrink-0 relative block self-center shadow-2xs"
      >
        <CardMediaThumb
          media={media}
          title={title}
          fallbackImg={fallbackImg}
          badgeLabel={badgeLabel}
        />
      </Link>

      <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5 py-0.5">
        <div className="min-w-0">
          <Link href={href} className="block">
            <h3 className="line-clamp-2 text-[13px] font-bold text-slate-900 leading-[1.32] tracking-tight">
              {title}
            </h3>
          </Link>

          <div className="mt-1 flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 min-w-0">
            {metaPrimary && (
              <span className="text-slate-700 truncate max-w-[140px]">{metaPrimary}</span>
            )}
            {metaPrimary && stateName && <span className="text-slate-300 shrink-0">&bull;</span>}
            {stateName && (
              <span className="text-[#0b63b6] shrink-0 truncate">{stateName}</span>
            )}
          </div>
        </div>

        <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[10.5px]">
          <span className="inline-flex items-center gap-1 text-slate-500 font-medium min-w-0 truncate">
            <CalendarClock size={11} className="text-slate-400 shrink-0" />
            <span className="truncate">
              {datePrefix} <strong className="text-slate-900 font-bold">{scheduleDate}</strong>
            </span>
          </span>

          <Link
            href={href}
            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-blue-50/90 hover:bg-blue-100 text-[#0b63b6] font-bold shrink-0 transition-colors"
          >
            <span>{ctaLabel}</span>
            <ArrowRight size={10} />
          </Link>
        </div>
      </div>
    </article>
  );
}
