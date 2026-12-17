'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { DEFAULT_COURSE_YEAR, resolveCourseYearTokens } from '@/utils/courseGuideConfig';

export default function ExamPagesAdminPage() {
  const { data: session } = useSession();
  const userRole = String(session?.user?.role || '').toLowerCase();
  const isPrivilegedAdmin = userRole === 'superadmin' || userRole === 'admin';

  // List & Pagination State
  const [examHubs, setExamHubs] = useState([]);
  const [counts, setCounts] = useState({ all: 0, approved: 0, pending: 0 });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [approvalFilter, setApprovalFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  // Global Dynamic Year Control
  const [globalYear, setGlobalYear] = useState(DEFAULT_COURSE_YEAR);
  const [yearInput, setYearInput] = useState(DEFAULT_COURSE_YEAR);
  const [savingYear, setSavingYear] = useState(false);

  // Actions
  const [togglingId, setTogglingId] = useState(null);
  const [hubToDelete, setHubToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const errorBannerRef = useRef(null);
  const yearInputRef = useRef(null);

  const fetchHubs = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const token = getAuthToken(session);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        approvalFilter,
      });
      if (activeSearch) params.set('search', activeSearch);

      const res = await fetch(`${BACKEND_URL}/apis/v1/course-pages/groups?${params.toString()}`, {
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to load exam pages list');
      }

      setExamHubs(Array.isArray(json.data) ? json.data : []);
      setCounts(json.counts || { all: 0, approved: 0, pending: 0 });
      setTotal(Number(json.total || 0));
      setTotalPages(Math.max(1, Number(json.totalPages || 1)));
      if (json.globalYear) {
        setGlobalYear(json.globalYear);
        setYearInput(json.globalYear);
      }
    } catch (err) {
      const msg = err?.message || 'Unable to fetch exam hubs from server.';
      setErrorMsg(msg);
      setExamHubs([]);
      window.setTimeout(() => errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
    } finally {
      setLoading(false);
    }
  }, [page, limit, approvalFilter, activeSearch, session]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchHubs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchHubs]);

  // Debounce Search
  useEffect(() => {
    const t = setTimeout(() => {
      setActiveSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const handleSaveGlobalYear = async (targetYear) => {
    const yr = String(targetYear || '').trim();
    if (!/^\d{4}$/.test(yr) || Number(yr) < 2020 || Number(yr) > 2040) {
      toast.error('Please enter a valid 4-digit year between 2020 and 2040.');
      yearInputRef.current?.focus();
      return;
    }

    try {
      setSavingYear(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/course-pages/settings/year`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ year: yr }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to update dynamic year');
      }
      setGlobalYear(json.year);
      setYearInput(json.year);
      toast.success(`Global Exam Year updated to ${json.year}`);
      fetchHubs();
    } catch (err) {
      toast.error(err?.message || 'Failed to update dynamic year');
    } finally {
      setSavingYear(false);
    }
  };

  const handleToggleApproval = async (hub) => {
    const targetId = hub?.primaryId || hub?.sections?.[0]?._id;
    if (!targetId) return;

    const nextApproved = !hub.isApproved;
    try {
      setTogglingId(targetId);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/course-pages/${targetId}/toggle-approval`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isApproved: nextApproved }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to toggle approval');
      }
      toast.success(
        `"${hub.courseName}" ${nextApproved ? 'approved for public view' : 'moved to pending review'}`
      );
      fetchHubs();
    } catch (err) {
      toast.error(err?.message || 'Error updating approval status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteExamHub = async () => {
    if (!hubToDelete?.primaryId) return;
    try {
      setDeleting(true);
      const token = getAuthToken(session);
      const res = await fetch(
        `${BACKEND_URL}/apis/v1/course-pages/${hubToDelete.primaryId}?deleteGroup=true`,
        {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to delete exam hub');
      }
      toast.success(json.message || 'Exam hub moved to trash');
      setHubToDelete(null);
      fetchHubs();
    } catch (err) {
      toast.error(err?.message || 'Error deleting exam hub');
    } finally {
      setDeleting(false);
    }
  };

  const filterTabs = [
    { key: 'all', label: 'All Exams', count: counts.all },
    { key: 'approved', label: 'Approved', count: counts.approved },
    { key: 'pending', label: 'Pending Review', count: counts.pending },
  ];

  const pageNumbers = (() => {
    const list = [];
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p += 1) list.push(p);
    return list;
  })();

  return (
    <div className="w-full min-h-[calc(100vh-5.5rem)] flex flex-col gap-5 pb-8 text-slate-900">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#0b63b6]">
            Superadmin Exam Portal CMS
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <span>Exam Pages Hub</span>
            <Sparkles size={20} className="text-[#0b63b6]" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Create &amp; manage dedicated exam hubs (/exam/nda/overview, /exam/ssc/overview, live updates, admit cards, results, mock tests, institutes &amp; custom tabs).
          </p>
        </div>

        <Link
          href="/edu-admin/exam-pages/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition shrink-0"
        >
          <Plus size={16} />
          <span>Create Exam Hub</span>
        </Link>
      </div>

      {/* Superadmin Global Year Control Box */}
      {isPrivilegedAdmin && (
        <div className="rounded-2xl border border-indigo-200/70 bg-gradient-to-r from-slate-950 via-blue-950 to-slate-950 p-5 text-white shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 px-2.5 py-0.5 text-[11px] font-bold text-blue-200">
                <Globe size={12} className="text-emerald-400" />
                <span>Superadmin Global Year Token</span>
              </div>
              <div className="text-base sm:text-lg font-bold flex flex-wrap items-center gap-2">
                <span>
                  Active Exam Year:{' '}
                  <span className="text-emerald-400 font-extrabold">{globalYear}</span>
                </span>
                <span className="text-xs bg-white/10 px-2 py-0.5 rounded text-slate-200">
                  Next: {Number(globalYear) + 1}
                </span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl">
                Controls all <code className="bg-white/10 px-1.5 py-0.5 rounded text-blue-200">{'{{year}}'}</code> tokens across public exam titles, live updates, tables, and SEO tags.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-white/10">
                {['2025', '2026', '2027', '2028'].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    disabled={savingYear}
                    onClick={() => handleSaveGlobalYear(yr)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      globalYear === yr
                        ? 'bg-[#0b63b6] text-white shadow-xs'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-white/10">
                <input
                  ref={yearInputRef}
                  type="number"
                  min={2020}
                  max={2040}
                  value={yearInput}
                  onChange={(e) => setYearInput(e.target.value)}
                  className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-center text-xs font-bold text-white outline-none focus:border-blue-400"
                />
                <button
                  type="button"
                  disabled={savingYear || !yearInput || yearInput === globalYear}
                  onClick={() => handleSaveGlobalYear(yearInput)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition"
                >
                  {savingYear ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                  <span>Apply</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stat Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 px-5 py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-blue-100 text-[#0b63b6] flex items-center justify-center shrink-0">
            <LayoutDashboard size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Exam Hubs</p>
            <p className="text-2xl font-extrabold text-[#0b63b6]">{counts.all}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-5 py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Approved &amp; Live</p>
            <p className="text-2xl font-extrabold text-emerald-700">{counts.approved}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 px-5 py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Pending Review</p>
            <p className="text-2xl font-extrabold text-amber-700">{counts.pending}</p>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div
          ref={errorBannerRef}
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-rose-900 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={fetchHubs}
            className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main CRUD Table Card (Full Width & Flex-1 Height) */}
      <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
            {filterTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setApprovalFilter(t.key);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  approvalFilter === t.key
                    ? 'bg-white text-[#0b63b6] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{t.label}</span>
                <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-700">
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-72">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search exam name, slug, or section..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white py-2 pl-9 pr-8 text-xs sm:text-sm outline-none focus:border-[#0b63b6]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-[#0b63b6] cursor-pointer"
              aria-label="Rows per page"
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>

            <button
              type="button"
              onClick={fetchHubs}
              className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 p-2 text-slate-600 hover:text-[#0b63b6] cursor-pointer transition"
              title="Refresh list"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-x-auto">
          {loading ? (
            <AdminLoader
              text="Loading Exam Hubs..."
              subtext="Fetching grouped exams, sections, and approval statuses"
              minHeight="min-h-[340px]"
            />
          ) : examHubs.length === 0 ? (
            <div className="py-20 px-4 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FileText size={24} />
              </div>
              <h2 className="text-base font-bold text-slate-800">No Exam Hubs Found</h2>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {activeSearch
                  ? `No exams matched "${activeSearch}". Try clearing search filters.`
                  : 'Create your first Exam Hub (e.g. NDA, SSC, UPSC) with overview, admit cards, exam pattern, results, mock tests, institutes & live updates.'}
              </p>
              <Link
                href="/edu-admin/exam-pages/create"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white transition"
              >
                <Plus size={14} />
                <span>Create First Exam Hub</span>
              </Link>
            </div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 text-left border-r border-slate-200/70">Exam Hub &amp; URL</th>
                  <th className="px-4 py-3 text-left border-r border-slate-200/70">Configured Sections</th>
                  <th className="px-4 py-3 text-left border-r border-slate-200/70">Approval</th>
                  <th className="px-4 py-3 text-left border-r border-slate-200/70">Indexing</th>
                  <th className="px-4 py-3 text-left border-r border-slate-200/70">Author &amp; Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {examHubs.map((hub) => {
                  const thumb = hub.featuredImage ? getImageUrl(hub.featuredImage, '') : '';
                  const isToggling = togglingId === hub.primaryId;
                  return (
                    <tr
                      key={hub.courseGroupId || hub.courseSlug}
                      className="hover:bg-blue-50/30 transition-colors"
                    >
                      <td className="px-4 py-3.5 border-r border-slate-200/70">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={hub.courseName}
                              className="h-11 w-16 rounded-lg border border-slate-200 object-cover shrink-0 bg-slate-50"
                            />
                          ) : (
                            <div className="h-11 w-16 rounded-lg border border-blue-200 bg-blue-50 text-[#0b63b6] text-xs font-black uppercase flex items-center justify-center shrink-0">
                              {hub.courseSlug.slice(0, 4)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <Link
                              href={`/edu-admin/exam-pages/edit/${encodeURIComponent(hub.courseSlug)}`}
                              className="font-extrabold text-slate-900 hover:text-[#0b63b6] line-clamp-1"
                            >
                              {resolveCourseYearTokens(hub.courseName, globalYear)}
                            </Link>
                            <div className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                              /exam/{hub.courseSlug}/{hub.primarySectionSlug}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 border-r border-slate-200/70">
                        <div className="text-xs font-bold text-slate-800 mb-1.5">
                          {hub.sectionsCount} {hub.sectionsCount === 1 ? 'Section' : 'Sections'}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {hub.sections.slice(0, 5).map((sec) => (
                            <Link
                              key={sec._id}
                              href={`/edu-admin/exam-pages/edit/${encodeURIComponent(
                                hub.courseSlug
                              )}?section=${encodeURIComponent(sec.sectionSlug)}`}
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold transition ${
                                sec.status === 'published'
                                  ? 'border-blue-200 bg-blue-50/70 text-[#0b63b6] hover:bg-blue-100'
                                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                              }`}
                              title={`Edit ${sec.sectionName} (${sec.status})`}
                            >
                              {(sec.sectionSlug === 'live-updates' || sec.sectionSlug === 'live-news') && (
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                              )}
                              <span>{resolveCourseYearTokens(sec.sectionName, globalYear)}</span>
                            </Link>
                          ))}
                          {hub.sections.length > 5 && (
                            <span className="rounded-md border border-dashed border-slate-300 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                              +{hub.sections.length - 5} more
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 border-r border-slate-200/70">
                        {isPrivilegedAdmin ? (
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => handleToggleApproval(hub)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer transition disabled:opacity-60 ${
                              hub.isApproved
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                : 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                            }`}
                          >
                            {isToggling ? (
                              <RefreshCw size={14} className="animate-spin" />
                            ) : hub.isApproved ? (
                              <ToggleRight size={16} className="text-emerald-600" />
                            ) : (
                              <ToggleLeft size={16} className="text-amber-600" />
                            )}
                            <span>{hub.isApproved ? 'Approved' : 'Pending'}</span>
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                              hub.isApproved
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-amber-200 bg-amber-50 text-amber-700'
                            }`}
                          >
                            {hub.isApproved ? 'Approved' : 'Pending Review'}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 border-r border-slate-200/70">
                        {hub.allowIndexing ? (
                          <span className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700">
                            Indexed
                          </span>
                        ) : (
                          <span className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                            No-Index
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 border-r border-slate-200/70 text-xs">
                        <div className="font-bold text-slate-800">{hub.authorDisplayName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {hub.updatedAt
                            ? new Date(hub.updatedAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'N/A'}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/edu-admin/exam-pages/edit/${encodeURIComponent(hub.courseSlug)}`}
                            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0b63b6] transition"
                            title="Edit Exam Hub Workspace"
                          >
                            <Pencil size={14} />
                          </Link>

                          <Link
                            href={`/exam/${hub.courseSlug}/${hub.primarySectionSlug}`}
                            target="_blank"
                            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 transition"
                            title="Open Public Exam Page"
                          >
                            <ExternalLink size={14} />
                          </Link>

                          {isPrivilegedAdmin && (
                            <button
                              type="button"
                              onClick={() => setHubToDelete(hub)}
                              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer transition"
                              title="Delete Exam Hub"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <p className="text-xs text-slate-500 font-medium">
            Showing{' '}
            <span className="font-bold text-slate-800">
              {total > 0 ? (page - 1) * limit + 1 : 0}&ndash;{Math.min(page * limit, total)}
            </span>{' '}
            of <span className="font-bold text-slate-800">{total}</span> exam hubs
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft size={15} />
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                  page === num
                    ? 'bg-[#0b63b6] text-white shadow-2xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>

      <DeleteConfirmModal
        isOpen={Boolean(hubToDelete)}
        onClose={() => setHubToDelete(null)}
        onConfirm={handleDeleteExamHub}
        isLoading={deleting}
        title="Delete Exam Hub?"
        itemName={hubToDelete?.courseName || ''}
        description="This will move the exam hub and all its section pages to trash."
      />
    </div>
  );
}

