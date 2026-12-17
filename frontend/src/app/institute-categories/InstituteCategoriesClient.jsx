'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession, getSession } from 'next-auth/react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  fetchInstituteCategories,
  renderCategoryIcon,
  buildListYourInstituteUrl,
} from '@/components/InstituteCategorySelectModal';
import { useAuthModal } from '@/context/AuthModalContext';
import HeroInstituteRegisterCard from './HeroInstituteRegisterCard';
import {
  Sparkles,
  Building2,
  ArrowRight,
  ChevronRight,
  Plus,
  Check,
  CheckCircle2,
  Users,
  BookOpen,
  ShieldCheck,
  HelpCircle,
  Phone,
  Camera,
  MapPin,
  AlertTriangle,
  Loader2,
  RefreshCw,
  FolderTree,
  ArrowUpRight,
  PhoneCall,
  GraduationCap,
  Trophy,
  Lightbulb,
  CreditCard,
  Share2,
  School,
  CheckCircle,
} from 'lucide-react';

export default function InstituteCategoriesClient() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const { openAuthModal } = useAuthModal();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeStepTab, setActiveStepTab] = useState(1);
  const [openFaqIndex, setOpenFaqIndex] = useState(0); // First FAQ open by default
  const [redirectingCatId, setRedirectingCatId] = useState('');
  const [highlightedCardIndex, setHighlightedCardIndex] = useState(null);

  const categoriesSectionRef = useRef(null);
  const firstCardRef = useRef(null);
  const highlightTimeoutRef = useRef(null);
  const scrollDelayTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      if (scrollDelayTimeoutRef.current) clearTimeout(scrollDelayTimeoutRef.current);
    };
  }, []);

  // Load categories
  useEffect(() => {
    let isCancelled = false;
    const loadCategories = async () => {
      setLoading(true);
      setError(false);
      try {
        const data = await fetchInstituteCategories();
        if (!isCancelled) {
          setCategories(Array.isArray(data) ? data : []);
          setLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Failed to load institute categories:', err);
          setError(true);
          setLoading(false);
        }
      }
    };

    loadCategories();
    return () => {
      isCancelled = true;
    };
  }, []);

  // Scroll to categories grid
  const scrollToCategories = useCallback(() => {
    if (categoriesSectionRef.current) {
      categoriesSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const el = document.getElementById('categories-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, []);

  // Smoothly scroll to Explore Institute Categories & highlight first card for listing
  const scrollToCategoriesAndHighlight = useCallback(() => {
    scrollToCategories();
    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    setHighlightedCardIndex(0);

    highlightTimeoutRef.current = setTimeout(() => {
      setHighlightedCardIndex(null);
    }, 4500);
  }, [scrollToCategories]);

  // Auto-open Explore Institute Categories inside the white popup after OAuth callback (?listStep=categories)
  // or scroll smoothly when ?scroll=categories is present.
  useEffect(() => {
    if (typeof window === 'undefined' || !session?.user) return;
    const params = new URLSearchParams(window.location.search);
    const listStep = params.get('listStep');
    const scrollParam = params.get('scroll');

    if (listStep === 'categories') {
      try {
        window.history.replaceState(null, '', '/institute-categories');
      } catch (e) { }
      openAuthModal({
        mode: 'register',
        source: 'institute-categories',
        blankBackdrop: true,
        disableBackdropClose: true,
        registrationOnly: true,
        hideContextBanner: true,
        nextStep: 'institute-categories',
        initialStep: 3,
      });
    } else if (scrollParam === 'categories') {
      if (scrollDelayTimeoutRef.current) clearTimeout(scrollDelayTimeoutRef.current);
      scrollDelayTimeoutRef.current = setTimeout(() => {
        scrollToCategoriesAndHighlight();
        try {
          window.history.replaceState(null, '', '/institute-categories#categories-section');
        } catch (e) { }
      }, 150);
    }
  }, [session?.user, openAuthModal, scrollToCategoriesAndHighlight]);

  // Handle clicking a category card
  const handleCategorySelect = async (cat) => {
    if (!cat) return;
    const targetUrl = buildListYourInstituteUrl(cat);
    const catId = String(cat._id || cat.id || cat.slug || '');

    let activeUser = session?.user;
    if (!activeUser) {
      const freshSession = await getSession().catch(() => null);
      activeUser = freshSession?.user || null;
    }

    if (!activeUser) {
      try {
        sessionStorage.setItem('em_post_auth_redirect', targetUrl);
      } catch (e) { }
      openAuthModal({
        mode: 'register',
        source: 'institute-categories',
        blankBackdrop: true,
        disableBackdropClose: true,
        registrationOnly: true,
        hideContextBanner: true,
        formHeading: 'Create Your Account to Begin Listing',
        formSubheading: `Register once to list your academy under ${cat.name}.`,
        callbackUrl: targetUrl,
        onSuccess: () => {
          try {
            sessionStorage.removeItem('em_post_auth_redirect');
          } catch (e) { }
          setRedirectingCatId(catId);
          router.push(targetUrl);
        },
      });
      return;
    }

    setRedirectingCatId(catId);
    router.push(targetUrl);
  };

  const openCategoriesBlankPopup = useCallback(() => {
    openAuthModal({
      mode: 'register',
      source: 'institute-categories',
      blankBackdrop: true,
      disableBackdropClose: true,
      registrationOnly: true,
      hideContextBanner: true,
      nextStep: 'institute-categories',
      initialStep: 3,
      formHeading: 'Explore Institute Categories',
      formSubheading: 'Select your institute category to start listing.',
    });
  }, [openAuthModal]);

  // "Start Listing Now" action handler:
  // Opens the clean white popup with Step 1 (Registration) -> Step 2 (Explore Institute Categories).
  // If user is already registered/signed in, opens Step 2 directly inside the white popup.
  const handleStartListingNow = async () => {
    let activeUser = session?.user;
    if (!activeUser && sessionStatus !== 'unauthenticated') {
      const freshSession = await getSession().catch(() => null);
      activeUser = freshSession?.user || null;
    }

    openAuthModal({
      mode: 'register',
      source: 'institute-categories',
      blankBackdrop: true,
      disableBackdropClose: true,
      registrationOnly: true,
      hideContextBanner: true,
      nextStep: 'institute-categories',
      initialStep: activeUser ? 3 : 1,
      formHeading: 'Create Your Account to Start Listing',
      formSubheading: 'Complete quick registration to select your institute category and begin.',
      callbackUrl: '/institute-categories?listStep=categories',
    });
  };

  // Toggle FAQ accordion item
  const toggleFaq = (index) => {
    setOpenFaqIndex((prev) => (prev === index ? null : index));
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      <Header />

      <main className="flex-1 w-full">
        {/* ========================================================================= */}
        {/* 1. HERO SECTION (Education Masters Blue + Floating Line Icons) */}
        {/* ========================================================================= */}
        <section
          className="relative overflow-hidden pt-8 pb-10 sm:pt-10 sm:pb-12 lg:pt-12 lg:pb-14 bg-[#0b5aa3] text-white border-b border-blue-900/40"
          style={{
            backgroundImage:
              'linear-gradient(125deg, #083e75 0%, #0b5aa3 52%, #0d68bc 100%)',
          }}
        >
          {/* Subtle dot grid & ambient lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.14] [background-image:radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 right-[-6%] w-[460px] h-[460px] bg-sky-400/20 blur-3xl rounded-full"
            style={{ animation: 'pulse-glow 6s ease-in-out infinite' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-36 left-[-4%] w-[360px] h-[360px] bg-cyan-300/10 blur-3xl rounded-full"
          />

          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Column: Breadcrumb, Badge, Headline, Subtitle & Chamfered CTA */}
              <div className="lg:col-span-7 text-left space-y-3.5 sm:space-y-4">
                {/* Breadcrumb */}
                <nav
                  aria-label="Breadcrumb"
                  className="text-xs sm:text-sm text-blue-100/85 flex items-center gap-2 font-normal"
                >
                  <Link href="/" className="hover:text-white underline underline-offset-2 transition-colors">
                    Home
                  </Link>
                  <span className="text-blue-200/60">/</span>
                  <span className="text-white font-medium">List your institute</span>
                </nav>

                {/* Outlined Tag Pill */}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded border border-white/25 bg-white/5 backdrop-blur-xs text-white text-xs sm:text-sm font-normal tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 shrink-0" />
                  <span>For coaching institutes</span>
                </div>

                {/* Main Title */}
                <h1 className="text-[28px] sm:text-4xl md:text-[46px] lg:text-[54px] xl:text-[62px] font-medium text-white tracking-tight leading-[1.16]">
                  List Your Institute in Just
                  <span className="block font-bold mt-1.5">
                    <span className="text-sky-200 underline decoration-sky-300/50 decoration-2 underline-offset-8">
                      60 Seconds!
                    </span>{' '}
                    <span className="text-yellow-300 whitespace-nowrap">- Free</span>
                  </span>
                </h1>

                {/* Subtitle */}
                <p className="text-[15px] sm:text-lg lg:text-[19px] text-blue-100/90 font-normal max-w-2xl leading-relaxed">
                  Reach students actively comparing options in your city. No listing fee, ever.
                </p>

                {/* Primary CTA (Single Chamfered Button Matching Reference Design) */}
                <div className="pt-2">
                  <div className="inline-block w-full sm:w-auto drop-shadow-[0_10px_22px_rgba(3,20,45,0.28)]">
                    <button
                      type="button"
                      onClick={() => handleStartListingNow()}
                      style={{
                        clipPath:
                          'polygon(11px 0, 100% 0, 100% calc(100% - 11px), calc(100% - 11px) 100%, 0 100%, 0 11px)',
                      }}
                      className="group w-full sm:w-auto justify-center px-8 py-4 bg-[#dce5ff] hover:bg-[#ebf0ff] text-slate-900 font-medium text-[15px] sm:text-base tracking-tight transition-all duration-200 inline-flex items-center gap-2.5 cursor-pointer active:scale-95"
                    >
                      <span>Register Free</span>
                      <ArrowUpRight
                        size={17}
                        className="stroke-[2] text-slate-800 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Direct Registration Card (opens Institute Categories in blank popup after auth) */}
              <div className="lg:col-span-5 w-full max-w-[440px] lg:max-w-[430px] lg:ml-auto">
                <HeroInstituteRegisterCard
                  session={session}
                  sessionStatus={sessionStatus}
                  onOpenCategoriesPopup={openCategoriesBlankPopup}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. EXPLORE INSTITUTE CATEGORIES (Clean Cards Without Search or Footer Hint) */}
        {/* ========================================================================= */}
        <section
          ref={categoriesSectionRef}
          id="categories-section"
          className="py-10 sm:py-12 bg-white border-b border-slate-200/70 scroll-mt-16 sm:scroll-mt-20"
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Header Row */}
            <div className="max-w-3xl pb-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                Explore Institute Categories
              </h2>
            </div>

            {/* Dynamic Categories Wide Grid (4 cols on xl screens) */}
            <div className="mt-4">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-2xl border border-slate-200/70 bg-white animate-pulse space-y-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-slate-200 rounded w-3/4" />
                          <div className="h-3 bg-slate-100 rounded w-1/2" />
                        </div>
                      </div>
                      <div className="h-8 bg-slate-50 rounded" />
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="text-center py-12 p-6 rounded-2xl border border-rose-200 bg-rose-50/50 max-w-md mx-auto">
                  <AlertTriangle size={36} className="text-rose-500 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-800">Could not load categories</p>
                  <p className="text-xs text-slate-500 mt-1">Please check your connection and retry.</p>
                  <button
                    type="button"
                    onClick={() => {
                      fetchInstituteCategories({ forceRefresh: true })
                        .then((data) => setCategories(data))
                        .catch(() => setError(true));
                    }}
                    className="mt-4 px-4 py-2 bg-white text-xs font-bold text-slate-700 rounded-lg border border-slate-300 hover:bg-slate-100 transition shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RefreshCw size={13} />
                    <span>Try Again</span>
                  </button>
                </div>
              ) : categories.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-2xl border border-slate-200 bg-slate-50 max-w-lg mx-auto">
                  <FolderTree size={36} className="text-slate-400 mx-auto mb-2" />
                  <p className="text-base font-bold text-slate-800">No categories found</p>
                  <p className="text-xs text-slate-500 mt-1">Categories are currently being updated. Please check back shortly.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                  {categories.map((cat, idx) => {
                    const catKey = String(cat._id || cat.id || cat.slug || cat.name);
                    const coursesCount =
                      cat.coursesCount ?? (Array.isArray(cat.courses) ? cat.courses.length : 0);
                    const isRedirecting = redirectingCatId === catKey;
                    const isFirstCard = idx === 0;
                    const isHighlighted = highlightedCardIndex === idx;

                    return (
                      <button
                        ref={isFirstCard ? firstCardRef : null}
                        key={catKey}
                        type="button"
                        disabled={Boolean(redirectingCatId)}
                        onClick={() => handleCategorySelect(cat)}
                        onMouseEnter={() => {
                          if (isHighlighted) setHighlightedCardIndex(null);
                        }}
                        title={`Select ${cat.name}`}
                        className={`w-full text-left p-4 sm:p-6 rounded-2xl sm:rounded-3xl border transition-all duration-300 cursor-pointer group flex flex-col justify-between min-h-[164px] sm:min-h-[184px] relative overflow-hidden ${isHighlighted
                          ? 'border-2 border-[#2271b1] ring-4 ring-blue-500/30 bg-gradient-to-b from-blue-50/80 via-white to-blue-50/40 shadow-2xl scale-[1.01] sm:scale-105 -translate-y-1 sm:-translate-y-2 z-20'
                          : 'border-slate-200/90 bg-gradient-to-b from-white via-white to-slate-50/50 hover:bg-gradient-to-b hover:from-white hover:to-blue-50/30 hover:border-[#2271b1] hover:shadow-2xl hover:-translate-y-1.5 hover:scale-[1.02] shadow-sm'
                          } disabled:cursor-wait`}
                      >
                        {/* Top Gradient Highlight Bar */}
                        <div
                          className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-300 ${isHighlighted
                            ? 'bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 animate-pulse'
                            : 'bg-gradient-to-r from-[#2271b1]/30 via-[#2271b1] to-sky-400 opacity-0 group-hover:opacity-100'
                            }`}
                        />

                        {/* Top Meta Badges Row */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          {isHighlighted ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2271b1] text-white text-[11px] font-black animate-pulse shadow-sm">
                              <Sparkles size={12} className="animate-spin text-amber-300 shrink-0" />
                              <span>Click to List Now</span>
                            </span>
                          ) : isFirstCard ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-[10.5px] font-black tracking-wide">
                              ⭐ Popular Category
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10.5px] font-bold">
                              Verified Stream
                            </span>
                          )}

                          {/* Arrow Circle Indicator */}
                          <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 shadow-2xs ${isHighlighted
                              ? 'bg-[#2271b1] text-white scale-110 shadow-md'
                              : 'bg-slate-100 group-hover:bg-[#2271b1] group-hover:text-white text-slate-500 group-hover:scale-105 group-hover:translate-x-0.5'
                              }`}
                          >
                            {isRedirecting ? (
                              <Loader2 size={14} className="animate-spin text-white" />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </span>
                        </div>

                        {/* Card Body: Icon + Title & Course Badges */}
                        <div className="flex-1 flex items-center">
                          <div className="flex items-start gap-3.5 w-full">
                            {/* Discipline Icon */}
                            <div
                              className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 p-3 transition-all duration-300 shadow-sm ${isHighlighted
                                ? 'bg-[#2271b1] text-white scale-105 shadow-md'
                                : 'bg-blue-50/80 border border-blue-200/80 text-[#2271b1] group-hover:bg-[#2271b1] group-hover:text-white group-hover:scale-105'
                                }`}
                            >
                              {renderCategoryIcon(cat, 26)}
                            </div>

                            <div className="min-w-0 flex-1 pt-0.5">
                              <h3 className="text-base font-bold text-slate-900 group-hover:text-[#2271b1] leading-snug break-words transition-colors">
                                {cat.name}
                              </h3>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                {coursesCount > 0 ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/90 text-[11px] font-bold text-[#1d5fa3] group-hover:bg-blue-100/90 transition-colors">
                                    <BookOpen size={11} className="shrink-0 text-[#2271b1]" />
                                    <span>
                                      {coursesCount} {coursesCount === 1 ? 'Course' : 'Courses'} Available
                                    </span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
                                    Coaching Directory
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Bottom Action Footer */}
                        <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-end text-xs font-bold transition-colors">
                          <span className="inline-flex items-center gap-1.5 text-[#2271b1] font-extrabold group-hover:translate-x-1 transition-transform">
                            <span>Continue</span>
                            <ArrowRight size={13} />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. WHY 900+ COACHING INSTITUTES CHOOSE EDUCATIONMASTERS TO GROW */}
        {/* ========================================================================= */}
        <section className="py-10 sm:py-14 bg-white border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-6xl mx-auto mb-8 sm:mb-10">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                Why <span className="font-black text-slate-950">900+</span> Coaching Institutes Choose{' '}
                <span className="text-yellow-500 whitespace-nowrap">EducationMasters</span> to Grow
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 max-w-[1360px] mx-auto">
              {[
                { title: 'Establish Online Presence', desc: 'Create a permanent, search-indexed digital presence for your institute.' },
                { title: 'Showcase Courses', desc: 'Highlight all your degree, diploma, and competitive exam courses with full syllabi.' },
                { title: 'Reach Targeted Students', desc: 'Reach thousands of learners actively exploring competitive exam coaching.' },
                { title: 'Information Accessibility', desc: 'Make fee schedules, timings, and faculty credentials easily accessible to parents.' },
                { title: 'Build Course Awareness', desc: 'Promote new batches, demo sessions, and foundation curricula seamlessly.' },
                { title: 'Drive Student Inquiries', desc: 'Create direct channels for student queries, admission calls, and campus visits.' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="p-5 sm:p-6 rounded-2xl bg-slate-50/60 border border-slate-200/90 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all"
                >
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 border border-teal-200/80 flex items-center justify-center font-bold text-xs mb-3 shadow-2xs">
                    ✓
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. WHY SHOULD YOU LIST YOUR INSTITUTE (6 Reasons) */}
        {/* ========================================================================= */}
        <section className="py-12 sm:py-14 bg-slate-50/60 border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-6xl mx-auto mb-8 sm:mb-10">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                Why Should You List Your Institute on{' '}
                <span className="text-yellow-500 whitespace-nowrap">EducationMasters?</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Reason 1 */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md shadow-blue-500/25">
                  1
                </div>
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors text-center">
                  Get Discovered by More Students
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
                  Make your institute visible to students exploring coaching centres and professional training programmes on EducationMasters.
                </p>
              </div>

              {/* Reason 2 */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:border-emerald-500 hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-lg mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md shadow-emerald-500/25">
                  2
                </div>
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-600 transition-colors text-center">
                  Build Your Online Presence
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
                  Give your institute a dedicated online profile where students can explore your courses, facilities and contact information.
                </p>
              </div>

              {/* Reason 3 */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:border-purple-500 hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-lg mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md shadow-purple-500/25">
                  3
                </div>
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-purple-600 transition-colors text-center">
                  Attract Potential Student Enquiries
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
                  Make it easier for interested students to discover your institute and connect with your admission team.
                </p>
              </div>

              {/* Reason 4 */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:border-amber-500 hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-lg mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md shadow-amber-500/25">
                  4
                </div>
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-amber-600 transition-colors text-center">
                  Showcase All Your Courses
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
                  Display multiple courses, specialisations, programme duration and fee details in one place.
                </p>
              </div>

              {/* Reason 5 */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:border-sky-500 hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center font-black text-lg mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md shadow-sky-500/25">
                  5
                </div>
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-sky-600 transition-colors text-center">
                  Build Trust &amp; Credibility
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
                  Highlight your faculty, infrastructure, achievements and institute facilities to help students learn more about your institute.
                </p>
              </div>

              {/* Reason 6 */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs hover:border-indigo-500 hover:shadow-lg hover:-translate-y-0.5 transition-all group flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-lg mx-auto mb-4 group-hover:scale-110 transition-transform shadow-md shadow-indigo-500/25">
                  6
                </div>
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors text-center">
                  Reach the Right Audience
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed text-center">
                  Get your institute listed under relevant categories so students can explore institutes matching their learning interests.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. WHAT BENEFITS DO YOU GET (6 Features Grid) */}
        {/* ========================================================================= */}
        <section className="py-10 sm:py-12 bg-white border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-4xl mx-auto mb-8 sm:mb-10">
              {/* <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-3 py-1 rounded-md mb-3">
                <Award size={14} />
                <span>Feature Showcase</span>
              </div> */}
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                What Benefits Do You Get by Listing Your Institute?
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Benefit 1 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Building2 size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  Dedicated Institute Profile
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Create an online identity for your institute with important information in one place.
                </p>
              </div>

              {/* Benefit 2 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <BookOpen size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                  Course &amp; Fee Details
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Showcase your available courses, programme duration, specialisations and fee structure.
                </p>
              </div>

              {/* Benefit 3 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <ShieldCheck size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-600 transition-colors">
                  Faculty &amp; Infrastructure Highlights
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Highlight your experienced trainers, classrooms, laboratories and learning facilities.
                </p>
              </div>

              {/* Benefit 4 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Camera size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-600 transition-colors">
                  Photos &amp; Videos
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Give students a glimpse of your institute through campus images, classroom photographs and videos.
                </p>
              </div>

              {/* Benefit 5 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Phone size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-600 transition-colors">
                  Direct Contact Information
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Make your mobile number, email address, website and location accessible to interested students.
                </p>
              </div>

              {/* Benefit 6 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all group">
                <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                  <Users size={24} />
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
                  Student Enquiry Opportunities
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Provide students with an easy way to connect with your institute for course-related information.
                </p>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* IN-BETWEEN CTA 2: Mid-Page Conversion Banner */}
            {/* ========================================================================= */}
            <div className="mt-6 sm:mt-8 py-3.5 px-5 sm:py-4 sm:px-7 rounded-2xl bg-[#1c2c3d] text-white border border-slate-700/80 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 shadow-xl relative overflow-hidden">
              {/* Footer ambient background glow */}
              <div className="absolute inset-0 pointer-events-none opacity-30 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,#38bdf8,transparent)]" />
              <div className="absolute right-0 bottom-0 w-64 h-24 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="max-w-2xl text-left relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold uppercase tracking-wider mb-1">
                  <CheckCircle size={12} />
                  <span>Free Registration • Instant Setup</span>
                </div>
                <h3 className="text-base sm:text-lg md:text-xl font-black tracking-tight text-white">
                  Join Over 1,000+ Verified Academies &amp; Institutes Today
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-normal">
                  Reach active students in your district and state searching for coaching batches.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0 relative z-10">
                <button
                  type="button"
                  onClick={() => handleStartListingNow()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Building2 size={15} />
                  <span>Start Listing Now in 60s</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 5. HOW STUDENTS CAN DISCOVER YOUR INSTITUTE (4 Steps) */}
        {/* ========================================================================= */}
        <section className="py-10 sm:py-14 bg-slate-50/70 border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-4xl mx-auto mb-8 sm:mb-10">
              {/* <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-md mb-3">
                <Compass size={14} />
                <span>Student Journey</span>
              </div> */}
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                How Students Can Discover Your Institute
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
              {/* Step 1 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80 font-black flex items-center justify-center text-sm mb-4 shadow-2xs">
                    01
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Step 1: Students Explore EducationMasters
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Students visit the platform to search for coaching institutes and training opportunities.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-bold text-blue-600 flex items-center gap-1">
                  <span>Explore Search</span>
                  <ChevronRight size={13} />
                </div>
              </div>

              {/* Step 2 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 font-black flex items-center justify-center text-sm mb-4 shadow-2xs">
                    02
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Step 2: Browse Relevant Categories
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    They explore categories such as government coaching, language institutes, digital marketing and computer training.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                  <span>Category Matching</span>
                  <ChevronRight size={13} />
                </div>
              </div>

              {/* Step 3 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 border border-purple-200/80 font-black flex items-center justify-center text-sm mb-4 shadow-2xs">
                    03
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Step 3: Discover Your Institute
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Students can view your institute profile, courses, fees, facilities and other important details.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-bold text-purple-600 flex items-center gap-1">
                  <span>Detailed Profile</span>
                  <ChevronRight size={13} />
                </div>
              </div>

              {/* Step 4 */}
              <div className="p-6 rounded-2xl border border-slate-200/90 bg-white shadow-xs hover:border-[#2271b1] hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80 font-black flex items-center justify-center text-sm mb-4 shadow-2xs">
                    04
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Step 4: Connect with Your Institute
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Interested students can reach out using the contact and enquiry information available on your listing.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] font-bold text-amber-600 flex items-center gap-1">
                  <span>Direct Inquiries</span>
                  <ChevronRight size={13} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* HIGH-IMPACT IN-BETWEEN BANNER (Verified Student Leads - Footer Dark Theme) */}
        {/* ========================================================================= */}
        <section className="py-6 sm:py-10 bg-slate-50/50">
          <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#1c2c3d] text-white p-6 sm:p-10 lg:p-12 shadow-2xl text-center border border-slate-700/80">
              {/* Footer ambient background glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,#38bdf8,transparent)]"
              />
              {/* Subtle Grid Accent Pattern */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.15] [background-image:radial-gradient(#ffffff_1.2px,transparent_1.2px)] [background-size:24px_24px]"
              />
              {/* Ambient Glow Orbs */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 bg-sky-500/10 blur-3xl rounded-full"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-20 w-72 h-72 bg-emerald-500/10 blur-3xl rounded-full"
              />

              <div className="relative z-10 max-w-4xl mx-auto">
                {/* Top Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-slate-700 text-yellow-300 text-[11px] sm:text-xs font-black tracking-wider uppercase shadow-inner mb-4">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span>JOIN 500+ COACHING INSTITUTES</span>
                </div>

                {/* Main Headline */}
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-[44px] font-black tracking-tight leading-[1.2] text-white">
                  Ready to Fill Your Next Batch with{' '}
                  <span className="text-yellow-300 underline decoration-yellow-400 underline-offset-4 sm:underline-offset-8">
                    Verified Student Leads
                  </span>
                  ?
                </h2>

                {/* Subtitle */}
                <p className="mt-3.5 sm:mt-4 text-xs sm:text-sm md:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
                  Get listed in 5 minutes. Live in 24 hours. 14-day free trial on Pro. No credit card required. 96% of coaching institutes renew &mdash; because the leads are real and the ROI is undeniable.
                </p>

                {/* Action Buttons */}
                <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
                  <button
                    type="button"
                    onClick={handleStartListingNow}
                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs sm:text-sm md:text-base shadow-xl shadow-yellow-500/20 hover:shadow-yellow-400/30 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                  >
                    <span>List My Coaching Free</span>
                    <ArrowRight size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={scrollToCategories}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-white font-bold text-xs sm:text-sm md:text-base border border-slate-600/70 transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                  >
                    <FolderTree size={16} />
                    <span>Explore Categories</span>
                  </button>
                </div>

                {/* Trust Badges Strip */}
                <div className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs font-bold text-slate-200">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                    <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                    <span>100% Free Basic Listing</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                    <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                    <span>No Credit Card</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                    <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                    <span>Live in 24 Hours</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700">
                    <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                    <span>Cancel Anytime</span>
                  </span>
                </div>

              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 7. WHAT CAN YOU SHOWCASE ON YOUR INSTITUTE PROFILE? (Professional Redesign) */}
        {/* ========================================================================= */}
        <section className="py-8 sm:py-12 bg-white border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8">
            <div className="text-center max-w-4xl mx-auto mb-8 sm:mb-10">
              {/* <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md mb-2">
                <FileCheck size={13} />
                <span>Complete Profile Capabilities</span>
              </div> */}
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                What Can You Showcase on Your Institute Profile?
              </h2>
              <p className="mt-2 text-sm sm:text-base font-semibold text-blue-700 italic">
                Let Students Know What Makes Your Institute Different.
              </p>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl mx-auto">
                Present your institute professionally with all the important information students need before choosing a coaching or training centre.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4.5 max-w-[1360px] mx-auto">
              {[
                {
                  icon: Building2,
                  color: 'text-blue-600 bg-blue-50 border-blue-200/80',
                  title: 'Institute Name & Introduction',
                  desc: 'Publish your official institute title, establishment year, mission statement, accreditation, and about section.',
                  tag: 'Brand Identity',
                },
                {
                  icon: BookOpen,
                  color: 'text-indigo-600 bg-indigo-50 border-indigo-200/80',
                  title: 'Courses & Specialisations',
                  desc: 'List all academic, diploma, and competitive exam courses with syllabus coverage, batch sizes, and class timings.',
                  tag: 'Syllabus & Batches',
                },
                {
                  icon: CreditCard,
                  color: 'text-emerald-600 bg-emerald-50 border-emerald-200/80',
                  title: 'Course Fees & Duration',
                  desc: 'Transparent course fees, installment options, discount schemes, and total training duration in months or weeks.',
                  tag: 'Pricing Transparency',
                },
                {
                  icon: GraduationCap,
                  color: 'text-purple-600 bg-purple-50 border-purple-200/80',
                  title: 'Faculty & Trainer Details',
                  desc: 'Highlight experienced subject teachers, mentor profiles, years of teaching expertise, and educator credentials.',
                  tag: 'Expert Mentors',
                },
                {
                  icon: School,
                  color: 'text-cyan-600 bg-cyan-50 border-cyan-200/80',
                  title: 'Infrastructure & Facilities',
                  desc: 'Showcase smart AC classrooms, computer laboratories, library resources, Wi-Fi connectivity, and hostel facilities.',
                  tag: 'Campus Amenities',
                },
                {
                  icon: Trophy,
                  color: 'text-amber-600 bg-amber-50 border-amber-200/80',
                  title: 'Institute Achievements',
                  desc: 'Feature top rankers, selection hall of fame, student success rates, competitive exam cutoffs, and institute awards.',
                  tag: 'Proven Results',
                },
                {
                  icon: Camera,
                  color: 'text-rose-600 bg-rose-50 border-rose-200/80',
                  title: 'Classroom & Campus Images',
                  desc: 'Upload high-resolution photographs of campus exterior, computer labs, library reading rooms, and classroom lectures.',
                  tag: 'Visual Tour',
                },
                {
                  icon: PhoneCall,
                  color: 'text-sky-600 bg-sky-50 border-sky-200/80',
                  title: 'Contact Number & Email Address',
                  desc: 'Direct mobile number, dedicated WhatsApp admission helpline, landline, and official email for instant lead response.',
                  tag: 'Direct Connect',
                },
                {
                  icon: Share2,
                  color: 'text-fuchsia-600 bg-fuchsia-50 border-fuchsia-200/80',
                  title: 'Website & Social Media Links',
                  desc: 'Connect your official website, YouTube channel, Telegram study group, Facebook page, and Instagram profile.',
                  tag: 'Digital Reach',
                },
                {
                  icon: MapPin,
                  color: 'text-teal-600 bg-teal-50 border-teal-200/80',
                  title: 'Complete Address & Location',
                  desc: 'Pinpointed Google Maps coordinates, landmark directions, metro/bus stop guidance, and branch office addresses.',
                  tag: 'Geo-Tagged',
                },
              ].map((item, idx) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={idx}
                    className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-[#2271b1] hover:shadow-md transition-all flex items-start gap-3.5 sm:gap-4 group"
                  >
                    {/* Feature Icon */}
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform ${item.color}`}
                    >
                      <IconComponent size={21} />
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#2271b1] transition-colors">
                          {item.title}
                        </h3>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full shrink-0">
                          <Check size={10} className="stroke-[3]" />
                          <span>{item.tag}</span>
                        </span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>



        {/* ========================================================================= */}
        {/* 9. LIST YOUR INSTITUTE IN JUST 3 SIMPLE STEPS (Interactive Display) */}
        {/* ========================================================================= */}
        <section className="py-10 sm:py-14 bg-slate-50/70 border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-4xl mx-auto mb-10 sm:mb-14">

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight">
                List Your Institute in Just 3 Simple Steps!
              </h2>
              <p className="mt-2 text-sm sm:text-base font-semibold text-blue-700 italic">
                Getting Started Is Quick, Simple and Hassle-Free.
              </p>
            </div>

            {/* Interactive Step Switcher (Wide Format) */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-8 lg:p-10 shadow-sm max-w-5xl mx-auto">
              {/* Step Navigation Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 bg-slate-100 rounded-2xl mb-6 sm:mb-8">
                {[
                  { step: 1, label: 'Step 1: Registration Form' },
                  { step: 2, label: 'Step 2: Submit Institute Details' },
                  { step: 3, label: 'Step 3: Get Published Online' },
                ].map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setActiveStepTab(s.step)}
                    className={`py-3 sm:py-3.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-center ${activeStepTab === s.step
                      ? 'bg-white text-blue-700 shadow-sm border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <span>{s.label}</span>
                  </button>
                ))}
              </div>

              {/* Step Content Preview */}
              <div className="p-4 sm:p-8 rounded-2xl bg-slate-50/80 border border-slate-200/90">
                {activeStepTab === 1 && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-base shrink-0 shadow-sm">
                        1
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">
                          Step 1: Fill Out the Registration Form
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600">
                          Enter your institute name, category, contact details and basic information.
                        </p>
                      </div>
                    </div>
                    <div className="sm:pl-14 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Official academy/institute title &amp; establishment year</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Discipline category selection</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Primary contact person &amp; admission desk number</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>City, State, and District tagging</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeStepTab === 2 && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-extrabold text-base shrink-0 shadow-sm">
                        2
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">
                          Step 2: Submit Your Institute Details
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600">
                          Provide your course information, address and other relevant details for verification.
                        </p>
                      </div>
                    </div>
                    <div className="sm:pl-14 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Select courses offered from verified syllabus list</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Upload institute official logo &amp; campus photos</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Campus facilities &amp; operating hours</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>AI-assisted academy description builder</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeStepTab === 3 && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-purple-600 text-white flex items-center justify-center font-extrabold text-base shrink-0 shadow-sm">
                        3
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900">
                          Step 3: Get Listed on EducationMasters
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600">
                          Once your information is reviewed and approved, your institute profile will be published on the platform.
                        </p>
                      </div>
                    </div>
                    <div className="sm:pl-14 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Instant publication with dedicated URL handle</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Ranked in state and city coaching directories</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Direct admission enquiry leads on WhatsApp &amp; Phone</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-600 shrink-0" />
                        <span>Free student guidance &amp; verified badge</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Start Registration Button */}
              <div className="mt-6 sm:mt-8 text-center">
                <button
                  type="button"
                  onClick={() => handleStartListingNow()}
                  className="w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-[#2271b1] hover:bg-[#1a5c91] text-white font-extrabold text-sm sm:text-base shadow-md hover:shadow-lg transition-all inline-flex items-center gap-2.5 cursor-pointer active:scale-95"
                >
                  <Sparkles size={18} className="shrink-0" />
                  <span>Start Listing Now &mdash; It&apos;s Just 60 Seconds</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 10. FREQUENTLY ASKED QUESTIONS (Full Width 1360px & Image 4 Design) */}
        {/* ========================================================================= */}
        <section className="py-8 sm:py-12 bg-white border-b border-slate-200/70">
          <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8">
            <div className="text-center max-w-4xl mx-auto mb-8 sm:mb-10">
              <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md mb-2">
                <HelpCircle size={13} />
                <span>Everything You Need to Know</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                Frequently Asked Questions
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-slate-500">
                Common questions from institute directors and coaching academy owners.
              </p>
            </div>

            <div className="space-y-3 sm:space-y-3.5 max-w-[1360px] mx-auto">
              {[
                {
                  q: 'Is listing my coaching institute really free?',
                  a: 'Yes! 100% free basic listing on EducationMasters. You can create your institute profile, showcase your courses, publish admission desk contact numbers, and connect with prospective students without any listing fees.',
                },
                {
                  q: 'How long does it take to get my coaching listed?',
                  a: 'The registration form is designed to be completed in approximately 60 seconds if you have basic details ready. Once submitted, our team reviews and approves your submission so your profile goes live within 24 hours.',
                },
                {
                  q: 'How many student leads will my coaching get monthly?',
                  a: 'Institutes listed on EducationMasters receive between 50 to 500+ direct student enquiries each month depending on course demand, location, search volume, and profile completeness.',
                },
                {
                  q: 'Which exams, courses and cities are supported?',
                  a: 'We support coaching centres and academies across all Indian states and districts for UPSC, SSC, Banking, Railways, IIT-JEE, NEET, State PSCs, Defense, IT & Coding, Digital Marketing, Language Training, and Vocational courses.',
                },
                {
                  q: 'Do you charge any commission on student admission fees?',
                  a: 'No! EducationMasters charges 0% commission on your admissions or course fees. All fees paid by students go 100% directly to your institute.',
                },
                {
                  q: 'Can students contact my institute directly?',
                  a: 'Yes! Interested students can call your official admission number, message directly on WhatsApp, request callback consultations, or visit your campus location mapped directly on your listing.',
                },
                {
                  q: 'Can I list multiple courses and batches under one institute?',
                  a: 'Yes, you can showcase unlimited courses, weekend/weekday batches, fee structures, faculty credentials, syllabus overviews, and demo class schedules under your institute profile.',
                },
                {
                  q: "Can I add my institute's photos, classroom videos, and faculty details?",
                  a: 'Yes, you can upload high-resolution campus photos, laboratory facilities, faculty credentials, past student selections, and classroom videos to build credibility and student trust.',
                },
                {
                  q: 'How do you prevent fake or unauthorized institute listings?',
                  a: 'Every coaching profile undergoes phone verification, physical address verification, and registration certificate review by our compliance team before public activation.',
                },
                {
                  q: 'Can I update my institute details after registration?',
                  a: 'Yes! You can log in and update your course fees, new batch start dates, contact numbers, syllabus changes, and images anytime directly through your institute dashboard.',
                },
              ].map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-xl sm:rounded-2xl border transition-all overflow-hidden ${isOpen
                      ? 'border-[#2271b1] bg-white shadow-md ring-2 ring-blue-50'
                      : 'border-blue-100/90 bg-[#f8faff] hover:bg-white hover:border-blue-300 shadow-2xs'
                      }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#1a365d] hover:text-[#2271b1] transition-colors cursor-pointer"
                    >
                      <span className="leading-snug">{faq.q}</span>
                      <span
                        className={`w-8 h-8 rounded-full bg-[#1d5fa3] text-white flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 ${isOpen ? 'rotate-45 bg-[#0f3477]' : 'hover:scale-105'
                          }`}
                        title={isOpen ? 'Collapse' : 'Expand'}
                      >
                        <Plus size={16} className="stroke-[2.5]" />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4.5 sm:px-5 sm:pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-blue-100/70 pt-3 animate-in fade-in duration-150">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 12. FINAL CALL TO ACTION BANNER (Wide 1360px Display) */}
        {/* ========================================================================= */}
        {/* <section className="py-16 sm:py-24 bg-white">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-tr from-slate-900 via-[#1b2b3a] to-slate-900 text-white p-8 sm:p-14 lg:p-16 text-center shadow-2xl">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-sky-500/20 border border-sky-400/30 text-sky-300 text-xs font-bold uppercase tracking-wider mb-5">
                <Sparkles size={14} />
                <span>Join Over 1,000+ Verified Academies</span>
              </div>

              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tight max-w-3xl mx-auto leading-tight">
                Give Your Institute the Visibility It Deserves!
              </h2>

              <p className="mt-5 text-xs sm:text-sm md:text-base text-slate-300 max-w-3xl mx-auto leading-relaxed">
                Your institute has courses to offer and students to reach. Take the next step towards building your digital presence with Education Masters. Get listed, showcase your expertise and make it easier for students to discover your institute.
              </p>

              <p className="mt-3 text-xs sm:text-sm font-bold text-amber-400">
                List Your Institute Today – It&apos;s Just 60 Seconds Away!
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => handleStartListingNow()}
                  className="px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-sm sm:text-base shadow-lg transition-all active:scale-95 cursor-pointer flex items-center gap-2.5"
                >
                  <Building2 size={18} />
                  <span>Start Listing Now</span>
                  <ArrowRight size={17} />
                </button>

                <button
                  type="button"
                  onClick={scrollToCategories}
                  className="px-7 py-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm sm:text-base border border-white/20 transition-all active:scale-95 cursor-pointer flex items-center gap-2"
                >
                  <FolderTree size={17} />
                  <span>Choose Category</span>
                </button>
              </div>
            </div>
          </div>
        </section> */}
      </main>

      <Footer />
    </div>
  );
}
