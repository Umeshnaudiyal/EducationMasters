'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Search,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { getImageUrl } from '@/utils/image';
import { getEffectiveSyllabusDownloadUrl } from '@/utils/syllabusLinks';
import { formatTimeAgo, formatDate } from '@/utils/date';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

export default function SyllabusAdminListPage() {
  const { data: session, status: sessionStatus } = useSession();
  const isAuthor = session?.user?.role === 'author' || session?.user?.role === 'writer';
  const authorId = session?.user?.id;

  const [syllabuses, setSyllabuses] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('all');
  const [bulkAction, setBulkAction] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isBulk: false,
    isLoading: false,
  });
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    draft: 0,
    published: 0,
    pending: 0,
    trash: 0,
  });

  const fetchSyllabuses = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        search,
        status: statusTab,
      };

      if (isAuthor && authorId) {
        params.author = authorId;
      }

      const queryParams = new URLSearchParams(params);
      const token = getAuthToken(session);

      const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus?${queryParams}`, {
        cache: 'no-store',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'x-bypass-cache': '1',
        },
      });
      const data = await res.json();

      if (data.success && data.data) {
        setSyllabuses(data.data || []);
        setTotal(data.total || 0);
        setPages(data.pages || Math.ceil((data.total || 0) / limit) || 1);
        if (data.counts) {
          setStatusCounts(data.counts);
        }
      } else {
        toast.error(data.message || 'Failed to fetch syllabus posts');
      }
    } catch (err) {
      console.error('Error fetching syllabuses:', err);
      toast.error('Network error fetching syllabus posts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionStatus === 'loading') return;
    fetchSyllabuses();
  }, [page, limit, statusTab, isAuthor, authorId, session, sessionStatus]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSyllabuses();
  };

  // Status Change Dropdown
  const handleStatusChange = async (id, newStatus, postTitle = '') => {
    setUpdatingId(id);
    const prevList = [...syllabuses];

    setSyllabuses((prev) =>
      prev.map((s) => (s._id === id ? { ...s, status: newStatus } : s))
    );

    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(`Status updated to "${newStatus}" for "${postTitle || 'Syllabus'}"`);
        fetchSyllabuses();
      } else {
        setSyllabuses(prevList);
        toast.error(data.message || 'Failed to update status');
      }
    } catch (err) {
      console.error('Status update error:', err);
      setSyllabuses(prevList);
      toast.error('Network error updating status');
    } finally {
      setUpdatingId(null);
    }
  };

  // Checkbox Selection
  const toggleSelectAll = () => {
    if (selectedIds.length === syllabuses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(syllabuses.map((s) => s._id));
    }
  };

  const toggleSelectOne = (id) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Bulk Actions
  const handleApplyBulkAction = async () => {
    if (!bulkAction) {
      toast.error('Please select an action from the dropdown.');
      return;
    }
    if (selectedIds.length === 0) {
      toast.error('Please select at least one syllabus post.');
      return;
    }

    if (bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        title: `${selectedIds.length} syllabus posts`,
        isBulk: true,
        isLoading: false,
      });
      return;
    }

    try {
      setLoading(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: bulkAction, ids: selectedIds }),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(data.message || 'Bulk action applied successfully');
        setSelectedIds([]);
        setBulkAction('');
        fetchSyllabuses();
      } else {
        toast.error(data.message || 'Bulk action failed');
      }
    } catch (err) {
      console.error('Bulk action error:', err);
      toast.error('Network error applying bulk action');
    } finally {
      setLoading(false);
    }
  };

  // Delete / Trash Handlers
  const handleOpenDelete = (s) => {
    const isTrashed = s.status === 'trash' || statusTab === 'trash';
    setDeleteModal({
      isOpen: true,
      id: s._id,
      title: s.title,
      isBulk: false,
      isLoading: false,
      isPermanent: isTrashed,
    });
  };

  const handleConfirmDelete = async () => {
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const token = getAuthToken(session);

      if (deleteModal.isBulk) {
        const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action: 'delete', ids: selectedIds }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          toast.success(data.message || 'Selected syllabus posts deleted');
          setSelectedIds([]);
        } else {
          toast.error(data.message || 'Failed to delete selected syllabus posts');
        }
      } else {
        const forceQuery = deleteModal.isPermanent ? '?force=true' : '';
        const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/${deleteModal.id}${forceQuery}`, {
          method: 'DELETE',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();
        if (res.ok && data.success) {
          toast.success(data.message || 'Syllabus post deleted');
        } else {
          toast.error(data.message || 'Failed to delete syllabus post');
        }
      }

      setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false });
      fetchSyllabuses();
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Network error during deletion');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  // Restore Handler
  const handleRestore = async (id, title) => {
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/${id}/restore`, {
        method: 'PUT',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`"${title}" restored to Drafts`);
        fetchSyllabuses();
      } else {
        toast.error(data.message || 'Failed to restore syllabus post');
      }
    } catch (err) {
      console.error('Restore error:', err);
      toast.error('Network error restoring syllabus post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 max-w-8xl mx-auto pb-12 font-sans text-slate-800">
      {/* Page Title & Add New Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-2xs">
            <BookOpen size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Syllabus Directory</h1>
            <p className="text-xs text-slate-500">
              Manage examination syllabuses, exam pattern tables, and official download links
            </p>
          </div>
        </div>

        <Link
          href="/edu-admin/syllabus/create"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white rounded text-xs font-bold shadow-xs transition active:scale-95 cursor-pointer self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Add New Syllabus</span>
        </Link>
      </div>

      {/* Top Status Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs">
        {[
          { key: 'all', label: 'All', count: statusCounts.all },
          { key: 'published', label: 'Published', count: statusCounts.published },
          { key: 'draft', label: 'Drafts', count: statusCounts.draft },
          { key: 'pending', label: 'Pending', count: statusCounts.pending },
          { key: 'trash', label: 'Trashed', count: statusCounts.trash },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setStatusTab(tab.key);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${statusTab === tab.key
              ? 'bg-[#2271b1] text-white shadow-2xs'
              : 'text-slate-600 hover:bg-slate-100'
              }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded text-[10.5px] font-bold ${statusTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search Bar & Bulk Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-slate-300 rounded p-3 shadow-2xs">
        {/* Bulk Action Controls */}
        <div className="flex items-center gap-2">
          <select
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-700 font-medium cursor-pointer"
          >
            <option value="">Bulk Actions</option>
            {statusTab === 'trash' ? (
              <>
                <option value="restore">Restore Selected</option>
                <option value="delete">Delete Permanently</option>
              </>
            ) : (
              <>
                <option value="publish">Mark as Published</option>
                <option value="draft">Move to Draft</option>
                <option value="trash">Move to Trash</option>
              </>
            )}
          </select>
          <button
            type="button"
            onClick={handleApplyBulkAction}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded transition cursor-pointer"
          >
            Apply
          </button>
          {/* Per Page Quick Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 border border-slate-300 rounded px-1.5 py-0.5 text-xs text-slate-600">
            <span className="text-[11px] font-medium text-slate-500">Per page:</span>
            {[15, 50, 100, 200, 500, 1000].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setLimit(num);
                  setPage(1);
                }}
                className={`px-1.5 py-0.5 rounded text-[11px] transition cursor-pointer ${
                  limit === num
                    ? 'bg-[#2271b1] text-white font-bold'
                    : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search syllabus by title, post..."
              className="w-56 sm:w-64 pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
            />
            <Search size={14} className="absolute left-2.5 top-2 text-slate-400" />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-[#2271b1] hover:bg-[#135e96] text-white rounded transition cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {/* Table Container */}
      <div className="bg-white border border-slate-300 rounded shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <AdminLoader text="Fetching syllabus posts..." />
          </div>
        ) : syllabuses.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <BookOpen size={36} className="text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No syllabus posts found</h3>
            <p className="text-xs text-slate-500">
              {search ? 'Try adjusting your search criteria' : 'Create your first exam syllabus post now.'}
            </p>
            <Link
              href="/edu-admin/syllabus/create"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2271b1] text-white text-xs font-bold rounded shadow-2xs hover:bg-[#135e96] transition"
            >
              <Plus size={14} />
              <span>Create Syllabus</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#fcfcfc] border-b border-slate-300 text-slate-700 font-bold">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === syllabuses.length && syllabuses.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                    />
                  </th>
                  <th className="py-3 px-2 w-12 text-center text-slate-500">#</th>
                  <th className="py-3 px-3 min-w-[280px]">Syllabus Title &amp; Post</th>
                  <th className="py-3 px-3 min-w-[140px]">Conducting Agency</th>
                  <th className="py-3 px-3 min-w-[110px]">Author</th>
                  <th className="py-3 px-3 min-w-[120px]">Status</th>
                  <th className="py-3 px-3 min-w-[110px]">Date</th>
                  <th className="py-3 px-3 w-28 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {syllabuses.map((s, idx) => {
                  const isChecked = selectedIds.includes(s._id);
                  const isUpdating = updatingId === s._id;
                  const itemNum = (page - 1) * limit + idx + 1;

                  return (
                    <tr
                      key={s._id}
                      className={`hover:bg-slate-50/80 transition-colors ${isChecked ? 'bg-blue-50/50' : ''
                        }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center align-top">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(s._id)}
                          className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1] mt-1"
                        />
                      </td>

                      {/* Number */}
                      <td className="py-3 px-2 text-center align-top text-slate-400 font-mono text-[11px] pt-3.5">
                        {itemNum}
                      </td>

                      {/* Title & Meta */}
                      <td className="py-3 px-3 align-top">
                        <div className="space-y-1">
                          <Link
                            href={`/edu-admin/syllabus/edit/${s._id}`}
                            className="font-bold text-slate-900 hover:text-[#2271b1] transition leading-snug line-clamp-2 block"
                          >
                            {s.title}
                          </Link>

                          {/* Quick details badge */}
                          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-500">
                            {s.post && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                📋 {s.post}
                              </span>
                            )}
                            {s.total_tiers && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium border border-indigo-100">
                                🎯 {s.total_tiers}
                              </span>
                            )}
                            {getEffectiveSyllabusDownloadUrl(s) && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium border border-emerald-100">
                                📥 PDF Attached
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Conducting Agency */}
                      <td className="py-3 px-3 align-top">
                        <span className="font-medium text-slate-700">
                          {s.dept || s.conducting_authority || '—'}
                        </span>
                      </td>

                      {/* Author */}
                      <td className="py-3 px-3 align-top">
                        <span className="text-slate-600">
                          {s.author?.name || s.author?.nicename || 'Admin'}
                        </span>
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-3 px-3 align-top">
                        <select
                          value={s.status || 'publish'}
                          disabled={isUpdating}
                          onChange={(e) => handleStatusChange(s._id, e.target.value, s.title)}
                          className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer outline-hidden ${s.status === 'publish'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : s.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : s.status === 'trash'
                                ? 'bg-rose-50 text-rose-800 border-rose-200'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                        >
                          <option value="publish">Published</option>
                          <option value="draft">Draft</option>
                          <option value="pending">Pending</option>
                          <option value="trash">Trash</option>
                        </select>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-3 align-top text-slate-500 whitespace-nowrap">
                        <span className="block text-slate-700 font-medium">
                          {formatDate(s.createdAt || s.created_at)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatTimeAgo(s.createdAt || s.created_at)}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-3 px-3 align-top text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          {statusTab === 'trash' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRestore(s._id, s.title)}
                                className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded transition cursor-pointer"
                                title="Restore"
                              >
                                <RefreshCw size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenDelete(s)}
                                className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition cursor-pointer"
                                title="Delete Permanently"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          ) : (
                            <>
                              <Link
                                href={`/edu-admin/syllabus/edit/${s._id}`}
                                className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                                title="Edit Syllabus Post"
                              >
                                <Edit size={14} />
                              </Link>
                              <Link
                                href={`/syllabus/${s.slug}`}
                                target="_blank"
                                className="p-1.5 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded transition"
                                title="View Public Page"
                              >
                                <ExternalLink size={14} />
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleOpenDelete(s)}
                                className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded transition cursor-pointer"
                                title="Move to Trash"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {total > 0 && (
          <div className="px-4 py-3 bg-[#fcfcfc] border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div>
              Showing <span className="font-bold">{(page - 1) * limit + 1}</span> to{' '}
              <span className="font-bold">{Math.min(page * limit, total)}</span> of{' '}
              <span className="font-bold">{total}</span> syllabus posts
            </div>

            {/* Per-Page Selector in Footer */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 text-[11px] font-medium">Rows:</span>
              <div className="flex items-center gap-1">
                {[15, 50, 100, 200, 500, 1000].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setLimit(num);
                      setPage(1);
                    }}
                    className={`px-2 py-0.5 rounded text-xs transition cursor-pointer ${
                      limit === num
                        ? 'bg-[#2271b1] text-white font-bold shadow-2xs'
                        : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-300'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page <= 1}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1"
              >
                <ChevronLeft size={13} />
                <span>Prev</span>
              </button>
              <span className="px-2 font-medium">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(p + 1, pages))}
                disabled={page >= pages}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete / Trash Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: '', isBulk: false, isLoading: false })}
        onConfirm={handleConfirmDelete}
        isLoading={deleteModal.isLoading}
        title={deleteModal.isPermanent ? 'Delete Syllabus Permanently?' : 'Move Syllabus to Trash?'}
        itemName={deleteModal.title}
        description={
          deleteModal.isPermanent
            ? 'This action cannot be undone. The syllabus post and all its section data will be permanently removed from the database.'
            : 'Are you sure you want to move this syllabus to trash? You can restore it later from the Trashed tab.'
        }
        confirmText={deleteModal.isPermanent ? 'Delete Permanently' : 'Move to Trash'}
      />
    </div>
  );
}

