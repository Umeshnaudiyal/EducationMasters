'use client';

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useAds } from '@/context/AdContext';
import AdPlaceholder from '@/components/AdPlaceholder';

const EMPTY_FALLBACK_SLOTS = [];

// Singleton tracker for Google AdSense global script loading
let globalAdSensePromise = null;
let cachedAdSenseClient = null;

function loadGlobalAdSenseScript(srcOrClient) {
  if (typeof window === 'undefined') return Promise.resolve(false);

  // If already loaded and active
  if (window.adsbygoogle && window.adsbygoogle.loaded) {
    return Promise.resolve(true);
  }

  // Update cached client ID if provided
  if (srcOrClient && String(srcOrClient).startsWith('ca-pub-')) {
    cachedAdSenseClient = srcOrClient;
  }

  if (globalAdSensePromise) return globalAdSensePromise;

  globalAdSensePromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src*="adsbygoogle.js"]');
    if (existing) {
      if (existing.getAttribute('data-loaded') === 'true' || window.adsbygoogle?.loaded) {
        resolve(true);
        return;
      }
      existing.addEventListener('load', () => {
        existing.setAttribute('data-loaded', 'true');
        resolve(true);
      });
      existing.addEventListener('error', () => resolve(false));
      setTimeout(() => resolve(true), 2000);
      return;
    }

    let scriptSrc = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
    const clientToUse = srcOrClient || cachedAdSenseClient;
    if (clientToUse) {
      if (String(clientToUse).startsWith('http')) {
        scriptSrc = clientToUse;
      } else if (String(clientToUse).startsWith('ca-pub-')) {
        scriptSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientToUse}`;
      }
    }

    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = scriptSrc;
    script.onload = () => {
      script.setAttribute('data-loaded', 'true');
      resolve(true);
    };
    script.onerror = () => {
      console.warn('Google AdSense script blocked or failed to load');
      resolve(false);
    };
    document.head.appendChild(script);

    // Safety timeout in case load event does not fire (e.g. cached or filtered)
    setTimeout(() => resolve(true), 2500);
  });

  return globalAdSensePromise;
}

function extractAdSlides(adDoc) {
  if (!adDoc || !adDoc.active) return [];
  if (Array.isArray(adDoc.slides) && adDoc.slides.length > 0) {
    const valid = adDoc.slides.filter((s) => s && s.image_url && s.image_url.trim());
    if (valid.length > 0) return valid;
  }
  if (adDoc.image_url && adDoc.image_url.trim()) {
    return [
      {
        image_url: adDoc.image_url.trim(),
        target_url: adDoc.target_url || adDoc.hlink || '#',
        alt_text: adDoc.title || adDoc.name || 'Advertisement',
      },
    ];
  }
  return [];
}

export default function DynamicAdSlot({
  slotKey,
  fallbackSlotKeys = EMPTY_FALLBACK_SLOTS,
  stateSlug,
  pageType = 'both',
  children,
  dimensions = '300 x 250',
  formatName = 'Display Ad',
  className = '',
  minHeight = 'auto',
  style = {},
  compact = false,
}) {
  const pathname = usePathname();
  const { getAd, trackClick, trackImpression } = useAds();
  const scriptContainerRef = useRef(null);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  // Status for Google AdSense: 'loading' | 'filled' | 'unfilled'
  const [adSenseStatus, setAdSenseStatus] = useState('loading');

  const isLeftSkyscraper160x400 =
    String(dimensions || '').includes('160 x 400') ||
    String(dimensions || '').includes('160x400') ||
    String(slotKey || '').endsWith('_left_skyscraper');

  const isHorizontalBanner =
    !isLeftSkyscraper160x400 &&
    (compact ||
      String(dimensions || '').includes('1200') ||
      String(dimensions || '').includes('728') ||
      String(dimensions || '').includes('800') ||
      String(dimensions || '').includes('970') ||
      String(slotKey || '').includes('leaderboard') ||
      String(slotKey || '').includes('in_feed') ||
      String(slotKey || '').includes('in_content') ||
      String(slotKey || '').includes('bottom_banner'));

  const ad = useMemo(() => {
    const isEligibleAd = (candidate) => {
      if (!candidate || !candidate.active) return false;
      if (
        candidate.target_states &&
        Array.isArray(candidate.target_states) &&
        candidate.target_states.length > 0
      ) {
        const hasAll = candidate.target_states.includes('all');
        if (!hasAll && stateSlug) {
          const cleanSlug = String(stateSlug).trim().toLowerCase();
          if (!candidate.target_states.includes(cleanSlug)) {
            return false;
          }
        }
      }
      if (pageType && candidate.apply_to_pages) {
        if (candidate.apply_to_pages === 'jobs_only' && pageType === 'portal') return false;
        if (candidate.apply_to_pages === 'portal_only' && pageType === 'jobs') return false;
      }
      return true;
    };

    if (stateSlug) {
      const cleanSlug = String(stateSlug).trim().toLowerCase();
      const shortAlias =
        cleanSlug === 'uttarakhand'
          ? 'uk'
          : cleanSlug === 'uttar-pradesh'
            ? 'up'
            : cleanSlug === 'madhya-pradesh'
              ? 'mp'
              : cleanSlug === 'west-bengal'
                ? 'wb'
                : cleanSlug;
      const dedicatedAd =
        getAd(`${slotKey}__${cleanSlug}`) ||
        getAd(`state_${shortAlias}_left_skyscraper`) ||
        getAd(`state_${cleanSlug}_left_skyscraper`);
      if (dedicatedAd && dedicatedAd.active) {
        return dedicatedAd;
      }
    }

    const baseAd = getAd(slotKey);
    if (isEligibleAd(baseAd)) {
      return baseAd;
    }

    if (Array.isArray(fallbackSlotKeys) && fallbackSlotKeys.length > 0) {
      for (const fallbackKey of fallbackSlotKeys) {
        if (!fallbackKey) continue;
        const candidate = getAd(fallbackKey);
        if (isEligibleAd(candidate)) {
          return candidate;
        }
      }
    }

    return null;
  }, [getAd, slotKey, fallbackSlotKeys, stateSlug, pageType]);

  // Optional dedicated mobile variant (<slotKey>_mobile) if configured by admin
  const mobileAd = useMemo(() => {
    if (!slotKey || isLeftSkyscraper160x400) return null;
    const candidate = getAd(`${slotKey}_mobile`);
    return candidate && candidate.active ? candidate : null;
  }, [getAd, slotKey, isLeftSkyscraper160x400]);

  const mobileSlides = useMemo(() => extractAdSlides(mobileAd), [mobileAd]);

  // Extract valid image slides for carousel
  const slides = useMemo(() => extractAdSlides(ad), [ad]);
  const maxSlideCount = Math.max(slides.length, mobileSlides.length);

  // Round-robin carousel timer (30s rotation per slide)
  useEffect(() => {
    if (maxSlideCount <= 1) return;

    const intervalSeconds = ad?.rotation_interval || 30;
    const intervalMs = Math.max(5000, intervalSeconds * 1000); // Defaults to 30000ms

    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % maxSlideCount);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [maxSlideCount, ad?.rotation_interval]);

  // Track impression once when dynamic ad is rendered
  useEffect(() => {
    if (ad && ad.active) {
      trackImpression(ad.slot_key || slotKey);
    }
  }, [ad, slotKey, trackImpression]);

  // Execute custom scripts & Google AdSense lifecycle safely
  useEffect(() => {
    if (!ad || ad.ad_type !== 'custom_code' || !ad.code || !scriptContainerRef.current) {
      return;
    }

    const container = scriptContainerRef.current;
    let rawCode = String(ad.code || '').trim();
    if (!rawCode) return;

    let isDisposed = false;
    let resizeObserver = null;
    let mutationObserver = null;
    let safetyTimeoutId = null;

    // Detect if code contains Google AdSense
    const hasAdSense = /adsbygoogle/i.test(rawCode);

    if (hasAdSense) {
      // 1. Extract publisher client ID or script src
      const srcMatch = rawCode.match(/<script[^>]*src=["']([^"']*adsbygoogle\.js[^"']*)["'][^>]*>/i);
      const clientMatch =
        rawCode.match(/data-ad-client=["'](ca-pub-[^"']+)["']/i) ||
        rawCode.match(/client=(ca-pub-[a-zA-Z0-9_-]+)/i);

      const detectedClientOrSrc = srcMatch ? srcMatch[1] : clientMatch ? clientMatch[1] : null;

      // 2. Strip external script tags to avoid duplicates
      rawCode = rawCode.replace(/<script[^>]*src=["'][^"']*adsbygoogle\.js[^"']*["'][^>]*>[\s\S]*?<\/script>/gi, '');
      rawCode = rawCode.replace(/<script[^>]*src=["'][^"']*adsbygoogle\.js[^"']*["'][^>]*\/>/gi, '');

      // 3. Strip inline adsbygoogle.push calls from HTML string
      rawCode = rawCode.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (match, scriptBody) => {
        if (/adsbygoogle\s*\.\s*push/i.test(scriptBody)) {
          return '';
        }
        return match;
      });

      // 4. Insert sanitized HTML
      container.innerHTML = rawCode;

      const ins = container.querySelector('ins.adsbygoogle');
      if (ins) {
        // Ensure standard responsive styles
        if (ins.getAttribute('data-ad-format')) {
          ins.style.display = 'block';
          ins.style.width = '100%';
        } else {
          ins.style.display = 'block';
          ins.style.margin = '0 auto';
        }

        // MutationObserver to detect AdSense fill / unfilled status
        mutationObserver = new MutationObserver(() => {
          if (isDisposed) return;
          const status = ins.getAttribute('data-ad-status');
          const hasIframe = !!ins.querySelector('iframe');

          if (status === 'filled' || hasIframe) {
            setAdSenseStatus('filled');
            if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
          } else if (status === 'unfilled') {
            setAdSenseStatus('unfilled');
            if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
          }
        });

        mutationObserver.observe(ins, {
          attributes: true,
          attributeFilter: ['data-ad-status', 'data-adsbygoogle-status', 'style'],
          childList: true,
          subtree: true,
        });

        // Safety fallback timer: if not filled after 3.5s, fall back to default content
        safetyTimeoutId = setTimeout(() => {
          if (!isDisposed) {
            const status = ins.getAttribute('data-ad-status');
            const hasIframe = !!ins.querySelector('iframe');
            if (status === 'filled' || hasIframe) {
              setAdSenseStatus('filled');
            } else {
              setAdSenseStatus('unfilled');
            }
          }
        }, 3500);

        // Load script then trigger push once container has layout width
        loadGlobalAdSenseScript(detectedClientOrSrc).then((loaded) => {
          if (isDisposed) return;

          const triggerPush = () => {
            if (isDisposed) return false;
            if (ins.getAttribute('data-adsbygoogle-status')) return true;

            const rect = container.getBoundingClientRect();
            if (rect.width <= 0 || container.offsetWidth <= 0) {
              return false; // Not yet visible/laid out
            }

            try {
              if (typeof window !== 'undefined') {
                (window.adsbygoogle = window.adsbygoogle || []).push({});
              }
            } catch (err) {
              console.warn(`AdSense push warning (${slotKey}):`, err?.message || err);
            }
            return true;
          };

          // Try pushing immediately
          const pushed = triggerPush();
          if (!pushed && typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver((entries) => {
              for (const entry of entries) {
                if (entry.contentRect.width > 0) {
                  const done = triggerPush();
                  if (done && resizeObserver) {
                    resizeObserver.disconnect();
                    resizeObserver = null;
                  }
                }
              }
            });
            resizeObserver.observe(container);
          }
        });
      }
    } else {
      // Non-AdSense custom script / HTML code
      container.innerHTML = rawCode;
      const otherScripts = Array.from(container.querySelectorAll('script'));
      otherScripts.forEach((oldScript) => {
        const newScript = document.createElement('script');
        Array.from(oldScript.attributes).forEach((attr) => {
          newScript.setAttribute(attr.name, attr.value);
        });
        newScript.appendChild(document.createTextNode(oldScript.innerHTML));
        oldScript.parentNode.replaceChild(newScript, oldScript);
      });
      // Defer state update to avoid synchronous cascading render warning
      Promise.resolve().then(() => {
        if (!isDisposed) setAdSenseStatus('filled');
      });
    }

    return () => {
      isDisposed = true;
      if (mutationObserver) mutationObserver.disconnect();
      if (resizeObserver) resizeObserver.disconnect();
      if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
    };
  }, [ad, ad?.code, slotKey, pathname]);

  // =========================================================================
  // CASE 1: Active Custom Dynamic Ad exists for this slot
  // =========================================================================
  if (ad && ad.active) {
    const relTag = ad.rel || 'sponsored nofollow noopener noreferrer';
    const targetAttr = ad.open_in_new_tab !== false ? '_blank' : '_self';

    const customCodeContainerStyle = isLeftSkyscraper160x400
      ? {
          width: '160px',
          height: '400px',
          minHeight: '400px',
          maxWidth: '160px',
          maxHeight: '400px',
          ...style,
        }
      : {
          minHeight: adSenseStatus === 'filled' && minHeight !== 'auto' ? minHeight : undefined,
          ...style,
        };

    // 1.1 Custom Code / Script / Google AdSense
    if (ad.ad_type === 'custom_code' && ad.code) {
      const isAdSense = /adsbygoogle/i.test(ad.code);

      // If Google AdSense is active but returned "unfilled" (no inventory, ad-blocker, or error):
      // NEVER leave an awkward blank empty space. Seamlessly display the verified fallback ad.
      if (isAdSense && adSenseStatus === 'unfilled') {
        if (children) {
          return <>{children}</>;
        }
        // If no fallback banner is defined, collapse the container cleanly so no empty gap is visible
        return null;
      }

      return (
        <div
          key={`${slotKey}-${pathname}`}
          className={`dynamic-ad-slot dynamic-ad-code relative ${isLeftSkyscraper160x400 ? 'w-[160px] h-[400px] mx-auto' : 'w-full'} overflow-hidden block ${className}`}
          style={customCodeContainerStyle}
        >
          {/* Subtle Sponsored disclosure only when ad is successfully filled */}
          {adSenseStatus === 'filled' && (
            <div className="w-full flex items-center justify-end px-1 pb-0.5">
              {/* <span className="text-[9px] text-slate-400 font-mono tracking-wider uppercase">
                Sponsored
              </span> */}
            </div>
          )}

          <div
            ref={scriptContainerRef}
            className="w-full block min-w-full overflow-hidden text-center"
          />
        </div>
      );
    }

    // 1.2 Image Carousel / Banner (Round-Robin 30s, Pure image with alt text only, Promotional noindex links)
    if (slides.length > 0) {
      const hasMobileOverride = mobileSlides.length > 0;

      const renderCarouselCard = ({ targetAd, bannerSlides, slotTag, extraClass = '' }) => {
        const idx = currentSlideIndex < bannerSlides.length ? currentSlideIndex : 0;
        const currentSlide = bannerSlides[idx] || bannerSlides[0];
        const slideTarget =
          currentSlide.target_url || targetAd.target_url || targetAd.hlink || '#';
        const slideAlt =
          currentSlide.alt_text || targetAd.title || targetAd.name || 'Sponsored Advertisement';
        const carouselStyle = isLeftSkyscraper160x400
          ? {
              width: '160px',
              height: '400px',
              minHeight: '400px',
              maxWidth: '160px',
              maxHeight: '400px',
              ...style,
            }
          : { ...style };

        return (
          <div
            key={`${slotTag}-${pathname}`}
            className={`dynamic-ad-slot dynamic-ad-carousel relative ${
              isLeftSkyscraper160x400 ? 'w-[160px] h-[400px] mx-auto rounded-xs' : 'w-full rounded-lg'
            } overflow-hidden border border-slate-200/90 bg-white shadow-2xs group hover:border-slate-300 transition-colors ${extraClass} ${className}`}
            style={carouselStyle}
          >
            {/* Mobile non-overlapping sponsor micro-bar for horizontal banners */}
            {isHorizontalBanner && (
              <div className="flex sm:hidden items-center justify-between px-2.5 py-1 bg-slate-50/95 border-b border-slate-100 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                <span>Sponsored Ad</span>
                <span className="text-slate-400/80 font-medium">Advertisement</span>
              </div>
            )}

            {/* Desktop / Non-horizontal Compliance Disclosure Badge */}
            <div
              className={`${
                isHorizontalBanner ? 'hidden sm:block' : 'block'
              } absolute top-2 right-2 z-20 pointer-events-none`}
            >
              <span className="text-[9px] font-bold text-slate-500 bg-white/90 backdrop-blur-xs px-1.5 py-0.5 rounded-sm shadow-2xs uppercase tracking-wider border border-slate-200/80">
                Ad
              </span>
            </div>

            {/* Promotional Clickable Image Container */}
            <a
              href={slideTarget}
              target={targetAttr}
              rel={relTag}
              data-noindex="true"
              onClick={() => trackClick(targetAd?.slot_key || slotTag)}
              className="block w-full h-full text-decoration-none group cursor-pointer relative overflow-hidden"
            >
              <img
                key={`${slotTag}-${idx}-${currentSlide.image_url}`}
                src={currentSlide.image_url}
                alt={slideAlt}
                className={
                  isLeftSkyscraper160x400
                    ? 'w-full h-full object-fill block'
                    : isHorizontalBanner
                    ? 'w-full min-h-[82px] sm:min-h-0 h-auto object-fill block'
                    : 'w-full h-auto block'
                }
                loading="lazy"
              />
            </a>

            {/* Carousel Slide Indicators (When multiple images exist) */}
            {bannerSlides.length > 1 && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2 py-1 rounded-full bg-slate-950/40 backdrop-blur-xs">
                {bannerSlides.map((_, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentSlideIndex(sIdx);
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      sIdx === idx
                        ? 'w-5 bg-white shadow-xs'
                        : 'w-1.5 bg-white/50 hover:bg-white/80'
                    }`}
                    aria-label={`Slide ${sIdx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        );
      };

      if (hasMobileOverride) {
        return (
          <>
            {renderCarouselCard({
              targetAd: mobileAd,
              bannerSlides: mobileSlides,
              slotTag: `${slotKey}_mobile`,
              extraClass: 'block sm:hidden',
            })}
            {renderCarouselCard({
              targetAd: ad,
              bannerSlides: slides,
              slotTag: slotKey,
              extraClass: 'hidden sm:block',
            })}
          </>
        );
      }

      return renderCarouselCard({
        targetAd: ad,
        bannerSlides: slides,
        slotTag: slotKey,
      });
    }
  }

  // =========================================================================
  // CASE 2: No active custom dynamic ad -> Fallback to default static ad
  // =========================================================================
  if (children) {
    return <>{children}</>;
  }

  // If no static children were provided, render clean AdSense placeholder
  return (
    <AdPlaceholder
      dimensions={dimensions}
      formatName={formatName}
      className={className}
      minHeight={minHeight}
      style={style}
      compact={compact}
    />
  );
}
