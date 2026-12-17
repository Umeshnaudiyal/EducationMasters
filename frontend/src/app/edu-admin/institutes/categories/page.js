'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Search,
  Check,
  AlertCircle,
  RefreshCw,
  X,
  BookOpen,
  FolderTree,
  ChevronLeft,
  GraduationCap,
  Sparkles,
  Tag,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';

const slugify = (text) => {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const COLOR_OPTIONS = [
  { id: 'blue', name: 'Blue', pill: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'emerald', name: 'Emerald', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'amber', name: 'Amber', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  { id: 'purple', name: 'Purple', pill: 'bg-purple-50 text-purple-700 border-purple-200' },
  { id: 'rose', name: 'Rose', pill: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'indigo', name: 'Indigo', pill: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'teal', name: 'Teal', pill: 'bg-teal-50 text-teal-700 border-teal-200' },
];

export default function InstituteCategoriesPage() {
  const { data: session } = useSession();

  // Category List & Pagination
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Master List of Courses for Reference Assignment
  const [allCourses, setAllCourses] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [courseSearchFilter, setCourseSearchFilter] = useState('');

  // Selected for Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isBulk: false,
    isLoading: false,
  });

  // Form State
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catColor, setCatColor] = useState('blue');
  const [catOrder, setCatOrder] = useState(0);
  const [catStatus, setCatStatus] = useState('active');
  const [catSvgIcon, setCatSvgIcon] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState([]);
  const [editingCatId, setEditingCatId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Fetch all available courses for referencing
  const fetchAllCourses = useCallback(async () => {
    try {
      setLoadingCourses(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/all`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      if (data.success) {
        setAllCourses(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching all courses for assignment:', err);
    } finally {
      setLoadingCourses(false);
    }
  }, [session]);

  // Fetch paginated categories
  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10',
        search: search.trim(),
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
      });

      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-categories?${queryParams}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();

      if (data.success) {
        setCategories(data.data || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      }
    } catch (err) {
      console.error('Error fetching institute categories:', err);
      showToast('Failed to load institute categories', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, session]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchAllCourses();
  }, [fetchAllCourses]);

  const handleNameChange = (e) => {
    const val = e.target.value;
    setCatName(val);
    if (!editingCatId) {
      setCatSlug(slugify(val));
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const toggleCourseAssignment = (courseId) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const selectAllMatchingCourses = () => {
    const matchingIds = filteredCourses.map((c) => c._id);
    setSelectedCourseIds((prev) => Array.from(new Set([...prev, ...matchingIds])));
  };

  const clearMatchingCourses = () => {
    const matchingIds = new Set(filteredCourses.map((c) => c._id));
    setSelectedCourseIds((prev) => prev.filter((id) => !matchingIds.has(id)));
  };

  const filteredCourses = useMemo(() => {
    if (!courseSearchFilter.trim()) return allCourses;
    const q = courseSearchFilter.toLowerCase();
    return allCourses.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.slug && c.slug.toLowerCase().includes(q))
    );
  }, [allCourses, courseSearchFilter]);

  const resetForm = () => {
    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatDescription('');
    setCatColor('blue');
    setCatOrder(0);
    setCatStatus('active');
    setCatSvgIcon('');
    setSelectedCourseIds([]);
    setCourseSearchFilter('');
  };

  const startEdit = (cat) => {
    setEditingCatId(cat._id);
    setCatName(cat.name || '');
    setCatSlug(cat.slug || '');
    setCatDescription(cat.description || '');
    setCatColor(cat.color || 'blue');
    setCatOrder(cat.order || 0);
    setCatStatus(cat.status || 'active');
    setCatSvgIcon(cat.svg_icon || cat.icon || '');
    const existingCourseIds = Array.isArray(cat.courses)
      ? cat.courses.map((c) => (typeof c === 'object' ? c._id : c))
      : [];
    setSelectedCourseIds(existingCourseIds);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) {
      showToast('Category name is required', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const token = getAuthToken(session);
      const payload = {
        name: catName.trim(),
        slug: catSlug.trim() || slugify(catName),
        description: catDescription.trim(),
        color: catColor,
        order: Number(catOrder) || 0,
        status: catStatus,
        icon: catSvgIcon.trim(),
        svg_icon: catSvgIcon.trim(),
        courses: selectedCourseIds,
      };

      const url = editingCatId
        ? `${BACKEND_URL}/apis/v1/institute-categories/${editingCatId}`
        : `${BACKEND_URL}/apis/v1/institute-categories`;

      const method = editingCatId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        showToast(
          editingCatId
            ? 'Institute category updated successfully'
            : 'Institute category created successfully'
        );
        resetForm();
        fetchCategories();
        fetchAllCourses();
      } else {
        showToast(data.message || 'Failed to save institute category', 'error');
      }
    } catch (err) {
      console.error('Error saving institute category:', err);
      showToast('Error saving institute category', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (id, name) => {
    setDeleteModal({
      isOpen: true,
      id,
      title: name,
      isBulk: false,
      isLoading: false,
    });
  };

  const handleConfirmDelete = async () => {
    setDeleteModal((prev) => ({ ...prev, isLoading: true }));
    try {
      const token = getAuthToken(session);
      if (deleteModal.isBulk) {
        const res = await fetch(`${BACKEND_URL}/apis/v1/institute-categories/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action: 'delete', ids: selectedIds }),
        });

        const data = await res.json();
        if (data.success) {
          showToast(data.message || 'Categories deleted successfully');
          setSelectedIds([]);
          setBulkAction('');
          fetchCategories();
          fetchAllCourses();
        } else {
          showToast(data.message || 'Bulk delete failed', 'error');
        }
      } else if (deleteModal.id) {
        const res = await fetch(
          `${BACKEND_URL}/apis/v1/institute-categories/${deleteModal.id}`,
          {
            method: 'DELETE',
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );
        const data = await res.json();

        if (data.success) {
          showToast('Institute category deleted successfully');
          fetchCategories();
          fetchAllCourses();
        } else {
          showToast(data.message || 'Failed to delete institute category', 'error');
        }
      }
      setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false });
    } catch (err) {
      console.error('Error deleting category:', err);
      showToast('Error deleting category', 'error');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const handleBulkApply = async () => {
    if (!bulkAction) {
      showToast('Please select a bulk action', 'error');
      return;
    }
    if (selectedIds.length === 0) {
      showToast('No categories selected', 'error');
      return;
    }

    if (bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        title: `${selectedIds.length} selected category(ies)`,
        isBulk: true,
        isLoading: false,
      });
    }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(categories.map((c) => c._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resolvePillClass = (colorKey) => {
    const opt = COLOR_OPTIONS.find((c) => c.id === colorKey);
    return opt ? opt.pill : 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="w-full space-y-4 font-sans select-none text-slate-800 pb-12">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-12 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded shadow-lg text-xs font-semibold transition-all ${
            toast.type === 'error'
              ? 'bg-red-600 text-white shadow-red-500/20'
              : 'bg-slate-800 text-white shadow-slate-900/20'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={16} />
          ) : (
            <Check size={16} className="text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/edu-admin/institutes"
            className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded shadow-2xs transition-colors flex items-center gap-1 text-xs font-semibold"
            title="Back to Institutes"
          >
            <ChevronLeft size={15} />
            <span>Institutes</span>
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Institute Categories</h1>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              Taxonomy Pool
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <Link
            href="/edu-admin/institutes/courses"
            className="text-[#2271b1] hover:underline font-semibold flex items-center gap-1"
          >
            <BookOpen size={13} />
            <span>All Courses ({allCourses.length})</span>
          </Link>
          <span className="text-slate-300">|</span>
          <Link
            href="/edu-admin/institutes"
            className="text-slate-600 hover:text-slate-900 hover:underline font-medium"
          >
            All Institutes
          </Link>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Column: Add / Edit Institute Category Form */}
        <div className="md:col-span-5 bg-white border border-slate-200 rounded p-4 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <FolderTree size={16} className="text-[#2271b1]" />
              <h2 className="text-sm font-bold text-slate-900">
                {editingCatId ? 'Edit Institute Category' : 'Add New Institute Category'}
              </h2>
            </div>
            {editingCatId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-red-600 flex items-center gap-0.5 cursor-pointer"
              >
                <X size={12} />
                <span>Cancel</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
            {/* Name */}
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">
                Institute Category Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={catName}
                onChange={handleNameChange}
                placeholder="e.g. Civil Services & UPSC, Engineering & Technology"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
                required
              />
              <p className="text-[11px] text-slate-400 leading-tight">
                Organizes institutes and courses under this specialized discipline.
              </p>
            </div>

            {/* Slug */}
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">Slug</label>
              <input
                type="text"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="institute-category-slug"
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
              />
              <p className="text-[11px] text-slate-400 leading-tight">
                The URL-friendly version. Auto-generated from name.
              </p>
            </div>

            {/* Color Accent & Display Order */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Theme Color</label>
                <select
                  value={catColor}
                  onChange={(e) => setCatColor(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
                >
                  {COLOR_OPTIONS.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700">Display Order</label>
                <input
                  type="number"
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                  placeholder="0"
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label className="block font-semibold text-slate-700">Description</label>
              <textarea
                rows={3}
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
                placeholder="Category description, eligibility scope, or guidelines..."
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
              />
            </div>

            {/* Category SVG Icon */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-slate-700">Category SVG Icon (XML code or Icon URL)</label>
                {catSvgIcon && (
                  <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                    SVG Configured
                  </span>
                )}
              </div>
              <textarea
                rows={2}
                value={catSvgIcon}
                onChange={(e) => setCatSvgIcon(e.target.value)}
                placeholder='<svg xmlns="http://www.w3.org/2000/svg" ...>...</svg> or https://.../icon.svg'
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono text-slate-800 focus:outline-none focus:border-[#2271b1]"
              />
              <p className="text-[11px] text-slate-400 leading-tight">
                Used in the interactive category selection popup on the institute listing portal.
              </p>
            </div>

            {/* Pass Reference to Courses Section */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 flex items-center gap-1.5">
                  <GraduationCap size={14} className="text-[#2271b1]" />
                  <span>Pass Reference to Courses</span>
                </label>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {selectedCourseIds.length} Linked
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-tight">
                Select and pass references to the academic courses belonging to this category.
              </p>

              {/* Course Search & Quick Select Controls */}
              <div className="flex items-center gap-2 pt-1">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={courseSearchFilter}
                    onChange={(e) => setCourseSearchFilter(e.target.value)}
                    placeholder="Search courses to link..."
                    className="w-full pl-7 pr-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-[11px] text-slate-800 focus:outline-none focus:border-[#2271b1]"
                  />
                  <Search size={12} className="absolute left-2 top-2 text-slate-400" />
                </div>
                {courseSearchFilter && (
                  <button
                    type="button"
                    onClick={() => setCourseSearchFilter('')}
                    className="text-slate-400 hover:text-slate-600 text-xs"
                    title="Clear filter"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Quick Select Buttons */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                <span>
                  Showing {filteredCourses.length} of {allCourses.length} courses
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllMatchingCourses}
                    className="text-[#2271b1] hover:underline font-semibold cursor-pointer"
                  >
                    Select All
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={clearMatchingCourses}
                    className="text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Scrollable Course Checkbox List */}
              <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-lg p-2 bg-slate-50/50 space-y-1.5 no-scrollbar hide-scrollbar [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                {loadingCourses ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    <RefreshCw size={14} className="animate-spin inline mr-1" />
                    Loading courses...
                  </div>
                ) : filteredCourses.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs">
                    No matching courses found.
                  </div>
                ) : (
                  filteredCourses.slice(0, 150).map((c) => {
                    const isChecked = selectedCourseIds.includes(c._id);
                    return (
                      <label
                        key={c._id}
                        className={`flex items-start gap-2 p-1.5 rounded cursor-pointer transition-colors ${
                          isChecked ? 'bg-blue-50/80 text-blue-900' : 'hover:bg-slate-100/70 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCourseAssignment(c._id)}
                          className="mt-0.5 rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold leading-tight truncate">
                            {c.name}
                          </div>
                          {(c.duration || c.fees) && (
                            <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                              {c.duration && <span>⏱ {c.duration}</span>}
                              {c.fees && <span>💰 {c.fees}</span>}
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })
                )}
                {filteredCourses.length > 150 && (
                  <div className="pt-1 text-center text-[10px] text-slate-400 italic">
                    Showing top 150 matching courses. Refine search to find others.
                  </div>
                )}
              </div>

              {/* Selected Chips Preview */}
              {selectedCourseIds.length > 0 && (
                <div className="pt-1.5 space-y-1">
                  <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                    <span>Assigned References ({selectedCourseIds.length}):</span>
                    <button
                      type="button"
                      onClick={() => setSelectedCourseIds([])}
                      className="text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto no-scrollbar hide-scrollbar [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                    {selectedCourseIds.map((cid) => {
                      const courseObj = allCourses.find((c) => c._id === cid);
                      return (
                        <span
                          key={cid}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-100/80 text-[#135e96] text-[10px] font-medium"
                        >
                          <span className="max-w-[120px] truncate">
                            {courseObj?.name || 'Course'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCourseAssignment(cid)}
                            className="text-blue-600 hover:text-rose-600 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Status Selector */}
            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                <input
                  type="radio"
                  name="catStatus"
                  value="active"
                  checked={catStatus === 'active'}
                  onChange={() => setCatStatus('active')}
                  className="text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-emerald-700">Active</span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                <input
                  type="radio"
                  name="catStatus"
                  value="inactive"
                  checked={catStatus === 'inactive'}
                  onChange={() => setCatStatus('inactive')}
                  className="text-slate-500 focus:ring-slate-400"
                />
                <span className="text-slate-500">Inactive</span>
              </label>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-semibold rounded shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting && <RefreshCw size={12} className="animate-spin" />}
                <span>{editingCatId ? 'Update Institute Category' : 'Add New Institute Category'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Search, Bulk Actions & Category Table */}
        <div className="md:col-span-7 space-y-3">
          {/* Top Search & Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Bulk Actions */}
            <div className="flex items-center gap-2">
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
              >
                <option value="">Bulk Actions</option>
                <option value="delete">Delete</option>
              </select>
              <button
                onClick={handleBulkApply}
                className="px-3 py-1.5 bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#2c3338] text-xs font-semibold rounded border border-[#8c8f94] transition-colors cursor-pointer"
              >
                Apply
              </button>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            {/* Search Box & Item Counter */}
            <div className="flex items-center gap-3">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Search Categories"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-40 sm:w-48 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2271b1]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#2c3338] text-xs font-semibold rounded border border-[#8c8f94] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Search
                </button>
              </form>
              <span className="text-xs text-slate-500 font-normal whitespace-nowrap">
                {total.toLocaleString()} items
              </span>
            </div>
          </div>

          {/* Categories Table */}
          <div className="bg-white border border-slate-200 rounded shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead className="bg-[#f6f7f7] border-b border-slate-200 text-slate-800 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 w-8 text-center">
                      <input
                        type="checkbox"
                        checked={
                          categories.length > 0 &&
                          categories.every((c) => selectedIds.includes(c._id))
                        }
                        onChange={handleSelectAll}
                        className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                      />
                    </th>
                    <th className="py-2.5 px-2 w-10 text-slate-500 font-normal">#</th>
                    <th className="py-2.5 px-4 font-semibold text-slate-800">Institute Category</th>
                    <th className="py-2.5 px-4 font-semibold text-slate-800">Slug</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-800 text-center">Courses</th>
                    <th className="py-2.5 px-3 font-semibold text-slate-800 text-center">Status</th>
                    <th className="py-2.5 px-4 font-semibold text-slate-800">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center">
                        <AdminLoader
                          text="Loading Institute Categories..."
                          subtext="Fetching taxonomy and course references"
                          minHeight="min-h-[220px]"
                        />
                      </td>
                    </tr>
                  ) : categories.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No institute categories found. Create one using the form on the left!
                      </td>
                    </tr>
                  ) : (
                    categories.map((cat, idx) => {
                      const isChecked = selectedIds.includes(cat._id);
                      const courseCount = cat.coursesCount ?? (Array.isArray(cat.courses) ? cat.courses.length : 0);
                      const pillCls = resolvePillClass(cat.color);

                      return (
                        <tr
                          key={cat._id || idx}
                          className={`hover:bg-[#f9f9f9] transition-colors group ${
                            isChecked ? 'bg-blue-50/50' : ''
                          }`}
                        >
                          <td className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleSelectOne(cat._id)}
                              className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                            />
                          </td>
                          <td className="py-2.5 px-2 text-slate-400 font-mono text-[11px]">
                            {cat.sql_id || (page - 1) * 10 + idx + 1}
                          </td>

                          {/* Name + Inline Actions */}
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#2271b1] text-xs">
                                {cat.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5 text-[10.5px] opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => startEdit(cat)}
                                className="text-[#2271b1] hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                onClick={() => openDeleteModal(cat._id, cat.name)}
                                className="text-red-600 hover:underline cursor-pointer"
                              >
                                Delete
                              </button>
                              <span className="text-slate-300">|</span>
                              <Link
                                href={`/edu-admin/institutes/courses?category=${cat._id}`}
                                className="text-emerald-700 hover:underline cursor-pointer font-medium"
                              >
                                View Courses
                              </Link>
                            </div>
                          </td>

                          {/* Slug */}
                          <td className="py-2.5 px-4 text-slate-700 font-mono text-[11px]">
                            {cat.slug}
                          </td>

                          {/* Courses Count */}
                          <td className="py-2.5 px-3 text-center">
                            <Link
                              href={`/edu-admin/institutes/courses?category=${cat._id}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition-colors"
                              title="Click to filter courses by this category"
                            >
                              <BookOpen size={10} />
                              <span>{courseCount}</span>
                            </Link>
                          </td>

                          {/* Status */}
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                cat.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {cat.status === 'active' ? 'Active' : 'Inactive'}
                            </span>
                          </td>

                          {/* Description */}
                          <td className="py-2.5 px-4 text-slate-500">
                            {cat.description ? (
                              <span className="line-clamp-1">{cat.description}</span>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div>
                Showing {Math.min((page - 1) * 10 + 1, total)} to{' '}
                {Math.min(page * 10, total)} of {total.toLocaleString()} results
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-2.5 py-1 bg-[#f0f0f1] hover:bg-[#dcdcde] disabled:opacity-40 text-slate-700 rounded border border-[#8c8f94] cursor-pointer"
                >
                  «
                </button>
                <span className="px-2 text-slate-600 font-semibold">
                  Page {page} of {pages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  disabled={page >= pages}
                  className="px-2.5 py-1 bg-[#f0f0f1] hover:bg-[#dcdcde] disabled:opacity-40 text-slate-700 rounded border border-[#8c8f94] cursor-pointer"
                >
                  »
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false })}
        onConfirm={handleConfirmDelete}
        title={`Delete category "${deleteModal.title}"?`}
        message={
          deleteModal.isBulk
            ? 'Are you sure you want to delete these institute categories? Courses and institutes will be unlinked but will remain safe.'
            : 'Are you sure you want to delete this institute category? Courses belonging to this category will be preserved.'
        }
        isLoading={deleteModal.isLoading}
      />
    </div>
  );
}

