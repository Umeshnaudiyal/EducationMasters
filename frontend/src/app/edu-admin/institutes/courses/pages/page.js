'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Globe,
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Save,
  Loader2,
  X,
  Image as ImageIcon,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Layers,
  RefreshCw,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { insertMediaIntoTinyMce } from '@/utils/tinymceMedia';

const EMPTY_SEO = {
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  allow_indexing: true,
};

function CourseDirectoryPagesContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const initialCourseFilter = searchParams.get('course') || 'all';

  // List & Pagination State
  const [pagesList, setPagesList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [backendWarning, setBackendWarning] = useState('');

  // Filters
  const [courseFilter, setCourseFilter] = useState(initialCourseFilter);
  const [scopeFilter, setScopeFilter] = useState('all');
  const [stateFilter, setStateFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Reference Catalogs
  const [courses, setCourses] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [composerCities, setComposerCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);

  // Composer Panel (Add / Edit)
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPageId, setEditingPageId] = useState(null);
  const [formCourseId, setFormCourseId] = useState(
    initialCourseFilter !== 'all' ? initialCourseFilter : ''
  );
  const [formScope, setFormScope] = useState('country');
  const [formCountryId, setFormCountryId] = useState('');
  const [formStateId, setFormStateId] = useState('');
  const [formCityFilterStateId, setFormCityFilterStateId] = useState('');
  const [formCityId, setFormCityId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formSeo, setFormSeo] = useState(EMPTY_SEO);
  const [formActive, setFormActive] = useState(true);
  const [showSeo, setShowSeo] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [editorResetKey, setEditorResetKey] = useState(0);

  // Delete Modal
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    label: '',
    isBulk: false,
    isLoading: false,
  });

  const authHeaders = useCallback(() => {
    const token = getAuthToken(session);
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [session]);

  // Load reference catalogs
  useEffect(() => {
    let active = true;
    const loadCatalogs = async () => {
      try {
        const [coursesRes, countriesRes, statesRes] = await Promise.all([
          fetch(`${BACKEND_URL}/apis/v1/courses/all?include_all=true`, { headers: authHeaders() }),
          fetch(`${BACKEND_URL}/apis/v1/countries?all=true`),
          fetch(`${BACKEND_URL}/apis/v1/states?all=true`),
        ]);
        const [coursesData, countriesData, statesData] = await Promise.all([
          coursesRes.json().catch(() => ({})),
          countriesRes.json().catch(() => ({})),
          statesRes.json().catch(() => ({})),
        ]);
        if (!active) return;

        setCourses(coursesData.data || []);
        const countryList = countriesData.data || [];
        setCountries(countryList);
        const india = countryList.find((c) => c.slug === 'india') || countryList[0];
        if (india?._id) {
          setFormCountryId((prev) => prev || india._id);
        }
        setStates(statesData.data || []);
      } catch (err) {
        console.error('Error loading course pages catalogs:', err);
      }
    };
    loadCatalogs();
    return () => {
      active = false;
    };
  }, [authHeaders]);

  // Load cities for composer when state filter changes
  useEffect(() => {
    if (!composerOpen || formScope !== 'city') return;
    let active = true;
    const loadCities = async () => {
      try {
        setLoadingCities(true);
        const url = formCityFilterStateId
          ? `${BACKEND_URL}/apis/v1/states/${formCityFilterStateId}/cities`
          : `${BACKEND_URL}/apis/v1/cities?all=true`;
        const res = await fetch(url);
        const data = await res.json();
        if (active) setComposerCities(data.data || []);
      } catch (err) {
        console.error('Error loading cities:', err);
      } finally {
        if (active) setLoadingCities(false);
      }
    };
    loadCities();
    return () => {
      active = false;
    };
  }, [composerOpen, formScope, formCityFilterStateId]);

  const fetchPages = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (courseFilter && courseFilter !== 'all') params.set('course', courseFilter);
      if (scopeFilter && scopeFilter !== 'all') params.set('scope_type', scopeFilter);
      if (stateFilter && stateFilter !== 'all') params.set('state', stateFilter);
      if (activeFilter !== 'all') params.set('is_active', activeFilter);
      if (search) params.set('search', search);

      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/pages?${params.toString()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...authHeaders(),
        },
      });
      const data = await res.json();
      if (data.success) {
        setBackendWarning('');
        setPagesList(data.data || []);
        setTotal(data.total || 0);
        setTotalPages(data.pages || 1);
      } else {
        const rawMsg = data.message || '';
        const isOutdatedBackend =
          rawMsg.includes('invalid format for _id') || res.status === 404;
        if (isOutdatedBackend) {
          setBackendWarning(
            `The connected API (${BACKEND_URL || window.location.origin}) does not have the new /apis/v1/courses/pages route active yet. Deploy/restart your updated backend, or switch BACKEND_URL in frontend/src/config/api.config.js to your local backend (e.g. http://localhost:5000).`
          );
        } else {
          toast.error(rawMsg || 'Failed to load dynamic course pages');
        }
      }
    } catch (err) {
      console.error('Error loading dynamic course pages:', err);
      toast.error('Failed to load dynamic course pages');
    } finally {
      setLoading(false);
    }
  }, [page, limit, courseFilter, scopeFilter, stateFilter, activeFilter, search, authHeaders]);

  useEffect(() => {
    fetchPages();
  }, [fetchPages]);

  const resetComposer = (openAfter = false) => {
    const india = countries.find((c) => c.slug === 'india') || countries[0];
    setEditingPageId(null);
    setFormCourseId(courseFilter !== 'all' ? courseFilter : '');
    setFormScope('country');
    setFormCountryId(india?._id || '');
    setFormStateId('');
    setFormCityFilterStateId('');
    setFormCityId('');
    setFormTitle('');
    setFormDescription('');
    setFormSeo(EMPTY_SEO);
    setFormActive(true);
    setShowSeo(false);
    setEditorResetKey((k) => k + 1);
    setComposerOpen(openAfter);
  };

  const openEditComposer = (row) => {
    setEditingPageId(row._id);
    setFormCourseId(row.course?._id || row.course || '');
    setFormScope(row.scope_type || 'country');
    const india = countries.find((c) => c.slug === 'india') || countries[0];
    setFormCountryId(row.country?._id || row.country || india?._id || '');
    setFormStateId(row.scope_type === 'state' ? row.state?._id || row.state || '' : '');
    setFormCityFilterStateId(row.scope_type === 'city' ? row.state?._id || row.state || '' : '');
    setFormCityId(row.scope_type === 'city' ? row.city?._id || row.city || '' : '');
    setFormTitle(row.title || '');
    setFormDescription(cleanHtmlContent(row.description || ''));
    setFormSeo({
      meta_title: row.seo?.meta_title || '',
      meta_description: row.seo?.meta_description || '',
      meta_keywords: row.seo?.meta_keywords || '',
      allow_indexing:
        row.seo?.allow_indexing !== undefined ? Boolean(row.seo.allow_indexing) : true,
    });
    setFormActive(row.is_active !== false);
    setEditorResetKey((k) => k + 1);
    setComposerOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleComposerSave = async (e) => {
    e.preventDefault();
    if (!formCourseId) {
      toast.error('Please select a course');
      return;
    }
    if (formScope === 'state' && !formStateId) {
      toast.error('Please select a state');
      return;
    }
    if (formScope === 'city' && !formCityId) {
      toast.error('Please select a city');
      return;
    }

    try {
      setSavingForm(true);
      const payload = {
        course: formCourseId,
        scope_type: formScope,
        country: formScope === 'country' ? formCountryId || 'india' : undefined,
        state:
          formScope === 'state'
            ? formStateId
            : formScope === 'city'
            ? formCityFilterStateId || undefined
            : undefined,
        city: formScope === 'city' ? formCityId : undefined,
        title: formTitle.trim(),
        description: cleanHtmlContent(formDescription || ''),
        seo: formSeo,
        is_active: formActive,
        reject_duplicate: !editingPageId,
      };

      const url = editingPageId
        ? `${BACKEND_URL}/apis/v1/courses/pages/${editingPageId}`
        : `${BACKEND_URL}/apis/v1/courses/pages`;

      const res = await fetch(url, {
        method: editingPageId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Location page saved!');
        resetComposer(false);
        fetchPages();
      } else {
        toast.error(data.message || 'Failed to save location page');
      }
    } catch (err) {
      console.error('Error saving dynamic page:', err);
      toast.error('Error saving dynamic page');
    } finally {
      setSavingForm(false);
    }
  };

  const handleToggleActive = async (row) => {
    const nextVal = !row.is_active;
    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/pages/${row._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ is_active: nextVal }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPagesList((prev) =>
          prev.map((item) => (item._id === row._id ? { ...item, is_active: nextVal } : item))
        );
        toast.success(nextVal ? 'Page activated' : 'Page hidden');
      } else {
        toast.error(data.message || 'Failed to toggle status');
      }
    } catch {
      toast.error('Error updating page status');
    }
  };

  const handleBulkApply = async () => {
    if (!bulkAction || selectedIds.length === 0) return;

    if (bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        label: `${selectedIds.length} selected pages`,
        isBulk: true,
        isLoading: false,
      });
      return;
    }

    try {
      setBulkLoading(true);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/pages/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({ action: bulkAction, ids: selectedIds }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Bulk action completed');
        setSelectedIds([]);
        setBulkAction('');
        fetchPages();
      } else {
        toast.error(data.message || 'Bulk action failed');
      }
    } catch {
      toast.error('Error executing bulk action');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const url = deleteModal.isBulk
        ? `${BACKEND_URL}/apis/v1/courses/pages/bulk`
        : `${BACKEND_URL}/apis/v1/courses/pages/${deleteModal.id}`;

      const res = await fetch(url, {
        method: deleteModal.isBulk ? 'POST' : 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: deleteModal.isBulk
          ? JSON.stringify({ action: 'delete', ids: selectedIds })
          : undefined,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Deleted successfully');
        if (deleteModal.isBulk) {
          setSelectedIds([]);
          setBulkAction('');
        }
        if (editingPageId && (editingPageId === deleteModal.id || deleteModal.isBulk)) {
          resetComposer(false);
        }
        setDeleteModal({ isOpen: false, id: null, label: '', isBulk: false, isLoading: false });
        fetchPages();
      } else {
        toast.error(data.message || 'Delete failed');
        setDeleteModal((prev) => ({ ...prev, isLoading: false }));
      }
    } catch {
      toast.error('Error deleting location page');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const handleMediaInsert = (mediaItem) => {
    if (insertMediaIntoTinyMce(mediaItem, formDescription, setFormDescription)) {
      setMediaModalOpen(false);
    }
  };

  const getLiveUrl = (row) => {
    const cSlug = row.course?.slug;
    if (!cSlug) return '';
    if (row.scope_type === 'country') return `/institutes/${cSlug}`;
    if (row.scope_type === 'state' && row.state_slug) {
      return `/institutes/${row.state_slug}/${cSlug}`;
    }
    if (row.scope_type === 'city' && row.city_slug) {
      return `/institutes/${row.city_slug}/${cSlug}`;
    }
    return '';
  };

  const handleSelectAll = (checked) => {
    setSelectedIds(checked ? pagesList.map((p) => p._id) : []);
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="w-full min-h-screen bg-slate-50 pb-10">
      {/* Compact Sticky Top Bar */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-2.5 shadow-2xs">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/edu-admin/institutes/courses"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Courses
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                    Course Dynamic Location Pages
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                    {total}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate">
                  Manage per-Country, per-State &amp; per-City dynamic directory content across all courses
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchPages()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => (composerOpen ? resetComposer(false) : resetComposer(true))}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs cursor-pointer"
            >
              {composerOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {composerOpen ? 'Close Form' : 'Add Location Content'}
            </button>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 pt-4 space-y-4">
        {backendWarning && (
          <div className="p-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium leading-relaxed">
            <strong className="font-bold block mb-0.5">Backend Update Required:</strong>
            {backendWarning}
          </div>
        )}

        {/* Compact Expandable Full-Width Composer (Add / Edit) */}
        {composerOpen && (
          <form
            onSubmit={handleComposerSave}
            className="bg-white rounded-xl border border-blue-200 shadow-xs p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  {editingPageId ? 'Edit Dynamic Location Content' : 'Create Dynamic Location Content'}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-blue-600"
                  />
                  Active
                </label>
                <button
                  type="button"
                  onClick={() => setShowSeo((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  SEO Meta {showSeo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMediaModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                  Add Media
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-3">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Course <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formCourseId}
                  onChange={(e) => setFormCourseId(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">-- Select Course --</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Scope <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formScope}
                  onChange={(e) => setFormScope(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="country">Country (All-India / Global)</option>
                  <option value="state">State</option>
                  <option value="city">City</option>
                </select>
              </div>

              {formScope === 'country' && (
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Country</label>
                  <select
                    value={formCountryId}
                    onChange={(e) => setFormCountryId(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {countries.map((ct) => (
                      <option key={ct._id} value={ct._id}>
                        {ct.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formScope === 'state' && (
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    State <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formStateId}
                    onChange={(e) => setFormStateId(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">-- Select State --</option>
                    {states.map((st) => (
                      <option key={st._id} value={st._id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formScope === 'city' && (
                <>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      State Filter
                    </label>
                    <select
                      value={formCityFilterStateId}
                      onChange={(e) => {
                        setFormCityFilterStateId(e.target.value);
                        setFormCityId('');
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="">All States</option>
                      {states.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      City <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={formCityId}
                      onChange={(e) => setFormCityId(e.target.value)}
                      disabled={loadingCities}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="">{loadingCities ? 'Loading...' : '-- Select City --'}</option>
                      {composerCities.map((ct) => (
                        <option key={ct._id} value={ct._id}>
                          {ct.name}
                          {!formCityFilterStateId && ct.state?.name ? ` (${ct.state.name})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className={formScope === 'city' ? 'md:col-span-3' : 'md:col-span-4'}>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Section Heading Title
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Optional custom heading (e.g. NDA Colleges in India)"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {showSeo && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-lg bg-indigo-50/40 border border-indigo-100">
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Title Override
                  </label>
                  <input
                    type="text"
                    value={formSeo.meta_title}
                    onChange={(e) => setFormSeo((prev) => ({ ...prev, meta_title: e.target.value }))}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white outline-none"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Description Override
                  </label>
                  <input
                    type="text"
                    value={formSeo.meta_description}
                    onChange={(e) =>
                      setFormSeo((prev) => ({ ...prev, meta_description: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white outline-none"
                  />
                </div>
                <div className="md:col-span-2 flex items-end">
                  <label className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSeo.allow_indexing}
                      onChange={(e) =>
                        setFormSeo((prev) => ({ ...prev, allow_indexing: e.target.checked }))
                      }
                      className="w-3.5 h-3.5 rounded text-indigo-600"
                    />
                    Index Page
                  </label>
                </div>
              </div>
            )}

            <div key={`composer-${editingPageId || 'new'}-${editorResetKey}`}>
              <JoditEditorWrapper
                value={formDescription}
                onChange={setFormDescription}
                height={270}
                placeholder="Write dynamic editorial guide specific to this course and location..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => resetComposer(false)}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs disabled:opacity-60 cursor-pointer"
              >
                {savingForm ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {editingPageId ? 'Update Location Page' : 'Save Location Page'}
              </button>
            </div>
          </form>
        )}

        {/* Single-Row Compact Filter Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="">Bulk Actions</option>
              <option value="activate">Activate Selected</option>
              <option value="deactivate">Hide Selected</option>
              <option value="delete">Delete Selected</option>
            </select>
            <button
              type="button"
              onClick={handleBulkApply}
              disabled={!bulkAction || selectedIds.length === 0 || bulkLoading}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
            >
              {bulkLoading ? 'Applying...' : 'Apply'}
            </button>

            <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

            <select
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 max-w-[180px]"
            >
              <option value="all">All Courses</option>
              {courses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={scopeFilter}
              onChange={(e) => {
                setScopeFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Scopes</option>
              <option value="country">Country</option>
              <option value="state">State</option>
              <option value="city">City</option>
            </select>

            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 max-w-[160px]"
            >
              <option value="all">All States</option>
              {states.map((st) => (
                <option key={st._id} value={st._id}>
                  {st.name}
                </option>
              ))}
            </select>

            <select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="true">Active</option>
              <option value="false">Hidden</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
              className="flex items-center gap-1.5"
            >
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search location, course, title..."
                  className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-52 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 border border-slate-300 cursor-pointer"
              >
                Search
              </button>
            </form>

            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value={15}>15 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>
          </div>
        </div>

        {/* Full-Width Compact CRUD Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-2.5 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={pagesList.length > 0 && selectedIds.length === pagesList.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600"
                    />
                  </th>
                  <th className="py-2.5 px-3">Course</th>
                  <th className="py-2.5 px-3">Scope</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Heading &amp; Snippet</th>
                  <th className="py-2.5 px-3">Live Directory URL</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Updated</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="py-10 text-center text-slate-400">
                      Loading dynamic course pages...
                    </td>
                  </tr>
                ) : pagesList.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-10 text-center text-slate-500">
                      No dynamic course pages found matching your filters. Click{' '}
                      <strong>+ Add Location Content</strong> to add Country, State, or City pages.
                    </td>
                  </tr>
                ) : (
                  pagesList.map((row) => {
                    const liveUrl = getLiveUrl(row);
                    const preview = stripHtmlToPlainText(row.description || '');
                    const locLabel =
                      row.scope_type === 'country'
                        ? row.country_name || 'India'
                        : row.scope_type === 'state'
                        ? row.state_name
                        : `${row.city_name}${row.state_name ? `, ${row.state_name}` : ''}`;

                    return (
                      <tr key={row._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2 px-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(row._id)}
                            onChange={() => toggleSelectOne(row._id)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600"
                          />
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">
                          {row.course?._id ? (
                            <Link
                              href={`/edu-admin/institutes/courses/edit/${row.course._id}?pageId=${row._id}`}
                              className="text-blue-700 hover:underline"
                            >
                              {row.course.name}
                            </Link>
                          ) : (
                            'Course'
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                              row.scope_type === 'country'
                                ? 'bg-emerald-100 text-emerald-700'
                                : row.scope_type === 'state'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            {row.scope_type}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800 whitespace-nowrap">
                          {locLabel}
                        </td>
                        <td className="py-2 px-3 max-w-md">
                          {row.title && (
                            <div className="font-bold text-slate-800 truncate">{row.title}</div>
                          )}
                          <div className="text-[11px] text-slate-500 truncate">
                            {preview || 'Empty HTML content'}
                          </div>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {liveUrl ? (
                            <Link
                              href={liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline font-mono text-[11px]"
                            >
                              {liveUrl}
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(row)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border cursor-pointer ${
                              row.is_active
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {row.is_active ? (
                              <>
                                <Eye className="w-3 h-3" /> Active
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3" /> Hidden
                              </>
                            )}
                          </button>
                        </td>
                        <td className="py-2 px-3 text-slate-500 whitespace-nowrap text-[11px]">
                          {row.updatedAt ? new Date(row.updatedAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditComposer(row)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteModal({
                                  isOpen: true,
                                  id: row._id,
                                  label: `${row.course?.name || 'Course'} - ${locLabel}`,
                                  isBulk: false,
                                  isLoading: false,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Compact Footer Pagination */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div>
              Showing <strong>{pagesList.length}</strong> of <strong>{total}</strong> dynamic location pages
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="px-2.5 py-1 font-semibold">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {mediaModalOpen && (
        <MediaLibraryModal
          isOpen={mediaModalOpen}
          onClose={() => setMediaModalOpen(false)}
          onSelect={handleMediaInsert}
          targetType="featured"
        />
      )}

      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        isLoading={deleteModal.isLoading}
        itemName={deleteModal.label}
        type="danger"
        title={deleteModal.isBulk ? 'Delete Selected Dynamic Pages?' : 'Delete Dynamic Location Page?'}
        description={
          deleteModal.isBulk
            ? `Permanently delete ${selectedIds.length} selected location pages? Live directory URLs will stop showing course content for those locations.`
            : 'Permanently delete this dynamic location page? That location URL will no longer show this course content.'
        }
        confirmText="Delete Page"
        onConfirm={handleConfirmDelete}
        onClose={() =>
          setDeleteModal({ isOpen: false, id: null, label: '', isBulk: false, isLoading: false })
        }
      />
    </div>
  );
}

export default function CourseDirectoryPagesAdminPage() {
  return (
    <Suspense
      fallback={
        <AdminLoader
          text="Loading Course Dynamic Pages..."
          subtext="Fetching location-scoped directory pages"
          minHeight="min-h-[300px]"
        />
      }
    >
      <CourseDirectoryPagesContent />
    </Suspense>
  );
}

