'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Star,
  Search,
  Trash2,
  Check,
  AlertCircle,
  RefreshCw,
  X,
  Sparkles,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  MessageSquare,
  Building2,
  Filter,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';

export default function InstituteReviewsAdminPage() {
  const { data: session } = useSession();

  const [reviews, setReviews] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [limit, setLimit] = useState(20);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  // Delete modal state
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isLoading: false,
  });

  // Toast Alerts
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });

      if (statusFilter && statusFilter !== 'all') {
        queryParams.set('status', statusFilter);
      }

      if (search.trim()) {
        queryParams.set('search', search.trim());
      }

      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-reviews?${queryParams}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) throw new Error('Failed to fetch reviews');
      const data = await res.json();
      setReviews(data.data || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      console.error('Fetch reviews error:', err);
      showToast('Could not load reviews', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, search, session]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-reviews/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error('Failed to update review status');
      showToast(`Review status updated to ${newStatus}`);
      fetchReviews();
    } catch (err) {
      showToast(err.message || 'Failed to update review', 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.id) return;
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-reviews/${deleteModal.id}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) throw new Error('Failed to delete review');
      showToast('Review permanently deleted');
      setDeleteModal({ isOpen: false, id: null, title: '', isLoading: false });
      fetchReviews();
    } catch (err) {
      showToast(err.message || 'Failed to delete review', 'error');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(total, (page - 1) * limit + reviews.length);

  const pageNumbers = React.useMemo(() => {
    const totalP = Math.max(1, pages);
    const maxButtons = 5;
    let start = Math.max(1, page - Math.floor(maxButtons / 2));
    let end = Math.min(totalP, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(1, end - maxButtons + 1);
    }
    const nums = [];
    for (let i = start; i <= end; i += 1) {
      nums.push(i);
    }
    return nums;
  }, [page, pages]);

  return (
    <div className="w-full min-h-[calc(100vh-88px)] flex flex-col gap-3">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-2.5 rounded shadow-lg text-xs font-semibold text-white transition-all ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle size={15} /> : <Check size={15} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Breadcrumb & Compact Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white px-4 py-3 rounded-lg border border-slate-200 shadow-2xs shrink-0">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-0.5">
            <Link href="/edu-admin" className="hover:text-blue-600">
              Dashboard
            </Link>
            <span>/</span>
            <Link href="/edu-admin/institutes" className="hover:text-blue-600">
              Institutes
            </Link>
            <span>/</span>
            <span className="text-slate-700 font-semibold">Student Reviews</span>
          </div>
          <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Star size={18} className="text-amber-500 fill-amber-400" />
            <span>Institute Student Reviews</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {total} Total
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Manage, approve, and moderate student ratings and testimonials across all coaching academies.
          </p>
        </div>

        <button
          onClick={fetchReviews}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white px-4 py-2.5 rounded-lg border border-slate-200 shadow-2xs shrink-0">
        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['all', 'published', 'pending', 'rejected', 'trash'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search & Rows Per Page */}
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search reviews or student..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:border-blue-600"
              />
              <Search size={14} className="absolute left-2.5 top-2 text-slate-400" />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setSearch('');
                    setPage(1);
                  }}
                  className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-md text-xs font-semibold shadow-2xs cursor-pointer"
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
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 font-medium focus:outline-none focus:border-blue-600"
            aria-label="Reviews per page"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>
      </div>

      {/* Full-Width & Full-Height Table Container */}
      <div className="flex-1 flex flex-col justify-between bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden min-h-0">
        {loading ? (
          <div className="flex-1 flex items-center justify-center py-16">
            <AdminLoader />
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-16 px-4 space-y-2">
            <MessageSquare size={36} className="text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No reviews found</p>
            <p className="text-xs text-slate-500">
              {search ? 'Try adjusting your search criteria.' : 'No student reviews in this category yet.'}
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead className="bg-[#f6f7f7] text-[11px] font-bold text-slate-700 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 border-r border-slate-200">Institute</th>
                  <th className="py-3 px-4 border-r border-slate-200">Reviewer</th>
                  <th className="py-3 px-4 border-r border-slate-200">Rating</th>
                  <th className="py-3 px-4 border-r border-slate-200">Feedback / Comment</th>
                  <th className="py-3 px-4 border-r border-slate-200">Status</th>
                  <th className="py-3 px-4 border-r border-slate-200">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reviews.map((rev) => {
                  const inst = rev.institute || {};
                  return (
                    <tr key={rev._id} className="hover:bg-slate-50/70 transition-colors border-b border-slate-200">
                      <td className="py-3 px-4 align-top font-semibold text-slate-900 min-w-[180px] max-w-[260px] border-r border-slate-200">
                        {inst.slug ? (
                          <Link
                            href={`/institute/${inst.slug}`}
                            target="_blank"
                            className="text-blue-600 hover:underline flex items-center gap-1.5"
                            title={inst.name}
                          >
                            <Building2 size={13} className="shrink-0 text-slate-400" />
                            <span className="truncate">{inst.name || 'View Institute'}</span>
                            <ExternalLink size={10} className="shrink-0" />
                          </Link>
                        ) : (
                          <span className="text-slate-500 truncate block">{inst.name || 'Unknown'}</span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top min-w-[170px] max-w-[240px] border-r border-slate-200">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-900 flex items-center gap-1 flex-wrap">
                            <span>{rev.name}</span>
                            {rev.is_verified && (
                              <span className="inline-flex items-center gap-0.5 text-[9px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded-full border border-emerald-200">
                                <CheckCircle2 size={9} />
                                Verified
                              </span>
                            )}
                          </div>
                          {rev.email && (
                            <span className="text-[11px] text-slate-400 block truncate">{rev.email}</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap border-r border-slate-200">
                        <div className="flex items-center gap-1 font-bold text-slate-900">
                          <span className="text-amber-500 flex items-center">
                            <Star size={13} className="fill-amber-400 text-amber-400" />
                          </span>
                          <span>{rev.rating}.0</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top min-w-[260px] border-r border-slate-200">
                        <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">
                          {rev.comment}
                        </p>
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap border-r border-slate-200">
                        <span
                          className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border ${
                            rev.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : rev.status === 'pending'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : rev.status === 'rejected'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}
                        >
                          {rev.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap text-slate-500 text-[11px] border-r border-slate-200">
                        {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {rev.status !== 'published' && (
                            <button
                              onClick={() => handleStatusChange(rev._id, 'published')}
                              className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded text-[11px] font-semibold cursor-pointer"
                              title="Approve & Publish Review"
                            >
                              Approve
                            </button>
                          )}

                          {rev.status !== 'rejected' && (
                            <button
                              onClick={() => handleStatusChange(rev._id, 'rejected')}
                              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 rounded text-[11px] font-semibold cursor-pointer"
                              title="Reject Review"
                            >
                              Reject
                            </button>
                          )}

                          <button
                            onClick={() =>
                              setDeleteModal({
                                isOpen: true,
                                id: rev._id,
                                title: `review by "${rev.name}"`,
                                isLoading: false,
                              })
                            }
                            className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            title="Delete Permanently"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Always-Visible Full Pagination Footer */}
        <div className="px-4 py-2.5 bg-[#f6f7f7] border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{' '}
              <strong>{total}</strong> reviews
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(1)}
              className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold cursor-pointer"
              title="First page"
            >
              «
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Previous page"
            >
              <ChevronLeft size={14} />
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`min-w-[26px] px-2 py-1 rounded border text-[11px] font-bold cursor-pointer transition-colors ${
                  page === num
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {num}
              </button>
            ))}

            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              className="p-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Next page"
            >
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage(pages)}
              className="px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] font-semibold cursor-pointer"
              title="Last page"
            >
              »
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        title={deleteModal.title}
        onClose={() => setDeleteModal({ isOpen: false, id: null, title: '', isLoading: false })}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteModal.isLoading}
      />
    </div>
  );
}

