'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Search,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  User as UserIcon,
  RotateCcw,
  ShieldAlert,
  ExternalLink,
  Globe,
  RefreshCw,
  Users,
  CheckCircle2,
  XCircle,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';
import { getAuthToken } from '@/utils/auth';
import { formatDate } from '@/utils/date';
import { getImageUrl } from '@/utils/image';

const PAGE_SIZE = 10;

function getPaginationItems(current, total) {
  if (!total || total <= 1) return [1];
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 4) {
    return [1, 2, 3, 4, 5, '...', total];
  }
  if (current >= total - 3) {
    return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, '...', current - 1, current, current + 1, '...', total];
}

function UserAvatarThumbnail({ user }) {
  const [imgError, setImgError] = useState(false);

  let fullUrl = null;
  if (user?.image && !imgError) {
    fullUrl = getImageUrl(user.image, null);
  }

  if (fullUrl && !imgError) {
    return (
      <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 shrink-0 overflow-hidden flex items-center justify-center shadow-2xs">
        <img
          src={fullUrl}
          alt=""
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  // Classic WordPress-style avatar silhouette
  return (
    <div className="w-9 h-9 rounded-full bg-slate-200 border border-slate-300 shrink-0 flex items-center justify-center text-slate-400">
      <UserIcon size={20} className="text-slate-400" />
    </div>
  );
}

export default function RegisteredUsersManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();

  const userRole = (session?.user?.role || '').toLowerCase();
  const isAdmin = userRole === 'admin' || userRole === 'superadmin';

  const initialTab = searchParams.get('tab') || 'all';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);
  const initialSearch = searchParams.get('search') || '';
  const initialProvider = searchParams.get('provider') || '';

  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialSearch);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [providerFilter, setProviderFilter] = useState(initialProvider);

  const [stats, setStats] = useState({
    all: 0,
    endUsers: 0,
    registered: {
      all: 0,
      active: 0,
      inactive: 0,
      google: 0,
      trashed: 0,
    },
  });

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [updatingRow, setUpdatingRow] = useState({ id: null, field: null });
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isTrash: false,
    isBulk: false,
    isLoading: false,
  });

  const showToast = (message, type = 'success') => {
    if (type === 'error') {
      toast.error(message);
    } else if (type === 'warning') {
      toast.warning(message);
    } else if (type === 'info') {
      toast.info(message);
    } else {
      toast.success(message);
    }
  };

  const getAuthHeaders = () => {
    const token = getAuthToken(session);
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (session?.user?.id) {
      headers['x-user-id'] = session.user.id;
    }
    if (session?.user?.email) {
      headers['x-user-email'] = session.user.email;
    }
    return headers;
  };

  const fetchRegisteredUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setLoading(true);

      const params = {
        page: page.toString(),
        limit: String(PAGE_SIZE),
        role: 'user', // strictly only registered end users
        search: search.trim(),
      };

      if (activeTab === 'active') {
        params.status = 'active';
      } else if (activeTab === 'inactive') {
        params.status = 'inactive';
      } else if (activeTab === 'trash') {
        params.role = 'trash';
      } else if (activeTab === 'google') {
        params.provider = 'google';
      } else if (activeTab === 'local') {
        params.provider = 'local';
      }

      if (providerFilter && activeTab !== 'google' && activeTab !== 'local') {
        params.provider = providerFilter;
      }

      const queryParams = new URLSearchParams(params);

      const token = getAuthToken(session);
      const headers = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (session?.user?.id) {
        headers['x-user-id'] = session.user.id;
      }
      if (session?.user?.email) {
        headers['x-user-email'] = session.user.email;
      }

      const res = await fetch(`${BACKEND_URL}/apis/v1/users?${queryParams}`, {
        headers,
        cache: 'no-store',
      });
      const data = await res.json();

      if (data.success) {
        setUsers(data.data || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
        if (data.stats) {
          setStats(data.stats);
        }
      } else if (res.status === 403 || res.status === 401) {
        showToast(data.message || 'Access denied: Admin privileges required', 'error');
      }
    } catch (err) {
      console.error('Error fetching registered users:', err);
      showToast('Failed to load registered users', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, activeTab, search, providerFilter, isAdmin, session]);

  useEffect(() => {
    if (isAdmin) {
      fetchRegisteredUsers();
    }
  }, [fetchRegisteredUsers, isAdmin]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRegisteredUsers();
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(users.map((u) => u._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkApply = async () => {
    if (!bulkAction) {
      showToast('Please select a bulk action', 'error');
      return;
    }
    if (selectedIds.length === 0) {
      showToast('No users selected', 'error');
      return;
    }

    if (bulkAction === 'trash' || bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        title: `${selectedIds.length} selected user(s)`,
        isTrash: bulkAction === 'delete',
        isBulk: true,
        isLoading: false,
      });
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/users/bulk`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ action: bulkAction, ids: selectedIds }),
      });

      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Bulk action executed successfully');
        setSelectedIds([]);
        setBulkAction('');
        fetchRegisteredUsers();
      } else {
        showToast(data.message || 'Bulk action failed', 'error');
      }
    } catch (err) {
      console.error('Error in bulk action:', err);
      showToast('Error applying bulk action', 'error');
    }
  };

  const openDeleteModal = (id, name, isTrash = false) => {
    setDeleteModal({
      isOpen: true,
      id,
      title: name,
      isTrash,
      isBulk: false,
      isLoading: false,
    });
  };

  const handleConfirmDelete = async () => {
    setDeleteModal((prev) => ({ ...prev, isLoading: true }));
    try {
      if (deleteModal.isBulk) {
        const actionParam = deleteModal.isTrash ? 'delete' : 'trash';
        const res = await fetch(`${BACKEND_URL}/apis/v1/users/bulk`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ action: actionParam, ids: selectedIds }),
        });
        const data = await res.json();
        if (data.success) {
          showToast(data.message || 'Bulk action executed successfully');
          setSelectedIds([]);
          setBulkAction('');
          fetchRegisteredUsers();
        } else {
          showToast(data.message || 'Bulk action failed', 'error');
        }
      } else if (deleteModal.id) {
        const url = deleteModal.isTrash
          ? `${BACKEND_URL}/apis/v1/users/${deleteModal.id}?permanent=true`
          : `${BACKEND_URL}/apis/v1/users/${deleteModal.id}`;

        const res = await fetch(url, { method: 'DELETE', headers: getAuthHeaders() });
        const data = await res.json();

        if (data.success) {
          showToast(data.message || 'User removed successfully');
          fetchRegisteredUsers();
        } else {
          showToast(data.message || 'Operation failed', 'error');
        }
      }
      setDeleteModal({ isOpen: false, id: null, title: '', isTrash: false, isBulk: false, isLoading: false });
    } catch (err) {
      console.error('Error deleting user:', err);
      showToast('Error deleting user', 'error');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const handleRestore = async (id) => {
    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/users/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ active: 1, deleted_at: null }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('User activated successfully');
        fetchRegisteredUsers();
      } else {
        showToast(data.message || 'Failed to activate user', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to activate user', 'error');
    }
  };

  const handleStatusChange = async (userId, newActive, userName) => {
    setUpdatingRow({ id: userId, field: 'status' });
    const prevUsers = [...users];
    const activeNum = Number(newActive);

    // Optimistic UI update
    setUsers((prev) =>
      prev.map((u) =>
        u._id === userId
          ? { ...u, active: activeNum, deleted_at: activeNum === 1 ? null : (u.deleted_at || new Date().toISOString()) }
          : u
      )
    );

    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/users/${userId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          active: activeNum,
          deleted_at: activeNum === 1 ? null : new Date().toISOString(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`User ${activeNum === 1 ? 'Activated' : 'Deactivated'} successfully`);
        fetchRegisteredUsers();
      } else {
        setUsers(prevUsers);
        showToast(data.message || 'Failed to update status', 'error');
      }
    } catch (err) {
      console.error('Error updating user status:', err);
      setUsers(prevUsers);
      showToast('Failed to update status', 'error');
    } finally {
      setUpdatingRow({ id: null, field: null });
    }
  };

  const formatRelativeTime = (dateInput, fallback = 'recently') => {
    if (!dateInput) return fallback;
    try {
      let date;
      if (dateInput instanceof Date) {
        date = dateInput;
      } else if (typeof dateInput === 'string' && /^[0-9a-fA-F]{24}$/.test(dateInput)) {
        const timestamp = parseInt(dateInput.substring(0, 8), 16) * 1000;
        date = new Date(timestamp);
      } else {
        date = new Date(dateInput);
      }

      if (isNaN(date.getTime())) return fallback;

      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffInSeconds < 0 || diffInSeconds < 60) return 'just now';

      const diffInMinutes = Math.floor(diffInSeconds / 60);
      if (diffInMinutes === 1) return '1 min ago';
      if (diffInMinutes < 60) return `${diffInMinutes} mins ago`;

      const diffInHours = Math.floor(diffInMinutes / 60);
      if (diffInHours === 1) return '1 hour ago';
      if (diffInHours < 24) return `${diffInHours} hours ago`;

      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays === 1) return 'yesterday';
      if (diffInDays < 7) return `${diffInDays} days ago`;

      const diffInWeeks = Math.floor(diffInDays / 7);
      if (diffInWeeks === 1) return '1 week ago';
      if (diffInWeeks < 4) return `${diffInWeeks} weeks ago`;

      const diffInMonths = Math.floor(diffInDays / 30);
      if (diffInMonths === 1) return '1 month ago';
      if (diffInMonths < 12) return `${diffInMonths} months ago`;

      const diffInYears = Math.floor(diffInDays / 365);
      if (diffInYears === 1) return '1 year ago';
      return `${diffInYears} years ago`;
    } catch {
      return fallback;
    }
  };

  const formatDisplayDate = (dateInput, fallback = 'recently') => {
    if (!dateInput) return fallback;
    try {
      let date;
      if (dateInput instanceof Date) {
        date = dateInput;
      } else if (typeof dateInput === 'string' && /^[0-9a-fA-F]{24}$/.test(dateInput)) {
        const timestamp = parseInt(dateInput.substring(0, 8), 16) * 1000;
        date = new Date(timestamp);
      } else {
        date = new Date(dateInput);
      }
      if (isNaN(date.getTime())) return fallback;
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return fallback;
    }
  };

  // Helper to format Registration Path with friendly tag
  const formatPathInfo = (rawPath) => {
    const path = rawPath && typeof rawPath === 'string' && rawPath.trim() ? rawPath.trim() : '/';
    
    let label = path;
    let badgeColor = 'bg-slate-100 text-slate-700 border-slate-200';

    if (path === '/' || path === '') {
      label = '/ (Homepage)';
      badgeColor = 'bg-blue-50 text-blue-700 border-blue-200';
    } else if (path.startsWith('/mock-test')) {
      badgeColor = 'bg-purple-50 text-purple-700 border-purple-200';
    } else if (path.startsWith('/job') || path.startsWith('/jobs')) {
      badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else if (path.startsWith('/category') || path.startsWith('/categories')) {
      badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
    } else if (path.startsWith('/institute') || path.startsWith('/institutes')) {
      badgeColor = 'bg-indigo-50 text-indigo-700 border-indigo-200';
    } else if (path.startsWith('/edu-login')) {
      badgeColor = 'bg-sky-50 text-sky-700 border-sky-200';
    }

    return {
      path,
      label,
      badgeColor,
      isHome: path === '/',
    };
  };

  const tabs = [
    { key: 'all', label: 'All Registered', count: stats.registered?.all || stats.endUsers || total },
    { key: 'active', label: 'Active', count: stats.registered?.active || 0 },
    { key: 'inactive', label: 'Deactivated / Unverified', count: stats.registered?.inactive || 0 },
    { key: 'google', label: 'Google Auth', count: stats.registered?.google || 0 },
    { key: 'trash', label: 'Trashed', count: stats.registered?.trashed || stats.trashed || 0 },
  ];

  if (status === 'loading') {
    return <AdminLoader />;
  }

  if (status === 'authenticated' && !isAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
        <div className="max-w-md w-full bg-white rounded-xl border border-red-100 shadow-sm p-8 flex flex-col items-center">
          <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-500 mb-4 shadow-2xs">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-lg font-bold text-slate-900 mb-2">Access Restricted</h1>
          <p className="text-xs text-slate-600 mb-6 leading-relaxed">
            You do not have administrative permissions to view or manage registered users. Please contact your site administrator if you need access.
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/edu-admin"
              className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-semibold rounded shadow-2xs transition-colors"
            >
              Return to Dashboard
            </Link>
            <Link
              href="/edu-admin/profile"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded border border-slate-300 transition-colors"
            >
              My Profile
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-3 font-sans select-none text-slate-800 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Registered Users</h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              End Users & Students
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/edu-admin/users"
            className="px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-300 rounded hover:bg-slate-50 transition-colors flex items-center gap-1.5 bg-white shadow-2xs"
          >
            <Users size={13} className="text-slate-500" />
            <span>All Staff & Roles</span>
          </Link>
          <button
            onClick={() => fetchRegisteredUsers()}
            title="Refresh List"
            className="p-1.5 text-slate-600 hover:text-[#2271b1] bg-white border border-slate-300 hover:border-[#2271b1] rounded shadow-2xs transition-colors cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Status Filter Counts Tabs */}
      <div className="flex items-center gap-2 text-xs text-slate-600 border-b border-slate-200 pb-2 overflow-x-auto custom-scrollbar">
        {tabs.map((tab, idx) => {
          const isActive = activeTab === tab.key;
          return (
            <React.Fragment key={tab.key}>
              <button
                onClick={() => {
                  setActiveTab(tab.key);
                  setPage(1);
                }}
                className={`hover:text-[#2271b1] transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                  isActive ? 'text-[#2271b1] font-bold' : 'text-slate-600'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-slate-400 font-normal">({tab.count})</span>
              </button>
              {idx < tabs.length - 1 && <span className="text-slate-300">|</span>}
            </React.Fragment>
          );
        })}
      </div>

      {/* Search & Bulk Actions Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Bulk Actions */}
        <div className="flex items-center gap-2">
          <select
            value={bulkAction}
            onChange={(e) => setBulkAction(e.target.value)}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
          >
            <option value="">Bulk Actions</option>
            {activeTab === 'trash' ? (
              <>
                <option value="activate">Restore / Activate</option>
                <option value="delete">Delete Permanently</option>
              </>
            ) : (
              <>
                <option value="activate">Activate</option>
                <option value="deactivate">Deactivate</option>
                <option value="delete">Move to Trash</option>
              </>
            )}
          </select>
          <button
            onClick={handleBulkApply}
            className="px-3 py-1.5 bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#2c3338] text-xs font-semibold rounded border border-[#8c8f94] transition-colors cursor-pointer"
          >
            Apply
          </button>
        </div>

        {/* Search Box */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search Registered Users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2271b1]"
          />
          <button
            type="submit"
            className="px-3 py-1.5 bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#2c3338] text-xs font-semibold rounded border border-[#8c8f94] transition-colors whitespace-nowrap cursor-pointer"
          >
            Search Users
          </button>
        </form>
      </div>

      {/* Users Container: Mobile Cards (block md:hidden) + Desktop Table (hidden md:block) */}
      <div className="bg-white border border-slate-200 rounded shadow-2xs overflow-hidden">
        {/* Mobile View: Touch-Friendly User Cards */}
        <div className="block md:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="py-10 text-center">
              <AdminLoader
                text="Loading Registered Users..."
                subtext="Retrieving student profiles & registration paths"
                minHeight="min-h-[200px]"
              />
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No registered users found.
            </div>
          ) : (
            users.map((user, idx) => {
              const isChecked = selectedIds.includes(user._id);
              const isTrash = activeTab === 'trash' || user.active === 0 || user.deleted_at;
              const pathInfo = formatPathInfo(user.registration_path);
              const isGoogle = user.auth_provider === 'google' || Boolean(user.google_id);

              return (
                <div
                  key={user._id || idx}
                  className={`p-3 space-y-2.5 bg-white ${isChecked ? 'bg-blue-50/50' : ''}`}
                >
                  {/* Top Row: Checkbox + Avatar + Name & Meta */}
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleSelectOne(user._id)}
                      className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1] mt-1 shrink-0"
                    />
                    <UserAvatarThumbnail user={user} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Link
                          href={`/edu-admin/users/edit/${user._id}`}
                          className="font-bold text-[#2271b1] hover:underline text-xs line-clamp-1 block"
                        >
                          {user.name || user.nicename || 'Unnamed Student'}
                        </Link>
                        {isGoogle ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200">
                            Google
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-blue-50 text-blue-600 border border-blue-200">
                            OTP / Direct
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 font-mono mt-0.5 break-all">
                        {user.email}
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5">
                        Joined: {formatRelativeTime(user.createdAt || user.created_at || user._id)}
                      </div>
                    </div>
                  </div>

                  {/* Registered From Path on Mobile */}
                  <div className="pl-6 pt-0.5 text-[11px]">
                    <span className="text-slate-400 text-[10.5px] block mb-0.5">Registered From:</span>
                    <a
                      href={pathInfo.path.startsWith('/') ? pathInfo.path : `/${pathInfo.path}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] border font-mono max-w-full truncate ${pathInfo.badgeColor} hover:underline`}
                    >
                      <Globe size={11} className="shrink-0" />
                      <span className="truncate">{pathInfo.label}</span>
                      <ExternalLink size={10} className="shrink-0 opacity-70" />
                    </a>
                  </div>

                  {/* Phone */}
                  <div className="flex items-center justify-between gap-2 pl-6 pt-1 text-[11px]">
                    <div className="text-slate-500">
                      Phone: <span className="text-slate-700 font-medium">{user.phone ? user.phone : '—'}</span>
                    </div>
                    <span className="text-[10.5px] text-slate-400 font-medium">Role: End User</span>
                  </div>

                  {/* Bottom Row: Status Toggle + Action Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 pl-6">
                    <div className="relative inline-flex items-center">
                      <select
                        value={user.active === 0 || user.deleted_at ? '0' : '1'}
                        disabled={updatingRow.id === user._id && updatingRow.field === 'status'}
                        onChange={(e) =>
                          handleStatusChange(user._id, e.target.value, user.name || user.email)
                        }
                        className={`text-[11px] font-bold rounded px-2 py-0.5 border appearance-none pr-5 ${
                          user.active === 0 || user.deleted_at
                            ? 'bg-slate-100 text-slate-700 border-slate-300'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        }`}
                      >
                        <option value="1">Active</option>
                        <option value="0">Deactivated</option>
                      </select>
                      <ChevronDown size={10} className="absolute right-1 pointer-events-none text-slate-500" />
                    </div>

                    <div className="inline-flex items-center gap-1.5">
                      {isTrash ? (
                        <>
                          <button
                            onClick={() => handleRestore(user._id)}
                            title="Restore User"
                            className="p-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded transition-colors"
                          >
                            <RotateCcw size={12} />
                          </button>
                          <button
                            onClick={() => openDeleteModal(user._id, user.name || user.email, true)}
                            title="Delete Permanently"
                            className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded transition-colors cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      ) : (
                        <>
                          <Link
                            href={`/edu-admin/users/edit/${user._id}`}
                            className="px-2 py-1 bg-[#00a0d2] hover:bg-[#008cb8] text-white font-medium rounded text-xs transition-colors flex items-center gap-1 shadow-2xs"
                          >
                            <Edit2 size={11} />
                            <span>Edit</span>
                          </Link>
                          <button
                            onClick={() => openDeleteModal(user._id, user.name || user.email, false)}
                            className="p-1 bg-[#d63638] hover:bg-[#b32d2e] text-white rounded shadow-2xs cursor-pointer"
                            title="Move to Trash"
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table: Exact Same Original Table with Registered Path column (hidden on mobile) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead className="bg-[#f6f7f7] border-b border-slate-200 text-slate-800 font-semibold">
              <tr>
                <th className="py-2.5 px-3 w-8 text-center">
                  <input
                    type="checkbox"
                    checked={
                      users.length > 0 &&
                      users.every((u) => selectedIds.includes(u._id))
                    }
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                  />
                </th>
                <th className="py-2.5 px-4 font-semibold text-slate-800">User / Student</th>
                <th className="py-2.5 px-4 font-semibold text-slate-800">Email & Auth</th>
                <th className="py-2.5 px-4 font-semibold text-slate-800">Phone</th>
                <th className="py-2.5 px-4 font-semibold text-slate-800">Registered From (Path)</th>
                <th className="py-2.5 px-4 font-semibold text-slate-800 text-center">Status</th>
                <th className="py-2.5 px-4 font-semibold text-slate-800 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    <AdminLoader
                      text="Loading Registered Users..."
                      subtext="Retrieving student profiles & registration paths"
                      minHeight="min-h-[260px]"
                    />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No registered users found.
                  </td>
                </tr>
              ) : (
                users.map((user, idx) => {
                  const isChecked = selectedIds.includes(user._id);
                  const isTrash = activeTab === 'trash' || user.active === 0 || user.deleted_at;
                  const pathInfo = formatPathInfo(user.registration_path);
                  const isGoogle = user.auth_provider === 'google' || Boolean(user.google_id);

                  return (
                    <tr
                      key={user._id || idx}
                      className={`hover:bg-[#f9f9f9] transition-colors ${
                        isChecked ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectOne(user._id)}
                          className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                        />
                      </td>

                      {/* User Avatar, Name & Joined Info */}
                      <td className="py-2.5 px-4 max-w-sm">
                        <div className="flex items-center gap-3">
                          <UserAvatarThumbnail user={user} />
                          <div>
                            <Link
                              href={`/edu-admin/users/edit/${user._id}`}
                              className="font-bold text-[#2271b1] hover:underline line-clamp-1 text-xs"
                            >
                              {user.name || user.nicename || 'Unnamed Student'}
                            </Link>
                            <div className="text-[10.5px] text-slate-400 mt-0.5">
                              Joined: {formatRelativeTime(user.createdAt || user.created_at || user._id)} | Date: {formatDisplayDate(user.createdAt || user.created_at || user._id)}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Email + Auth Provider Tag */}
                      <td className="py-2.5 px-4 text-slate-700">
                        <div className="font-mono text-[11px] text-slate-800 break-all">
                          {user.email}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          {isGoogle ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-600 border border-red-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                              Google Auth
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-600 border border-blue-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                              OTP / Direct
                            </span>
                          )}
                          {user.is_phone_verified && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-emerald-600">
                              <CheckCircle2 size={10} />
                              Phone Verified
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="py-2.5 px-4 text-slate-600">
                        {user.phone ? (
                          <span className="font-mono text-slate-700 font-medium">
                            {user.phone}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Registered From Path */}
                      <td className="py-2.5 px-4 max-w-xs">
                        <a
                          href={pathInfo.path.startsWith('/') ? pathInfo.path : `/${pathInfo.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Registered page URL: ${pathInfo.path}\nClick to open in new tab`}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-all max-w-[240px] group ${pathInfo.badgeColor} hover:shadow-2xs`}
                        >
                          <Globe size={11} className="shrink-0 text-slate-500 group-hover:text-blue-600" />
                          <span className="truncate font-mono">{pathInfo.label}</span>
                          <ExternalLink size={10} className="shrink-0 text-slate-400 group-hover:text-blue-600 opacity-60 group-hover:opacity-100" />
                        </a>
                      </td>

                      {/* Status Toggle Dropdown */}
                      <td className="py-2.5 px-4 text-center">
                        <div className="relative inline-flex items-center justify-center">
                          <select
                            value={user.active === 0 || user.deleted_at ? '0' : '1'}
                            disabled={updatingRow.id === user._id && updatingRow.field === 'status'}
                            onChange={(e) =>
                              handleStatusChange(user._id, e.target.value, user.name || user.email)
                            }
                            className={`text-xs font-bold rounded-md px-2.5 py-1 border cursor-pointer appearance-none pr-6.5 focus:outline-none transition-all shadow-2xs ${
                              user.active === 0 || user.deleted_at
                                ? 'bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200/80 focus:ring-1 focus:ring-slate-400'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100/80 focus:ring-1 focus:ring-emerald-400'
                            } ${
                              updatingRow.id === user._id && updatingRow.field === 'status'
                                ? 'opacity-50 pointer-events-none'
                                : ''
                            }`}
                          >
                            <option value="1">Active</option>
                            <option value="0">Deactivated</option>
                          </select>
                          {updatingRow.id === user._id && updatingRow.field === 'status' ? (
                            <span className="absolute right-2 w-3 h-3 border-2 border-slate-400 border-t-emerald-600 rounded-full animate-spin pointer-events-none" />
                          ) : (
                            <ChevronDown
                              size={12}
                              className={`absolute right-1.5 pointer-events-none ${
                                user.active === 0 || user.deleted_at ? 'text-slate-500' : 'text-emerald-600'
                              }`}
                            />
                          )}
                        </div>
                      </td>

                      {/* Actions (Cyan Edit + Red Trash) */}
                      <td className="py-2.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isTrash ? (
                            <>
                              <button
                                onClick={() => handleRestore(user._id)}
                                title="Restore User"
                                className="p-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded transition-colors cursor-pointer"
                              >
                                <RotateCcw size={13} />
                              </button>
                              <button
                                onClick={() => openDeleteModal(user._id, user.name || user.email, true)}
                                title="Delete Permanently"
                                className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded transition-colors cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          ) : (
                            <>
                              <Link
                                href={`/edu-admin/users/edit/${user._id}`}
                                title="Edit User"
                                className="px-2 py-1 bg-[#00a0d2] hover:bg-[#008cb8] text-white font-medium rounded text-[11px] transition-colors flex items-center gap-1 shadow-2xs"
                              >
                                <Edit2 size={12} />
                                <span>Edit</span>
                              </Link>
                              <button
                                onClick={() => openDeleteModal(user._id, user.name || user.email, false)}
                                title="Move to Trash"
                                className="p-1.5 bg-[#d63638] hover:bg-[#b32d2e] text-white rounded transition-colors shadow-2xs cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Numbered Pagination (Clean sliding window style) */}
        <div className="p-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 select-none">
          <div>
            Showing {total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1} to{' '}
            {Math.min(page * PAGE_SIZE, total)} of {total.toLocaleString()} registered results
          </div>

          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage(1)}
              title="First Page"
              className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none rounded border border-slate-300 text-slate-700 text-xs shadow-2xs cursor-pointer"
            >
              «
            </button>
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              title="Previous Page"
              className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none rounded border border-slate-300 text-slate-700 text-xs shadow-2xs cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft size={12} />
              <span>Prev</span>
            </button>

            {/* Smart Windowed Page number buttons */}
            {getPaginationItems(page, pages).map((item, idx) => {
              if (item === '...') {
                return (
                  <span key={`registered-ellipsis-${idx}`} className="px-1.5 text-slate-400 font-bold text-xs">
                    ...
                  </span>
                );
              }

              return (
                <button
                  key={`registered-page-${item}`}
                  onClick={() => setPage(item)}
                  className={`min-w-[28px] h-7 px-2 text-xs rounded border transition-colors cursor-pointer ${
                    page === item
                      ? 'bg-[#2271b1] text-white border-[#2271b1] font-bold shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {item}
                </button>
              );
            })}

            <button
              disabled={page >= pages}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              title="Next Page"
              className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none rounded border border-slate-300 text-slate-700 text-xs shadow-2xs cursor-pointer flex items-center gap-1"
            >
              <span>Next</span>
              <ChevronRight size={12} />
            </button>
            <button
              disabled={page >= pages}
              onClick={() => setPage(pages)}
              title="Last Page"
              className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none rounded border border-slate-300 text-slate-700 text-xs shadow-2xs cursor-pointer"
            >
              »
            </button>
          </div>
        </div>
      </div>

      {/* Reusable Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        isLoading={deleteModal.isLoading}
        itemName={deleteModal.title}
        type={deleteModal.isTrash ? 'danger' : 'warning'}
        title={
          deleteModal.isTrash
            ? deleteModal.isBulk
              ? 'Permanently Delete Selected Users?'
              : 'Permanently Delete User?'
            : deleteModal.isBulk
              ? 'Move Selected Users to Trash?'
              : 'Move User to Trash?'
        }
        description={
          deleteModal.isTrash
            ? 'Warning: This action cannot be undone. All profile and account data for this user will be permanently removed.'
            : 'This user will be deactivated and moved to the Trash list. You can restore their account later.'
        }
        confirmText={deleteModal.isTrash ? 'Delete Permanently' : 'Move to Trash'}
        onConfirm={handleConfirmDelete}
        onClose={() =>
          setDeleteModal({ isOpen: false, id: null, title: '', isTrash: false, isBulk: false, isLoading: false })
        }
      />
    </div>
  );
}
