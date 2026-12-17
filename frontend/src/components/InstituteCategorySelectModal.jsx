'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, usePathname } from 'next/navigation';
import axios from 'axios';
import {
  X,
  Search,
  FolderTree,
  GraduationCap,
  ShieldCheck,
  Calculator,
  Scale,
  Cpu,
  Stethoscope,
  Briefcase,
  Palette,
  Wrench,
  BookOpen,
  ChevronRight,
  ArrowRight,
  Loader2,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { getBackendUrl } from '@/utils/api';

let cachedCategories = null;
let cachedCategoriesTimestamp = 0;
let inFlightCategoriesPromise = null;
const CATEGORIES_CACHE_TTL_MS = 60 * 1000;

/**
 * Normalizes a category name or string into a URL-safe slug.
 */
export function slugifyCategory(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Builds the /list-your-institute redirect URL for a chosen institute category.
 */
export function buildListYourInstituteUrl(cat) {
  if (!cat) return '/list-your-institute';
  const catId = String(cat._id || cat.id || cat.slug || '').trim();
  const catSlug = cat.slug || slugifyCategory(cat.name);
  const params = new URLSearchParams();
  if (catId) params.set('category', catId);
  if (catSlug) params.set('categoryName', catSlug);
  const qs = params.toString();
  return qs ? `/list-your-institute?${qs}` : '/list-your-institute';
}

/**
 * Fetches active institute categories from API endpoints with in-memory caching.
 */
export async function fetchInstituteCategories({ forceRefresh = false } = {}) {
  const isCacheFresh =
    Array.isArray(cachedCategories) &&
    cachedCategories.length > 0 &&
    Date.now() - cachedCategoriesTimestamp < CATEGORIES_CACHE_TTL_MS;

  if (!forceRefresh && isCacheFresh) {
    return cachedCategories;
  }

  if (!forceRefresh && inFlightCategoriesPromise) {
    return inFlightCategoriesPromise;
  }

  const baseUrl = getBackendUrl();
  const endpoints = [
    `${baseUrl}/apis/v1/institute-categories/all`,
    `${baseUrl}/apis/v1/institute-categories?limit=200`,
    `${baseUrl}/apis/v1/course-categories/all`,
  ];

  if (baseUrl !== '') {
    endpoints.push('/apis/v1/institute-categories/all');
  }

  inFlightCategoriesPromise = (async () => {
    try {
      let anySucceeded = false;
      for (const endpoint of endpoints) {
        try {
          const res = await axios.get(endpoint);
          const list = res?.data?.data || res?.data;
          if (Array.isArray(list)) {
            anySucceeded = true;
            if (list.length > 0) {
              cachedCategories = list;
              cachedCategoriesTimestamp = Date.now();
              return list;
            }
          }
        } catch {
          // Try next endpoint fallback
        }
      }
      if (!anySucceeded && !cachedCategories) {
        throw new Error('Failed to load institute categories');
      }
      return Array.isArray(cachedCategories) ? cachedCategories : [];
    } finally {
      inFlightCategoriesPromise = null;
    }
  })();

  return inFlightCategoriesPromise;
}

/**
 * Warms the institute categories cache (e.g. on button hover or focus).
 */
export function prefetchInstituteCategories() {
  fetchInstituteCategories().catch(() => { });
}

/**
 * Renders SVG markup, image icon URL, or discipline-matched Lucide icon fallback.
 */
export function renderCategoryIcon(cat, size = 20) {
  if (!cat) return <GraduationCap size={size} className="text-[#2271b1]" />;

  const svgCode = cat.svg_icon || cat.icon;
  if (svgCode && typeof svgCode === 'string') {
    const trimmed = svgCode.trim();
    if (trimmed.startsWith('<svg') || trimmed.includes('</svg>')) {
      return (
        <div
          className="w-full h-full flex items-center justify-center shrink-0 [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-[32px] [&>svg]:max-h-[32px]"
          dangerouslySetInnerHTML={{ __html: trimmed }}
        />
      );
    }
    if (trimmed.startsWith('http') || trimmed.startsWith('/') || trimmed.startsWith('data:image')) {
      return (
        <img
          src={trimmed}
          alt={cat.name || 'Category'}
          className="w-full h-full object-contain max-w-[32px] max-h-[32px] shrink-0"
        />
      );
    }
  }

  const name = (cat.name || '').toLowerCase();
  if (name.includes('civil') || name.includes('upsc') || name.includes('law') || name.includes('judiciary')) {
    return <Scale size={size} className="text-amber-600" />;
  }
  if (name.includes('eng') || name.includes('jee') || name.includes('tech') || name.includes('it') || name.includes('computer')) {
    return <Cpu size={size} className="text-blue-600" />;
  }
  if (name.includes('med') || name.includes('neet') || name.includes('doctor') || name.includes('clinic')) {
    return <Stethoscope size={size} className="text-emerald-600" />;
  }
  if (name.includes('bank') || name.includes('ssc') || name.includes('finance') || name.includes('account')) {
    return <Calculator size={size} className="text-teal-600" />;
  }
  if (name.includes('manage') || name.includes('mba') || name.includes('business')) {
    return <Briefcase size={size} className="text-indigo-600" />;
  }
  if (name.includes('defense') || name.includes('nda') || name.includes('army') || name.includes('airforce')) {
    return <ShieldCheck size={size} className="text-red-600" />;
  }
  if (name.includes('design') || name.includes('arch') || name.includes('art')) {
    return <Palette size={size} className="text-pink-600" />;
  }
  if (name.includes('repair') || name.includes('mechanic') || name.includes('service')) {
    return <Wrench size={size} className="text-orange-600" />;
  }
  if (name.includes('school') || name.includes('found')) {
    return <GraduationCap size={size} className="text-purple-600" />;
  }

  return <BookOpen size={size} className="text-[#2271b1]" />;
}

const emptySubscribe = () => () => { };

function hasFreshCategoriesCache() {
  return (
    Array.isArray(cachedCategories) &&
    cachedCategories.length > 0 &&
    Date.now() - cachedCategoriesTimestamp < CATEGORIES_CACHE_TTL_MS
  );
}

/**
 * Inline "Explore Institute Categories" picker used inside multi-step
 * white popups (such as post-registration onboarding in AuthModal).
 */
export function ExploreInstituteCategoriesStep({
  onSelectCategory,
  onAfterNavigate,
  onClose,
  heading = 'Choose Your Institute Categories',
  subheading = 'Find the right category for your institute and make it easier for students to discover your courses and training programmes.',
}) {
  const router = useRouter();
  const [categories, setCategories] = useState(() => cachedCategories || []);
  const [loading, setLoading] = useState(() => !hasFreshCategoriesCache());
  const [fetchError, setFetchError] = useState(false);
  const [redirectingId, setRedirectingId] = useState('');

  const loadList = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setFetchError(false);
    try {
      const list = await fetchInstituteCategories({ forceRefresh });
      setCategories(Array.isArray(list) ? list : []);
    } catch {
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchInstituteCategories({ forceRefresh: false })
      .then((list) => {
        if (cancelled) return;
        setCategories(Array.isArray(list) ? list : []);
        setFetchError(false);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setFetchError(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelect = async (cat) => {
    if (!cat || redirectingId) return;
    const catKey = String(cat._id || cat.id || cat.slug || cat.name || '');
    setRedirectingId(catKey);

    if (typeof onSelectCategory === 'function') {
      await onSelectCategory(cat);
      return;
    }

    const targetUrl = buildListYourInstituteUrl(cat);
    router.push(targetUrl);
    if (typeof onAfterNavigate === 'function') {
      onAfterNavigate(cat, targetUrl);
    }
  };

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Header Row */}
      <div className="pb-4 border-b border-slate-100">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight">
            {heading}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm sm:text-[15px] text-slate-600 leading-relaxed">
            {subheading}
          </p>
        </div>
      </div>

      {/* Categories Cards Grid */}
      {loading && categories.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/70 bg-white animate-pulse space-y-4 min-h-[175px]">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-slate-100 shrink-0" />
                <div className="flex-1 space-y-2 pt-1">
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              </div>
              <div className="h-8 bg-slate-50 rounded" />
            </div>
          ))}
        </div>
      ) : fetchError && categories.length === 0 ? (
        <div className="text-center py-12 p-6 rounded-2xl border border-rose-200 bg-rose-50/50 max-w-md mx-auto">
          <FolderTree className="w-10 h-10 text-rose-400 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-800">Could not load categories</p>
          <p className="text-xs text-slate-500 mt-1">Please check your connection and try again.</p>
          <button
            type="button"
            onClick={() => loadList(true)}
            className="mt-4 px-4 py-2 bg-[#2271b1] hover:bg-[#1a5c91] text-white text-xs font-bold rounded-lg transition cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw size={12} />
            <span>Retry</span>
          </button>
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl border border-slate-200 bg-slate-50 max-w-lg mx-auto">
          <FolderTree className="w-10 h-10 text-slate-400 mx-auto mb-2" />
          <p className="text-base font-bold text-slate-800">No categories available</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 pb-2">
          {categories.map((cat, idx) => {
            const catKey = String(cat._id || cat.id || cat.slug || cat.name || '');
            const coursesCount =
              cat.coursesCount ?? (Array.isArray(cat.courses) ? cat.courses.length : 0);
            const isRedirecting = redirectingId === catKey;
            const isFirstCard = idx === 0;

            return (
              <button
                key={catKey}
                type="button"
                disabled={Boolean(redirectingId)}
                onClick={() => handleSelect(cat)}
                title={`Select ${cat.name}`}
                className="w-full text-left p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-gradient-to-b from-white via-white to-slate-50/50 hover:from-white hover:to-blue-50/35 hover:border-[#2271b1] hover:shadow-xl hover:-translate-y-1 transition-all duration-200 cursor-pointer group flex flex-col justify-between min-h-[175px] relative overflow-hidden shadow-sm disabled:cursor-wait"
              >
                <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#2271b1]/30 via-[#2271b1] to-sky-400 opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="flex items-center justify-between gap-2 mb-3">
                  {isFirstCard ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-[10.5px] font-black tracking-wide whitespace-nowrap">
                      &#9733; Popular Category
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10.5px] font-bold whitespace-nowrap">
                      Verified Stream
                    </span>
                  )}

                  <span className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-[#2271b1] text-slate-500 group-hover:text-white flex items-center justify-center shrink-0 transition-all shadow-2xs">
                    {isRedirecting ? (
                      <Loader2 size={14} className="animate-spin text-current" />
                    ) : (
                      <ChevronRight size={15} />
                    )}
                  </span>
                </div>

                <div className="flex-1 flex items-center">
                  <div className="flex items-start gap-3.5 w-full">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-[#2271b1] group-hover:bg-[#2271b1] group-hover:text-white flex items-center justify-center shrink-0 p-2.5 sm:p-3 transition-all shadow-2xs">
                      {renderCategoryIcon(cat, 24)}
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="text-[15px] sm:text-base font-bold text-slate-900 group-hover:text-[#2271b1] leading-snug break-words transition-colors">
                        {cat.name}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {coursesCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/90 text-[11px] font-bold text-[#1d5fa3] whitespace-nowrap">
                            <BookOpen size={11} className="shrink-0 text-[#2271b1]" />
                            <span>
                              {coursesCount} {coursesCount === 1 ? 'Course' : 'Courses'} Available
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                            Coaching Directory
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-end text-xs font-bold transition-colors">
                  <span className="inline-flex items-center gap-1.5 text-[#2271b1] font-extrabold group-hover:translate-x-1 transition-transform">
                    <span>{isRedirecting ? 'Opening...' : 'Continue'}</span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Shared popup for picking an institute category before opening or updating
 * the /list-your-institute wizard.
 */
export default function InstituteCategorySelectModal(props) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient || !props.isOpen) return null;

  return <InstituteCategoryModalDialog {...props} />;
}

function InstituteCategoryModalDialog({
  onClose,
  onSelectCategory,
  categories: externalCategories,
  loading: externalLoading,
  selectedCategoryId = '',
  title = 'Select Institute Category',
  subtitle = 'Add Your Institute',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchInputRef = useRef(null);
  const openedPathRef = useRef(pathname);

  const isControlled = Array.isArray(externalCategories);

  const [searchTerm, setSearchTerm] = useState('');
  const [internalCategories, setInternalCategories] = useState(() => cachedCategories || []);
  const [internalLoading, setInternalLoading] = useState(
    () => !isControlled && !hasFreshCategoriesCache()
  );
  const [fetchError, setFetchError] = useState(false);
  const [redirectingId, setRedirectingId] = useState('');

  const handleRetryFetch = useCallback(async () => {
    setInternalLoading(true);
    setFetchError(false);
    try {
      const list = await fetchInstituteCategories({ forceRefresh: true });
      setInternalCategories(list);
    } catch {
      setFetchError(true);
    } finally {
      setInternalLoading(false);
    }
  }, []);

  // Fetch categories asynchronously on mount in standalone mode and focus search box
  useEffect(() => {
    let cancelled = false;

    if (!isControlled) {
      fetchInstituteCategories({ forceRefresh: false })
        .then((list) => {
          if (cancelled) return;
          setInternalCategories(list);
          setFetchError(false);
          setInternalLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setFetchError(true);
          setInternalLoading(false);
        });
    }

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);

    return () => {
      cancelled = true;
      clearTimeout(focusTimer);
    };
  }, [isControlled]);

  // Close modal automatically after route transitions (e.g. standalone redirect completion)
  useEffect(() => {
    if (!isControlled && pathname && pathname !== openedPathRef.current) {
      onClose?.();
    }
  }, [pathname, isControlled, onClose]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !redirectingId) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [redirectingId, onClose]);

  // Lock background scroll while modal is visible
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const activeCategories = isControlled ? externalCategories : internalCategories;
  const isLoading = isControlled ? Boolean(externalLoading) : internalLoading && activeCategories.length === 0;

  const filteredCategories = useMemo(() => {
    const list = Array.isArray(activeCategories) ? activeCategories : [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => {
      const nameMatch = (c?.name || '').toLowerCase().includes(q);
      const descMatch = (c?.description || '').toLowerCase().includes(q);
      const courseMatch =
        Array.isArray(c?.courses) &&
        c.courses.some(
          (course) =>
            typeof course === 'object' &&
            course !== null &&
            (course.name || '').toLowerCase().includes(q)
        );
      return nameMatch || descMatch || courseMatch;
    });
  }, [activeCategories, searchTerm]);

  const handleCardClick = async (cat) => {
    if (!cat || redirectingId) return;

    if (typeof onSelectCategory === 'function') {
      await onSelectCategory(cat);
      return;
    }

    const catKey = String(cat._id || cat.id || cat.slug || cat.name || '');
    const targetUrl = buildListYourInstituteUrl(cat);

    setRedirectingId(catKey);
    router.push(targetUrl);

    if (pathname === '/list-your-institute') {
      onClose?.();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !redirectingId) {
          onClose?.();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="institute-category-modal-title"
    >
      <div className="bg-white rounded-3xl border border-slate-200 max-w-5xl w-full min-h-[420px] sm:min-h-[500px] max-h-[90vh] p-4 sm:p-6 shadow-2xl flex flex-col gap-4">
        {/* Top Header Row: Breadcrumb + Close Button */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
            <span id="institute-category-modal-title" className="font-black text-slate-900 truncate">
              {title}
            </span>
            <span className="text-slate-400 font-bold shrink-0">&gt;</span>
            <span className="font-semibold text-slate-500 truncate">{subtitle}</span>
          </div>
          {/* <button
            type="button"
            disabled={Boolean(redirectingId)}
            onClick={() => onClose?.()}
            className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-800 transition cursor-pointer disabled:opacity-50 shrink-0"
            aria-label="Close modal"
          >
            <X size={16} />
          </button> */}
        </div>

        {/* Inner Blue-Gray Container */}
        <div className="bg-[#f0f5fa] rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex-1 min-h-0 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Choose Your Category
              </h3>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Select your institute category to continue to the listing form
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search categories..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-8 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-[#2271b1] focus:ring-2 focus:ring-blue-100 shadow-2xs"
              />
              {/* {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                  aria-label="Clear category search"
                >
                  <X size={13} />
                </button>
              )} */}
            </div>
          </div>

          {/* 3-Column Categories Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 content-start items-stretch flex-1 min-h-0 overflow-y-auto pr-1">
            {isLoading ? (
              Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-white rounded-2xl border border-slate-200/80 animate-pulse space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-2 pt-0.5">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-4 bg-slate-100 rounded-full w-1/2" />
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 flex gap-1.5">
                    <div className="h-5 bg-slate-100 rounded-md w-16" />
                    <div className="h-5 bg-slate-100 rounded-md w-20" />
                  </div>
                </div>
              ))
            ) : fetchError && activeCategories.length === 0 ? (
              <div className="col-span-full min-h-[240px] py-10 px-4 text-center bg-white rounded-2xl border border-dashed border-rose-200 flex flex-col items-center justify-center space-y-2.5">
                <FolderTree className="w-9 h-9 text-rose-300 mx-auto" />
                <p className="text-xs font-bold text-slate-800">Unable to Load Categories</p>
                <p className="text-[11px] text-slate-500">
                  Please check your connection and try again.
                </p>
                <button
                  type="button"
                  onClick={handleRetryFetch}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2271b1] hover:bg-[#1a56db] text-white text-xs font-semibold transition cursor-pointer"
                >
                  <RefreshCw size={12} />
                  <span>Retry</span>
                </button>
              </div>
            ) : activeCategories.length === 0 ? (
              <div className="col-span-full min-h-[240px] py-10 px-4 text-center bg-white rounded-2xl border border-dashed border-slate-300 flex flex-col items-center justify-center">
                <FolderTree className="w-9 h-9 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">No Institute Categories Found</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Create institute categories in SuperAdmin under Institutes &gt; Institute Categories.
                </p>
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="col-span-full min-h-[240px] py-10 px-4 text-center bg-white rounded-2xl border border-dashed border-slate-300 flex flex-col items-center justify-center space-y-2">
                <Search className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-800">
                  No categories match &ldquo;{searchTerm}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Show all categories
                </button>
              </div>
            ) : (
              filteredCategories.map((cat) => {
                const catKey = String(cat._id || cat.id || cat.slug || cat.name || '');
                const isSelected =
                  Boolean(selectedCategoryId) &&
                  (String(selectedCategoryId) === String(cat._id) || selectedCategoryId === cat.slug);
                const isRedirecting = redirectingId === catKey;
                const coursesCount =
                  cat.coursesCount ?? (Array.isArray(cat.courses) ? cat.courses.length : 0);
                const courseNames = Array.isArray(cat.courses)
                  ? cat.courses
                    .map((course) =>
                      typeof course === 'object' && course !== null ? String(course.name || '').trim() : ''
                    )
                    .filter(Boolean)
                  : [];
                const cleanDescription = String(cat.description || '').trim();

                return (
                  <button
                    key={catKey}
                    type="button"
                    disabled={Boolean(redirectingId)}
                    onClick={() => handleCardClick(cat)}
                    title={cat.name}
                    className={`w-full h-full text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 cursor-pointer group shadow-xs disabled:cursor-wait ${isRedirecting || isSelected
                      ? 'bg-blue-50/90 border-[#2271b1] ring-2 ring-blue-200 shadow-sm'
                      : 'bg-white border-slate-200/90 hover:border-[#2271b1] hover:shadow-md hover:bg-blue-50/25'
                      }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden p-2 group-hover:bg-white group-hover:border-blue-200 transition-colors shadow-2xs">
                          {renderCategoryIcon(cat, 22)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm sm:text-[15px] font-extrabold text-slate-900 group-hover:text-[#2271b1] leading-snug break-words">
                            {cat.name}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {coursesCount > 0 ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200/80 text-[11px] font-bold text-[#1d5fa3]">
                                <BookOpen size={11} className="shrink-0" />
                                <span>
                                  {coursesCount} {coursesCount === 1 ? 'Course' : 'Courses'} Available
                                </span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
                                Institute Category
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all mt-0.5 ${isRedirecting || isSelected
                          ? 'bg-[#2271b1] text-white'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-[#2271b1] group-hover:text-white group-hover:translate-x-0.5'
                          }`}
                      >
                        {isRedirecting ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : isSelected ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <ChevronRight size={15} />
                        )}
                      </span>
                    </div>

                    {cleanDescription && (
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {cleanDescription}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
