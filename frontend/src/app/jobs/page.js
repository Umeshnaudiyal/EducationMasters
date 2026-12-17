'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  MapPin,
  Search,
  RotateCcw,
  SlidersHorizontal,
  X,
  Sparkles,
  Briefcase,
  Building2,
  Calendar,
  Check,
} from 'lucide-react';
import StateLink from '@/components/StateLink';
import DepartmentLink from '@/components/DepartmentLink';
import { INDIAN_STATES_DATA } from '@/utils/indianStatesData';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import ListingFeedAd from '@/components/ListingFeedAd';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import StateMobileListingCard, {
  formatMobileListingDate,
  resolveListingStateName,
} from '@/components/state/StateMobileListingCard';
import StateMobileViewToggle from '@/components/state/StateMobileViewToggle';
import { getImageUrl } from '@/utils/image';
import { API_BASE } from '@/utils/api';

const BATCH_SIZE = 20;
const INITIAL_VISIBLE = 12;
const STEP_VISIBLE = 12;

// Built-in Country Presets
const DEFAULT_COUNTRIES = [
  { code: 'IN', slug: 'india', name: 'India', flag: '🇮🇳' },
  { code: 'ALL', slug: 'all', name: 'All Countries', flag: '🌍' },
  { code: 'US', slug: 'united-states', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', slug: 'united-kingdom', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'CA', slug: 'canada', name: 'Canada', flag: '🇨🇦' },
  { code: 'AU', slug: 'australia', name: 'Australia', flag: '🇦🇺' },
  { code: 'AE', slug: 'united-arab-emirates', name: 'UAE', flag: '🇦🇪' },
  { code: 'SG', slug: 'singapore', name: 'Singapore', flag: '🇸🇬' },
  { code: 'DE', slug: 'germany', name: 'Germany', flag: '🇩🇪' },
];

// Popular States Quick-Filter Chips
const POPULAR_STATES = [
  { name: 'All India', slug: 'all-india', shortName: '🇮🇳 All India (Central)' },
  { name: 'Delhi', slug: 'delhi', shortName: 'Delhi' },
  { name: 'Uttar Pradesh', slug: 'uttar-pradesh', shortName: 'UP' },
  { name: 'Bihar', slug: 'bihar', shortName: 'Bihar' },
  { name: 'Rajasthan', slug: 'rajasthan', shortName: 'Rajasthan' },
  { name: 'Maharashtra', slug: 'maharashtra', shortName: 'Maharashtra' },
  { name: 'Madhya Pradesh', slug: 'madhya-pradesh', shortName: 'MP' },
  { name: 'Haryana', slug: 'haryana', shortName: 'Haryana' },
  { name: 'Uttarakhand', slug: 'uttarakhand', shortName: 'Uttarakhand' },
  { name: 'West Bengal', slug: 'west-bengal', shortName: 'West Bengal' },
  { name: 'Punjab', slug: 'punjab', shortName: 'Punjab' },
];

function JobsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initial Filter State from URL
  const initialCountry = searchParams.get('country') || 'india';
  const initialState = searchParams.get('state') || 'all';
  const initialSearch = searchParams.get('search') || '';

  const [bufferedJobs, setBufferedJobs] = useState([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [totalJobs, setTotalJobs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [apiPage, setApiPage] = useState(1);
  const [hasMoreApi, setHasMoreApi] = useState(true);

  const [expiringJobs, setExpiringJobs] = useState([]);
  const [expiringTotal, setExpiringTotal] = useState(0);
  const [rightTab, setRightTab] = useState('expiring');
  const [mobileView, setMobileView] = useState('list');

  // Filter States
  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
  const [selectedState, setSelectedState] = useState(initialState);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [searchInput, setSearchInput] = useState(initialSearch);

  // Dynamic States & Countries data from API
  const [statesList, setStatesList] = useState(INDIAN_STATES_DATA);
  const [countriesList, setCountriesList] = useState(DEFAULT_COUNTRIES);

  // Fetch dynamic states & countries on mount
  useEffect(() => {
    const loadTaxonomies = async () => {
      try {
        const [statesRes, countriesRes] = await Promise.all([
          fetch(`${API_BASE}/states?all=true`, {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
          }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/countries?all=true`, {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
          }).then((r) => r.json()).catch(() => null),
        ]);

        if (statesRes?.success && Array.isArray(statesRes.data) && statesRes.data.length > 0) {
          const apiStates = statesRes.data.map((s) => ({
            name: s.name,
            slug: s.slug || s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            aliases: s.aliases || [],
          }));
          setStatesList(apiStates);
        }

        if (countriesRes?.success && Array.isArray(countriesRes.data) && countriesRes.data.length > 0) {
          const apiCountries = countriesRes.data.map((c) => ({
            name: c.name,
            slug: c.slug || c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            code: c.code || '',
            flag: c.code === 'IN' ? '🇮🇳' : c.code === 'US' ? '🇺🇸' : c.code === 'GB' ? '🇬🇧' : '🌍',
          }));
          setCountriesList([{ code: 'ALL', slug: 'all', name: 'All Countries', flag: '🌍' }, ...apiCountries]);
        }
      } catch (err) {
        console.error('Error fetching taxonomies:', err);
      }
    };
    loadTaxonomies();
  }, []);

  // Fetch Jobs Batch function
  const fetchJobsBatch = useCallback(
    async (pageNum, country, state, search) => {
      try {
        const params = new URLSearchParams({
          page: pageNum.toString(),
          limit: BATCH_SIZE.toString(),
          status: 'publish',
        });

        if (country && country !== 'all') {
          params.append('country', country);
        }
        if (state && state !== 'all') {
          params.append('state', state);
        }
        if (search && search.trim()) {
          params.append('search', search.trim());
        }

        const res = await fetch(`${API_BASE}/jobs?${params.toString()}`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
        });
        return await res.json();
      } catch (err) {
        console.error('Error fetching jobs batch:', err);
        return { success: false, data: [] };
      }
    },
    []
  );

  // Initial Load: Fetch Page 1 (20 jobs), show 12, then immediately pre-fetch Page 2 in background
  useEffect(() => {
    let isCancelled = false;

    const initJobs = async () => {
      setLoading(true);
      setVisibleCount(INITIAL_VISIBLE);
      setBufferedJobs([]);
      setApiPage(1);
      setHasMoreApi(true);

      const data1 = await fetchJobsBatch(1, selectedCountry, selectedState, searchQuery);
      if (isCancelled) return;

      if (data1?.success && Array.isArray(data1.data)) {
        const list1 = data1.data;
        const total = data1.total || data1.count || list1.length;
        setBufferedJobs(list1);
        setTotalJobs(total);
        setLoading(false);

        // Immediate background prefetch of page 2 if more exist
        if (total > list1.length) {
          setApiPage(2);
          fetchJobsBatch(2, selectedCountry, selectedState, searchQuery)
            .then((data2) => {
              if (isCancelled) return;
              if (data2?.success && Array.isArray(data2.data) && data2.data.length > 0) {
                setBufferedJobs((prev) => {
                  const existingIds = new Set(prev.map((j) => j._id));
                  const newItems = data2.data.filter((j) => !existingIds.has(j._id));
                  return [...prev, ...newItems];
                });
                setApiPage(3);
                setHasMoreApi(data2.data.length === BATCH_SIZE);
              } else {
                setHasMoreApi(false);
              }
            })
            .catch(() => { });
        } else {
          setHasMoreApi(false);
        }
      } else {
        setBufferedJobs([]);
        setTotalJobs(0);
        setLoading(false);
        setHasMoreApi(false);
      }
    };

    const fetchExpiringJobs = async () => {
      try {
        const res = await fetch(`${API_BASE}/jobs/expiring-soon?limit=6&days=30`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
        });
        const data = await res.json();
        if (!isCancelled && data.success && data.data) {
          setExpiringJobs(data.data);
          setExpiringTotal(data.total ?? data.count ?? data.data.length ?? 0);
        }
      } catch (err) {
        console.error('Error fetching expiring jobs:', err);
      }
    };

    initJobs();
    fetchExpiringJobs();

    // Update browser URL query string without reloading
    const params = new URLSearchParams();
    if (selectedCountry && selectedCountry !== 'india') params.set('country', selectedCountry);
    if (selectedState && selectedState !== 'all') params.set('state', selectedState);
    if (searchQuery && searchQuery.trim()) params.set('search', searchQuery.trim());

    const newUrl = params.toString() ? `/jobs?${params.toString()}` : '/jobs';
    window.history.replaceState(null, '', newUrl);

    return () => {
      isCancelled = true;
    };
  }, [selectedCountry, selectedState, searchQuery, fetchJobsBatch]);

  // Load More: Immediately reveal buffered items without delay + prefetch next batch in background
  const handleLoadMore = async () => {
    const nextVisible = visibleCount + STEP_VISIBLE;
    setVisibleCount(nextVisible);

    // If buffer needs replenishment and API has more items, fetch in background
    if (bufferedJobs.length - nextVisible < BATCH_SIZE && hasMoreApi && !loadingMore) {
      setLoadingMore(true);
      try {
        const nextBatch = await fetchJobsBatch(apiPage, selectedCountry, selectedState, searchQuery);
        if (nextBatch?.success && Array.isArray(nextBatch.data) && nextBatch.data.length > 0) {
          setBufferedJobs((prev) => {
            const existingIds = new Set(prev.map((j) => j._id));
            const newItems = nextBatch.data.filter((j) => !existingIds.has(j._id));
            return [...prev, ...newItems];
          });
          setApiPage((p) => p + 1);
          setHasMoreApi(nextBatch.data.length === BATCH_SIZE);
        } else {
          setHasMoreApi(false);
        }
      } catch (err) {
        console.error('Load more prefetch error:', err);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  // Handler for state change
  const handleStateSelect = (stateSlug) => {
    if (stateSlug === 'all') {
      setSelectedState('all');
    } else if (stateSlug === 'all-india') {
      setSelectedState('all-india');
    } else {
      router.push(`/state/${stateSlug}/jobs`);
    }
  };

  // Handler for country change
  const handleCountrySelect = (countrySlug) => {
    setSelectedCountry(countrySlug);
    if (countrySlug !== 'india' && countrySlug !== 'all') {
      setSelectedState('all');
    }
  };

  // Handler for keyword search
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(searchInput);
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedCountry('india');
    setSelectedState('all');
    setSearchQuery('');
    setSearchInput('');
  };

  const hasActiveFilters =
    (selectedCountry && selectedCountry !== 'india' && selectedCountry !== 'all') ||
    (selectedState && selectedState !== 'all') ||
    Boolean(searchQuery);

  // Active state name for dynamic title & badge
  const activeStateName = useMemo(() => {
    if (!selectedState || selectedState === 'all') return null;
    if (selectedState === 'all-india') return 'All India / Central Govt';
    const found = statesList.find((s) => s.slug === selectedState || s.name.toLowerCase() === selectedState.toLowerCase());
    return found ? found.name : selectedState.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }, [selectedState, statesList]);

  const activeCountryName = useMemo(() => {
    if (!selectedCountry || selectedCountry === 'all') return 'All Countries';
    const found = countriesList.find((c) => c.slug === selectedCountry);
    return found ? found.name : selectedCountry;
  }, [selectedCountry, countriesList]);

  // Page Dynamic Heading
  const pageTitle = useMemo(() => {
    if (activeStateName) {
      if (selectedState === 'all-india') {
        return 'All India & Central Government Jobs 2026';
      }
      return `Government Jobs in ${activeStateName} 2026`;
    }
    if (selectedCountry && selectedCountry !== 'india' && selectedCountry !== 'all') {
      return `Government Jobs in ${activeCountryName} 2026`;
    }
    return 'Latest Government Jobs in India 2026';
  }, [activeStateName, activeCountryName, selectedCountry, selectedState]);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Sep 30, 2026';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime())
        ? dateStr
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const formatShortDate = (dateStr) => {
    if (!dateStr) return 'Sep 14';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime())
        ? dateStr
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const visibleJobs = bufferedJobs.slice(0, visibleCount);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans">
      <Header />

      {/* Main Container with Ad Slits */}
      <div className="max-w-[1550px] mx-auto px-3 sm:px-4 py-6 flex-1 w-full bg-white">
        {/* 4-COLUMN RESPONSIVE LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* 1. LEFT SKYSCRAPER AD SPACE */}
          <aside className="hidden xl:block xl:col-span-2 sticky top-20">
            <DynamicAdSlot
              slotKey="jobs_left_skyscraper"
              dimensions="160 x 400"
              formatName="Jobs Left Skyscraper"
              className="w-[160px] h-[400px] mx-auto"
              minHeight="400px"
            >
              <div className="w-[160px] h-[400px] mx-auto bg-[#e7f9ee] border border-[#a3e6be] rounded border-dashed p-3 flex flex-col items-center justify-between text-center relative overflow-hidden group">
                <div className="w-full flex items-center justify-between text-[10px] text-emerald-800 font-bold uppercase tracking-wider">
                  <span>Available at</span>
                  <span className="font-bold text-xs">GoDaddy</span>
                </div>

                <div className="my-auto space-y-2.5">
                  <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center text-lg font-bold mx-auto shadow-md">
                    Go
                  </div>
                  <h4 className="font-black text-slate-900 text-sm leading-tight">
                    GET A .AI DOMAIN NAME.
                  </h4>
                  <div className="text-xl font-black text-emerald-800">.AI</div>
                  <button className="bg-black hover:bg-zinc-800 text-white text-xs font-bold px-4 py-1.5 rounded transition shadow uppercase">
                    Start Today
                  </button>
                </div>

                <span className="text-[10px] text-slate-400">Sponsored Banner</span>
              </div>
            </DynamicAdSlot>
          </aside>

          {/* 2. MAIN JOBS STREAM */}
          <main className="col-span-1 lg:col-span-8 xl:col-span-7 space-y-4">

            {/* Breadcrumb Aligned with Content */}
            <div className="text-xs sm:text-sm text-slate-600 mb-1 flex items-center gap-1.5 font-semibold">
              <Link href="/" className="hover:text-blue-700 text-blue-600 underline font-bold">
                Home
              </Link>
              <span className="text-slate-400 font-bold select-none">›</span>
              <Link href="/jobs" className="hover:text-blue-700 text-blue-600 underline font-bold">
                Jobs
              </Link>
              {activeStateName && (
                <>
                  <span className="text-slate-400 font-bold select-none">›</span>
                  <span className="text-slate-900 font-bold">{activeStateName}</span>
                </>
              )}
            </div>

            {/* Title Header */}
            <div className="border-b border-slate-200 pb-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {pageTitle}
              </h1>
            </div>

            {/* ========================================================= */}
            {/* PREMIUM COMPACT COUNTRY & STATE FILTER BAR                */}
            {/* ========================================================= */}
            <div className="bg-gradient-to-r from-slate-50 via-blue-50/20 to-slate-50 border border-slate-200/90 rounded-xl p-2.5 sm:p-3.5 shadow-2xs space-y-2.5">

              {/* Top Controls Row: 2-col dropdowns + full width search on mobile, single flex line on desktop */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">

                {/* Filter Icon Label (Desktop only) */}
                <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-800 pr-1 select-none shrink-0">
                  <SlidersHorizontal size={13} className="text-blue-600 shrink-0" />
                  <span>Filter:</span>
                </div>

                {/* Dropdowns Group: 2-column grid on mobile, flex on desktop */}
                <div className={`grid gap-1.5 sm:flex sm:items-center sm:gap-2 ${selectedCountry === 'india' || selectedCountry === 'all'
                  ? 'grid-cols-2'
                  : 'grid-cols-1'
                  }`}>
                  {/* 1. Country Dropdown */}
                  <div className="relative w-full sm:w-auto">
                    <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-blue-600 flex items-center">
                      <Globe size={13} />
                    </div>
                    <select
                      value={selectedCountry}
                      onChange={(e) => handleCountrySelect(e.target.value)}
                      className="w-full sm:w-auto pl-7 pr-6 py-1.5 sm:py-1 text-xs font-medium bg-white text-slate-800 border border-slate-300 rounded-lg hover:border-blue-400 focus:outline-none focus:ring-1.5 focus:ring-blue-500/20 focus:border-blue-600 shadow-2xs cursor-pointer appearance-none transition truncate"
                      aria-label="Filter by Country"
                    >
                      {countriesList.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.flag ? `${c.flag} ` : ''}{c.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-[10px]">
                      ▼
                    </div>
                  </div>

                  {/* 2. State Dropdown (Active when Country is India or All) */}
                  {(selectedCountry === 'india' || selectedCountry === 'all') && (
                    <div className="relative w-full sm:w-auto">
                      <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-rose-500 flex items-center">
                        <MapPin size={13} />
                      </div>
                      <select
                        value={selectedState}
                        onChange={(e) => handleStateSelect(e.target.value)}
                        className={`w-full sm:w-auto pl-7 pr-6 py-1.5 sm:py-1 text-xs font-medium bg-white border rounded-lg focus:outline-none focus:ring-1.5 focus:ring-blue-500/20 focus:border-blue-600 shadow-2xs cursor-pointer appearance-none transition truncate ${selectedState !== 'all'
                          ? 'border-blue-500 text-blue-800 font-semibold bg-blue-50/30'
                          : 'border-slate-300 text-slate-800 hover:border-blue-400'
                          }`}
                        aria-label="Filter by State"
                      >
                        <option value="all">📍 All States &amp; UTs</option>
                        <option value="all-india">🌟 All India / Central Govt</option>
                        <option disabled>──────────────</option>
                        {statesList.map((st) => (
                          <option key={st.slug} value={st.slug}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-[10px]">
                        ▼
                      </div>
                    </div>
                  )}
                </div>

                {/* Search Form + Buttons: Full width on mobile, inline flex on desktop */}
                <div className="flex items-center gap-1.5 w-full sm:w-auto sm:flex-1 sm:max-w-xs">
                  <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search title, post, dept..."
                        className="w-full pl-8 pr-6 py-1.5 sm:py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1.5 focus:ring-blue-500/20 focus:border-blue-600 transition shadow-2xs placeholder:text-slate-400"
                      />
                      {searchInput && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchInput('');
                            setSearchQuery('');
                            setPage(1);
                          }}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                        >
                          <X size={11} />
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 sm:py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition cursor-pointer shrink-0"
                    >
                      Go
                    </button>
                  </form>

                  {/* Clear / Reset Filter Button */}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 text-[11px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition shadow-2xs cursor-pointer shrink-0"
                      title="Reset all filters"
                    >
                      <RotateCcw size={11} />
                      <span className="hidden min-[360px]:inline">Reset</span>
                    </button>
                  )}
                </div>

              </div>

              {/* Bottom Quick State Chips (For India) */}
              {(selectedCountry === 'india' || selectedCountry === 'all') && (
                <div
                  className="no-scrollbar hide-scrollbar pt-2 border-t border-slate-200/80 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1 mr-0.5 select-none">
                    <Sparkles size={10} className="text-amber-500" />
                    Quick:
                  </span>

                  {/* All India / Central */}
                  <button
                    type="button"
                    onClick={() => handleStateSelect('all')}
                    className={`px-2.5 py-0.5 text-[11px] rounded-md font-medium whitespace-nowrap transition shrink-0 cursor-pointer ${selectedState === 'all'
                      ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs'
                      }`}
                  >
                    All
                  </button>

                  {/* Popular State Chips */}
                  {POPULAR_STATES.map((item) => {
                    const isActive = selectedState === item.slug;
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => handleStateSelect(item.slug)}
                        className={`px-2.5 py-0.5 text-[11px] rounded-md font-medium whitespace-nowrap transition shrink-0 cursor-pointer ${isActive
                          ? 'bg-blue-600 text-white shadow-2xs font-semibold'
                          : 'bg-white hover:bg-blue-50/80 text-slate-700 hover:text-blue-700 border border-slate-200/90 shadow-2xs'
                          }`}
                      >
                        {item.shortName}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Active Filter Summary Tag Line (When filtered) */}
              {hasActiveFilters && (
                <div className="pt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-slate-500">Active Filter:</span>
                    {activeStateName && (
                      <span className="inline-flex items-center gap-1 bg-blue-100/70 text-blue-800 font-semibold px-2 py-0.2 rounded text-[11px] border border-blue-200">
                        <MapPin size={10} />
                        <span>{activeStateName}</span>
                        <button
                          type="button"
                          onClick={() => handleStateSelect('all')}
                          className="hover:text-blue-900 ml-0.5"
                          title="Remove state filter"
                        >
                          ×
                        </button>
                      </span>
                    )}

                    {selectedCountry !== 'india' && selectedCountry !== 'all' && (
                      <span className="inline-flex items-center gap-1 bg-emerald-100/70 text-emerald-800 font-semibold px-2 py-0.2 rounded text-[11px] border border-emerald-200">
                        <Globe size={10} />
                        <span>{activeCountryName}</span>
                        <button
                          type="button"
                          onClick={() => handleCountrySelect('india')}
                          className="hover:text-emerald-900 ml-0.5"
                          title="Reset to India"
                        >
                          ×
                        </button>
                      </span>
                    )}

                    {searchQuery && (
                      <span className="inline-flex items-center gap-1 bg-slate-200 text-slate-800 font-medium px-2 py-0.2 rounded text-[11px]">
                        <span>&ldquo;{searchQuery}&rdquo;</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            setSearchInput('');
                            setPage(1);
                          }}
                          className="hover:text-slate-900 ml-0.5"
                          title="Clear search"
                        >
                          ×
                        </button>
                      </span>
                    )}
                  </div>

                  <span className="font-semibold text-slate-700">
                    {totalJobs} {totalJobs === 1 ? 'Job' : 'Jobs'} found
                  </span>
                </div>
              )}

            </div>

            {/* Mobile-only Compact Summary & List/Grid Switcher */}
            {!loading && visibleJobs.length > 0 && (
              <div className="flex sm:hidden items-center justify-between gap-2 text-[11px] pb-1">
                <span className="inline-flex items-center font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums truncate">
                  {totalJobs} {totalJobs === 1 ? 'job' : 'jobs'} found
                  {activeStateName ? ` for ${activeStateName}` : ''}
                </span>
                <StateMobileViewToggle view={mobileView} onChange={setMobileView} />
              </div>
            )}

            {/* Jobs List */}
            {loading ? (
              <div className="space-y-6">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="bg-white p-4 border-b border-slate-200 animate-pulse flex flex-col sm:flex-row gap-4"
                  >
                    <div className="w-full sm:w-72 h-44 bg-slate-200 rounded shrink-0"></div>
                    <div className="flex-1 space-y-3">
                      <div className="h-5 bg-slate-200 rounded w-3/4"></div>
                      <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                      <div className="h-4 bg-slate-200 rounded w-full"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleJobs.length === 0 ? (
              /* Empty State */
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center space-y-3 my-4">
                <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto shadow-2xs">
                  <Briefcase size={22} />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  No government jobs found matching your filters
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  {activeStateName
                    ? `Currently there are no active recruitments listed for ${activeStateName}. Try selecting "All India / Central Govt" or resetting filters.`
                    : 'Try modifying your search keywords or switching filters to see more job openings.'}
                </p>
                <div className="pt-2">
                  <button
                    onClick={handleResetFilters}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={12} />
                    <span>View All Jobs</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={
                  mobileView === 'list'
                    ? 'space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-slate-200'
                    : 'divide-y divide-slate-200'
                }
              >
                {/* 1st Ad Position: Right before 1st card */}
                <ListingFeedAd position="top" />

                {visibleJobs.map((job, index) => {
                  const mediaUrl = getImageUrl(job.featured_media);
                  const cardNumber = index + 1;
                  // Ad injection: after 5th card, then every 7 cards continuous
                  const isAdPosition = cardNumber === 5 || (cardNumber > 5 && (cardNumber - 5) % 7 === 0);
                  const jobHref = `/job/${job.slug || job._id}`;
                  const mobileDept =
                    job.dept ||
                    job.conducting_authority ||
                    job.department?.name ||
                    job.organization ||
                    'Govt. Recruitment';
                  const mobileState = resolveListingStateName(
                    job,
                    activeStateName || 'All India'
                  );
                  const mobileLastDate = formatMobileListingDate(
                    job.app_ends || job.dates?.last_date || job.created_at || job.createdAt,
                    'Open'
                  );

                  return (
                    <React.Fragment key={job._id || index}>
                      {mobileView === 'list' && (
                        <div className="sm:hidden">
                          <StateMobileListingCard
                            href={jobHref}
                            media={job.featured_media || job.image}
                            fallbackImg="/job-search.png"
                            badgeLabel="Job"
                            title={job.title}
                            metaPrimary={mobileDept}
                            stateName={mobileState}
                            datePrefix="Last:"
                            scheduleDate={mobileLastDate}
                            ctaLabel="Apply"
                          />
                        </div>
                      )}

                      <article
                        className={`py-5 first:pt-0 last:pb-0 ${
                          mobileView === 'list' ? 'hidden sm:flex' : 'flex'
                        } flex-col sm:flex-row gap-4 sm:gap-5 group`}
                      >
                        {/* Left Thumbnail Image */}
                        <div className="w-full sm:w-72 h-44 sm:h-44 border border-slate-200 rounded-sm overflow-hidden bg-slate-50 shrink-0 relative">
                          <Link href={`/job/${job.slug || job._id}`} title={job.title} className="block w-full h-full">
                            <img
                              src={mediaUrl}
                              alt={job.title}
                              title={job.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              onError={(e) => {
                                if (!e.currentTarget.dataset.fallback) {
                                  e.currentTarget.dataset.fallback = 'true';
                                  e.currentTarget.src = '/job-search.png';
                                } else {
                                  e.currentTarget.style.display = 'none';
                                }
                              }}
                            />
                          </Link>
                        </div>

                        {/* Right Details */}
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <Link href={`/job/${job.slug || job._id}`} title={job.title}>
                              <h2 className="text-base sm:text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug" title={job.title}>
                                {job.title}
                              </h2>
                            </Link>

                            {/* Meta Information Line */}
                            <div className="flex items-center flex-nowrap sm:flex-wrap gap-x-1.5 sm:gap-x-2 text-[11px] sm:text-sm text-slate-500 sm:text-slate-600 font-normal mt-1.5 overflow-hidden whitespace-nowrap">
                              <span className="shrink-0 truncate max-w-[110px] sm:max-w-none">
                                By{' '}
                                <Link
                                  href={`/author/${job.author?.nicename || job.author?.name || 'DigitalDeepak'}`}
                                  className="text-slate-800 font-medium hover:text-blue-600 hover:underline"
                                  title={job.author?.name || 'Author'}
                                >
                                  {job.author?.name || 'Mohit'}
                                </Link>
                              </span>

                              {/* Desktop-only separator & Department link */}
                              <span className="hidden sm:inline text-slate-300 select-none">|</span>
                              <div className="hidden sm:inline-flex">
                                <DepartmentLink job={job} className="text-slate-800 font-medium hover:text-blue-600 hover:underline transition-colors" />
                              </div>

                              <span className="text-slate-300 select-none shrink-0">|</span>
                              <span className="shrink-0 text-slate-600">{formatDate(job.created_at || job.createdAt)}</span>

                              <span className="text-slate-300 select-none shrink-0">|</span>
                              <div className="shrink-0 truncate max-w-[120px] sm:max-w-none">
                                <StateLink state={job.state} dept={job.dept} hideDeptFallback={true} className="text-slate-800 font-medium hover:text-blue-600 hover:underline" />
                              </div>
                            </div>

                            {/* Excerpt Snippet */}
                            <p className="text-sm text-slate-600 font-normal mt-2 sm:mt-2.5 line-clamp-2 leading-relaxed">
                              {job.description?.replace(/\\r\\n|\\n|\\r/g, ' ').replace(/\b(rn)+\b/gi, '').replace(/<[^>]*>?/gm, '').trim() ||
                                `Apply online for ${job.title}. Check complete eligibility, fees, vacancy details, and official notification.`}
                            </p>
                          </div>

                          {/* Last Date Highlight on Left + Department on Right (Mobile Only) */}
                          <div className="mt-3.5 text-xs sm:text-sm text-slate-700 font-normal flex items-center justify-between gap-2">
                            <div className="shrink-0">
                              Last Date:{' '}
                              <span className="text-slate-900 font-semibold">
                                {formatDate(job.app_ends || job.dates?.last_date)}
                              </span>
                            </div>

                            {/* Mobile-Only Department: Aligned right, truncated if long */}
                            <div className="sm:hidden min-w-0 max-w-[55%] text-right truncate">
                              <DepartmentLink
                                job={job}
                                style={{ maxWidth: '100%' }}
                                className="text-slate-600 hover:text-blue-600 hover:underline transition-colors truncate block text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      </article>

                      {/* Continuous in-feed ad injection */}
                      {isAdPosition && (
                        <ListingFeedAd position={`feed-${cardNumber}`} />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Load More Controls (Zero-delay buffer reveal + prefetch) */}
            {!loading && totalJobs > 0 && (
              <div className="pt-8 pb-4 border-t border-slate-200 flex flex-col items-center justify-center gap-3">
                <div className="text-xs sm:text-sm text-slate-500 font-medium flex items-center gap-2">
                  <span>
                    Showing <strong className="text-slate-900 font-bold">{Math.min(visibleCount, totalJobs)}</strong> of{' '}
                    <strong className="text-slate-900 font-bold">{totalJobs}</strong> jobs
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="text-blue-600 font-semibold">
                    {Math.round((Math.min(visibleCount, totalJobs) / totalJobs) * 100)}%
                  </span>
                </div>

                <div className="w-full max-w-xs h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300 rounded-full"
                    style={{
                      width: `${Math.min(100, (Math.min(visibleCount, totalJobs) / totalJobs) * 100)}%`,
                    }}
                  />
                </div>

                {visibleCount < totalJobs ? (
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore && bufferedJobs.length <= visibleCount}
                    className="mt-2 px-7 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {loadingMore && bufferedJobs.length <= visibleCount ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Loading More Jobs...</span>
                      </>
                    ) : (
                      <>
                        <span>Load More Jobs</span>
                        <ChevronRight size={15} className="rotate-90" />
                      </>
                    )}
                  </button>
                ) : (
                  <div className="mt-2 py-2 px-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 font-semibold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>You&apos;ve viewed all {totalJobs} jobs matching this filter</span>
                  </div>
                )}
              </div>
            )}
          </main>

          {/* 3. RIGHT SIDEBAR WIDGET */}
          <aside className="col-span-1 lg:col-span-4 xl:col-span-3 space-y-6 sticky top-20">
            {/* Top Right Square Ad Space */}
            <SidebarTopSquareAd />

            {/* Widget Box: Jobs Expiring Soon / MCQ Questions */}
            <div className="bg-[#f0f2f5] border border-slate-300 rounded-lg overflow-hidden">
              {/* Tab Header */}
              <div className="flex items-center bg-[#e4e7ec] border-b border-slate-300">
                <button
                  type="button"
                  onClick={() => setRightTab('expiring')}
                  className={`flex-1 py-3.5 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${rightTab === 'expiring'
                    ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600 rounded-tl-lg'
                    : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                    }`}
                >
                  Jobs Expiring Soon
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('mcq')}
                  className={`flex-1 py-3.5 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${rightTab === 'mcq'
                    ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600 rounded-tr-lg'
                    : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                    }`}
                >
                  MCQ Questions
                </button>
              </div>

              {/* Widget Body */}
              <div className="p-4 bg-[#f0f2f5]">
                {rightTab === 'expiring' ? (
                  <div>
                    {/* Badge & Info Line */}
                    <div className="flex items-center justify-between text-[11px] sm:text-xs mb-3 pb-2.5 border-b border-slate-300 gap-1.5">
                      <span className="text-slate-700 font-normal whitespace-nowrap">
                        {expiringTotal > 0
                          ? `${expiringTotal} ${expiringTotal === 1 ? 'Job is' : 'Jobs are'} expiring in 30 Days`
                          : '0 Jobs expiring in 30 Days'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href="/jobs-expiring-in-30-days"
                          className="text-blue-600 font-normal hover:underline whitespace-nowrap text-[11px] sm:text-xs"
                        >
                          View All
                        </Link>
                        <span className="bg-blue-600 text-white text-[10px] sm:text-[11px] font-normal px-1.5 py-0.5 rounded inline-flex items-center gap-1 leading-none whitespace-nowrap shadow-2xs">
                          <span>📰</span>
                          <span>Jobs</span>
                        </span>
                      </div>
                    </div>

                    {/* Mini Jobs Cards List */}
                    <div className="divide-y divide-slate-300">
                      {expiringJobs.map((item) => {
                        const miniMediaUrl = getImageUrl(item.featured_media);

                        return (
                          <div
                            key={item._id}
                            className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5 group transition"
                          >
                            {/* Thumbnail Image */}
                            <Link
                              href={`/job/${item.slug || item._id}`}
                              className="w-28 sm:w-32 h-20 bg-white rounded border border-slate-300 overflow-hidden shrink-0 shadow-2xs block"
                            >
                              <img
                                src={miniMediaUrl}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  if (!e.currentTarget.dataset.fallback) {
                                    e.currentTarget.dataset.fallback = 'true';
                                    e.currentTarget.src = '/job-search.png';
                                  } else {
                                    e.currentTarget.style.display = 'none';
                                  }
                                }}
                              />
                            </Link>

                            {/* Card Content */}
                            <div className="flex-1 min-w-0 flex flex-col justify-between h-20">
                              <Link
                                href={`/job/${item.slug || item._id}`}
                                className="block"
                              >
                                <h4 className="text-xs sm:text-sm font-normal text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                                  {item.title}
                                </h4>
                              </Link>
                              <div className="text-xs text-slate-500 font-normal flex items-center justify-between mt-auto gap-2">
                                <span className="shrink-0">Last Date: {formatShortDate(item.app_ends)}</span>
                                <DepartmentLink
                                  job={item}
                                  showInPrefix={false}
                                  className="text-slate-600 hover:text-blue-600 hover:underline truncate text-right font-medium max-w-[120px]"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-slate-600 py-8 text-center">
                    <p className="font-medium text-slate-800 text-base">1000+ Subject-Wise MCQs</p>
                    <p className="mt-1 text-xs sm:text-sm text-slate-500">
                      Practice History, Polity, GK, and Current Affairs MCQs daily.
                    </p>
                    <Link
                      href="/mcq-questions"
                      className="inline-block mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded transition"
                    >
                      Explore MCQs &rarr;
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* In-Sidebar Banner Ad Slot */}
            {/* <div className="bg-[#e7f9ee] border border-[#a3e6be] rounded border-dashed p-4 text-center relative overflow-hidden">
              <div className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider mb-2">
                Sponsored Banner
              </div>
              <h4 className="font-bold text-slate-800 text-xs">
                Book a Helicopter in Greece
              </h4>
              <p className="text-[11px] text-slate-600 mt-1">
                Luxury charters &amp; private flight tours available online.
              </p>
              <button className="mt-3 bg-black hover:bg-zinc-800 text-white font-bold text-xs px-4 py-1.5 rounded transition shadow-sm">
                Book Now
              </button>
            </div> */}
          </aside>

        </div>
      </div>

      <Footer />
    </div>
  );
}

const jobsCollectionSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  'name': 'Latest Government Jobs 2026 - Sarkari Naukri Notifications',
  'description': 'Find latest government job recruitments, notification details, vacancy counts, eligibility criteria, and direct application links at Education Masters.',
  'url': 'https://educationmasters.in/jobs',
  'breadcrumb': {
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': 'https://educationmasters.in'
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Jobs',
        'item': 'https://educationmasters.in/jobs'
      }
    ]
  }
};

export default function JobsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobsCollectionSchema) }}
      />
      <Suspense
        fallback={
          <div className="min-h-screen bg-white flex items-center justify-center">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        }
      >
        <JobsContent />
      </Suspense>
    </>
  );
}

