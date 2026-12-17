'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';
import {
  ChevronRight,
  Search,
  X,
  BookOpen,
  Layers,
  CheckCircle2,
  ArrowRight,
  Clock,
} from 'lucide-react';

const formatShortDate = (dateStr) => {
  if (!dateStr) return 'Recent';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

export default function SubjectClassesClient({
  subject,
  classes = [],
  directTopics = [],
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarTab, setSidebarTab] = useState('expiring');
  const [expiringJobs, setExpiringJobs] = useState([]);
  const [expiringTotal, setExpiringTotal] = useState(0);
  const [recentSubjects, setRecentSubjects] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const loadSidebar = async () => {
      try {
        const [jobsRes, subRes] = await Promise.all([
          fetch(`${API_BASE}/jobs/expiring-soon?limit=6&days=30`),
          fetch(`${API_BASE}/subjects?limit=12`),
        ]);
        const [jobsJson, subJson] = await Promise.all([jobsRes.json(), subRes.json()]);
        if (cancelled) return;
        if (jobsJson?.success && Array.isArray(jobsJson.data)) {
          setExpiringJobs(jobsJson.data);
          setExpiringTotal(jobsJson.total || jobsJson.data.length);
        }
        if (subJson?.success && Array.isArray(subJson.data)) {
          setRecentSubjects(subJson.data);
        }
      } catch (err) {
        console.error('Error loading subject classes sidebar:', err);
      }
    };
    loadSidebar();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return classes;
    return classes.filter(
      (c) =>
        String(c.title || '').toLowerCase().includes(q) ||
        String(c.description || '').toLowerCase().includes(q)
    );
  }, [classes, searchQuery]);

  const plainDescription = stripHtmlToPlainText(subject?.description || '');

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800 font-sans antialiased">
      <Header />
      <LiveTicker />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 md:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Skyscraper Ad */}
          <aside className="hidden xl:block xl:col-span-2 sticky top-20 self-start z-10">
            <DynamicAdSlot
              slotKey="subjects_left_skyscraper"
              dimensions="160 x 400"
              minHeight="400px"
              className="w-[160px] h-[400px] mx-auto"
            >
              <div className="w-[160px] h-[400px] mx-auto bg-slate-900 text-white rounded-xl overflow-hidden shadow-sm relative group flex flex-col justify-between">
                <div className="p-2.5 text-center border-b border-slate-800">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">
                    Sponsored Ad
                  </span>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between text-center">
                  <p className="text-xs font-semibold leading-snug text-slate-100">
                    Latest Government Exam &amp; Career Updates 2026
                  </p>
                  <div className="w-full flex-1 my-3 bg-gradient-to-b from-blue-950 to-slate-900 rounded-lg flex items-center justify-center border border-blue-900/50 p-2.5">
                    <span className="text-[10px] text-blue-200 font-medium leading-tight">
                      100% Verified Job Alerts &amp; Preparation
                    </span>
                  </div>
                  <Link
                    href="/jobs"
                    className="block bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 px-2 rounded-lg transition"
                  >
                    Explore Updates
                  </Link>
                </div>
              </div>
            </DynamicAdSlot>
          </aside>

          {/* Center Main Classes Content */}
          <section className="col-span-1 lg:col-span-8 xl:col-span-7 space-y-5 min-w-0">
            {/* Breadcrumb */}
            <nav className="flex items-center space-x-1.5 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
              <Link href="/" className="hover:text-blue-600 transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              <Link href="/subjects" className="hover:text-blue-600 transition-colors">
                Subjects
              </Link>
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="text-slate-900 font-semibold truncate">{subject.name}</span>
            </nav>

            {/* Subject Header Card */}
            <div className="border-b border-slate-200 pb-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 rounded-full mb-1.5">
                    <Layers className="w-3 h-3" />
                    <span>{subject.name} Classes</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    {subject.name} Classes &amp; Topics
                  </h1>
                </div>

                <Link
                  href={`/mcq-questions/${subject.slug}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-2xs shrink-0 self-start sm:self-auto"
                >
                  <span>Practice {subject.name} MCQs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {plainDescription && (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                  {plainDescription}
                </p>
              )}

              {/* Search Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={`Search ${subject.name} classes...`}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 focus:bg-white border border-slate-200 rounded-lg text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {filteredClasses.length} {filteredClasses.length === 1 ? 'Class' : 'Classes'} Available
                </span>
              </div>
            </div>

            {/* Classes Cards Grid */}
            {filteredClasses.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {filteredClasses.map((cls) => {
                  const classImg = cls.image ? getImageUrl(cls.image, null) : null;
                  const topicCount = Number(cls.topicCount ?? cls.topics?.length ?? 0);

                  return (
                    <Link
                      key={cls._id || cls.slug}
                      href={`/${subject.slug}/${cls.slug}`}
                      className="group flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs hover:shadow-md hover:border-blue-400 transition-all duration-200 hover:-translate-y-0.5"
                    >
                      {/* Top Card Image / Clean Branded Fallback */}
                      <div className="relative w-full aspect-[16/9] bg-slate-50 overflow-hidden border-b border-slate-100">
                        {classImg ? (
                          <img
                            src={classImg}
                            alt={cls.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-blue-900 to-indigo-900 text-white p-4 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15 text-blue-100">
                                {subject.name}
                              </span>
                              <BookOpen className="w-4 h-4 text-blue-200" />
                            </div>
                            <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
                              {cls.title}
                            </h3>
                          </div>
                        )}
                      </div>

                      {/* Card Content */}
                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                        <div>
                          <h2 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug line-clamp-2">
                            {cls.title}
                          </h2>
                          {cls.description && (
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                              {cls.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>
                              {topicCount} {topicCount === 1 ? 'Topic' : 'Topics'}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-blue-600 group-hover:translate-x-0.5 transition-transform">
                            <span>Explore</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-3">
                <Layers className="w-10 h-10 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-slate-800">
                    {searchQuery
                      ? `No classes matching "${searchQuery}"`
                      : `No classes added for ${subject.name} yet`}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {searchQuery
                      ? 'Try clearing your search filter or practice topic-wise MCQs below.'
                      : `Practice verified ${subject.name} multiple-choice questions or browse direct study topics while classes are being organized.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      Clear Search
                    </button>
                  )}
                  <Link
                    href={`/mcq-questions/${subject.slug}`}
                    className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition shadow-2xs"
                  >
                    Practice {subject.name} MCQs &rarr;
                  </Link>
                </div>
              </div>
            )}

            {/* Direct Unassigned Subject Topics Fallback (when available & no classes exist) */}
            {classes.length === 0 && directTopics.length > 0 && (
              <div className="pt-2 space-y-2.5">
                <h2 className="text-sm font-bold text-slate-900">
                  Available {subject.name} Topics
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {directTopics.map((topic) => (
                    <Link
                      key={topic._id || topic.slug}
                      href={`/${subject.slug}/topic/${topic.slug}`}
                      className="p-3 bg-white border border-slate-200 hover:border-blue-400 rounded-lg flex items-center justify-between gap-2 group transition"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-blue-600 truncate">
                        {topic.name}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Right Sidebar */}
          <aside className="col-span-1 lg:col-span-4 xl:col-span-3 space-y-6 sticky top-20">
            <SidebarTopSquareAd />

            <div className="bg-[#f0f2f5] border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
              <div className="flex items-center bg-[#e4e7ec] border-b border-slate-300">
                <button
                  type="button"
                  onClick={() => setSidebarTab('expiring')}
                  className={`flex-1 py-3 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${
                    sidebarTab === 'expiring'
                      ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600'
                      : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                  }`}
                >
                  Jobs Expiring Soon
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('mcq')}
                  className={`flex-1 py-3 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${
                    sidebarTab === 'mcq'
                      ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600'
                      : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                  }`}
                >
                  MCQ Questions
                </button>
              </div>

              <div className="p-4 bg-[#f0f2f5]">
                {sidebarTab === 'expiring' ? (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-3 pb-2 border-b border-slate-300">
                      <span className="text-slate-700 font-medium">
                        {expiringTotal > 0 ? `${expiringTotal} Jobs expiring in 30 Days` : 'Upcoming Deadlines'}
                      </span>
                      <Link
                        href="/jobs-expiring-in-30-days"
                        className="text-blue-600 font-bold hover:underline"
                      >
                        View All
                      </Link>
                    </div>
                    <div className="space-y-2.5">
                      {expiringJobs.map((job) => (
                        <Link
                          key={job._id || job.slug}
                          href={`/job/${job.slug || job._id}`}
                          className="flex items-start gap-2.5 p-2 rounded-lg bg-white hover:bg-blue-50/50 border border-slate-200/80 transition group"
                        >
                          <img
                            src={getImageUrl(job.featured_media || job.image)}
                            alt={job.title}
                            className="w-12 h-9 object-cover rounded border border-slate-100 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                              {job.title}
                            </h4>
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                              <Clock className="w-3 h-3 text-amber-500" />
                              Last Date: {formatShortDate(job.app_ends || job.last_date)}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs mb-2 pb-2 border-b border-slate-300">
                      <span className="text-slate-700 font-medium">Browse All Subjects</span>
                      <Link href="/subjects" className="text-blue-600 font-bold hover:underline">
                        All Subjects
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {recentSubjects.map((sub) => (
                        <Link
                          key={sub._id || sub.slug}
                          href={`/subjects/${sub.slug}`}
                          className="flex items-center justify-between px-3 py-2 bg-white hover:bg-blue-50/70 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 hover:text-blue-600 transition"
                        >
                          <span className="truncate">{sub.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </div>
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

