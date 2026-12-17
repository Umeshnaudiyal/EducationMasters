'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Search,
  Check,
  AlertCircle,
  RefreshCw,
  X,
  BookOpen,
  GraduationCap,
  ChevronLeft,
  Clock,
  IndianRupee,
  FolderTree,
  ExternalLink,
  Plus,
  Edit3,
  Trash2,
  Layers,
  Globe,
  MapPin,
  Building2,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';

function CoursesManagementContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();

  // Course List & Pagination
  const [courses, setCourses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const initialCat = searchParams.get('category') || 'all';
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(initialCat);
  const [instituteFilterStatus, setInstituteFilterStatus] = useState('all');

  // Taxonomies
  const [categories, setCategories] = useState([]);

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Inline Institute Filter Toggling
  const [togglingFilterIds, setTogglingFilterIds] = useState([]);

  // Delete Confirmation Modal
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isBulk: false,
    isLoading: false,
  });

  // Feedback
  const [toastMsg, setToastMsg] = useState({ type: '', text: '' });

  const showToast = (text, type = 'success') => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg({ type: '', text: '' }), 4000);
  };

  const fetchCategories = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/course-categories?all=true`);
      const data = await res.json();
      if (data.success) {
        setCategories(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching institute categories:', err);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search,
        category: categoryFilter,
        include_all: 'true',
        ...(instituteFilterStatus !== 'all' ? { institute_filter: instituteFilterStatus } : {}),
      });

      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses?${queryParams}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();

      if (data.success) {
        setCourses(data.data || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
      }
    } catch (err) {
      console.error('Error fetching courses:', err);
      showToast('Failed to load courses', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, categoryFilter, instituteFilterStatus, session]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(courses.map((c) => c._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleInstituteFilter = async (course) => {
    const courseId = course?._id;
    if (!courseId || togglingFilterIds.includes(courseId)) return;

    const prevVal = Boolean(course.in_institute_filter);
    const nextVal = !prevVal;

    setTogglingFilterIds((prev) => [...prev, courseId]);
    setCourses((prev) =>
      prev.map((item) =>
        item._id === courseId ? { ...item, in_institute_filter: nextVal } : item
      )
    );

    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/${courseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ in_institute_filter: nextVal }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.data) {
          setCourses((prev) =>
            prev.map((item) =>
              item._id === courseId ? { ...item, ...data.data, pages_summary: item.pages_summary } : item
            )
          );
        }
        showToast(
          nextVal
            ? `"${course.name}" added to Institute Filter`
            : `"${course.name}" removed from Institute Filter`
        );
      } else {
        setCourses((prev) =>
          prev.map((item) =>
            item._id === courseId ? { ...item, in_institute_filter: prevVal } : item
          )
        );
        showToast(data.message || 'Failed to update institute filter status', 'error');
      }
    } catch (err) {
      console.error('Error toggling course filter flag:', err);
      setCourses((prev) =>
        prev.map((item) =>
          item._id === courseId ? { ...item, in_institute_filter: prevVal } : item
        )
      );
      showToast('Error updating institute filter status', 'error');
    } finally {
      setTogglingFilterIds((prev) => prev.filter((id) => id !== courseId));
    }
  };

  const handleBulkApply = async () => {
    if (!bulkAction || selectedIds.length === 0) return;

    if (bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        title: `${selectedIds.length} selected course(s)`,
        isBulk: true,
        isLoading: false,
      });
      return;
    }

    try {
      setBulkLoading(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/courses/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: bulkAction, ids: selectedIds }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || 'Bulk action completed');
        setSelectedIds([]);
        setBulkAction('');
        fetchCourses();
      } else {
        showToast(data.message || 'Bulk action failed', 'error');
      }
    } catch {
      showToast('Error applying bulk action', 'error');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const token = getAuthToken(session);
      const url = deleteModal.isBulk
        ? `${BACKEND_URL}/apis/v1/courses/bulk`
        : `${BACKEND_URL}/apis/v1/courses/${deleteModal.id}`;

      const res = await fetch(url, {
        method: deleteModal.isBulk ? 'POST' : 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: deleteModal.isBulk
          ? JSON.stringify({ action: 'delete', ids: selectedIds })
          : undefined,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || 'Course deleted successfully');
        if (deleteModal.isBulk) {
          setSelectedIds([]);
          setBulkAction('');
        }
        setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false });
        fetchCourses();
      } else {
        showToast(data.message || 'Delete failed', 'error');
        setDeleteModal((prev) => ({ ...prev, isLoading: false }));
      }
    } catch {
      showToast('Error deleting course', 'error');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-50/70 pb-10">
      {/* Compact Full-Width Top Header */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/edu-admin/institutes"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Institutes
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">Courses</h1>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    {total} Total
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Manage courses and dynamic per-Country / State / City directory content
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/edu-admin/institutes/categories"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
            >
              <FolderTree className="w-3.5 h-3.5 text-slate-500" />
              Categories ({categories.length})
            </Link>
            <Link
              href="/edu-admin/institutes/courses/pages"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 text-xs font-bold text-indigo-700 transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              Dynamic Location Pages
            </Link>
            <Link
              href="/edu-admin/institutes/courses/create"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add New Course
            </Link>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-6 pt-4 space-y-3">
        {/* Inline Toast Banner */}
        {toastMsg.text && (
          <div
            className={`p-2.5 rounded-lg border flex items-center gap-2 text-xs font-semibold ${toastMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
          >
            {toastMsg.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <Check className="w-4 h-4 shrink-0" />
            )}
            <span>{toastMsg.text}</span>
          </div>
        )}

        {/* Full-Width Single-Row Compact Filter Toolbar */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="">Bulk Actions</option>
              <option value="add_institute_filter">Add to Institute Filter</option>
              <option value="remove_institute_filter">Remove from Institute Filter</option>
              <option value="delete">Delete Permanently</option>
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
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700 max-w-[180px]"
            >
              <option value="all">All Institute Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={instituteFilterStatus}
              onChange={(e) => {
                setInstituteFilterStatus(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Filter States</option>
              <option value="true">In Institute Filter</option>
              <option value="false">Not in Institute Filter</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search courses by name or slug..."
                  className="pl-8 pr-7 py-1.5 border border-slate-300 rounded-lg text-xs w-56 focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setSearch('');
                      setPage(1);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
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

            <button
              type="button"
              onClick={fetchCourses}
              title="Refresh"
              className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Full-Width Compact Height Courses Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-2.5 px-3 w-8">
                    <input
                      type="checkbox"
                      checked={courses.length > 0 && selectedIds.length === courses.length}
                      onChange={handleSelectAll}
                      className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 w-14">#</th>
                  <th className="py-2.5 px-3">Course Name &amp; Actions</th>
                  <th className="py-2.5 px-3">Institute Filter</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Duration / Fees</th>
                  <th className="py-2.5 px-3">Slug</th>
                  <th className="py-2.5 px-3">Dynamic Location Content</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="9" className="py-10 text-center text-slate-400">
                      Loading courses...
                    </td>
                  </tr>
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-10 text-center text-slate-500">
                      <BookOpen className="w-6 h-6 mx-auto text-slate-300 mb-1.5" />
                      No courses found matching your filters.
                    </td>
                  </tr>
                ) : (
                  courses.map((course, idx) => {
                    const durationText = course.duration || course.course_duration;
                    const feesText = course.fees || course.course_fees;
                    const hasLegacyDesc = Boolean(stripHtmlToPlainText(course.description || ''));
                    const summary = course.pages_summary || {};
                    const isCustom = course.is_custom;
                    const editHref = `/edu-admin/institutes/courses/edit/${course._id}`;

                    return (
                      <tr
                        key={course._id}
                        className="group hover:bg-slate-50/90 transition-colors"
                      >
                        <td className="py-2 px-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(course._id)}
                            onChange={() => handleSelectOne(course._id)}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-400">
                          {course.sql_id || (page - 1) * limit + idx + 1}
                        </td>
                        <td className="py-2 px-3 min-w-[210px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Link
                              href={editHref}
                              className="font-bold text-slate-900 hover:text-blue-600 transition-colors"
                            >
                              {course.name}
                            </Link>
                            {isCustom && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                                Custom
                              </span>
                            )}
                          </div>
                          {course.info && (
                            <div className="text-[11px] text-slate-500 truncate max-w-[260px]">
                              {course.info}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleInstituteFilter(course)}
                            disabled={togglingFilterIds.includes(course._id)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer transition-colors ${course.in_institute_filter
                              ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                          >
                            {course.in_institute_filter ? (
                              <>
                                <Check className="w-3 h-3" /> Added
                              </>
                            ) : (
                              'Add'
                            )}
                          </button>
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {course.category?.name ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                              {course.category.name}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          {durationText || feesText ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {durationText && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                                  <Clock className="w-2.5 h-2.5" />
                                  {durationText}
                                </span>
                              )}
                              {feesText && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                  <IndianRupee className="w-2.5 h-2.5" />
                                  {feesText}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-500 max-w-[160px] truncate">
                          {course.slug}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1">
                            {summary.countryCount > 0 ? (
                              <Link
                                href={`${editHref}?scope=country`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold hover:bg-emerald-100"
                              >
                                <Globe className="w-2.5 h-2.5" /> Country ({summary.countryCount})
                              </Link>
                            ) : hasLegacyDesc ? (
                              <Link
                                href={`${editHref}?scope=country`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold hover:bg-amber-100"
                              >
                                <Globe className="w-2.5 h-2.5" /> Legacy India
                              </Link>
                            ) : null}

                            {summary.stateCount > 0 && (
                              <Link
                                href={`${editHref}?scope=state`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold hover:bg-blue-100"
                              >
                                <MapPin className="w-2.5 h-2.5" /> {summary.stateCount} State
                              </Link>
                            )}

                            {summary.cityCount > 0 && (
                              <Link
                                href={`${editHref}?scope=city`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold hover:bg-purple-100"
                              >
                                <Building2 className="w-2.5 h-2.5" /> {summary.cityCount} City
                              </Link>
                            )}

                            {summary.total === 0 && !hasLegacyDesc && (
                              <Link
                                href={editHref}
                                className="text-[11px] text-slate-400 hover:text-blue-600"
                              >
                                + Add Pages
                              </Link>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={editHref}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </Link>
                            {course.slug && (
                              <Link
                                href={`/institutes/${course.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="View Live Page"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteModal({
                                  isOpen: true,
                                  id: course._id,
                                  title: course.name,
                                  isBulk: false,
                                  isLoading: false,
                                })
                              }
                              title="Delete Course"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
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

          {/* Compact Pagination Footer */}
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div>
              Showing <strong>{courses.length}</strong> of <strong>{total}</strong> courses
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
                Page {page} of {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          Deleting a course unlinks it from assigned institutes and removes its dynamic location pages.
        </p>
      </div>

      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        isLoading={deleteModal.isLoading}
        itemName={deleteModal.title}
        type="danger"
        title={deleteModal.isBulk ? 'Permanently Delete Selected Courses?' : 'Permanently Delete Course?'}
        description={
          deleteModal.isBulk
            ? `Are you sure you want to permanently delete ${selectedIds.length} selected course(s)?`
            : 'Are you sure you want to permanently delete this course and its dynamic location pages?'
        }
        confirmText="Delete Course"
        onConfirm={handleConfirmDelete}
        onClose={() =>
          setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false })
        }
      />
    </div>
  );
}

export default function CoursesManagementPage() {
  return (
    <Suspense
      fallback={
        <AdminLoader
          text="Loading Courses..."
          subtext="Fetching courses and dynamic location pages"
          minHeight="min-h-[300px]"
        />
      }
    >
      <CoursesManagementContent />
    </Suspense>
  );
}
