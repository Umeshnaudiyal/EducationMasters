'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Calculator,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderTree,
  Layers,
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

const slugifyLocal = (v = '') =>
  String(v || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function ToolsMasterAdminPage() {
  const { data: session } = useSession();
  const userRole = String(session?.user?.role || '').toLowerCase();
  const isPrivilegedAdmin = userRole === 'superadmin' || userRole === 'admin';

  const [activeTab, setActiveTab] = useState('tools'); // 'tools' | 'categories' | 'subcategories'

  // Master Data
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [tools, setTools] = useState([]);
  const [counts, setCounts] = useState({ all: 0, live: 0, hidden: 0 });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTools, setTotalTools] = useState(0);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Filters for Tools tab
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [filterCatId, setFilterCatId] = useState('');
  const [filterSubId, setFilterSubId] = useState('');
  const [filterVis, setFilterVis] = useState('all');

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    description: '',
    displayOrder: 0,
    isActive: true,
    metaTitle: '',
    metaDescription: '',
  });
  const [savingCat, setSavingCat] = useState(false);

  // Sub-category modal state
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [subForm, setSubForm] = useState({
    name: '',
    slug: '',
    category: '',
    description: '',
    displayOrder: 0,
    isActive: true,
    metaTitle: '',
    metaDescription: '',
  });
  const [savingSub, setSavingSub] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'tool'|'cat'|'sub', id, name }
  const [deleting, setDeleting] = useState(false);

  const loadTaxonomies = useCallback(async () => {
    const token = getAuthToken(session);
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const [catRes, subRes] = await Promise.all([
      fetch(`${BACKEND_URL}/apis/v1/tools/admin/categories`, { cache: 'no-store', headers }),
      fetch(`${BACKEND_URL}/apis/v1/tools/admin/subcategories`, { cache: 'no-store', headers }),
    ]);
    const [catJson, subJson] = await Promise.all([catRes.json(), subRes.json()]);
    if (catJson?.success) setCategories(Array.isArray(catJson.data) ? catJson.data : []);
    if (subJson?.success) setSubCategories(Array.isArray(subJson.data) ? subJson.data : []);
  }, [session]);

  const loadToolsList = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        visibility: filterVis,
      });
      if (activeSearch) params.set('search', activeSearch);
      if (filterCatId) params.set('categoryId', filterCatId);
      if (filterSubId) params.set('subCategoryId', filterSubId);

      const [, toolsRes] = await Promise.all([
        loadTaxonomies(),
        fetch(`${BACKEND_URL}/apis/v1/tools/admin/items?${params.toString()}`, {
          cache: 'no-store',
          headers,
        }),
      ]);

      const toolsJson = await toolsRes.json();
      if (toolsJson?.success && toolsJson.data) {
        setTools(Array.isArray(toolsJson.data.tools) ? toolsJson.data.tools : []);
        setCounts(toolsJson.data.counts || { all: 0, live: 0, hidden: 0 });
        setTotalTools(Number(toolsJson.data.pagination?.total || 0));
        setTotalPages(Math.max(1, Number(toolsJson.data.pagination?.totalPages || 1)));
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load Tools Master');
    } finally {
      setLoading(false);
    }
  }, [session, page, filterVis, activeSearch, filterCatId, filterSubId, loadTaxonomies]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadToolsList();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadToolsList]);

  useEffect(() => {
    const t = setTimeout(() => {
      setActiveSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filteredSubsForToolbar = useMemo(
    () =>
      filterCatId
        ? subCategories.filter((s) => String(s.category?._id || s.category) === filterCatId)
        : subCategories,
    [subCategories, filterCatId]
  );

  const handleSeedStarters = async () => {
    try {
      setSeeding(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/tools/admin/seed-defaults`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Seed failed');
      toast.success(json.message || 'Starter calculators seeded');
      loadToolsList();
    } catch (err) {
      toast.error(err?.message || 'Failed to seed starter tools');
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleItem = async (endpointPath, currentVal, label) => {
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}${endpointPath}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isActive: !currentVal }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Toggle failed');
      toast.success(`${label} ${!currentVal ? 'is now visible' : 'hidden from site'}`);
      loadToolsList();
    } catch (err) {
      toast.error(err?.message || 'Failed to toggle status');
    }
  };

  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    setCatForm({
      name: cat?.name || '',
      slug: cat?.slug || '',
      description: cat?.description || '',
      displayOrder: cat?.displayOrder ?? 0,
      isActive: cat ? Boolean(cat.isActive) : true,
      metaTitle: cat?.seo?.metaTitle || '',
      metaDescription: cat?.seo?.metaDescription || '',
    });
    setCatModalOpen(true);
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return toast.error('Category name is required');
    try {
      setSavingCat(true);
      const token = getAuthToken(session);
      const url = editingCat
        ? `${BACKEND_URL}/apis/v1/tools/admin/categories/${editingCat._id}`
        : `${BACKEND_URL}/apis/v1/tools/admin/categories`;
      const method = editingCat ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: catForm.name.trim(),
          slug: slugifyLocal(catForm.slug || catForm.name),
          description: catForm.description.trim(),
          displayOrder: Number(catForm.displayOrder) || 0,
          isActive: catForm.isActive,
          seo: {
            metaTitle: catForm.metaTitle.trim(),
            metaDescription: catForm.metaDescription.trim(),
            allowIndexing: true,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Failed to save category');
      toast.success(editingCat ? 'Category updated' : 'Category created');
      setCatModalOpen(false);
      loadToolsList();
    } catch (err) {
      toast.error(err?.message || 'Failed to save category');
    } finally {
      setSavingCat(false);
    }
  };

  const openSubModal = (sub = null) => {
    setEditingSub(sub);
    setSubForm({
      name: sub?.name || '',
      slug: sub?.slug || '',
      category: String(sub?.category?._id || sub?.category || categories[0]?._id || ''),
      description: sub?.description || '',
      displayOrder: sub?.displayOrder ?? 0,
      isActive: sub ? Boolean(sub.isActive) : true,
      metaTitle: sub?.seo?.metaTitle || '',
      metaDescription: sub?.seo?.metaDescription || '',
    });
    setSubModalOpen(true);
  };

  const saveSubCategory = async (e) => {
    e.preventDefault();
    if (!subForm.name.trim()) return toast.error('Sub-category name is required');
    if (!subForm.category) return toast.error('Select a parent category');
    try {
      setSavingSub(true);
      const token = getAuthToken(session);
      const url = editingSub
        ? `${BACKEND_URL}/apis/v1/tools/admin/subcategories/${editingSub._id}`
        : `${BACKEND_URL}/apis/v1/tools/admin/subcategories`;
      const method = editingSub ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: subForm.name.trim(),
          slug: slugifyLocal(subForm.slug || subForm.name),
          category: subForm.category,
          description: subForm.description.trim(),
          displayOrder: Number(subForm.displayOrder) || 0,
          isActive: subForm.isActive,
          seo: {
            metaTitle: subForm.metaTitle.trim(),
            metaDescription: subForm.metaDescription.trim(),
            allowIndexing: true,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Failed to save sub-category');
      toast.success(editingSub ? 'Sub-category updated' : 'Sub-category created');
      setSubModalOpen(false);
      loadToolsList();
    } catch (err) {
      toast.error(err?.message || 'Failed to save sub-category');
    } finally {
      setSavingSub(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      const token = getAuthToken(session);
      const path =
        deleteTarget.type === 'cat'
          ? `/apis/v1/tools/admin/categories/${deleteTarget.id}`
          : deleteTarget.type === 'sub'
            ? `/apis/v1/tools/admin/subcategories/${deleteTarget.id}`
            : `/apis/v1/tools/admin/items/${deleteTarget.id}`;

      const res = await fetch(`${BACKEND_URL}${path}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Delete failed');
      toast.success(json.message || 'Deleted successfully');
      setDeleteTarget(null);
      loadToolsList();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete item');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-5.5rem)] flex flex-col gap-5 pb-8 text-slate-900">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#0b63b6]">
            Superadmin Master Console
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-2">
            <span>Tools &amp; Calculators Master</span>
            <Sparkles size={20} className="text-[#0b63b6]" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage Categories (e.g., Calculator), Sub-Categories (PPF, EMI, EPF, Home Loan, RD), variant calculators (SBI PPF, HDFC PPF), default rates &amp; live visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPrivilegedAdmin && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2.5 text-xs font-bold text-emerald-700 cursor-pointer transition disabled:opacity-50"
            >
              <RefreshCw size={14} className={seeding ? 'animate-spin' : ''} />
              <span>{seeding ? 'Seeding...' : 'Seed Starter Calculators'}</span>
            </button>
          )}
          <Link
            href="/edu-admin/tools/create"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition shrink-0"
          >
            <Plus size={16} />
            <span>Add New Calculator</span>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-100 text-[#0b63b6] flex items-center justify-center shrink-0">
            <Calculator size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Total Tools</p>
            <p className="text-xl font-extrabold text-[#0b63b6]">{counts.all}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <ToggleRight size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Live &amp; Visible</p>
            <p className="text-xl font-extrabold text-emerald-700">{counts.live}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <FolderTree size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Categories</p>
            <p className="text-xl font-extrabold text-indigo-700">{categories.length}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3.5 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Layers size={18} />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Sub-Categories</p>
            <p className="text-xl font-extrabold text-amber-700">{subCategories.length}</p>
          </div>
        </div>
      </div>

      {/* Main Master Card */}
      <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Top Master Tabs */}
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 pt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            {[
              { id: 'tools', label: `Calculators & Tools (${counts.all})` },
              { id: 'categories', label: `Categories (${categories.length})` },
              { id: 'subcategories', label: `Sub-Categories (${subCategories.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`pb-3 border-b-2 text-xs sm:text-sm font-bold transition cursor-pointer -mb-px ${
                  activeTab === t.id
                    ? 'border-[#0b63b6] text-[#0b63b6]'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="pb-2.5 flex items-center gap-2">
            {activeTab === 'categories' && (
              <button
                type="button"
                onClick={() => openCatModal(null)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0b63b6] hover:bg-[#095195] px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition"
              >
                <Plus size={13} />
                <span>Add Category</span>
              </button>
            )}
            {activeTab === 'subcategories' && (
              <button
                type="button"
                onClick={() => openSubModal(null)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0b63b6] hover:bg-[#095195] px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition"
              >
                <Plus size={13} />
                <span>Add Sub-Category</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: CALCULATORS & TOOLS */}
        {activeTab === 'tools' && (
          <>
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                {[
                  { key: 'all', label: 'All', count: counts.all },
                  { key: 'live', label: 'Live', count: counts.live },
                  { key: 'hidden', label: 'Hidden / Draft', count: counts.hidden },
                ].map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => {
                      setFilterVis(v.key);
                      setPage(1);
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-bold cursor-pointer transition ${
                      filterVis === v.key
                        ? 'bg-white text-[#0b63b6] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {v.label} ({v.count})
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-56">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search calculator..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-7 text-xs outline-none focus:border-[#0b63b6] focus:bg-white"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  value={filterCatId}
                  onChange={(e) => {
                    setFilterCatId(e.target.value);
                    setFilterSubId('');
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0b63b6]"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterSubId}
                  onChange={(e) => {
                    setFilterSubId(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-[#0b63b6]"
                >
                  <option value="">All Sub-Categories</option>
                  {filteredSubsForToolbar.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex-1 overflow-x-auto">
              {loading ? (
                <AdminLoader text="Loading Tools Master..." minHeight="min-h-[300px]" />
              ) : tools.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <Calculator size={28} className="mx-auto text-slate-300" />
                  <p className="text-sm font-bold text-slate-800">No Calculators or Tools Found</p>
                  <p className="text-xs text-slate-500">
                    Click &ldquo;Seed Starter Calculators&rdquo; above or create one manually.
                  </p>
                </div>
              ) : (
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3 text-left">Tool &amp; Public Route</th>
                      <th className="px-4 py-3 text-left">Category / Sub-Category</th>
                      <th className="px-4 py-3 text-left">Default Rate / Config</th>
                      <th className="px-4 py-3 text-left">Show on Site</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {tools.map((tool) => {
                      const isLive = Boolean(tool.isActive && tool.status === 'published');
                      return (
                        <tr key={tool._id} className="hover:bg-blue-50/25 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/edu-admin/tools/edit/${tool._id}`}
                                className="font-bold text-slate-900 hover:text-[#0b63b6]"
                              >
                                {tool.name}
                              </Link>
                              {tool.badgeLabel && (
                                <span className="rounded bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-bold text-[#0b63b6]">
                                  {tool.badgeLabel}
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                              {tool.publicUrl}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-xs">
                            <span className="font-bold text-slate-800">{tool.category?.name || '—'}</span>
                            {tool.subCategory?.name && (
                              <span className="text-slate-500"> &rsaquo; {tool.subCategory.name}</span>
                            )}
                          </td>

                          <td className="px-4 py-3 text-xs text-slate-600">
                            <span className="font-semibold uppercase text-[10px] bg-slate-100 px-2 py-0.5 rounded mr-1.5">
                              {tool.calculatorType}
                            </span>
                            {tool.calculatorConfig?.defaultRate !== undefined && (
                              <span>{tool.calculatorConfig.defaultRate}%</span>
                            )}
                          </td>

                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleItem(
                                  `/apis/v1/tools/admin/items/${tool._id}/toggle`,
                                  tool.isActive,
                                  tool.name
                                )
                              }
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer transition ${
                                isLive
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {isLive ? (
                                <ToggleRight size={15} className="text-emerald-600" />
                              ) : (
                                <ToggleLeft size={15} className="text-slate-500" />
                              )}
                              <span>{isLive ? 'Visible' : 'Hidden'}</span>
                            </button>
                          </td>

                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`/edu-admin/tools/edit/${tool._id}`}
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-blue-300 hover:text-[#0b63b6]"
                                title="Edit Calculator"
                              >
                                <Pencil size={14} />
                              </Link>
                              <Link
                                href={tool.publicUrl || '/tools'}
                                target="_blank"
                                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                                title="View Live Page"
                              >
                                <ExternalLink size={14} />
                              </Link>
                              {isPrivilegedAdmin && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({ type: 'tool', id: tool._id, name: tool.name })
                                  }
                                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:border-rose-300 hover:text-rose-600 cursor-pointer"
                                  title="Delete Tool"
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

            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Total: <strong className="text-slate-800">{totalTools}</strong> tools
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="px-2 font-bold">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 text-left">Category &amp; Route</th>
                  <th className="px-4 py-3 text-left">Sub-Categories</th>
                  <th className="px-4 py-3 text-left">Tools</th>
                  <th className="px-4 py-3 text-left">Visibility</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {categories.map((cat) => (
                  <tr key={cat._id} className="hover:bg-blue-50/20">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{cat.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">/tools/{cat.slug}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">
                      {cat.subCategoryCount || 0}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">{cat.toolCount || 0}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleItem(
                            `/apis/v1/tools/admin/categories/${cat._id}/toggle`,
                            cat.isActive,
                            cat.name
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          cat.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {cat.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        <span>{cat.isActive ? 'Visible' : 'Hidden'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openCatModal(cat)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-[#0b63b6] cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        {isPrivilegedAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ type: 'cat', id: cat._id, name: cat.name })}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: SUB-CATEGORIES */}
        {activeTab === 'subcategories' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 text-left">Sub-Category &amp; Route</th>
                  <th className="px-4 py-3 text-left">Parent Category</th>
                  <th className="px-4 py-3 text-left">Tools</th>
                  <th className="px-4 py-3 text-left">Visibility</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {subCategories.map((sub) => (
                  <tr key={sub._id} className="hover:bg-blue-50/20">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{sub.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        /tools/{sub.category?.slug || 'calculator'}/{sub.slug}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">
                      {sub.category?.name || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-700">{sub.toolCount || 0}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleItem(
                            `/apis/v1/tools/admin/subcategories/${sub._id}/toggle`,
                            sub.isActive,
                            sub.name
                          )
                        }
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                          sub.isActive
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-slate-100 text-slate-600'
                        }`}
                      >
                        {sub.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        <span>{sub.isActive ? 'Visible' : 'Hidden'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSubModal(sub)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-[#0b63b6] cursor-pointer"
                        >
                          <Pencil size={14} />
                        </button>
                        {isPrivilegedAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ type: 'sub', id: sub._id, name: sub.name })}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={saveCategory}
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingCat ? 'Edit Tool Category' : 'Add Tool Category'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category Name *</label>
                <input
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm((p) => ({
                      ...p,
                      name: e.target.value,
                      slug: editingCat ? p.slug : slugifyLocal(e.target.value),
                    }))
                  }
                  placeholder="e.g., Calculator"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Slug</label>
                <input
                  value={catForm.slug}
                  onChange={(e) => setCatForm((p) => ({ ...p, slug: slugifyLocal(e.target.value) }))}
                  placeholder="calculator"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={catForm.description}
                onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">SEO Meta Title</label>
                <input
                  value={catForm.metaTitle}
                  onChange={(e) => setCatForm((p) => ({ ...p, metaTitle: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Order</label>
                <input
                  type="number"
                  value={catForm.displayOrder}
                  onChange={(e) => setCatForm((p) => ({ ...p, displayOrder: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SEO Meta Description</label>
              <textarea
                rows={2}
                value={catForm.metaDescription}
                onChange={(e) => setCatForm((p) => ({ ...p, metaDescription: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={catForm.isActive}
                  onChange={(e) => setCatForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Visible on public site</span>
              </label>
              <button
                type="submit"
                disabled={savingCat}
                className="rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {savingCat ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Sub-Category Modal */}
      {subModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={saveSubCategory}
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingSub ? 'Edit Sub-Category' : 'Add Sub-Category'}
              </h3>
              <button
                type="button"
                onClick={() => setSubModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Parent Category *</label>
              <select
                value={subForm.category}
                onChange={(e) => setSubForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#0b63b6]"
              >
                <option value="">-- Select Category --</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Sub-Category Name *</label>
                <input
                  value={subForm.name}
                  onChange={(e) =>
                    setSubForm((p) => ({
                      ...p,
                      name: e.target.value,
                      slug: editingSub ? p.slug : slugifyLocal(e.target.value),
                    }))
                  }
                  placeholder="e.g., PPF"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Slug</label>
                <input
                  value={subForm.slug}
                  onChange={(e) => setSubForm((p) => ({ ...p, slug: slugifyLocal(e.target.value) }))}
                  placeholder="ppf"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={subForm.description}
                onChange={(e) => setSubForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">SEO Meta Title</label>
                <input
                  value={subForm.metaTitle}
                  onChange={(e) => setSubForm((p) => ({ ...p, metaTitle: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Order</label>
                <input
                  type="number"
                  value={subForm.displayOrder}
                  onChange={(e) => setSubForm((p) => ({ ...p, displayOrder: Number(e.target.value) }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={subForm.isActive}
                  onChange={(e) => setSubForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                <span>Visible on public site</span>
              </label>
              <button
                type="submit"
                disabled={savingSub}
                className="rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {savingSub ? 'Saving...' : 'Save Sub-Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        isLoading={deleting}
        title={`Delete ${deleteTarget?.type === 'cat' ? 'Category' : deleteTarget?.type === 'sub' ? 'Sub-Category' : 'Tool'}?`}
        itemName={deleteTarget?.name || ''}
        description="This action permanently removes the selected item."
      />
    </div>
  );
}

