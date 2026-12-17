'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LiveTicker from '@/components/LiveTicker';
import StateLink from '@/components/StateLink';
import { getImageUrl } from '@/utils/image';
import { API_BASE } from '@/utils/api';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import ListingFeedAd from '@/components/ListingFeedAd';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import StateMobileListingCard, {
  formatMobileListingDate,
  resolveListingStateName,
} from '@/components/state/StateMobileListingCard';
import StateMobileViewToggle from '@/components/state/StateMobileViewToggle';

const BATCH_SIZE = 20;
const INITIAL_VISIBLE = 12;
const STEP_VISIBLE = 12;

export default function AdmitCardsPage() {
  const [bufferedItems, setBufferedItems] = useState([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [apiPage, setApiPage] = useState(1);
  const [hasMoreApi, setHasMoreApi] = useState(true);

  const [expiringJobs, setExpiringJobs] = useState([]);
  const [expiringTotal, setExpiringTotal] = useState(0);
  const [rightTab, setRightTab] = useState('expiring');
  const [mobileView, setMobileView] = useState('list');

  const fetchAdmitCardsBatch = async (pageNum) => {
    try {
      // 1. Fetch from dedicated admit-cards endpoint
      const res = await fetch(`${API_BASE}/admit-cards?status=publish&page=${pageNum}&limit=${BATCH_SIZE}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        return data;
      }

      // 2. Fallback to blogs with type admit-card
      const fallbackRes = await fetch(`${API_BASE}/blogs?type=admit-card&status=publish&page=${pageNum}&limit=${BATCH_SIZE}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
      });
      return await fallbackRes.json();
    } catch (err) {
      console.error('Error fetching admit cards batch:', err);
      return { success: false, data: [] };
    }
  };

  // Initial Load: Fetch Page 1 (20 items), show 12, then immediately pre-fetch Page 2 in background
  useEffect(() => {
    let isCancelled = false;

    const initAdmitCards = async () => {
      setLoading(true);
      setVisibleCount(INITIAL_VISIBLE);
      setBufferedItems([]);
      setApiPage(1);
      setHasMoreApi(true);

      const data1 = await fetchAdmitCardsBatch(1);
      if (isCancelled) return;

      if (data1?.success && Array.isArray(data1.data)) {
        const list1 = data1.data;
        const total = data1.total || data1.count || list1.length;
        setBufferedItems(list1);
        setTotalItems(total);
        setLoading(false);

        // Immediate background prefetch of page 2 if more exist
        if (total > list1.length) {
          setApiPage(2);
          fetchAdmitCardsBatch(2)
            .then((data2) => {
              if (isCancelled) return;
              if (data2?.success && Array.isArray(data2.data) && data2.data.length > 0) {
                setBufferedItems((prev) => {
                  const existingIds = new Set(prev.map((i) => i._id));
                  const newItems = data2.data.filter((i) => !existingIds.has(i._id));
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
        setBufferedItems([]);
        setTotalItems(0);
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

    initAdmitCards();
    fetchExpiringJobs();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Load More: reveal buffered items immediately + prefetch next batch in background
  const handleLoadMore = async () => {
    const nextVisible = visibleCount + STEP_VISIBLE;
    setVisibleCount(nextVisible);

    // If buffer needs replenishment and API has more items, fetch in background
    if (bufferedItems.length - nextVisible < BATCH_SIZE && hasMoreApi && !loadingMore) {
      setLoadingMore(true);
      try {
        const nextBatch = await fetchAdmitCardsBatch(apiPage);
        if (nextBatch?.success && Array.isArray(nextBatch.data) && nextBatch.data.length > 0) {
          setBufferedItems((prev) => {
            const existingIds = new Set(prev.map((i) => i._id));
            const newItems = nextBatch.data.filter((i) => !existingIds.has(i._id));
            return [...prev, ...newItems];
          });
          setApiPage((p) => p + 1);
          setHasMoreApi(nextBatch.data.length === BATCH_SIZE);
        } else {
          setHasMoreApi(false);
        }
      } catch (err) {
        console.error('Load more admit cards prefetch error:', err);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Sep 30, 2026';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const formatShortDate = (dateStr) => {
    if (!dateStr) return 'Sep 14';
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const visibleItems = bufferedItems.slice(0, visibleCount);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(admitCardsCollectionSchema) }}
      />
      <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans">
        <Header />
        <LiveTicker />

        <div className="max-w-[1550px] mx-auto px-3 sm:px-4 py-6 flex-1 w-full bg-white">

          {/* Responsive Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

            {/* 1. LEFT SKYSCRAPER AD SPACE */}
            <aside className="hidden xl:block xl:col-span-2 sticky top-20">
              <DynamicAdSlot
                slotKey="admit_cards_left_skyscraper"
                dimensions="160 x 400"
                formatName="Admit Cards Left Skyscraper"
                className="w-[160px] h-[400px] mx-auto"
                minHeight="400px"
              >
                <div className="w-[160px] h-[400px] mx-auto bg-[#f8fafc] border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-between text-center relative overflow-hidden group shadow-2xs">
                  <div className="w-full flex items-center justify-between text-[10px] text-blue-700 font-bold uppercase tracking-wider">
                    <span>Featured Partner</span>
                    <span className="font-bold text-xs text-blue-900">Education</span>
                  </div>

                  <div className="my-auto space-y-2.5 px-1 py-2">
                    <div className="w-14 h-14 bg-gradient-to-tr from-blue-700 to-cyan-500 text-white rounded-2xl flex items-center justify-center text-xl font-bold mx-auto shadow-md">
                      🎓
                    </div>
                    <h4 className="font-black text-slate-900 text-sm leading-tight">
                      Learn from Top Industry Experts
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Future-ready programs with strong career placement assistance.
                    </p>
                    <a
                      href="/jobs"
                      className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-4 py-1.5 rounded transition shadow-xs uppercase"
                    >
                      Apply Now
                    </a>
                  </div>

                  <span className="text-[9px] text-slate-400">Sponsored Banner</span>
                </div>
              </DynamicAdSlot>
            </aside>

            {/* 2. MAIN CONTENT STREAM */}
            <main className="col-span-1 lg:col-span-8 xl:col-span-7 space-y-4">

              {/* Breadcrumb Aligned with Content */}
              <div className="text-xs sm:text-sm text-slate-600 mb-1 flex items-center gap-1.5 font-semibold">
                <Link href="/" className="hover:text-blue-700 text-blue-600 underline font-bold">Home</Link>
                <span className="text-slate-400 font-bold select-none">›</span>
                <span className="text-slate-900 font-bold">Admit Cards</span>
              </div>

              {/* Title Header */}
              <div className="border-b border-slate-200 pb-3">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Latest Government Exam Admit Cards 2026
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Download official hall tickets, call letters, exam city slips, and admit cards for central &amp; state exams.
                </p>
              </div>

              {/* Mobile-only Summary & List/Grid Switcher */}
              {!loading && visibleItems.length > 0 && (
                <div className="flex sm:hidden items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200/80 text-slate-600 font-semibold">
                    {totalItems} {totalItems === 1 ? 'admit card' : 'admit cards'} found
                  </span>
                  <StateMobileViewToggle view={mobileView} onChange={setMobileView} />
                </div>
              )}

              {/* List */}
              {loading ? (
                <div className="space-y-6">
                  {[1, 2, 3, 4].map(n => (
                    <div key={n} className="bg-white p-4 border-b border-slate-200 animate-pulse flex flex-col sm:flex-row gap-4">
                      <div className="w-full sm:w-72 h-44 bg-slate-200 rounded shrink-0"></div>
                      <div className="flex-1 space-y-3">
                        <div className="h-5 bg-slate-200 rounded w-3/4"></div>
                        <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                        <div className="h-4 bg-slate-200 rounded w-full"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center space-y-3">
                  <div className="text-3xl">🎫</div>
                  <h3 className="text-base font-semibold text-slate-800">No Admit Cards Found</h3>
                  <p className="text-xs text-slate-500">Check back soon for new exam admit cards and hall ticket releases.</p>
                </div>
              ) : (
                <div className={mobileView === 'list' ? 'sm:divide-y sm:divide-slate-200' : 'divide-y divide-slate-200'}>
                  {/* 1st Ad Position: Right before 1st card */}
                  <ListingFeedAd position="top" />

                  {visibleItems.map((item, index) => {
                    const mediaUrl = getImageUrl(item.featured_media || item.image);
                    const cardNumber = index + 1;
                    // Ad injection: after 5th card, then every 7 cards continuous
                    const isAdPosition = cardNumber === 5 || (cardNumber > 5 && (cardNumber - 5) % 7 === 0);

                    return (
                      <React.Fragment key={item._id || index}>
                        {mobileView === 'list' && (
                          <div className="sm:hidden pb-2.5">
                            <StateMobileListingCard
                              href={`/admit-card/${item.slug || item._id}`}
                              media={item.featured_media || item.image}
                              fallbackImg="/id-card.png"
                              badgeLabel="Admit Card"
                              title={item.title}
                              metaPrimary={item.dept || item.department?.name || item.organization || (item.author?.name ? `By ${item.author.name}` : 'Official Admit Card')}
                              stateName={resolveListingStateName(item, 'All India')}
                              datePrefix={item.app_ends || item.exam_date ? 'Exam:' : 'Date:'}
                              scheduleDate={formatMobileListingDate(item.exam_date || item.admit_date || item.app_ends || item.created_at || item.createdAt, '2026')}
                              ctaLabel="Download"
                            />
                          </div>
                        )}
                        <article
                          className={`py-5 first:pt-0 last:pb-0 ${mobileView === 'list' && index === 0 ? 'sm:!pt-0 sm:!border-t-0' : ''} ${mobileView === 'list' ? 'hidden sm:flex' : 'flex'} flex-col sm:flex-row gap-4 sm:gap-5 group`}
                        >
                          {/* Left Thumbnail Image */}
                          <div className="w-full sm:w-72 h-44 sm:h-44 border border-slate-200 rounded-sm overflow-hidden bg-slate-50 shrink-0 relative">

                            <Link href={`/admit-card/${item.slug || item._id}`} title={item.title} className="block w-full h-full">

                              <img

                                src={mediaUrl}

                                alt={item.title}

                                title={item.title}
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
                              <Link href={`/admit-card/${item.slug || item._id}`} title={item.title}>
                                <h2 className="text-base sm:text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug" title={item.title}>
                                  {item.title}
                                </h2>
                              </Link>

                              {/* Meta Information Line - Pure Admit Card Category */}
                              <div className="flex items-center flex-nowrap sm:flex-wrap gap-x-1.5 sm:gap-x-2 text-[11px] sm:text-sm text-slate-500 sm:text-slate-600 font-semibold mt-1.5 overflow-hidden whitespace-nowrap">
                                <span className="shrink-0 truncate max-w-[110px] sm:max-w-none">
                                  By{' '}
                                  <Link
                                    href={`/author/${item.author?.nicename || item.author?.name || 'DigitalDeepak'}`}
                                    className="text-slate-800 font-bold hover:text-blue-600 hover:underline"
                                    title={item.author?.name || 'Author'}
                                  >
                                    {item.author?.name || 'Mohit'}
                                  </Link>
                                </span>

                                {/* Desktop-only category tag */}
                                <span className="hidden sm:inline text-slate-400 font-bold select-none">|</span>
                                <span className="hidden sm:inline">In <strong className="text-slate-800 font-bold">Admit Card</strong></span>

                                <span className="text-slate-400 font-bold select-none shrink-0">|</span>
                                <span className="shrink-0 text-slate-700 font-semibold">{formatDate(item.created_at || item.createdAt)}</span>

                                <span className="text-slate-400 font-bold select-none shrink-0">|</span>
                                <div className="shrink-0 truncate max-w-[120px] sm:max-w-none">
                                  <StateLink state={item.state} dept={item.dept || item.department?.name} className="text-slate-800 font-bold hover:text-blue-600 hover:underline" />
                                </div>
                              </div>

                              {/* Excerpt Snippet */}
                              <p className="text-xs sm:text-sm text-slate-700 font-medium mt-2.5 line-clamp-2 leading-relaxed">
                                {item.description?.replace(/<[^>]*>?/gm, '') || `Download official admit card & exam hall ticket for ${item.title}. Check exam dates, venue, and shift timings.`}
                              </p>
                            </div>

                            {/* Bottom Tag - Pure Admit Card Category / Department */}
                            <div className="mt-3.5 sm:mt-4 text-xs sm:text-sm text-slate-800 font-semibold flex items-center justify-between gap-2">
                              <div className="shrink-0">
                                {item.app_ends ? (
                                  <>Last Date: <span className="text-slate-900 font-bold">{formatDate(item.app_ends)}</span></>
                                ) : (
                                  <>Category: <span className="text-blue-600 font-bold">Admit Card</span></>
                                )}
                              </div>

                              {/* Right: Department or Category (truncated if long) */}
                              {/* <div className="min-w-0 max-w-[55%] text-right truncate">
                                {item.department?.name ? (
                                  <span className="text-slate-600 font-medium text-xs truncate block">
                                    Dept: <strong className="text-slate-800 font-bold">{item.department.name}</strong>
                                  </span>
                                ) : (
                                  <span className="sm:hidden text-blue-600 font-semibold text-xs truncate block">
                                    Admit Card
                                  </span>
                                )}
                              </div> */}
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
              {!loading && totalItems > 0 && (
                <div className="pt-8 pb-4 border-t border-slate-200 flex flex-col items-center justify-center gap-3">
                  <div className="text-xs sm:text-sm text-slate-500 font-medium flex items-center gap-2">
                    <span>
                      Showing <strong className="text-slate-900 font-bold">{Math.min(visibleCount, totalItems)}</strong> of{' '}
                      <strong className="text-slate-900 font-bold">{totalItems}</strong> admit cards
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-blue-600 font-semibold">
                      {Math.round((Math.min(visibleCount, totalItems) / totalItems) * 100)}%
                    </span>
                  </div>

                  <div className="w-full max-w-xs h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300 rounded-full"
                      style={{
                        width: `${Math.min(100, (Math.min(visibleCount, totalItems) / totalItems) * 100)}%`,
                      }}
                    />
                  </div>

                  {visibleCount < totalItems ? (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loadingMore && bufferedItems.length <= visibleCount}
                      className="mt-2 px-7 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {loadingMore && bufferedItems.length <= visibleCount ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Loading More Admit Cards...</span>
                        </>
                      ) : (
                        <>
                          <span>Load More Admit Cards</span>
                          <span className="text-xs bg-blue-700 px-2 py-0.5 rounded-full font-semibold">
                            +{Math.min(STEP_VISIBLE, totalItems - visibleCount)}
                          </span>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="text-xs text-slate-400 font-medium mt-1">
                      🎉 You&apos;ve reached the end of the admit cards list.
                    </div>
                  )}
                </div>
              )}

            </main>

            {/* 3. RIGHT SIDEBAR WIDGET */}
            <aside className="col-span-1 lg:col-span-4 xl:col-span-3 space-y-6 sticky top-20">

              {/* Top Right Square Ad Space */}
              <SidebarTopSquareAd />

              <div className="bg-[#f0f2f5] border border-slate-300 rounded-lg overflow-hidden shadow-2xs">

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

                <div className="p-4 bg-[#f0f2f5]">
                  {rightTab === 'expiring' ? (
                    <div>
                      <div className="flex items-center justify-between text-[11px] sm:text-xs mb-3 pb-2.5 border-b border-slate-300 gap-1.5">
                        <span className="text-slate-700 font-normal whitespace-nowrap">
                          {expiringTotal > 0
                            ? `${expiringTotal} ${expiringTotal === 1 ? 'Job is' : 'Jobs are'} expiring in 30 Days`
                            : '0 Jobs expiring in 30 Days'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Link href="/jobs-expiring-in-30-days" className="text-blue-600 font-normal hover:underline whitespace-nowrap text-[11px] sm:text-xs">
                            View All
                          </Link>
                          <span className="bg-blue-600 text-white text-[10px] sm:text-[11px] font-normal px-1.5 py-0.5 rounded inline-flex items-center gap-1 leading-none whitespace-nowrap shadow-2xs">
                            <span>📰</span>
                            <span>Jobs</span>
                          </span>
                        </div>
                      </div>

                      <div className="divide-y divide-slate-300">
                        {expiringJobs.map((item) => {
                          const miniMediaUrl = getImageUrl(item.featured_media || item.image);

                          return (
                            <Link
                              key={item._id}
                              href={`/job/${item.slug || item._id}`}
                              className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3.5 group transition"
                            >
                              <div className="w-28 sm:w-32 h-20 bg-white rounded border border-slate-300 overflow-hidden shrink-0 shadow-2xs">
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
                              </div>

                              <div className="flex-1 min-w-0 flex flex-col justify-between h-20">
                                <h4 className="text-xs sm:text-sm font-normal text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                                  {item.title}
                                </h4>
                                <div className="text-xs text-slate-500 font-normal flex items-center justify-between mt-auto">
                                  <span>Last Date: {formatShortDate(item.app_ends || item.dates?.last_date)}</span>
                                  <span className="text-blue-600 font-semibold">Jobs</span>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-600 py-8 text-center">
                      <p className="font-medium text-slate-800 text-base">1000+ Subject-Wise MCQs</p>
                      <p className="mt-1 text-xs sm:text-sm text-slate-500">Practice History, Polity, GK, and Current Affairs MCQs daily.</p>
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

              {/* Sponsored Helicopter Banner */}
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
    </>
  );
}

const admitCardsCollectionSchema = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  'name': 'Latest Admit Cards 2026 - Hall Ticket Download & Exam Dates',
  'description': 'Download latest government exam admit cards, hall tickets, and examination schedules on Education Masters.',
  'url': 'https://educationmasters.in/admit-cards',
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
        'name': 'Admit Cards',
        'item': 'https://educationmasters.in/admit-cards'
      }
    ]
  }
};

