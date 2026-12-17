'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import StateLink from '@/components/StateLink';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import ListingFeedAd from '@/components/ListingFeedAd';
import DynamicAdSlot from '@/components/DynamicAdSlot';

const BATCH_SIZE = 20;
const INITIAL_VISIBLE = 12;
const STEP_VISIBLE = 12;

const CATEGORY_MAP = {
  'current-affair': { title: 'Current Affair Posts', name: 'Current Affair', subtitle: 'Learn in detail about Current Affairs & Important Updates' },
  'current-affairs': { title: 'Current Affair Posts', name: 'Current Affair', subtitle: 'Learn in detail about Current Affairs & Important Updates' },
  'syllabus': { title: 'Syllabus Posts', name: 'Syllabus', subtitle: 'Latest Government Exam Syllabus, Exam Pattern & Subject Guide' },
  'articles': { title: 'Articles Posts', name: 'Articles', subtitle: 'Latest Educational Articles, Career Guidance & Exam Updates' },
  'article': { title: 'Articles Posts', name: 'Articles', subtitle: 'Latest Educational Articles, Career Guidance & Exam Updates' },
  'news': { title: 'News Posts', name: 'News', subtitle: 'Latest Education News, Government Recruitment Announcements & Official Updates' },
  'education': { title: 'Education Posts', name: 'Education', subtitle: 'Latest Educational Articles, Career Guidance & Exam Updates' },
  'educational-resources': { title: 'Educational Resources', name: 'Educational Resources', subtitle: 'Curated Study Materials, Notes & Exam Preparation Resources' },
  'gk': { title: 'G.K. Posts', name: 'G.K.', subtitle: 'General Knowledge Questions, Notes & Daily GK Updates' },
  'general-knowledge': { title: 'General Knowledge Posts', name: 'General Knowledge', subtitle: 'Improve your General Knowledge for Govt Exams' },
  'defence': { title: 'Defence Posts', name: 'Defence', subtitle: 'Defence Preparation, Army, Navy, Airforce & CDS Updates' },
  'biography': { title: 'Biography Posts', name: 'Biography', subtitle: 'Read Inspiring Biographies of Famous Personalities' },
  'railway': { title: 'Railway Posts', name: 'Railway', subtitle: 'Learn in detail about Railway Recruitment & Exams' },
  'bank': { title: 'Bank Posts', name: 'Bank', subtitle: 'Bank Recruitment, PO, Clerk, SBI & IBPS Preparation' },
  'ssc': { title: 'SSC Posts', name: 'SSC', subtitle: 'SSC CGL, CHSL, MTS, CPO Exam Preparation & Updates' },
  'upsc': { title: 'UPSC Posts', name: 'UPSC', subtitle: 'UPSC Civil Services, IAS, IPS & State PSC Updates' },
  'funzone': { title: 'Funzone Posts', name: 'Funzone', subtitle: 'Improve your knowledge through interesting facts & puzzles' },
  'tips': { title: 'Tips Posts', name: 'Tips', subtitle: 'Exam preparation tips, strategies & career guidance' },
  'exam-tips': { title: 'Exam Tips Posts', name: 'Exam Tips', subtitle: 'Exam strategies, tips, and preparation guides' }
};

const getCategoryInfo = (slug) => {
  if (!slug) return { title: 'Articles Posts', name: 'Articles', subtitle: 'Explore latest educational articles and updates' };
  const lower = slug.toLowerCase();
  if (CATEGORY_MAP[lower]) return CATEGORY_MAP[lower];
  const words = lower.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return {
    title: `${words} Posts`,
    name: words,
    subtitle: `Explore latest posts, updates, and resources in ${words}`
  };
};

export default function CategoryPage() {
  const params = useParams();
  const rawSlug = params?.slug || 'articles';
  const categorySlug = Array.isArray(rawSlug) ? rawSlug[0] : rawSlug;
  const categoryInfo = getCategoryInfo(categorySlug);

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

  const fetchCategoryPostsBatch = async (pageNum) => {
    try {
      const res = await fetch(
        `${API_BASE}/blogs?category=${encodeURIComponent(categorySlug)}&status=publish&page=${pageNum}&limit=${BATCH_SIZE}`,
        {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        }
      );
      return await res.json();
    } catch (err) {
      console.error('Error fetching category posts batch:', err);
      return { success: false, data: [] };
    }
  };

  // Initial Load: Fetch Page 1 (20 items), show 12, then immediately pre-fetch Page 2 in background
  useEffect(() => {
    let isCancelled = false;

    const initCategory = async () => {
      setLoading(true);
      setVisibleCount(INITIAL_VISIBLE);
      setBufferedItems([]);
      setApiPage(1);
      setHasMoreApi(true);

      const data1 = await fetchCategoryPostsBatch(1);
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
          fetchCategoryPostsBatch(2)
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

    initCategory();
    fetchExpiringJobs();

    return () => {
      isCancelled = true;
    };
  }, [categorySlug]);

  // Load More: reveal buffered items immediately + prefetch next batch in background
  const handleLoadMore = async () => {
    const nextVisible = visibleCount + STEP_VISIBLE;
    setVisibleCount(nextVisible);

    // If buffer needs replenishment and API has more items, fetch in background
    if (bufferedItems.length - nextVisible < BATCH_SIZE && hasMoreApi && !loadingMore) {
      setLoadingMore(true);
      try {
        const nextBatch = await fetchCategoryPostsBatch(apiPage);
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
        console.error('Load more category posts prefetch error:', err);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  const fetchExpiringJobs = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/jobs/expiring-soon?limit=6&days=30`,
        {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        }
      );
      const data = await res.json();
      if (data.success && data.data) {
        setExpiringJobs(data.data);
        setExpiringTotal(data.total ?? data.count ?? data.data.length ?? 0);
      }
    } catch (err) {
      console.error('Error fetching expiring jobs:', err);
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
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans">
      <Header />
      <LiveTicker />

      <div className="max-w-[1550px] mx-auto px-3 sm:px-4 py-6 flex-1 w-full bg-white">

        {/* Responsive Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* 1. LEFT SKYSCRAPER AD CONTAINER */}
          <aside className="hidden xl:block xl:col-span-2 sticky top-20">
            <DynamicAdSlot
              slotKey={categorySlug.toLowerCase().includes('syllabus') ? 'syllabus_left_skyscraper' : 'blogs_left_skyscraper'}
              fallbackSlotKeys={['categories_left_skyscraper', 'article_left_skyscraper']}
              dimensions="160 x 400"
              formatName={`${categoryInfo.name} Left Skyscraper`}
              className="w-[160px] h-[400px] mx-auto"
              minHeight="400px"
            >
              <div className="w-[160px] h-[400px] mx-auto bg-[#f8fafc] border border-slate-200 rounded-lg p-3 flex flex-col items-center justify-between text-center relative overflow-hidden group shadow-2xs">
                <div className="w-full flex items-center justify-between text-[10px] text-blue-700 font-bold uppercase tracking-wider">
                  <span>Featured Partner</span>
                  <span className="font-bold text-xs text-blue-900">Education</span>
                </div>

                <div className="my-auto space-y-2.5 px-1">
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
                    className="inline-block bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-4 py-1.5 rounded transition shadow uppercase"
                  >
                    Apply Now
                  </a>
                </div>

                <span className="text-[9px] text-slate-400">Sponsored Banner</span>
              </div>
            </DynamicAdSlot>
          </aside>

          {/* 2. CENTER MAIN CONTENT STREAM */}
          <main className="col-span-1 lg:col-span-8 xl:col-span-7 space-y-4">

            {/* Breadcrumb - Perfectly Aligned Within Content Column */}
            <div className="text-xs sm:text-sm text-slate-600 mb-1 flex items-center gap-1.5 font-semibold overflow-x-auto whitespace-nowrap">
              <Link href="/" className="hover:text-blue-700 text-blue-600 underline font-bold">Home</Link>
              <span className="text-slate-400 font-bold select-none">›</span>
              <Link href="/categories" className="hover:text-blue-700 text-blue-600 underline font-bold">Categories</Link>
              <span className="text-slate-400 font-bold select-none">›</span>
              <span className="text-slate-900 font-bold"> {categoryInfo.name}</span>
            </div>

            {/* Title Header */}
            <div className="border-b border-slate-200 pb-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {categoryInfo.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {categoryInfo.subtitle}
              </p>
            </div>

            {/* Articles List */}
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
                <div className="text-3xl">📚</div>
                <h3 className="text-base font-semibold text-slate-800">No posts found in {categoryInfo.name}</h3>
                <p className="text-xs text-slate-500">Check back soon for new exam updates and educational guides.</p>
                <Link href="/category/articles" className="inline-block text-xs font-semibold text-blue-600 hover:underline">
                  View All Educational Articles &rarr;
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {/* 1st Ad Position: Right before 1st card */}
                <ListingFeedAd position="top" />

                {visibleItems.map((item, index) => {
                  const mediaUrl = getImageUrl(item.featured_media || item.image);
                  const itemHref = item.href || (item.itemType === 'syllabus' ? `/syllabus/${item.slug || item._id}` : `/${item.slug || item._id}`);
                  const plainExcerpt = stripHtmlToPlainText(
                    item.description || item.content || item.exam_pattern || item.detailed_syllabus || ''
                  );
                  const excerptText = plainExcerpt
                    ? (plainExcerpt.length > 170 ? `${plainExcerpt.slice(0, 170).trim()}...` : plainExcerpt)
                    : `Read full guide, overview and details for ${item.title}.`;
                  const cardNumber = index + 1;
                  // Ad injection: after 5th card, then every 7 cards continuous
                  const isAdPosition = cardNumber === 5 || (cardNumber > 5 && (cardNumber - 5) % 7 === 0);

                  return (
                    <React.Fragment key={item._id || index}>
                      <article
                        className="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4 sm:gap-5 group"
                      >
                        {/* Left Thumbnail Image */}
                        <div className="w-full sm:w-72 h-44 sm:h-44 border border-slate-200 rounded-sm overflow-hidden bg-slate-50 shrink-0 relative">

                          <Link href={itemHref} title={item.title} className="block w-full h-full">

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
                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="min-w-0">
                            <Link href={itemHref} title={item.title}>
                              <h2 className="text-base sm:text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug" title={item.title}>
                                {item.title}
                              </h2>
                            </Link>

                            {/* Meta Information Line */}
                            <div className="flex items-center flex-nowrap gap-x-1.5 sm:gap-x-2 text-[11px] sm:text-sm text-slate-500 sm:text-slate-600 font-semibold mt-1.5 min-w-0 overflow-hidden whitespace-nowrap">
                              <span className="shrink-0 truncate max-w-[110px] sm:max-w-[160px]">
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
                              <span className="hidden sm:inline text-slate-400 font-bold select-none shrink-0">|</span>
                              <span className="hidden sm:inline shrink-0">In <strong className="text-slate-800 font-bold">{item.categories?.[0]?.name || categoryInfo.name}</strong></span>

                              <span className="text-slate-400 font-bold select-none shrink-0">|</span>
                              <span className="shrink-0 text-slate-700 font-semibold">{formatDate(item.created_at || item.createdAt)}</span>

                              <span className="text-slate-400 font-bold select-none shrink-0">|</span>
                              <div
                                className="min-w-0 flex-1 truncate"
                                title={item.state?.name || item.dept || item.department?.name || ''}
                              >
                                <StateLink state={item.state} dept={item.dept || item.department?.name} className="text-slate-800 font-bold hover:text-blue-600 hover:underline" />
                              </div>
                            </div>

                            {/* Excerpt Snippet */}
                            <p className="text-xs sm:text-sm text-slate-700 font-medium mt-2.5 line-clamp-2 leading-relaxed">
                              {excerptText}
                            </p>
                          </div>

                          {/* Bottom Category Tag */}
                          <div className="mt-3.5 sm:mt-4 text-xs sm:text-sm text-slate-800 font-semibold flex items-center justify-between gap-2">
                            <div className="shrink-0 text-slate-700">
                              {item.app_ends ? (
                                <>Last Date: <span className="text-slate-900 font-bold">{formatDate(item.app_ends)}</span></>
                              ) : (
                                <>Category: <span className="text-blue-600 font-bold">{item.categories?.[0]?.name || categoryInfo.name}</span></>
                              )}
                            </div>

                            {/* Mobile-Only Category / Department Aligned Right, truncated if long */}
                            {/* <div className="sm:hidden min-w-0 max-w-[50%] text-right truncate">
                              <span className="text-blue-600 font-semibold text-xs truncate block">
                                {item.department?.name || item.categories?.[0]?.name || categoryInfo.name}
                              </span>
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
                    <strong className="text-slate-900 font-bold">{totalItems}</strong> posts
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
                        <span>Loading More Posts...</span>
                      </>
                    ) : (
                      <>
                        <span>Load More Posts</span>
                        <span className="text-xs bg-blue-700 px-2 py-0.5 rounded-full font-semibold">
                          +{Math.min(STEP_VISIBLE, totalItems - visibleCount)}
                        </span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="text-xs text-slate-400 font-medium mt-1">
                    🎉 You&apos;ve reached the end of posts in {categoryInfo.name}.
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
                        const miniMediaUrl = getImageUrl(item.featured_media);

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
                                <span>Last Date: {formatShortDate(item.app_ends)}</span>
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
                Luxury charters & private flight tours available online.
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
