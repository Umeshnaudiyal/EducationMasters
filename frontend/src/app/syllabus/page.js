'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  BookOpen,
  ChevronRight,
  Download,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LiveTicker from '@/components/LiveTicker';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import StateMobileListingCard, {
  formatMobileListingDate,
  resolveListingStateName,
} from '@/components/state/StateMobileListingCard';
import StateMobileViewToggle from '@/components/state/StateMobileViewToggle';
import { getImageUrl } from '@/utils/image';
import { API_BASE } from '@/utils/api';

const BATCH_SIZE = 15;

export default function SyllabusListingPage() {
  const [syllabuses, setSyllabuses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [mobileView, setMobileView] = useState('list');

  // Sidebar Expiring Jobs
  const [expiringJobs, setExpiringJobs] = useState([]);
  const [sidebarTab, setSidebarTab] = useState('expiring');
  const [sidebarLoading, setSidebarLoading] = useState(true);

  // Fetch Syllabuses from API
  useEffect(() => {
    let isCancelled = false;

    const fetchSyllabuses = async () => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          status: 'publish',
          page: currentPage,
          limit: BATCH_SIZE,
        });
        if (searchQuery.trim()) {
          queryParams.set('search', searchQuery.trim());
        }

        const res = await fetch(`${API_BASE}/syllabus?${queryParams.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json();

        if (!isCancelled && data.success && Array.isArray(data.data)) {
          setSyllabuses(data.data);
          setTotalCount(data.total || data.count || data.data.length);
          setTotalPages(data.totalPages || Math.ceil((data.total || data.data.length) / BATCH_SIZE) || 1);
        }
      } catch (err) {
        console.error('Error fetching syllabus directory:', err);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    const timer = setTimeout(fetchSyllabuses, searchQuery ? 300 : 0);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, currentPage]);

  // Fetch expiring jobs for sidebar
  useEffect(() => {
    let isCancelled = false;
    const fetchExpiring = async () => {
      try {
        const res = await fetch(`${API_BASE}/jobs?status=publish&limit=6&sort=app_ends`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!isCancelled && data.success && Array.isArray(data.data)) {
          setExpiringJobs(data.data);
        }
      } catch (e) {
        console.error('Error fetching sidebar jobs:', e);
      } finally {
        if (!isCancelled) setSidebarLoading(false);
      }
    };
    fetchExpiring();
    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex flex-col font-sans antialiased">
      <Header />
      <LiveTicker />

      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white py-10 px-3 sm:px-4 border-b border-indigo-900/40">
        <div className="max-w-[1550px] mx-auto">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 text-xs font-semibold rounded-full border border-indigo-400/20 mb-3">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Government Exam Preparation 2026</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white mb-3">
              Latest Govt Exam Syllabus & Pattern
            </h1>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed mb-6">
              Download updated syllabus PDFs, subject-wise marking schemes, selection stages, and comprehensive preparation blueprints for SSC, UPSC, Railways, Banking, and State PSC exams.
            </p>

            {/* Search Bar */}
            <div className="relative max-w-xl">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search by exam name (e.g. SSC CGL, RRB NTPC, UPSC)..."
                className="w-full pl-11 pr-4 py-3 bg-white text-slate-900 placeholder-slate-400 rounded-xl text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500 shadow-lg"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1550px] mx-auto px-3 sm:px-4 py-6 w-full">
        {/* 3-Column Layout with Left Skyscraper Ad */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 1. LEFT SKYSCRAPER AD SPACE */}
          <aside className="hidden xl:block xl:col-span-2 sticky top-20">
            <DynamicAdSlot
              slotKey="syllabus_left_skyscraper"
              fallbackSlotKeys={['article_left_skyscraper']}
              dimensions="160 x 400"
              formatName="Syllabus Left Skyscraper"
              className="w-[160px] h-[400px] mx-auto"
              minHeight="400px"
            >
              <div className="w-[160px] h-[400px] mx-auto bg-slate-900 text-white rounded overflow-hidden shadow-sm relative group flex flex-col justify-between">
                <div className="p-2.5 text-center border-b border-slate-800">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">Sponsored Ad</span>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between text-center">
                  <p className="text-xs font-semibold leading-snug text-slate-100">
                    Latest Government Exam &amp; Syllabus Updates 2026
                  </p>
                  <div className="w-full flex-1 my-3 bg-gradient-to-b from-blue-950 to-slate-900 rounded flex items-center justify-center border border-blue-900/50 p-2.5">
                    <span className="text-[11px] text-blue-200 font-medium leading-tight">100% Verified Exam Patterns &amp; Notes</span>
                  </div>
                  <a
                    href="/jobs"
                    className="block bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 px-2 rounded transition"
                  >
                    Explore Updates
                  </a>
                </div>
              </div>
            </DynamicAdSlot>
          </aside>

          {/* Main Syllabuses List */}
          <div className="col-span-1 lg:col-span-8 xl:col-span-7 space-y-4">
            {/* Breadcrumbs */}
            <nav className="flex items-center space-x-2 text-xs sm:text-sm text-slate-500 mb-2">
              <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-800 font-medium">Exam Syllabus</span>
            </nav>

            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2 min-w-0">
                <BookOpen className="w-5 h-5 text-blue-600 shrink-0" />
                <span className="truncate">Available Exam Syllabuses</span>
                {!loading && (
                  <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-2.5 py-0.5 rounded-full shrink-0">
                    {totalCount}
                  </span>
                )}
              </h2>
              {!loading && syllabuses.length > 0 && (
                <StateMobileViewToggle view={mobileView} onChange={setMobileView} />
              )}
            </div>

            {loading ? (
              <div className="space-y-4 py-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="p-5 bg-white rounded-2xl border border-slate-200 animate-pulse flex space-x-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-2.5 py-1">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-3 bg-slate-200 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : syllabuses.length > 0 ? (
              <div className={mobileView === 'list' ? 'space-y-2.5 sm:space-y-4' : 'space-y-4'}>
                {syllabuses.map((item) => {
                  const syllabusHref = `/syllabus/${item.slug || item._id}`;
                  const mobileDept =
                    item.dept ||
                    item.conducting_authority ||
                    item.exam_name ||
                    item.post ||
                    'Exam Syllabus';
                  const mobileState = resolveListingStateName(item, 'All India');
                  const mobileDate = formatMobileListingDate(
                    item.updatedAt || item.updated_at || item.createdAt || item.created_at,
                    '2026'
                  );

                  return (
                    <React.Fragment key={item._id}>
                      {mobileView === 'list' && (
                        <div className="sm:hidden">
                          <StateMobileListingCard
                            href={syllabusHref}
                            media={item.featured_media || item.image}
                            fallbackImg="/syllabus.png"
                            badgeLabel="Syllabus"
                            title={item.title}
                            metaPrimary={mobileDept}
                            stateName={mobileState}
                            datePrefix="Updated:"
                            scheduleDate={mobileDate}
                            ctaLabel="View"
                          />
                        </div>
                      )}

                      <div
                        className={`${
                          mobileView === 'list' ? 'hidden sm:block' : 'block'
                        } p-5 sm:p-6 bg-white border border-slate-200/80 hover:border-blue-400 rounded-2xl shadow-2xs hover:shadow-md transition-all group`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            {/* Tags */}
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              {(item.dept || item.conducting_authority) && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-100">
                                  <Building2 className="w-3 h-3" />
                                  <span>{item.dept || item.conducting_authority}</span>
                                </span>
                              )}
                              {item.total_tiers && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                                  <Layers className="w-3 h-3" />
                                  <span>{item.total_tiers}</span>
                                </span>
                              )}
                            </div>

                            {/* Title */}
                            <Link href={syllabusHref}>
                              <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                                {item.title}
                              </h3>
                            </Link>

                            {/* Desig / Post Details */}
                            {(item.post || item.desig || item.exam_name) && (
                              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 line-clamp-2">
                                {item.exam_name || item.post || item.desig}
                              </p>
                            )}
                          </div>

                          {/* Action CTA Buttons */}
                          <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                            <Link
                              href={syllabusHref}
                              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition"
                            >
                              <span>View Syllabus</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>

                            {item.download_box?.button_url && (
                              <a
                                href={item.download_box.button_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
                              >
                                <Download className="w-3.5 h-3.5 text-slate-500" />
                                <span>PDF</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Previous
                    </button>
                    <span className="text-xs font-medium text-slate-600">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage >= totalPages}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-10 text-center bg-white border border-slate-200 rounded-2xl">
                <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800 mb-1">No syllabuses found</h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                  {searchQuery
                    ? `No exam syllabus matched your query "${searchQuery}". Try a different keyword.`
                    : 'Examination syllabuses are being updated. Check back shortly.'}
                </p>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right Sidebar (3 cols on xl) */}
          <aside className="col-span-1 lg:col-span-4 xl:col-span-3 space-y-6 sticky top-20">
            <SidebarTopSquareAd />

            {/* Sidebar Tab Widget: Jobs Expiring Soon */}
            <div className="bg-[#f8f9fa] border border-slate-200 rounded-xl p-3.5 shadow-2xs">
              <div className="flex border-b border-slate-200 -mx-3.5 -mt-3.5 mb-3.5 bg-[#e9ecef]/50 rounded-t-xl overflow-hidden">
                <button
                  onClick={() => setSidebarTab('expiring')}
                  className={`flex-1 py-3 px-2 text-center text-xs sm:text-sm transition ${
                    sidebarTab === 'expiring'
                      ? 'bg-[#e9ecef] text-slate-900 border-r border-slate-200 font-bold'
                      : 'bg-white/60 text-[#2563eb] hover:bg-white border-r border-slate-200 font-semibold'
                  }`}
                >
                  Jobs Expiring Soon
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2 px-0.5">
                  <span className="font-normal text-slate-600">
                    {expiringJobs.length > 0 ? `${expiringJobs.length} Jobs expiring soon` : 'Jobs expiring soon'}
                  </span>
                  <Link
                    href="/jobs-expiring-in-30-days"
                    className="text-[#2563eb] font-medium hover:underline text-xs"
                  >
                    View All
                  </Link>
                </div>
                <hr className="border-slate-200 mb-3.5" />

                {sidebarLoading ? (
                  <div className="space-y-3 py-1">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="flex items-start space-x-3 animate-pulse">
                        <div className="w-[80px] h-[55px] rounded bg-slate-200 shrink-0" />
                        <div className="flex-1 space-y-2 py-1">
                          <div className="h-3 bg-slate-200 rounded w-full" />
                          <div className="h-2.5 bg-slate-200 rounded w-2/3" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : expiringJobs.length > 0 ? (
                  <div className="space-y-3">
                    {expiringJobs.slice(0, 6).map((job, idx) => (
                      <Link
                        key={job._id || idx}
                        href={`/job/${job.slug}`}
                        className="flex items-start space-x-3 group block transition"
                      >
                        <div className="w-[85px] h-[58px] shrink-0 rounded border border-slate-200 overflow-hidden bg-slate-100">
                          <img
                            src={getImageUrl(job.featured_media) || job.image || '/assets/img/defaults/logo_full.png'}
                            alt={job.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            onError={(e) => {
                              e.currentTarget.src = '/assets/img/defaults/logo_full.png';
                            }}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs sm:text-sm font-medium text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                            {job.title}
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Apply ends: {job.app_ends ? new Date(job.app_ends).toLocaleDateString() : 'Soon'}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-3 text-center">No expiring jobs found.</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
