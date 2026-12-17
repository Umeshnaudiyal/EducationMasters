'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { X, ArrowRight, Sparkles, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  markDailyPopupUnlocked,
  isWhatsAppRedirectDone,
  syncWhatsAppRedirectWithServer,
  markWhatsAppRedirectDone,
} from '@/utils/dailyPopupTracker';

export const isInternalLink = (href) => {
  if (!href || typeof href !== 'string') return false;
  const trimmed = href.trim();
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return false;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }

  try {
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const currentHost = typeof window !== 'undefined' ? window.location.host : '';
    const url = new URL(trimmed, currentOrigin || 'https://educationmasters.in');

    return (
      url.origin === currentOrigin ||
      url.hostname === 'educationmasters.in' ||
      url.hostname.endsWith('.educationmasters.in') ||
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1' ||
      url.host === currentHost
    );
  } catch {
    return false;
  }
};

const LINK_GENERATION_SECONDS = 10;
const WHATSAPP_REDIRECT_DELAY_SECONDS = 3;

export default function InternalLinkModal({
  isOpen,
  onClose,
  targetUrl,
  targetWindow = '_self',
  whatsappUrl = 'https://whatsapp.com/channel/0029Vb6sjZz0wajwDXcd5B0U',
  telegramUrl = 'https://t.me/educationmastersin',
  initialSeconds = LINK_GENERATION_SECONDS,
  onComplete,
}) {
  const totalDuration = Math.max(
    WHATSAPP_REDIRECT_DELAY_SECONDS + 1,
    Number(initialSeconds) || LINK_GENERATION_SECONDS
  );

  const [modalState, setModalState] = useState('idle'); // 'idle' | 'whatsapp_prompt' | 'popup_ready'
  const [isFirstTimeFlow, setIsFirstTimeFlow] = useState(false);
  const [whatsappOpenedThisOpen, setWhatsappOpenedThisOpen] = useState(false);
  const [whatsappCountdown, setWhatsappCountdown] = useState(totalDuration);
  const [whatsappRedirectCountdown, setWhatsappRedirectCountdown] = useState(
    WHATSAPP_REDIRECT_DELAY_SECONDS
  );
  const [hasWhatsAppRedirected, setHasWhatsAppRedirected] = useState(() => isWhatsAppRedirectDone());

  const whatsappTimerRef = useRef(null);
  const wasOpenRef = useRef(false);
  const whatsappAutoTriggeredRef = useRef(false);

  // Sync WhatsApp redirect state with server IP tracker on mount or when modal opens
  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    syncWhatsAppRedirectWithServer().then((done) => {
      if (active && done) setHasWhatsAppRedirected(true);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Keep latest callbacks and params in refs without triggering useEffect
  const onCompleteRef = useRef(onComplete);
  const targetUrlRef = useRef(targetUrl);
  useEffect(() => {
    onCompleteRef.current = onComplete;
    targetUrlRef.current = targetUrl;
  }, [onComplete, targetUrl]);

  const clearAllTimers = useCallback(() => {
    if (whatsappTimerRef.current) {
      clearInterval(whatsappTimerRef.current);
      whatsappTimerRef.current = null;
    }
  }, []);

  const triggerWhatsAppOpenOnce = useCallback(() => {
    if (whatsappAutoTriggeredRef.current) return;
    whatsappAutoTriggeredRef.current = true;
    setWhatsappRedirectCountdown(0);
    setWhatsappOpenedThisOpen(true);
    setHasWhatsAppRedirected(true);
    markWhatsAppRedirectDone();

    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.error('Error opening WhatsApp channel:', e);
    }
  }, [whatsappUrl]);

  const handleManualJoinWhatsApp = useCallback(() => {
    whatsappAutoTriggeredRef.current = true;
    setWhatsappRedirectCountdown(0);
    setWhatsappOpenedThisOpen(true);
    setHasWhatsAppRedirected(true);
    markWhatsAppRedirectDone();

    try {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.error('Error opening WhatsApp channel:', e);
    }
  }, [whatsappUrl]);

  // Handle Generate Link click:
  // - Opens the promotional popup for 10 seconds ("Your link is generating...") on EVERY click.
  // - First time today in today's records: after 3s (3, 2, 1), redirects once to the WhatsApp channel
  //   while the 10-second countdown continues smoothly to completion.
  // - When the 10s timer ends, the popup stays open and switches to the "Visit Site" CTA.
  const handleGenerateClick = () => {
    const alreadyRedirected = hasWhatsAppRedirected || isWhatsAppRedirectDone();
    const shouldAutoRedirect = !alreadyRedirected;

    clearAllTimers();
    whatsappAutoTriggeredRef.current = false;
    setIsFirstTimeFlow(shouldAutoRedirect);
    setWhatsappOpenedThisOpen(false);
    setWhatsappCountdown(totalDuration);
    setWhatsappRedirectCountdown(WHATSAPP_REDIRECT_DELAY_SECONDS);
    setModalState('whatsapp_prompt');

    let remaining = totalDuration;
    let elapsed = 0;
    whatsappTimerRef.current = setInterval(() => {
      elapsed += 1;
      remaining -= 1;

      if (shouldAutoRedirect && !whatsappAutoTriggeredRef.current) {
        const waLeft = WHATSAPP_REDIRECT_DELAY_SECONDS - elapsed;
        if (waLeft <= 0) {
          triggerWhatsAppOpenOnce();
        } else {
          setWhatsappRedirectCountdown(waLeft);
        }
      }

      if (remaining <= 0) {
        clearAllTimers();
        setWhatsappCountdown(0);
        setModalState('popup_ready');
        markDailyPopupUnlocked();
        if (onCompleteRef.current && targetUrlRef.current) {
          onCompleteRef.current(targetUrlRef.current);
        }
      } else {
        setWhatsappCountdown(remaining);
      }
    }, 1000);
  };

  // Reset modal state ONLY when modal transitions from closed to open
  useEffect(() => {
    if (isOpen) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        whatsappAutoTriggeredRef.current = false;
        setWhatsappCountdown(totalDuration);
        setWhatsappRedirectCountdown(WHATSAPP_REDIRECT_DELAY_SECONDS);
        setIsFirstTimeFlow(false);
        setWhatsappOpenedThisOpen(false);
        setModalState('idle');
        clearAllTimers();
      }

      document.body.style.overflow = 'hidden';
    } else {
      wasOpenRef.current = false;
      whatsappAutoTriggeredRef.current = false;
      clearAllTimers();
      document.body.style.overflow = '';
    }

    return () => {
      clearAllTimers();
      document.body.style.overflow = '';
    };
  }, [isOpen, totalDuration, clearAllTimers]);

  // Dismiss modal only - called ONLY when user clicks the Cross (X) button
  const handleDismiss = () => {
    clearAllTimers();
    whatsappAutoTriggeredRef.current = false;
    if (onClose) onClose();
  };

  // Called when user clicks "Visit Site" anchor tag
  const handleOpenLink = () => {
    clearAllTimers();
    if (onCompleteRef.current && targetUrlRef.current) {
      onCompleteRef.current(targetUrlRef.current);
    }
    if (onClose) onClose();
  };

  const handleChannelClick = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (!isOpen) return null;

  const waRadius = 15;
  const waCircumference = 2 * Math.PI * waRadius;
  const waStrokeDashoffset =
    waCircumference - (whatsappCountdown / totalDuration) * waCircumference;
  const isPopupVisible = modalState === 'whatsapp_prompt' || modalState === 'popup_ready';
  const isLinkReady = modalState === 'popup_ready';
  const showWhatsAppCountdownCopy =
    isFirstTimeFlow && !whatsappOpenedThisOpen && whatsappRedirectCountdown > 0;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2.5 sm:p-4 bg-black/65 backdrop-blur-[2px] animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-[560px] max-h-[92vh] overflow-y-auto bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-2xl border border-slate-100 transform animate-in zoom-in-95 duration-200 select-none text-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Cross Button (X) - Only dismisses modal without opening link */}
        {isLinkReady && (
          <button
            onClick={handleDismiss}
            className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-all cursor-pointer z-10 animate-in fade-in zoom-in-75 duration-300"
            title="Close"
            aria-label="Close modal"
          >
            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        )}

        {/* 1. Header with Confetti & Title (in English) */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
          <span className="text-lg sm:text-2xl animate-bounce">🎉</span>
          <h2 className="text-base sm:text-xl md:text-2xl font-black text-[#dc2626] tracking-tight leading-snug">
            12 Years of Trust with Education Masters!
          </h2>
          <span className="text-lg sm:text-2xl animate-bounce">🎉</span>
        </div>

        {/* 2. Subtitle */}
        <p className="text-slate-800 font-semibold text-xs sm:text-sm mt-1 sm:mt-2 px-1 leading-relaxed">
          हम पिछले 10 वर्षों से छात्रों को{' '}
          <strong className="text-[#dc2626] font-bold">सरकारी नौकरी</strong> और{' '}
          <strong className="text-[#dc2626] font-bold">परीक्षाओं</strong> की सही जानकारी दे रहे हैं।
        </p>

        {/* 3. Golden Yellow Feature Box */}
        <div className="bg-[#ffeb7b] bg-gradient-to-b from-[#ffea75] to-[#ffe562] text-slate-900 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 my-2.5 sm:my-3.5 text-left shadow-xs border border-amber-300/80">
          <h3 className="text-center font-bold text-xs sm:text-sm md:text-base text-slate-900 mb-1.5 sm:mb-2.5">
            अब सभी सरकारी अपडेट सबसे पहले पाएं
          </h3>
          <div className="space-y-1 sm:space-y-1.5 pl-1 sm:pl-3">
            <div className="flex items-center text-xs sm:text-sm font-bold text-slate-900">
              <span className="text-[#16a34a] font-black mr-2 text-xs sm:text-sm">✔</span>
              <span>Latest Sarkari Jobs</span>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-bold text-slate-900">
              <span className="text-[#16a34a] font-black mr-2 text-xs sm:text-sm">✔</span>
              <span>Exam Updates (Date, Admit Card, Result)</span>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-bold text-slate-900">
              <span className="text-[#16a34a] font-black mr-2 text-xs sm:text-sm">✔</span>
              <span>MCQs & Current Affairs</span>
            </div>
            <div className="flex items-center text-xs sm:text-sm font-bold text-slate-900">
              <span className="text-[#16a34a] font-black mr-2 text-xs sm:text-sm">✔</span>
              <span>Latest Syllabus</span>
            </div>
          </div>
        </div>

        {/* 4. Action Area: Generate Link Button -> Countdown / Ready CTA */}
        <div className="my-2 sm:my-2.5 flex items-center justify-center min-h-[44px] sm:min-h-[52px]">
          {modalState === 'idle' && (
            <button
              type="button"
              onClick={handleGenerateClick}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-5 sm:px-7 py-2 sm:py-2.5 bg-[#0f172a] hover:bg-[#1e293b] active:scale-[0.98] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all duration-200 cursor-pointer group animate-in fade-in zoom-in-95 duration-200"
            >
              <span>लिंक जनरेट करें (Generate Link)</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-1" />
            </button>
          )}

          {modalState === 'whatsapp_prompt' && (
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-800">
              <div className="w-4 h-4 border-2 border-[#16a34a] border-t-transparent rounded-full animate-spin shrink-0" />
              <span>Your link is generating... Ready in {whatsappCountdown}s</span>
            </div>
          )}

          {isLinkReady && (
            <a
              href={targetUrl || '#'}
              target={targetWindow === '_blank' || targetUrl?.startsWith('http') ? '_blank' : '_self'}
              rel="noopener noreferrer"
              onClick={handleOpenLink}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 bg-[#0f172a] hover:bg-[#1e293b] active:scale-[0.98] text-white font-bold rounded-xl text-xs sm:text-sm shadow-md transition-all duration-200 cursor-pointer group animate-in fade-in zoom-in-90 duration-300"
            >
              <span>Visit Site</span>
              <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          )}
        </div>

        {/* 5. Description Under Timer */}
        <p className="text-slate-800 font-semibold text-xs sm:text-sm leading-snug px-1 sm:px-2">
          अब इसी भरोसे को और मजबूत बनाने के लिए हमने अपना नया{' '}
          <strong className="text-[#16a34a] font-bold">WhatsApp</strong> और{' '}
          <strong className="text-[#0284c7] font-bold">Telegram</strong> चैनल शुरू किया है
        </p>

        {/* 6. Two Action CTA Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mt-2.5 sm:mt-3.5 w-full">
          {/* WhatsApp Button */}
          <button
            type="button"
            onClick={() => handleChannelClick(whatsappUrl)}
            className="w-full bg-[#25D366] hover:bg-[#20be5a] active:scale-[0.98] text-white font-bold py-2.5 sm:py-3 px-3.5 rounded-xl shadow-md flex items-center justify-center gap-2 text-xs sm:text-sm transition-all duration-200 cursor-pointer whitespace-nowrap animate-blink-whatsapp origin-center"
          >
            {/* WhatsApp SVG Icon */}
            <svg className="w-4 h-4 sm:w-5 sm:h-5 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
            </svg>
            <span>WhatsApp चैनल जॉइन करें</span>
          </button>

          {/* Telegram Button */}
          <button
            type="button"
            onClick={() => handleChannelClick(telegramUrl)}
            className="w-full bg-[#24A1DE] hover:bg-[#1f91c9] active:scale-[0.98] text-white font-bold py-2.5 sm:py-3 px-3.5 rounded-xl shadow-md flex items-center justify-center gap-2 text-xs sm:text-sm transition-all duration-200 cursor-pointer whitespace-nowrap animate-blink-telegram origin-center"
          >
            {/* Telegram SVG Icon */}
            <svg className="w-4 h-4 sm:w-5 sm:h-5 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.946z" />
            </svg>
            <span>Telegram चैनल जॉइन करें</span>
          </button>
        </div>

        {/* Blinking keyframes for guaranteed cross-browser and mobile support */}
        <style dangerouslySetInnerHTML={{
          __html: `
          @keyframes blink-whatsapp {
            0%, 100% {
              transform: scale(1);
              opacity: 1;
              box-shadow: 0 0 0 0 rgba(37, 211, 102, 0.7), 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            }
            50% {
              transform: scale(1.025);
              opacity: 0.82;
              box-shadow: 0 0 0 8px rgba(37, 211, 102, 0), 0 10px 18px -2px rgba(37, 211, 102, 0.45);
            }
          }
          @keyframes blink-telegram {
            0%, 100% {
              transform: scale(1);
              opacity: 1;
              box-shadow: 0 0 0 0 rgba(36, 161, 222, 0.7), 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            }
            50% {
              transform: scale(1.025);
              opacity: 0.82;
              box-shadow: 0 0 0 8px rgba(36, 161, 222, 0), 0 10px 18px -2px rgba(36, 161, 222, 0.45);
            }
          }
          .animate-blink-whatsapp {
            animation: blink-whatsapp 1.3s ease-in-out infinite;
          }
          .animate-blink-telegram {
            animation: blink-telegram 1.3s ease-in-out infinite;
          }
        `}} />
      </div>

      {/* Promotional WhatsApp Popup (10s link generation, 3s first-time WhatsApp redirect, stays open with Visit Site) */}
      {isPopupVisible && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative w-full max-w-[440px] rounded-2xl sm:rounded-3xl bg-white border border-emerald-200/80 shadow-2xl overflow-hidden text-center animate-in zoom-in-95 duration-200">
            {/* Top Status Strip */}
            <div className="relative bg-gradient-to-r from-emerald-600 via-[#16a34a] to-teal-600 px-4 py-2.5 flex items-center justify-center gap-2 text-white">
              {isLinkReady ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="text-xs sm:text-sm font-extrabold tracking-wide">
                    Your link is ready!
                  </span>
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition cursor-pointer"
                    title="Close"
                    aria-label="Close popup"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                  <span className="text-xs sm:text-sm font-extrabold tracking-wide">
                    Your link is generating...
                  </span>
                </>
              )}
            </div>

            {/* Body Content */}
            <div className="p-5 sm:p-6 space-y-4">
              {/* WhatsApp Hero Badge */}
              {/* <div className="mx-auto w-14 h-14 rounded-2xl bg-[#25D366]/12 border border-[#25D366]/30 flex items-center justify-center shadow-xs">
                <svg className="w-8 h-8 fill-[#25D366]" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                </svg>
              </div> */}

              {/* Catchy Headline Card */}
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10.5px] font-bold text-amber-700 uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" />
                  Save Your Time!
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                  Be the first to get the latest job updates directly on our{' '}
                  <span className="text-[#16a34a] font-black">WhatsApp Channel</span>!
                </h3>
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-600 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Govt Jobs &amp; Results
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Admit Cards &amp; Syllabus
                  </span>
                </div>
              </div>

              {/* Direct Click Button (Instant Join - optional on subsequent clicks) */}
              <button
                type="button"
                onClick={handleManualJoinWhatsApp}
                className="group w-full py-2.5 sm:py-3 px-4 rounded-xl border-2 border-green-400 bg-white hover:bg-[#25D366] hover:border-[#25D366] text-green-500 hover:text-white font-extrabold text-xs sm:text-sm shadow-md hover:shadow-lg hover:shadow-[#25D366]/25 hover:-translate-y-0.5 flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer active:scale-[0.98]"
              >
                <svg className="w-7 h-7 fill-[#25D366] group-hover:fill-white transition-colors duration-200" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                </svg>
                <span className="transition-colors duration-200">Join WhatsApp Channel Now</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>

            {/* Bottom Section: 10s Countdown Strip -> Visit Site CTA inside the same popup */}
            <div className="bg-slate-50 border-t border-slate-200/80 px-4 py-3.5 space-y-2.5">
              {isLinkReady ? (
                <div className="space-y-2 animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Your link is generated — click below to open</span>
                  </div>
                  <a
                    href={targetUrl || '#'}
                    target={targetWindow === '_blank' || targetUrl?.startsWith('http') ? '_blank' : '_self'}
                    rel="noopener noreferrer"
                    onClick={handleOpenLink}
                    className="w-full py-2.5 sm:py-3 px-4 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] group"
                  >
                    <span>Visit Site</span>
                    <ExternalLink className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-left min-w-0">
                      <div className="text-xs font-extrabold text-slate-900">
                        Your link is generating...
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700">
                        {showWhatsAppCountdownCopy
                          ? `Redirecting to WhatsApp in ${whatsappRedirectCountdown} ${whatsappRedirectCountdown === 1 ? 'second' : 'seconds'}... · Link ready in ${whatsappCountdown}s`
                          : `Your link will be ready in ${whatsappCountdown} ${whatsappCountdown === 1 ? 'second' : 'seconds'}...`}
                      </div>
                    </div>

                    <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 36 36">
                        <circle
                          cx="18"
                          cy="18"
                          r={waRadius}
                          className="text-slate-200 stroke-current"
                          strokeWidth="2.5"
                          fill="transparent"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r={waRadius}
                          className="text-[#16a34a] stroke-current transition-all duration-1000 ease-linear"
                          strokeWidth="2.5"
                          strokeDasharray={waCircumference}
                          strokeDashoffset={waStrokeDashoffset}
                          strokeLinecap="round"
                          fill="transparent"
                        />
                      </svg>
                      <span className="absolute text-xs font-extrabold text-slate-900">
                        {whatsappCountdown}
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-green-600 transition-all duration-1000 ease-linear"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, ((totalDuration - whatsappCountdown) / totalDuration) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
