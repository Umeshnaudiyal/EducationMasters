'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Landmark,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  X,
  ExternalLink,
  Briefcase,
  BookOpen,
  Building2,
  SlidersHorizontal,
  Ticket,
  BarChart3,
  FileText,
  Newspaper,
  GraduationCap,
  CalendarDays,
} from 'lucide-react';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getImageUrl } from '@/utils/image';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

export default function StatesListPage() {
  const router = useRouter();
  const { data: session } = useSession();

  // Data states
  const [states, setStates] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(true);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  // Bulk Actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Delete Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Notifications & Action Dropdown
  const [serverMessage, setServerMessage] = useState(null);
  const [actionMenu, setActionMenu] = useState(null); // { stateItem, top, right, openUp }
  const actionMenuRef = useRef(null);

  useEffect(() => {
    if (!actionMenu) return undefined;
    const handleDismiss = (e) => {
      if (actionMenuRef.current && actionMenuRef.current.contains(e.target)) return;
      setActionMenu(null);
    };
    const handleClose = () => setActionMenu(null);
    const handleKey = (e) => {
      if (e.key === 'Escape') setActionMenu(null);
    };
    document.addEventListener('mousedown', handleDismiss);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('resize', handleClose);
    return () => {
      document.removeEventListener('mousedown', handleDismiss);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('resize', handleClose);
    };
  }, [actionMenu]);

  const handleToggleActionMenu = (e, stateItem) => {
    e.stopPropagation();
    if (actionMenu?.stateItem?._id === stateItem._id) {
      setActionMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuEstimatedHeight = 365;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuEstimatedHeight && rect.top > spaceBelow;
    setActionMenu({
      stateItem,
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      right: Math.max(12, window.innerWidth - rect.right),
      openUp,
    });
  };

  const getActiveToken = useCallback(() => {
    return getAuthToken(session);
  }, [session]);

  // Fetch States
  const fetchStates = useCallback(async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search: activeSearch,
      });

      const token = getActiveToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/states?${query.toString()}`, {
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();

      if (data.success) {
        setStates(data.data || []);
        setTotal(data.total || 0);
        setPages(data.pages || Math.ceil((data.total || 0) / limit) || 1);
      } else {
        setServerMessage({ type: 'error', text: data.message || 'Failed to load states list' });
      }
    } catch (err) {
      console.error('Error fetching states:', err);
      setServerMessage({ type: 'error', text: 'Error connecting to server. Please try again.' });
    } finally {
      setLoading(false);
    }
  }, [page, limit, activeSearch, getActiveToken]);

  useEffect(() => {
    fetchStates();
  }, [fetchStates]);

  // Search trigger
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setActiveSearch(searchTerm.trim());
    setPage(1);
    setSelectedIds([]);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setActiveSearch('');
    setPage(1);
    setSelectedIds([]);
  };

  // Selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(states.map((s) => s._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Bulk Delete
  const handleApplyBulkAction = async () => {
    if (!bulkAction) return;
    if (selectedIds.length === 0) {
      alert('Please select at least one state to apply bulk action.');
      return;
    }

    if (bulkAction === 'delete') {
      if (!confirm(`Are you sure you want to delete ${selectedIds.length} selected states?`)) {
        return;
      }

      try {
        setBulkLoading(true);
        const token = getActiveToken();
        const res = await fetch(`${BACKEND_URL}/apis/v1/states/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action: 'delete', ids: selectedIds }),
        });
        const data = await res.json();

        if (data.success) {
          const msg = `Successfully deleted ${selectedIds.length} states`;
          setServerMessage({ type: 'success', text: msg });
          toast.success(msg);
          setSelectedIds([]);
          setBulkAction('');
          fetchStates();
        } else {
          const errMsg = data.message || 'Failed to perform bulk action';
          setServerMessage({ type: 'error', text: errMsg });
          toast.error(errMsg);
        }
      } catch (err) {
        console.error('Bulk delete error:', err);
        const errMsg = 'Network error during bulk delete';
        setServerMessage({ type: 'error', text: errMsg });
        toast.error(errMsg);
      } finally {
        setBulkLoading(false);
      }
    }
  };

  // Single Delete
  const handleDeleteClick = (item) => {
    setItemToDelete(item);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete?._id) return;

    try {
      setDeleting(true);
      const token = getActiveToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/states/${itemToDelete._id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();

      if (data.success) {
        const msg = `State "${itemToDelete.name}" deleted successfully.`;
        setServerMessage({ type: 'success', text: msg });
        toast.success(msg);
        setDeleteModalOpen(false);
        setItemToDelete(null);
        setSelectedIds((prev) => prev.filter((id) => id !== itemToDelete._id));
        fetchStates();
      } else {
        const errMsg = data.message || 'Failed to delete state.';
        setServerMessage({ type: 'error', text: errMsg });
        toast.error(errMsg);
      }
    } catch (err) {
      console.error('Delete error:', err);
      const errMsg = 'Error connecting to server to delete state.';
      setServerMessage({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setDeleting(false);
    }
  };

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="w-full space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Landmark size={24} className="text-[#2271b1]" />
            <span>States Management</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {total} {total === 1 ? 'State' : 'States'}
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage Indian states, administrative information, capital, leadership details, and comprehensive study guides.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/edu-admin/states/create"
            className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus size={15} />
            <span>Add New State</span>
          </Link>
        </div>
      </div>

      {/* Alert Notifications */}
      {serverMessage && (
        <div
          className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs sm:text-sm animate-in fade-in duration-200 ${
            serverMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {serverMessage.type === 'success' ? (
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 font-medium">{serverMessage.text}</div>
          <button
            type="button"
            onClick={() => setServerMessage(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filter, Bulk Actions & Search Toolbar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Bulk Actions */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#2271b1]"
          >
            <option value="">Bulk actions</option>
            <option value="delete">Delete Selected</option>
          </select>
          <button
            type="button"
            onClick={handleApplyBulkAction}
            disabled={bulkLoading || !bulkAction || selectedIds.length === 0}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
          >
            {bulkLoading && <Loader2 size={12} className="animate-spin" />}
            <span>Apply</span>
          </button>
          {selectedIds.length > 0 && (
            <span className="text-xs text-slate-500 font-medium">
              ({selectedIds.length} selected)
            </span>
          )}
        </div>

        {/* Right: Search & Refresh */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search states, capital, CM..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
            />
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            {searchTerm && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                title="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={() => fetchStates()}
            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg border border-slate-300 transition-colors cursor-pointer shrink-0"
            title="Refresh List"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Full-Width States Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={states.length > 0 && selectedIds.length === states.length}
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-2 w-10 text-center text-slate-400 font-semibold">#</th>
                <th className="py-3 px-2 w-14 text-center">Image</th>
                <th className="py-3 px-3 min-w-[160px]">State Name</th>
                <th className="py-3 px-3 min-w-[120px]">Slug</th>
                <th className="py-3 px-3 min-w-[90px]">State No.</th>
                <th className="py-3 px-3 min-w-[120px]">Capital</th>
                <th className="py-3 px-3 min-w-[140px]">Chief Minister</th>
                <th className="py-3 px-3 min-w-[140px]">Governor</th>
                <th className="py-3 px-3 w-32 text-right pr-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-500">
                    <Loader2 size={24} className="animate-spin text-[#2271b1] mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700">Loading states...</p>
                  </td>
                </tr>
              ) : states.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-500">
                    <Landmark size={36} className="text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-700 mb-1">No states found</p>
                    <p className="text-xs text-slate-400 mb-4 max-w-sm mx-auto">
                      {activeSearch
                        ? `No results match your search "${activeSearch}". Try a different keyword.`
                        : 'Get started by creating the first state in your database.'}
                    </p>
                    <Link
                      href="/edu-admin/states/create"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-lg text-xs font-semibold shadow-2xs"
                    >
                      <Plus size={14} />
                      <span>Add New State</span>
                    </Link>
                  </td>
                </tr>
              ) : (
                states.map((item, index) => {
                  const isChecked = selectedIds.includes(item._id);
                  const rowNum = (page - 1) * limit + index + 1;
                  const thumbUrl = item.image ? getImageUrl(item.image) : null;

                  return (
                    <tr
                      key={item._id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isChecked ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      {/* Selection Checkbox */}
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectOne(item._id)}
                          className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1] cursor-pointer"
                        />
                      </td>

                      {/* Row Index */}
                      <td className="py-3 px-2 text-center text-slate-400 font-mono text-[11px]">
                        {rowNum}
                      </td>

                      {/* Thumbnail */}
                      <td className="py-3 px-2 text-center">
                        <div className="w-9 h-9 rounded border border-slate-200 bg-white flex items-center justify-center overflow-hidden mx-auto shadow-2xs">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={item.name}
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <ImageIcon size={14} className="text-slate-300" />
                          )}
                        </div>
                      </td>

                      {/* State Name */}
                      <td className="py-3 px-3">
                        <Link
                          href={`/edu-admin/states/edit/${item._id}`}
                          className="font-bold text-slate-900 hover:text-[#2271b1] transition-colors flex items-center gap-1.5"
                        >
                          <span>{item.name}</span>
                        </Link>
                        {item.land_area && (
                          <span className="text-[10px] text-slate-400 block font-normal">
                            Area: {item.land_area}
                          </span>
                        )}
                      </td>

                      {/* Slug */}
                      <td className="py-3 px-3">
                        <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {item.slug}
                        </span>
                      </td>

                      {/* State Number */}
                      <td className="py-3 px-3 text-slate-700">
                        {item.state_number ? (
                          <span className="font-semibold text-slate-800 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-[11px]">
                            {item.state_number}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Capital */}
                      <td className="py-3 px-3 text-slate-700 font-medium">
                        {item.capital || <span className="text-slate-400">—</span>}
                      </td>

                      {/* Chief Minister */}
                      <td className="py-3 px-3 text-slate-700">
                        {item.chief_minister || <span className="text-slate-400">—</span>}
                      </td>

                      {/* Governor */}
                      <td className="py-3 px-3 text-slate-700">
                        {item.governor || <span className="text-slate-400">—</span>}
                      </td>

                      {/* Actions Dropdown Trigger */}
                      <td className="py-3 px-3 text-right pr-4">
                        <div className="inline-flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => handleToggleActionMenu(e, item)}
                            aria-haspopup="menu"
                            aria-expanded={actionMenu?.stateItem?._id === item._id}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                              actionMenu?.stateItem?._id === item._id
                                ? 'bg-[#2271b1] border-[#2271b1] text-white shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 shadow-2xs'
                            }`}
                          >
                            <SlidersHorizontal size={13} />
                            <span>Actions</span>
                            <ChevronDown
                              size={13}
                              className={`transition-transform ${
                                actionMenu?.stateItem?._id === item._id ? 'rotate-180 text-white' : 'text-slate-400'
                              }`}
                            />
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

        {/* Pagination Footer */}
        {total > 0 && (
          <div className="p-4 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-500 font-medium">
              Showing <span className="font-semibold text-slate-800">{startItem}</span> to{' '}
              <span className="font-semibold text-slate-800">{endItem}</span> of{' '}
              <span className="font-semibold text-slate-800">{total}</span> results
            </div>

            {pages > 1 && (
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed border-r border-slate-200 transition-colors"
                  title="Previous page"
                >
                  <ChevronLeft size={14} />
                </button>

                {Array.from({ length: pages }, (_, i) => i + 1).map((num) => {
                  const isCurrent = num === page;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setPage(num)}
                      className={`px-3 py-1.5 border-r border-slate-200 last:border-r-0 font-semibold transition-colors ${
                        isCurrent
                          ? 'bg-[#2271b1] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  title="Next page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Professional Floating Actions Dropdown Menu */}
      {actionMenu?.stateItem && (
        <div
          ref={actionMenuRef}
          role="menu"
          style={{
            top: `${actionMenu.top}px`,
            right: `${actionMenu.right}px`,
            transform: actionMenu.openUp ? 'translateY(-100%)' : 'none',
          }}
          className="fixed z-[70] w-72 bg-white rounded-2xl border border-slate-200/95 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.28)] overflow-hidden py-1.5 animate-in fade-in duration-100"
        >
          <div className="px-3.5 py-2 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">
                {actionMenu.stateItem.name}
              </div>
              <div className="text-[10px] text-slate-400 font-mono truncate">
                /{actionMenu.stateItem.slug}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActionMenu(null)}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
              aria-label="Close actions menu"
            >
              <X size={13} />
            </button>
          </div>

          <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Update Content Sections
          </div>

          <div className="px-1.5 space-y-0.5 max-h-[340px] overflow-y-auto">
            {[
              {
                label: 'State Overview Content',
                subtitle: 'Profile, capital, about & overview SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=general`,
                icon: Landmark,
                badgeCls: 'bg-sky-50 text-sky-600 border-sky-200/80',
              },
              {
                label: 'Jobs State Page Content',
                subtitle: 'Featured image, top/bottom editors & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=jobs`,
                icon: Briefcase,
                badgeCls: 'bg-blue-50 text-blue-600 border-blue-200/80',
              },
              {
                label: 'Admit Cards Content & SEO',
                subtitle: 'Featured image, top/bottom editors & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=admit_cards`,
                icon: Ticket,
                badgeCls: 'bg-indigo-50 text-indigo-600 border-indigo-200/80',
              },
              {
                label: 'Results Page Content & SEO',
                subtitle: 'Featured image, top/bottom editors & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=results`,
                icon: BarChart3,
                badgeCls: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
              },
              {
                label: 'State MCQ Page Content',
                subtitle: 'EN/HI top/bottom editors, image & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=mcq`,
                icon: BookOpen,
                badgeCls: 'bg-orange-50 text-orange-600 border-orange-200/80',
              },
              {
                label: 'Articles Page Content & SEO',
                subtitle: 'Featured image, top/bottom editors & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=articles`,
                icon: FileText,
                badgeCls: 'bg-teal-50 text-teal-600 border-teal-200/80',
              },
              {
                label: 'News Page Content & SEO',
                subtitle: 'Featured image, top/bottom editors & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=news`,
                icon: Newspaper,
                badgeCls: 'bg-rose-50 text-rose-600 border-rose-200/80',
              },
              {
                label: 'Syllabus Page Content & SEO',
                subtitle: 'Featured image, top/bottom editors & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=syllabus`,
                icon: GraduationCap,
                badgeCls: 'bg-cyan-50 text-cyan-600 border-cyan-200/80',
              },
              {
                label: 'Exam Calendar Content & SEO',
                subtitle: 'Schedule top/bottom editors, image & SEO',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=exam_calendar`,
                icon: CalendarDays,
                badgeCls: 'bg-amber-50 text-amber-600 border-amber-200/80',
              },
              {
                label: 'State Institute Content',
                subtitle: 'Institutes directory bottom content',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}?section=institute`,
                icon: Building2,
                badgeCls: 'bg-amber-50 text-amber-700 border-amber-200/80',
              },
              {
                label: 'Edit All Sections',
                subtitle: 'Open complete state editor',
                href: `/edu-admin/states/edit/${actionMenu.stateItem._id}`,
                icon: Edit2,
                badgeCls: 'bg-slate-100 text-slate-600 border-slate-200/80',
              },
            ].map((entry) => {
              const Icon = entry.icon;
              return (
                <Link
                  key={entry.label}
                  href={entry.href}
                  onClick={() => setActionMenu(null)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-50 transition-colors group"
                >
                  <span
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${entry.badgeCls}`}
                  >
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800 group-hover:text-[#2271b1] transition-colors">
                      {entry.label}
                    </div>
                    <div className="text-[10.5px] text-slate-400 truncate">{entry.subtitle}</div>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="my-1.5 border-t border-slate-100" />

          <div className="px-2.5 py-1 flex items-center gap-1.5">
            <a
              href={`/state/${actionMenu.stateItem.slug}/jobs`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setActionMenu(null)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-50/80 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition-colors"
            >
              <ExternalLink size={11} />
              <span>View Jobs</span>
            </a>
            <a
              href={`/institutes/${actionMenu.stateItem.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setActionMenu(null)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-orange-50/80 hover:bg-orange-100 text-orange-700 text-[11px] font-semibold transition-colors"
            >
              <ExternalLink size={11} />
              <span>View Institutes</span>
            </a>
          </div>

          <div className="my-1.5 border-t border-slate-100" />

          <div className="px-1.5">
            <button
              type="button"
              onClick={() => {
                const target = actionMenu.stateItem;
                setActionMenu(null);
                handleDeleteClick(target);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
            >
              <span className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 size={14} />
              </span>
              <span className="text-xs font-semibold">Delete State</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && (
        <DeleteConfirmModal
          isOpen={deleteModalOpen}
          onClose={() => {
            setDeleteModalOpen(false);
            setItemToDelete(null);
          }}
          onConfirm={confirmDelete}
          title="Delete State"
          description={`Are you sure you want to delete "${itemToDelete?.name}"? This action cannot be undone.`}
          itemName={itemToDelete?.name}
          confirmText="Delete State"
          type="danger"
          isLoading={deleting}
        />
      )}
    </div>
  );
}
