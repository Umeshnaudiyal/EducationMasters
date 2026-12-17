'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import {
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  MapPin,
  Star,
  CheckCircle2,
  X,
  Search,
  Image as ImageIcon,
  ExternalLink,
  FileText,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import { BACKEND_URL } from '@/utils/api';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { insertMediaIntoTinyMce } from '@/utils/tinymceMedia';

function slugifyText(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function CitiesManagementContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();

  const [cities, setCities] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [limit, setLimit] = useState(30);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterDistrictsList, setFilterDistrictsList] = useState([]);
  const [majorOnly, setMajorOnly] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  // Taxonomies
  const [countriesList, setCountriesList] = useState([]);
  const [statesList, setStatesList] = useState([]);

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCity, setEditingCity] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    slug: '',
    country: '',
    state: '',
    district: '',
    is_major: false,
    is_active: true,
    description: '',
  });
  const [modalDistrictsList, setModalDistrictsList] = useState([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);

  // Delete Confirm Modal
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isBulk: false,
    isLoading: false,
  });

  // Load Countries and States
  useEffect(() => {
    const loadTaxonomies = async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          fetch(`${BACKEND_URL}/apis/v1/countries?all=true`),
          fetch(`${BACKEND_URL}/apis/v1/states?all=true`),
        ]);
        if (cRes.ok) {
          const cData = await cRes.json();
          const cItems = cData.data || cData.countries || [];
          setCountriesList(Array.isArray(cItems) ? cItems : []);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          const sItems = sData.data || sData.states || [];
          setStatesList(
            (Array.isArray(sItems) ? sItems : []).sort((a, b) =>
              (a.name || '').localeCompare(b.name || '')
            )
          );
        }
      } catch (err) {
        console.error('Failed to load country/state lists:', err);
      }
    };
    loadTaxonomies();
  }, []);

  // Load filter districts when filterState changes
  useEffect(() => {
    if (!filterState) return;
    let active = true;
    const fetchDistricts = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/apis/v1/states/${filterState}/districts?all=true`);
        const data = await res.json();
        if (active) {
          setFilterDistrictsList(Array.isArray(data?.data) ? data.data : []);
        }
      } catch {
        if (active) setFilterDistrictsList([]);
      }
    };
    fetchDistricts();
    return () => {
      active = false;
    };
  }, [filterState]);

  // Load modal districts when modal State changes
  useEffect(() => {
    if (!formState.state) return;
    let active = true;
    const fetchDistricts = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/apis/v1/states/${formState.state}/districts?all=true`);
        const data = await res.json();
        if (active) {
          setModalDistrictsList(Array.isArray(data?.data) ? data.data : []);
        }
      } catch {
        if (active) setModalDistrictsList([]);
      }
    };
    fetchDistricts();
    return () => {
      active = false;
    };
  }, [formState.state]);

  const displayedFilterDistricts = filterState ? filterDistrictsList : [];
  const displayedModalDistricts = formState.state ? modalDistrictsList : [];

  const fetchCities = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const loadCities = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          includeInactive: 'true',
          bypass_cache: '1',
        });
        if (search.trim()) params.set('search', search.trim());
        if (filterState) params.set('stateId', filterState);
        if (filterDistrict) params.set('districtId', filterDistrict);
        if (majorOnly) params.set('majorOnly', 'true');
        if (activeFilter !== 'all') params.set('isActive', activeFilter);

        const res = await fetch(`${BACKEND_URL}/apis/v1/cities?${params.toString()}`, {
          cache: 'no-store',
          headers: { 'x-bypass-cache': '1' },
        });
        const json = await res.json();
        if (!active) return;

        if (json.success) {
          const items = Array.isArray(json.data) ? json.data : [];
          const meta = json.meta || {};
          const resolvedTotal = Number(json.total ?? meta.total ?? items.length) || 0;
          const resolvedPages =
            Number(json.pages ?? meta.pages ?? Math.max(1, Math.ceil(resolvedTotal / limit))) || 1;
          setCities(items);
          setTotal(resolvedTotal);
          setPages(Math.max(1, resolvedPages));
        } else {
          toast.error(json.message || 'Failed to load cities');
        }
      } catch (err) {
        if (!active) return;
        console.error('Error fetching cities:', err);
        toast.error('Failed to load cities');
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(loadCities, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, limit, search, filterState, filterDistrict, majorOnly, activeFilter, reloadTick]);

  const handleOpenCreate = () => {
    const defaultIndia = countriesList.find((c) => c.code === 'IN' || c.slug === 'india');
    setEditingCity(null);
    setSlugTouched(false);
    setFormState({
      name: '',
      slug: '',
      country: defaultIndia?._id || '',
      state: filterState || '',
      district: filterDistrict || '',
      is_major: false,
      is_active: true,
      description: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (city) => {
    setEditingCity(city);
    setSlugTouched(true);
    setFormState({
      name: city.name || '',
      slug: city.slug || '',
      country: city.country?._id || city.country || '',
      state: city.state?._id || city.state || '',
      district: city.district?._id || city.district || '',
      is_major: Boolean(city.is_major),
      is_active: city.is_active !== false,
      description: cleanHtmlContent(city.description || ''),
    });
    setModalOpen(true);
  };

  const handleMediaInsert = (mediaItem) => {
    insertMediaIntoTinyMce(mediaItem, formState.description, (nextHtml) =>
      setFormState((prev) => ({ ...prev, description: nextHtml }))
    );
    setMediaModalOpen(false);
  };

  const handleSaveCity = async (e) => {
    e.preventDefault();
    if (!formState.name.trim()) {
      toast.error('City name is required');
      return;
    }
    if (!formState.state) {
      toast.error('Please select a State');
      return;
    }

    try {
      setSaving(true);
      const token = getAuthToken(session);
      const url = editingCity
        ? `${BACKEND_URL}/apis/v1/cities/${editingCity._id}`
        : `${BACKEND_URL}/apis/v1/cities`;
      const method = editingCity ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: formState.name.trim(),
          slug: formState.slug.trim() || slugifyText(formState.name),
          country: formState.country || null,
          state: formState.state,
          district: formState.district || null,
          is_major: formState.is_major,
          is_active: formState.is_active,
          description: cleanHtmlContent(formState.description || ''),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(editingCity ? 'City updated successfully' : 'City added successfully');
        setModalOpen(false);
        fetchCities();
      } else {
        toast.error(json.message || 'Failed to save city');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error while saving city');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const token = getAuthToken(session);

      if (deleteModal.isBulk) {
        const res = await fetch(`${BACKEND_URL}/apis/v1/cities/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action: 'delete', ids: selectedIds }),
        });
        const json = await res.json();
        if (json.success) {
          toast.success(json.message || 'Selected cities deleted');
          setSelectedIds([]);
          setBulkAction('');
          fetchCities();
        } else {
          toast.error(json.message || 'Bulk delete failed');
        }
      } else if (deleteModal.id) {
        const res = await fetch(`${BACKEND_URL}/apis/v1/cities/${deleteModal.id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const json = await res.json();
        if (json.success) {
          toast.success('City deleted');
          fetchCities();
        } else {
          toast.error(json.message || 'Delete failed');
        }
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete city');
    } finally {
      setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false });
    }
  };

  const handleApplyBulkAction = async () => {
    if (!bulkAction || selectedIds.length === 0) return;
    if (bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        title: `${selectedIds.length} selected cities`,
        isBulk: true,
        isLoading: false,
      });
      return;
    }

    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/cities/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: bulkAction, ids: selectedIds }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message || 'Bulk action completed');
        setSelectedIds([]);
        setBulkAction('');
        fetchCities();
      } else {
        toast.error(json.message || 'Bulk action failed');
      }
    } catch (err) {
      console.error(err);
      toast.error('Bulk action failed');
    }
  };

  const allSelected = cities.length > 0 && cities.every((c) => selectedIds.includes(c._id));
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="w-full flex flex-col gap-3 font-sans text-slate-800 select-none pb-4 md:pb-0 md:h-[calc(100vh-88px)] md:min-h-[460px]">
      {/* Fixed Top Controls */}
      <div className="shrink-0 space-y-2.5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#2271b1]" />
              <span>Cities & Towns Directory</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#135e96] border border-blue-200">
                {total.toLocaleString()} total
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage Indian cities and local towns linked with Country, State, and District for Institutes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchCities}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#2271b1] hover:bg-[#135e96] text-white rounded shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New City</span>
            </button>
          </div>
        </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-xs flex flex-wrap items-center gap-2.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(searchInput);
            setPage(1);
          }}
          className="flex items-center gap-1.5 flex-1 min-w-[200px] max-w-xs"
        >
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search city or town..."
              className="w-full pl-8 pr-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#2271b1]"
            />
          </div>
          <button
            type="submit"
            className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded cursor-pointer"
          >
            Search
          </button>
        </form>

        <select
          value={filterState}
          onChange={(e) => {
            setFilterState(e.target.value);
            setFilterDistrict('');
            setPage(1);
          }}
          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:border-[#2271b1]"
        >
          <option value="">All States ({statesList.length})</option>
          {statesList.map((st) => (
            <option key={st._id} value={st._id}>
              {st.name}
            </option>
          ))}
        </select>

        <select
          value={filterDistrict}
          onChange={(e) => {
            setFilterDistrict(e.target.value);
            setPage(1);
          }}
          disabled={!filterState}
          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white disabled:bg-slate-100 focus:outline-none focus:border-[#2271b1]"
        >
          <option value="">{filterState ? 'All Districts' : 'District (select state)'}</option>
          {displayedFilterDistricts.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value);
            setPage(1);
          }}
          className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:border-[#2271b1]"
        >
          <option value="all">All Status</option>
          <option value="true">Active Only</option>
          <option value="false">Inactive Only</option>
        </select>

        <label className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 border border-slate-200 rounded bg-slate-50 cursor-pointer">
          <input
            type="checkbox"
            checked={majorOnly}
            onChange={(e) => {
              setMajorOnly(e.target.checked);
              setPage(1);
            }}
            className="rounded text-[#2271b1]"
          />
          <span>Major Cities Only</span>
        </label>

        {(search || filterState || filterDistrict || majorOnly || activeFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSearchInput('');
              setFilterState('');
              setFilterDistrict('');
              setMajorOnly(false);
              setActiveFilter('all');
              setPage(1);
            }}
            className="text-xs font-semibold text-rose-600 hover:underline px-1.5 cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {/* Bulk Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <select
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs"
          >
            <option value="">Bulk Actions</option>
            <option value="activate">Activate</option>
            <option value="deactivate">Deactivate</option>
            <option value="mark_major">Mark as Major Hub</option>
            <option value="unmark_major">Remove Major Hub</option>
            <option value="delete">Delete Permanently</option>
          </select>
          <button
            type="button"
            disabled={!bulkAction || selectedIds.length === 0}
            onClick={handleApplyBulkAction}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            Apply {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
          </button>
        </div>

        <div className="text-slate-500">
          Page <strong className="text-slate-800">{page}</strong> of{' '}
          <strong className="text-slate-800">{pages}</strong> ({total.toLocaleString()} cities)
        </div>
      </div>
      </div>

      {/* Full-Height Cities Table Card with Sticky Header & Fixed Bottom Pagination */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-auto max-h-[68vh] md:max-h-none custom-scrollbar">
            {loading ? (
              <div className="h-full min-h-[260px] flex items-center justify-center">
                <AdminLoader text="Loading cities..." />
              </div>
            ) : cities.length === 0 ? (
              <div className="h-full min-h-[220px] flex items-center justify-center text-xs text-slate-500">
                No cities found matching the current filters.
              </div>
            ) : (
              <table className="w-full text-left border-separate border-spacing-0 text-xs">
                <thead className="sticky top-0 z-10 bg-[#f6f7f7] text-slate-700 uppercase text-[11px] tracking-wider font-bold shadow-[0_1px_0_0_#e2e8f0]">
                  <tr>
                    <th className="p-2.5 w-9 text-center border-b border-slate-200">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedIds(cities.map((c) => c._id));
                          else setSelectedIds([]);
                        }}
                      />
                    </th>
                    <th className="p-2.5 w-12 text-center border-b border-slate-200 text-slate-500">#</th>
                    <th className="p-2.5 border-b border-slate-200">City / Town</th>
                    <th className="p-2.5 border-b border-slate-200">District</th>
                    <th className="p-2.5 border-b border-slate-200">State</th>
                    <th className="p-2.5 border-b border-slate-200">Country</th>
                    <th className="p-2.5 border-b border-slate-200">Slug</th>
                    <th className="p-2.5 border-b border-slate-200">Status</th>
                    <th className="p-2.5 text-right border-b border-slate-200">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cities.map((c, idx) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 text-center border-b border-slate-100">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c._id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedIds((prev) => [...prev, c._id]);
                            else setSelectedIds((prev) => prev.filter((id) => id !== c._id));
                          }}
                        />
                      </td>
                      <td className="p-2.5 text-center text-slate-400 font-mono text-[11px] border-b border-slate-100">
                        {(page - 1) * limit + idx + 1}
                      </td>
                      <td className="p-2.5 font-semibold text-slate-900 border-b border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <span>{c.name}</span>
                          {c.is_major && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">
                              <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-600" /> Major
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-700 border-b border-slate-100">
                        {c.district?.name ? (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {c.district.name}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-2.5 border-b border-slate-100">
                        {c.state?.name ? (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#135e96] font-medium">
                            {c.state.name}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="p-2.5 text-slate-600 border-b border-slate-100">{c.country?.name || 'India'}</td>
                      <td className="p-2.5 font-mono text-[11px] text-slate-500 border-b border-slate-100">{c.slug}</td>
                      <td className="p-2.5 border-b border-slate-100">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.is_active !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {c.is_active !== false && <CheckCircle2 className="w-2.5 h-2.5" />}
                          {c.is_active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-2.5 text-right border-b border-slate-100">
                        <div className="inline-flex items-center gap-1.5">
                          {c.description && stripHtmlToPlainText(c.description) && (
                            <span
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-bold"
                              title="Has City Description"
                            >
                              <FileText className="w-2.5 h-2.5" /> Rich
                            </span>
                          )}
                          {c.slug && (
                            <a
                              href={`/institutes/${c.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                              title="View City Institutes Page"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(c)}
                            className="p-1 text-slate-500 hover:text-[#2271b1] hover:bg-blue-50 rounded cursor-pointer"
                            title="Edit City"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteModal({
                                isOpen: true,
                                id: c._id,
                                title: c.name,
                                isBulk: false,
                                isLoading: false,
                              })
                            }
                            className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="Delete City"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Sticky Bottom Pagination Footer */}
          <div className="shrink-0 p-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Showing <strong className="text-slate-800">{startItem}</strong> to{' '}
                <strong className="text-slate-800">{endItem}</strong> of{' '}
                <strong className="text-slate-800">{total.toLocaleString()}</strong> cities
              </span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value) || 30);
                  setPage(1);
                }}
                className="px-2 py-1 border border-slate-300 rounded bg-white text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
                title="Rows per page"
              >
                <option value={20}>20 / page</option>
                <option value={30}>30 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(1)}
                className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 text-slate-700 text-xs cursor-pointer"
                title="First page"
              >
                «
              </button>
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 text-slate-700 text-xs cursor-pointer"
              >
                Prev
              </button>

              {Array.from({ length: Math.min(pages, 7) }, (_, i) => {
                let pageNum = i + 1;
                if (pages > 7 && page > 4) {
                  pageNum = page - 3 + i;
                  if (pageNum > pages) pageNum = pages - (6 - i);
                }
                if (pageNum < 1 || pageNum > pages) return null;

                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer ${
                      page === pageNum
                        ? 'bg-[#2271b1] text-white border-[#2271b1] font-bold'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 text-slate-700 text-xs cursor-pointer"
              >
                Next
              </button>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage(pages)}
                className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 text-slate-700 text-xs cursor-pointer"
                title="Last page"
              >
                »
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50 shrink-0">
              <h2 className="text-sm font-bold text-slate-900">
                {editingCity ? `Edit City: ${editingCity.name}` : 'Add New City / Town'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCity} className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Country</label>
                    <select
                      value={formState.country}
                      onChange={(e) => setFormState((prev) => ({ ...prev, country: e.target.value }))}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#2271b1]"
                    >
                      <option value="">India (Default)</option>
                      {countriesList.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      State <span className="text-rose-500">*</span>
                    </label>
                    <select
                      required
                      value={formState.state}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          state: e.target.value,
                          district: '',
                        }))
                      }
                      className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:border-[#2271b1]"
                    >
                      <option value="">-- Select State --</option>
                      {statesList.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">District</label>
                    <select
                      value={formState.district}
                      disabled={!formState.state}
                      onChange={(e) => setFormState((prev) => ({ ...prev, district: e.target.value }))}
                      className="w-full px-3 py-1.5 border border-slate-300 rounded bg-white disabled:bg-slate-100 focus:outline-none focus:border-[#2271b1]"
                    >
                      <option value="">-- Optional District --</option>
                      {displayedModalDistricts.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      City / Town Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formState.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        setFormState((prev) => ({
                          ...prev,
                          name,
                          slug: slugTouched ? prev.slug : slugifyText(name),
                        }));
                      }}
                      placeholder="e.g. Haldwani"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded focus:outline-none focus:border-[#2271b1]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Slug</label>
                    <input
                      type="text"
                      value={formState.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setFormState((prev) => ({ ...prev, slug: e.target.value }));
                      }}
                      placeholder="haldwani"
                      className="w-full px-3 py-1.5 border border-slate-300 rounded font-mono focus:outline-none focus:border-[#2271b1]"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-5 pt-0.5">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={formState.is_major}
                      onChange={(e) => setFormState((prev) => ({ ...prev, is_major: e.target.checked }))}
                    />
                    <span>Major City / Coaching Hub</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={formState.is_active}
                      onChange={(e) => setFormState((prev) => ({ ...prev, is_active: e.target.checked }))}
                    />
                    <span>Active</span>
                  </label>
                </div>

                {/* Rich City Description Editor for /institutes/{city} & /institutes/{city}/{course} */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <FileText size={13} className="text-[#2271b1]" />
                      <span>City Institutes Description (Rich Content)</span>
                    </label>
                    {formState.slug && (
                      <a
                        href={`/institutes/${formState.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        <ExternalLink size={11} />
                        <span>View /institutes/{formState.slug}</span>
                      </a>
                    )}
                  </div>
                  <div className="border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
                    <div className="bg-[#f6f7f7] border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setMediaModalOpen(true)}
                        className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-medium shadow-2xs transition-colors cursor-pointer"
                      >
                        <ImageIcon size={12} className="text-[#2271b1]" />
                        <span>Add Media</span>
                      </button>
                      <span className="text-[11px] text-slate-500">
                        Displayed beneath institute listings on /institutes/{formState.slug || 'city'}
                      </span>
                    </div>
                    <div className="bg-white">
                      <JoditEditorWrapper
                        value={formState.description}
                        onChange={(val) => setFormState((prev) => ({ ...prev, description: val }))}
                        height={280}
                        placeholder="Write coaching guide, student facilities, connectivity, and overview for this city..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-300 bg-white rounded font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded font-semibold disabled:opacity-50 cursor-pointer text-xs"
                >
                  {saving ? 'Saving...' : editingCity ? 'Update City' : 'Create City'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false })}
        onConfirm={handleConfirmDelete}
        title={deleteModal.title}
        isLoading={deleteModal.isLoading}
        confirmText="Delete City"
      />
    </div>
  );
}

export default function EduAdminCitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 flex justify-center">
          <AdminLoader text="Loading cities directory..." />
        </div>
      }
    >
      <CitiesManagementContent />
    </Suspense>
  );
}

