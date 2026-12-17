'use client';

import React, { useMemo, useRef, useState } from 'react';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { getImageUrl } from '@/utils/image';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';
export { resolveStateTabData } from './statePortalConfig';

export function formatEditorRichHtml(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  const cleaned = cleanHtmlContent(rawHtml);
  if (!cleaned) return '';
  return cleaned.replace(
    /<table\b[^>]*>[\s\S]*?<\/table>/gi,
    (tableHtml) =>
      `<div class="state-about-table-wrap"><div class="state-about-table-scroll">${tableHtml}</div></div>`
  );
}

export function hasVisibleRichContent(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') return false;
  const cleaned = cleanHtmlContent(rawHtml);
  if (!cleaned) return false;
  return (
    stripHtmlToPlainText(cleaned).length > 0 ||
    /<(img|table|iframe|video|svg|ul|ol|blockquote)\b/i.test(cleaned)
  );
}

const splitAtWordBoundary = (text = '', maxChars = 320) => {
  if (!text || text.length <= maxChars) return [text || '', ''];
  const slice = text.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxChars * 0.55) ? lastSpace : maxChars;
  return [text.slice(0, cut).trimEnd(), text.slice(cut).trimStart()];
};

const handleSmoothHashClick = (e) => {
  const anchor = e.target?.closest?.('a[href^="#"]');
  if (!anchor) return;
  const rawHash = anchor.getAttribute('href') || '';
  const id = decodeURIComponent(rawHash.slice(1)).trim();
  if (!id) return;
  const target = document.getElementById(id);
  if (target) {
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState(null, '', `#${id}`);
    }
  }
};

export function StateTabFeaturedBanner({ image = '', alt = 'Featured banner' }) {
  const [failed, setFailed] = useState(false);
  const resolved = image ? getImageUrl(image, '') : '';
  if (!resolved || failed) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 shadow-2xs">
      <img
        src={resolved}
        alt={alt}
        className="w-full max-h-[260px] object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function StateTabTopDescription({
  html = '',
  readMoreLabel = 'Read More',
  showLessLabel = 'Show Less',
}) {
  const containerRef = useRef(null);
  const [expanded, setExpanded] = useState(false);

  const visible = useMemo(() => hasVisibleRichContent(html), [html]);
  const formattedHtml = useMemo(
    () => (visible ? formatEditorRichHtml(html) : ''),
    [visible, html]
  );

  const previewData = useMemo(() => {
    if (!formattedHtml) {
      return {
        leadBold: '',
        mobileChunk: '',
        desktopExtra: '',
        hasMoreMobile: false,
        hasMoreDesktop: false,
        isMediaOnly: false,
      };
    }

    const fullPlain = stripHtmlToPlainText(formattedHtml);
    const hasBlockMedia = /<(img|table)\b/i.test(formattedHtml);
    const isMediaOnly = hasBlockMedia && fullPlain.length === 0;

    const match = formattedHtml.match(
      /^\s*(?:<p[^>]*>\s*)?<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/i
    );
    const rawLead = match ? stripHtmlToPlainText(match[1]).trim() : '';
    const hasLead = Boolean(rawLead && rawLead.length <= 70 && fullPlain.startsWith(rawLead));
    const leadBold = hasLead ? rawLead : '';
    const restAfterLead = hasLead ? fullPlain.slice(rawLead.length).trimStart() : fullPlain;

    const leadPenalty = leadBold ? leadBold.length + 1 : 0;
    const mobileCap = Math.max(40, 115 - leadPenalty);
    const desktopCap = Math.max(mobileCap + 80, 325 - leadPenalty);

    const [mobileChunk, afterMobile] = splitAtWordBoundary(restAfterLead, mobileCap);
    const [desktopChunk, afterDesktop] = splitAtWordBoundary(restAfterLead, desktopCap);
    const desktopExtra = restAfterLead.slice(mobileChunk.length, desktopChunk.length);

    const hasMoreMobile = afterMobile.length > 0 || hasBlockMedia;
    const hasMoreDesktop = afterDesktop.length > 0 || hasBlockMedia;

    return {
      leadBold,
      mobileChunk,
      desktopExtra,
      hasMoreMobile,
      hasMoreDesktop,
      isMediaOnly,
    };
  }, [formattedHtml]);

  if (!visible) return null;

  const { leadBold, mobileChunk, desktopExtra, hasMoreMobile, hasMoreDesktop, isMediaOnly } =
    previewData;

  const handleCollapse = () => {
    setExpanded(false);
    const el = containerRef.current;
    if (el && el.getBoundingClientRect().top < 84) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      ref={containerRef}
      className="border-l-[3px] border-[#0b63b6] pl-3 sm:pl-5 py-0.5 text-sm text-slate-700 leading-relaxed scroll-mt-24"
    >
      {expanded || isMediaOnly || !hasMoreMobile ? (
        <div className={expanded ? 'animate-in fade-in duration-200' : ''}>
          <div
            onClick={handleSmoothHashClick}
            className="state-about-editor-content state-top-expanded"
            dangerouslySetInnerHTML={{ __html: formattedHtml }}
          />
          {expanded && (
            <button
              type="button"
              onClick={handleCollapse}
              className="inline-flex items-center gap-0.5 font-bold text-[#0b63b6] hover:underline mt-2 text-sm cursor-pointer"
            >
              <span>{showLessLabel}</span>
              <ChevronUp size={13} />
            </button>
          )}
        </div>
      ) : !hasMoreDesktop ? (
        <>
          <div
            onClick={handleSmoothHashClick}
            className="hidden sm:block state-about-editor-content state-top-expanded"
            dangerouslySetInnerHTML={{ __html: formattedHtml }}
          />
          <p className="sm:hidden">
            {leadBold && <strong className="text-slate-900">{leadBold} </strong>}
            {mobileChunk}...
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-0.5 font-bold text-[#0b63b6] hover:underline ml-1.5 cursor-pointer"
            >
              <span>{readMoreLabel}</span>
              <ChevronDown size={13} />
            </button>
          </p>
        </>
      ) : (
        <p>
          {leadBold && <strong className="text-slate-900">{leadBold} </strong>}
          {mobileChunk}
          {desktopExtra && <span className="hidden sm:inline">{desktopExtra}</span>}
          ...
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="inline-flex items-center gap-0.5 font-bold text-[#0b63b6] hover:underline ml-1.5 cursor-pointer"
          >
            <span>{readMoreLabel}</span>
            <ChevronDown size={13} />
          </button>
        </p>
      )}
    </div>
  );
}

export function StateTabBottomDescription({ html = '', heading = '' }) {
  if (!hasVisibleRichContent(html)) return null;
  const formattedHtml = formatEditorRichHtml(html);

  return (
    <section className="space-y-3.5 pt-5 mt-6 border-t border-slate-200/80 scroll-mt-24">
      {heading && (
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
          <FileText size={18} className="text-[#0b63b6] shrink-0" />
          <span>{heading}</span>
        </h2>
      )}
      <div
        onClick={handleSmoothHashClick}
        className="state-about-editor-content"
        dangerouslySetInnerHTML={{ __html: formattedHtml }}
      />
    </section>
  );
}
