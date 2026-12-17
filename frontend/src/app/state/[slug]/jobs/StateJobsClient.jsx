'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Briefcase, ArrowRight, ChevronDown, X, Loader2, SlidersHorizontal } from 'lucide-react';
import StatePortalShell from '@/components/state/StatePortalShell';
import MobileBottomFilterSheet from '@/components/state/MobileBottomFilterSheet';
import StateMobileViewToggle from '@/components/state/StateMobileViewToggle';
import StateMobileListingCard from '@/components/state/StateMobileListingCard';
import {
  resolveCanonicalStateInfo,
  formatStateDate,
  resolveStateTabData,
} from '@/components/state/statePortalConfig';
import {
  StateTabFeaturedBanner,
  StateTabTopDescription,
  StateTabBottomDescription,
} from '@/components/state/StateTabContentBlocks';
import StateLink from '@/components/StateLink';
import DepartmentLink, { getJobDepartment } from '@/components/DepartmentLink';
import ListingFeedAd from '@/components/ListingFeedAd';
import GlobalLoader from '@/components/GlobalLoader';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';

const BATCH_SIZE = 20;
const INITIAL_VISIBLE = 12;
const STEP_VISIBLE = 12;

const JOB_FILTER_PILLS = [
  { id: 'all', label: 'All Jobs', description: 'Show all active state government notifications' },
  { id: 'psc', label: 'PSC / Civil Services', description: 'State PSC, Civil Services & Group exams' },
  { id: 'police', label: 'Police & Defense', description: 'Police, Constable, SI & Warder posts' },
  { id: 'teaching', label: 'Teaching & TET', description: 'Teachers, TET, Lecturers & Professors' },
  { id: 'court', label: 'High Court & Judicial', description: 'Court, Judicial, Legal & Stenographer roles' },
];

function matchesJobDepartment(job, filterId) {
  if (!filterId || filterId === 'all') return true;
  const haystack = `${job?.title || ''} ${job?.dept || ''}`;
  if (filterId === 'psc') return /psc|public service|civil|group/i.test(haystack);
  if (filterId === 'police') return /police|constable|si|warder/i.test(haystack);
  if (filterId === 'teaching') return /teacher|tet|professor|school|college|lecturer/i.test(haystack);
  if (filterId === 'court') return /court|judicial|legal|stenographer|judge/i.test(haystack);
  return true;
}

export default function StateJobsClient({
  stateSlug,
  initialState = null,
  initialProfile = null,
}) {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [bufferedJobs, setBufferedJobs] = useState(
    !initialSearch && Array.isArray(initialProfile?.jobs) ? initialProfile.jobs : []
  );
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [totalJobs, setTotalJobs] = useState(
    !initialSearch ? Number(initialProfile?.stats?.jobs || initialProfile?.jobs?.length || 0) : 0
  );
  const [loading, setLoading] = useState(
    !(initialProfile && !initialSearch && Array.isArray(initialProfile.jobs))
  );
  const [isSearching, setIsSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [apiPage, setApiPage] = useState(1);
  const [hasMoreApi, setHasMoreApi] = useState(true);
  const hasLoadedOnceRef = useRef(
    Boolean(!initialSearch && Array.isArray(initialProfile?.jobs))
  );

  const [stateProfile, setStateProfile] = useState(
    initialProfile || (initialState ? { state: initialState } : null)
  );
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [jobFilter, setJobFilter] = useState('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list');

  const stateDoc = useMemo(
    () => stateProfile?.state || initialState || {},
    [stateProfile, initialState]
  );
  const jobsTab = useMemo(() => resolveStateTabData(stateDoc, 'jobs'), [stateDoc]);
  const stateInfo = resolveCanonicalStateInfo(stateSlug, stateDoc);
  const stateDisplayName = stateInfo.name;
  const resolvedSlug = stateInfo.slug;

  useEffect(() => {
    if (!stateSlug) return;
    let cancelled = false;
    fetch(`${API_BASE}/states/public/${encodeURIComponent(stateSlug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json.data) {
          setStateProfile(json.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [stateSlug]);

  // Debounce live search query updates cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchJobsBatch = useCallback(
    async (pageNum, search) => {
      try {
        const params = new URLSearchParams({
          page: String(pageNum),
          limit: String(BATCH_SIZE),
          state: stateSlug,
          status: 'publish',
        });
        if (search && search.trim()) {
          params.set('search', search.trim());
        }
        const res = await fetch(`${API_BASE}/jobs?${params.toString()}`, { cache: 'no-store' });
        return await res.json();
      } catch (err) {
        console.error('Error fetching state jobs batch:', err);
        return { success: false, data: [] };
      }
    },
    [stateSlug]
  );

  useEffect(() => {
    let isCancelled = false;

    const initJobs = async () => {
      if (!hasLoadedOnceRef.current) {
        setLoading(true);
      } else {
        setIsSearching(true);
      }
      setVisibleCount(INITIAL_VISIBLE);
      setApiPage(1);
      setHasMoreApi(true);

      const data1 = await fetchJobsBatch(1, searchQuery);
      if (isCancelled) return;

      hasLoadedOnceRef.current = true;
      setLoading(false);
      setIsSearching(false);

      if (data1?.success && Array.isArray(data1.data)) {
        const list1 = data1.data;
        const total = Number(data1.total ?? data1.count ?? list1.length);
        setBufferedJobs(list1);
        setTotalJobs(total);

        if (total > list1.length) {
          setApiPage(2);
          fetchJobsBatch(2, searchQuery)
            .then((data2) => {
              if (isCancelled) return;
              if (data2?.success && Array.isArray(data2.data) && data2.data.length > 0) {
                setBufferedJobs((prev) => {
                  const seen = new Set(prev.map((j) => String(j._id)));
                  const newItems = data2.data.filter((j) => !seen.has(String(j._id)));
                  return [...prev, ...newItems];
                });
                setApiPage(3);
                setHasMoreApi(data2.data.length === BATCH_SIZE);
              } else {
                setHasMoreApi(false);
              }
            })
            .catch(() => {});
        } else {
          setHasMoreApi(false);
        }
      } else {
        setBufferedJobs([]);
        setTotalJobs(0);
        setHasMoreApi(false);
      }
    };

    initJobs();
    return () => {
      isCancelled = true;
    };
  }, [searchQuery, fetchJobsBatch]);

  const handleLoadMore = async () => {
    const nextVisible = visibleCount + STEP_VISIBLE;
    setVisibleCount(nextVisible);

    if (bufferedJobs.length - nextVisible < BATCH_SIZE && hasMoreApi && !loadingMore) {
      setLoadingMore(true);
      try {
        const nextBatch = await fetchJobsBatch(apiPage, searchQuery);
        if (nextBatch?.success && Array.isArray(nextBatch.data) && nextBatch.data.length > 0) {
          setBufferedJobs((prev) => {
            const seen = new Set(prev.map((j) => String(j._id)));
            const newItems = nextBatch.data.filter((j) => !seen.has(String(j._id)));
            return [...prev, ...newItems];
          });
          setApiPage((p) => p + 1);
          setHasMoreApi(nextBatch.data.length === BATCH_SIZE);
        } else {
          setHasMoreApi(false);
        }
      } catch (err) {
        console.error('Load more jobs error:', err);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  const departmentFilterOptions = useMemo(
    () =>
      JOB_FILTER_PILLS.map((pill) => ({
        ...pill,
        count:
          pill.id === 'all'
            ? totalJobs || bufferedJobs.length
            : bufferedJobs.filter((job) => matchesJobDepartment(job, pill.id)).length,
      })),
    [bufferedJobs, totalJobs]
  );

  const activeFilterOption = useMemo(
    () => JOB_FILTER_PILLS.find((p) => p.id === jobFilter) || JOB_FILTER_PILLS[0],
    [jobFilter]
  );

  const filteredJobs = useMemo(() => {
    if (jobFilter === 'all') return bufferedJobs;
    return bufferedJobs.filter((job) => matchesJobDepartment(job, jobFilter));
  }, [bufferedJobs, jobFilter]);

  const visibleJobs = filteredJobs.slice(0, visibleCount);
  const stats = stateProfile?.stats || { jobs: initialProfile?.stats?.jobs || totalJobs };

  return (
    <StatePortalShell
      slug={stateSlug}
      activeTab="jobs"
      stateData={stateDoc}
      stats={stats}
      customTitle={jobsTab.title}
      customSubtitle={jobsTab.subtitle}
    >
      <StateTabFeaturedBanner
        image={jobsTab.featured_image}
        alt={jobsTab.title || `${stateDisplayName} Government Jobs`}
      />

      <StateTabTopDescription html={jobsTab.top_description} />

      {/* Directly Start Jobs Filter & Listings — Zero Duplicate Title & Zero Layout Shift */}
      <div className="space-y-2.5 sm:space-y-3">
        {/* Compact Search Input + Mobile Filter Trigger */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            {isSearching ? (
              <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0b63b6] animate-spin" size={14} />
            ) : (
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            )}
            <input
              type="text"
              placeholder={`Search ${stateDisplayName} jobs...`}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-8 pr-8 py-1.5 sm:py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0b63b6]/20 focus:border-[#0b63b6] transition"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Mobile Department Filter Button */}
          <button
            type="button"
            onClick={() => setIsFilterOpen(true)}
            className={`sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 cursor-pointer transition-colors ${
              jobFilter !== 'all'
                ? 'bg-blue-50 border-[#0b63b6] text-[#0b63b6]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal size={13} />
            <span>Filter</span>
            {jobFilter !== 'all' && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#0b63b6]" />
            )}
          </button>

          {/* Desktop Count Pill */}
          <span className="hidden sm:inline-flex items-center justify-center text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-2.5 rounded-xl shrink-0 tabular-nums text-center">
            {jobFilter === 'all'
              ? `${totalJobs} ${totalJobs === 1 ? 'job' : 'jobs'} found for ${stateDisplayName}`
              : `${filteredJobs.length} ${filteredJobs.length === 1 ? 'job' : 'jobs'} found in ${activeFilterOption.label} for ${stateDisplayName}`}
          </span>
        </div>

        {/* Mobile Compact Result Summary, Active Department Tag & List/Grid Switcher */}
        <div className="flex sm:hidden items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums truncate">
              {jobFilter === 'all'
                ? `${totalJobs} ${totalJobs === 1 ? 'job' : 'jobs'} found for ${stateDisplayName}`
                : `${filteredJobs.length} ${filteredJobs.length === 1 ? 'job' : 'jobs'} in ${activeFilterOption.label} for ${stateDisplayName}`}
            </span>

            {jobFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setJobFilter('all')}
                className="inline-flex items-center gap-1 text-[#0b63b6] font-bold px-2 py-0.5 rounded-lg bg-blue-50 cursor-pointer shrink-0"
              >
                <span>Clear</span>
                <X size={11} />
              </button>
            )}
          </div>

          <StateMobileViewToggle view={mobileView} onChange={setMobileView} />
        </div>

        {/* Desktop Department Quick Category Pills */}
        <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 text-xs">
          {JOB_FILTER_PILLS.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setJobFilter(pill.id)}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition cursor-pointer whitespace-nowrap ${
                jobFilter === pill.id
                  ? 'bg-[#0b63b6] text-white shadow-2xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Animated Mobile Bottom-Sheet Department Filter */}
      <MobileBottomFilterSheet
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        title="Filter by Department"
        subtitle={`Choose a recruitment department in ${stateDisplayName}`}
        options={departmentFilterOptions}
        selectedValue={jobFilter}
        defaultValue="all"
        onApply={(nextVal) => setJobFilter(nextVal)}
        itemLabel="Jobs"
      />

      {/* Horizontal Jobs Stream (Steady min-height prevents jumps while searching) */}
      <div className="min-h-[440px]">
      {loading ? (
        <GlobalLoader
          text={`Loading ${stateDisplayName} Jobs...`}
          subtext="Fetching active recruitment notifications and vacancy details"
          minHeight="min-h-[280px]"
        />
      ) : visibleJobs.length > 0 ? (
        <div className={`space-y-4 transition-opacity duration-150 ${isSearching ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
          <div
            className={
              mobileView === 'list'
                ? 'space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-slate-200/80'
                : 'divide-y divide-slate-200/80'
            }
          >

            {visibleJobs.map((job, index) => {
              const cardNumber = index + 1;
              const isAdPosition = cardNumber === 5 || (cardNumber > 5 && (cardNumber - 5) % 7 === 0);
              const excerpt =
                stripHtmlToPlainText(job.description) ||
                `Apply online for ${job.title}. Check complete eligibility, vacancy details, and official notification PDF.`;
              const deptName = getJobDepartment(job)?.name || `${stateDisplayName} Govt`;
              const lastDateLabel = formatStateDate(job.app_ends || job.dates?.last_date);
              const jobHref = `/job/${job.slug || job._id}`;

              return (
                <React.Fragment key={job._id || index}>
                  {mobileView === 'list' && (
                    <div className="sm:hidden">
                      <StateMobileListingCard
                        href={jobHref}
                        media={job.featured_media || job.image}
                        fallbackImg="/job-search.png"
                        badgeLabel="Govt Job"
                        title={job.title}
                        metaPrimary={deptName}
                        stateName={stateDisplayName}
                        datePrefix="Last:"
                        scheduleDate={lastDateLabel}
                        ctaLabel="Apply"
                      />
                    </div>
                  )}

                  <article
                    className={`py-4 first:pt-1 last:pb-1 ${
                      mobileView === 'list' ? 'hidden sm:flex' : 'flex'
                    } flex-col sm:flex-row gap-4 group`}
                  >
                    <Link
                      href={jobHref}
                      className="w-full sm:w-52 h-36 border border-slate-200/80 rounded-xl overflow-hidden bg-slate-50 shrink-0 block"
                    >
                      <img
                        src={getImageUrl(job.featured_media || job.image)}
                        alt={job.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fallback) {
                            e.currentTarget.dataset.fallback = 'true';
                            e.currentTarget.src = '/job-search.png';
                          }
                        }}
                      />
                    </Link>

                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <Link href={jobHref}>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#0b63b6] transition-colors leading-snug">
                            {job.title}
                          </h3>
                        </Link>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-600 font-semibold mt-1">
                          <DepartmentLink
                            job={job}
                            className="text-slate-800 font-bold hover:text-[#0b63b6] hover:underline"
                          />
                          <span className="text-slate-300">|</span>
                          <span>{formatStateDate(job.created_at || job.createdAt)}</span>
                          <span className="text-slate-300">|</span>
                          <StateLink
                            state={job.state}
                            dept={job.dept || stateDisplayName}
                            defaultStateName={stateDisplayName}
                            defaultStateSlug={resolvedSlug}
                            hideDeptFallback={true}
                            className="text-slate-800 font-bold hover:text-[#0b63b6] hover:underline"
                          />
                        </div>

                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {excerpt}
                        </p>
                      </div>

                      <div className="mt-2.5 text-xs flex items-center justify-between gap-2">
                        <span className="text-slate-700 font-semibold">
                          Last Date:{' '}
                          <strong className="text-slate-950">
                            {lastDateLabel}
                          </strong>
                        </span>
                        <Link
                          href={jobHref}
                          className="text-[#0b63b6] hover:text-[#095195] font-bold inline-flex items-center gap-1"
                        >
                          <span>Apply Online</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>
                    </div>
                  </article>

                  {isAdPosition && <ListingFeedAd position={`feed-${cardNumber}`} />}
                </React.Fragment>
              );
            })}
          </div>

          {((jobFilter === 'all' && visibleCount < totalJobs) ||
            (jobFilter !== 'all' && visibleCount < filteredJobs.length)) && (
            <div className="pt-4 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore && bufferedJobs.length <= visibleCount}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#0b63b6] rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 transition"
              >
                <span>
                  {loadingMore && bufferedJobs.length <= visibleCount
                    ? 'Loading More Jobs...'
                    : `Load More Jobs (${
                        (jobFilter === 'all' ? totalJobs : filteredJobs.length) - visibleCount
                      } Remaining)`}
                </span>
                <ChevronDown size={14} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="py-12 text-center space-y-3 border-t border-slate-100">
          <Briefcase size={34} className="mx-auto text-slate-300" />
          <h3 className="text-sm sm:text-base font-bold text-slate-800">
            No matching vacancies found for {stateDisplayName}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try clearing the filter above or explore all-India government job notifications.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {(searchInput || jobFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  setJobFilter('all');
                }}
                className="px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <Link
              href="/jobs"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition"
            >
              View All India Jobs &rarr;
            </Link>
          </div>
        </div>
      )}
      </div>

      <StateTabBottomDescription html={jobsTab.bottom_description} />
    </StatePortalShell>
  );
}
