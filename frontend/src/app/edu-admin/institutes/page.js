'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ExternalLink,
  Check,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  X,
  ArrowUp,
  MessageCircle,
  Crown,
  Loader2,
  CreditCard,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';
import { formatTimeAgo } from '@/utils/date';
import {
  formatRupees,
  formatValidityUnitLabel,
  getInstitutePlanDisplay,
} from '@/utils/institutePlanHelpers';

function InstituteThumbnail({ inst }) {
  const [imgError, setImgError] = useState(false);

  const rawPath = inst.cover || inst.logo;
  let fullUrl = null;

  if (rawPath && !imgError) {
    fullUrl = rawPath.startsWith('http')
      ? rawPath
      : `https://educationmasters.in/${rawPath.startsWith('/') ? rawPath.slice(1) : rawPath}`;
  }

  const initials = (inst.name || 'IN')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  if (!fullUrl || imgError) {
    const bgColors = [
      'bg-blue-600',
      'bg-indigo-600',
      'bg-purple-600',
      'bg-emerald-600',
      'bg-sky-600',
      'bg-amber-600',
    ];
    const colorIndex = (inst.name?.length || 0) % bgColors.length;

    return (
      <div
        className={`w-14 h-9 rounded ${bgColors[colorIndex]} text-white font-bold text-xs shrink-0 flex items-center justify-center shadow-xs border border-white/20`}
      >
        <span>{initials}</span>
      </div>
    );
  }

  return (
    <div className="w-14 h-9 rounded bg-slate-100 border border-slate-200 shrink-0 overflow-hidden flex items-center justify-center shadow-2xs">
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

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

function InstitutesListContent() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const initialStatus = searchParams.get('status') || 'all';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);
  const initialSearch = searchParams.get('search') || '';

  const [institutes, setInstitutes] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(initialPage);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [search, setSearch] = useState(initialSearch);
  const [statusTab, setStatusTab] = useState(initialStatus);

  // Sync statusTab when URL query parameter changes (e.g. clicking sidebar "Pending for Approval")
  const currentUrlStatus = searchParams.get('status') || 'all';
  useEffect(() => {
    setStatusTab(currentUrlStatus);
    setPage(1);
  }, [currentUrlStatus]);
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    published: 0,
    draft: 0,
    pending: 0,
    rejected: 0,
    trash: 0,
  });

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  // Plans Pool for Change Plan Modal
  const [availablePlans, setAvailablePlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(false);

  // Change Plan Modal State
  const [planModal, setPlanModal] = useState({
    isOpen: false,
    institute: null,
    selectedPlanId: '',
    paymentStatus: 'paid',
    notes: '',
    approveOnPaid: false,
    saving: false,
  });

  // Reject Institute Modal State
  const [rejectModal, setRejectModal] = useState({
    isOpen: false,
    institute: null,
    reason: '',
    saving: false,
  });

  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    id: null,
    title: '',
    isTrash: false,
    isBulk: false,
    isLoading: false,
  });

  const showToast = (message, type = 'success') => {
    if (type === 'error') toast.error(message);
    else if (type === 'warning') toast.warning(message);
    else if (type === 'info') toast.info(message);
    else toast.success(message);
  };

  const fetchInstitutes = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '15',
        search: search.trim(),
        status: statusTab,
      });
      if (paymentFilter !== 'all') {
        queryParams.set('payment', paymentFilter);
      }

      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institutes?${queryParams}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);
      const data = await res.json();

      if (data.success) {
        setInstitutes(data.data || []);
        setTotal(data.total || 0);
        setPages(data.pages || 1);
        if (data.statusCounts) {
          setStatusCounts(data.statusCounts);
        }
      } else {
        throw new Error(data.message || 'Failed to retrieve institutes');
      }
    } catch (err) {
      console.error('Error fetching institutes:', err);
      setFetchError(err.message || 'Failed to load institutes. Please check server connection.');
      showToast('Failed to load institutes', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusTab, search, paymentFilter, session]);

  useEffect(() => {
    fetchInstitutes();
  }, [fetchInstitutes]);

  const fetchAvailablePlans = useCallback(async () => {
    try {
      setLoadingPlans(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-plans/admin/all`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.success) {
        setAvailablePlans(data.data || []);
      }
    } catch (err) {
      console.error('Failed to load plans:', err);
    } finally {
      setLoadingPlans(false);
    }
  }, [session]);

  const refreshStatusCounts = async (token) => {
    const queryParams = new URLSearchParams({ page: '1', limit: '1' });
    const countRes = await fetch(`${BACKEND_URL}/apis/v1/institutes?${queryParams}`, {
      cache: 'no-store',
      headers: {
        'x-bypass-cache': '1',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }).catch(() => null);
    if (countRes && countRes.ok) {
      const countData = await countRes.json();
      if (countData.statusCounts) setStatusCounts(countData.statusCounts);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchInstitutes();
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(institutes.map((inst) => inst._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Status update (used by Approve, Reject, and status dropdown)
  const handleStatusChange = async (id, newStatus, instituteName = '', rejectionReason = '') => {
    setUpdatingId(id);
    const prevInstitutes = [...institutes];

    setInstitutes((prev) =>
      prev.map((inst) =>
        inst._id === id
          ? {
              ...inst,
              status: newStatus,
              ...(newStatus === 'rejected' ? { rejection_reason: rejectionReason } : {}),
            }
          : inst
      )
    );

    try {
      const token = getAuthToken(session);
      const bodyPayload = { status: newStatus };
      if (newStatus === 'rejected') {
        bodyPayload.rejection_reason = rejectionReason;
      } else if (newStatus === 'publish') {
        bodyPayload.rejection_reason = '';
      }

      const res = await fetch(`${BACKEND_URL}/apis/v1/institutes/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        const labelMap = {
          publish: 'Approved & Published',
          published: 'Approved & Published',
          draft: 'Draft',
          pending: 'Pending',
          rejected: 'Rejected',
          trash: 'Trash',
        };
        const label = labelMap[newStatus] || newStatus;
        showToast(`Status updated to "${label}" for "${instituteName || 'Institute'}"`, 'success');
        await refreshStatusCounts(token);
      } else {
        setInstitutes(prevInstitutes);
        showToast(data.message || 'Failed to update institute status', 'error');
      }
    } catch (err) {
      setInstitutes(prevInstitutes);
      showToast(err.message || 'Error updating status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  // WhatsApp Action Button Handler
  const handleOpenWhatsApp = (inst) => {
    const rawNumber = String(inst.whatsapp || inst.phone || inst.alternate_phone || '').trim();
    const digits = rawNumber.replace(/\D/g, '');
    if (!digits || digits.length < 8) {
      showToast(`No valid WhatsApp/phone number found for "${inst.name}"`, 'warning');
      return;
    }
    const formattedPhone = digits.length === 10 ? `91${digits}` : digits;
    const planInfo = getInstitutePlanDisplay(inst);
    const message = planInfo.paid
      ? `Hello ${inst.contact_person || inst.name} Team, greeting from Education Masters! Thank you for listing with the ${planInfo.label}. Let us know if you need any assistance with your profile.`
      : `Hello ${inst.contact_person || inst.name} Team, greetings from Education Masters! Your coaching institute is currently on the Free Plan. Upgrade to a Verified/Featured plan to unlock direct call leads, WhatsApp inquiry button & priority placement.`;

    window.open(
      `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  // Open Change Plan Modal
  const openChangePlanModal = (inst) => {
    if (availablePlans.length === 0) {
      fetchAvailablePlans();
    }
    const currentPlanId = inst.plan?._id || '';
    const planInfo = getInstitutePlanDisplay(inst);
    setPlanModal({
      isOpen: true,
      institute: inst,
      selectedPlanId: currentPlanId,
      paymentStatus: planInfo.paid ? 'paid' : inst.payment_status === 'free' ? 'free' : 'unpaid',
      notes: inst.plan_notes || '',
      approveOnPaid: inst.status !== 'publish',
      saving: false,
    });
  };

  const handleSelectPlanInModal = (planObj) => {
    const isFree = Boolean(planObj?.is_free) || Number(planObj?.price) === 0;
    setPlanModal((prev) => ({
      ...prev,
      selectedPlanId: planObj ? planObj._id : 'free',
      paymentStatus: isFree ? 'free' : 'paid',
    }));
  };

  const handleSaveInstitutePlan = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!planModal.institute) return;

    try {
      setPlanModal((prev) => ({ ...prev, saving: true }));
      const token = getAuthToken(session);
      const chosenPlan = availablePlans.find((p) => p._id === planModal.selectedPlanId);

      const res = await fetch(
        `${BACKEND_URL}/apis/v1/institutes/${planModal.institute._id}/plan`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            planId:
              planModal.selectedPlanId && planModal.selectedPlanId !== 'free'
                ? planModal.selectedPlanId
                : null,
            plan_name: chosenPlan ? chosenPlan.name : 'Free Plan',
            payment_status: planModal.paymentStatus,
            notes: planModal.notes,
            approveOnPaid:
              planModal.paymentStatus === 'paid' && planModal.approveOnPaid,
          }),
        }
      );
      const data = await res.json();

      if (res.ok && data.success && data.data) {
        setInstitutes((prev) =>
          prev.map((item) => (item._id === data.data._id ? data.data : item))
        );
        showToast(data.message || 'Institute subscription plan updated');
        setPlanModal({
          isOpen: false,
          institute: null,
          selectedPlanId: '',
          paymentStatus: 'paid',
          notes: '',
          approveOnPaid: false,
          saving: false,
        });
        await refreshStatusCounts(token);
      } else {
        showToast(data.message || 'Failed to update institute plan', 'error');
        setPlanModal((prev) => ({ ...prev, saving: false }));
      }
    } catch (err) {
      console.error('Update institute plan error:', err);
      showToast('Network error while updating plan', 'error');
      setPlanModal((prev) => ({ ...prev, saving: false }));
    }
  };

  const handleConfirmReject = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!rejectModal.institute) return;
    setRejectModal((prev) => ({ ...prev, saving: true }));
    await handleStatusChange(
      rejectModal.institute._id,
      'rejected',
      rejectModal.institute.name,
      rejectModal.reason
    );
    setRejectModal({ isOpen: false, institute: null, reason: '', saving: false });
  };

  const handleBulkApply = async () => {
    if (!bulkAction) {
      showToast('Please select a bulk action', 'error');
      return;
    }
    if (selectedIds.length === 0) {
      showToast('Please select at least one institute', 'error');
      return;
    }

    if (bulkAction === 'trash' || bulkAction === 'delete') {
      setDeleteModal({
        isOpen: true,
        id: null,
        title: `${selectedIds.length} selected institute(s)`,
        isTrash: bulkAction === 'delete',
        isBulk: true,
        isLoading: false,
      });
      return;
    }

    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institutes/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: bulkAction, ids: selectedIds }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message || 'Bulk action applied successfully');
        setSelectedIds([]);
        setBulkAction('');
        fetchInstitutes();
      } else {
        showToast(data.message || 'Bulk action failed', 'error');
      }
    } catch (err) {
      console.error('Error applying bulk action:', err);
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
      const token = getAuthToken(session);
      if (deleteModal.isBulk) {
        const actionParam = deleteModal.isTrash ? 'delete' : 'trash';
        const res = await fetch(`${BACKEND_URL}/apis/v1/institutes/bulk`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ action: actionParam, ids: selectedIds }),
        });
        const data = await res.json();
        if (data.success) {
          showToast(data.message || 'Action executed successfully');
          setSelectedIds([]);
          setBulkAction('');
          fetchInstitutes();
        } else {
          showToast(data.message || 'Bulk action failed', 'error');
        }
      } else if (deleteModal.id) {
        const url = deleteModal.isTrash
          ? `${BACKEND_URL}/apis/v1/institutes/${deleteModal.id}?permanent=true`
          : `${BACKEND_URL}/apis/v1/institutes/${deleteModal.id}`;

        const res = await fetch(url, {
          method: 'DELETE',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();

        if (data.success) {
          showToast(data.message || 'Action performed successfully');
          fetchInstitutes();
        } else {
          showToast(data.message || 'Operation failed', 'error');
        }
      }
      setDeleteModal({ isOpen: false, id: null, title: '', isTrash: false, isBulk: false, isLoading: false });
    } catch (err) {
      console.error('Error deleting institute:', err);
      showToast('Error deleting institute', 'error');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const handleRestore = async (id, name = '') => {
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/institutes/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'publish' }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Institute "${name || id}" restored to published`);
        fetchInstitutes();
      } else {
        showToast(data.message || 'Restore failed', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to restore institute', 'error');
    }
  };

  const tabs = [
    { key: 'all', label: 'All', count: statusCounts.all || total },
    { key: 'published', label: 'Published', count: statusCounts.published || 0 },
    { key: 'pending', label: 'Pending', count: statusCounts.pending || 0 },
    { key: 'rejected', label: 'Rejected', count: statusCounts.rejected || 0 },
    { key: 'draft', label: 'Drafts', count: statusCounts.draft || 0 },
    { key: 'trash', label: 'Trashed', count: statusCounts.trash || 0 },
  ];

  const thBaseClass =
    'sticky top-0 z-10 bg-[#f6f7f7] border-b border-r border-slate-200 last:border-r-0';
  const tdBaseClass = 'border-b border-r border-slate-200 last:border-r-0';

  return (
    <div className="w-full flex flex-col gap-3 font-sans select-none text-slate-800 pb-6 md:pb-0 md:h-[calc(100vh-88px)] md:min-h-[420px]">
      {/* Fixed Top Controls (Header, Status Tabs & Search/Filter Toolbar) */}
      <div className="shrink-0 space-y-3">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Institutes</h1>
            <Link
              href="/edu-admin/institutes/create"
              className="px-2.5 py-1 text-xs font-semibold text-[#2271b1] border border-[#2271b1] rounded hover:bg-[#2271b1] hover:text-white transition-colors flex items-center gap-1 bg-white shadow-2xs"
            >
              <Plus size={13} />
              <span>Add New</span>
            </Link>
          </div>

          <Link
            href="/edu-admin/institutes/plans"
            className="px-3 py-1.5 text-xs font-bold text-[#1a56db] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1.5"
          >
            <CreditCard size={13} />
            <span>Manage Subscription Plans (₹)</span>
          </Link>
        </div>

        {/* Status Filter Counts Tabs */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 border-b border-slate-200 pb-2">
          {tabs.map((tab, idx) => {
            const isActive = statusTab === tab.key;
            return (
              <React.Fragment key={tab.key}>
                <button
                  onClick={() => {
                    setStatusTab(tab.key);
                    setPage(1);
                    if (typeof window !== 'undefined') {
                      const newUrl =
                        tab.key === 'all'
                          ? '/edu-admin/institutes'
                          : `/edu-admin/institutes?status=${tab.key}`;
                      window.history.pushState(null, '', newUrl);
                    }
                  }}
                  className={`hover:text-[#2271b1] transition-colors flex items-center gap-1 cursor-pointer ${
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

        {/* Bulk Actions, Payment Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
            >
              <option value="">Bulk Actions</option>
              {statusTab === 'trash' ? (
                <>
                  <option value="restore">Restore</option>
                  <option value="delete">Delete Permanently</option>
                </>
              ) : (
                <>
                  <option value="publish">Approve &amp; Publish</option>
                  <option value="reject">Mark Rejected</option>
                  <option value="draft">Move to Draft</option>
                  <option value="trash">Move to Trash</option>
                </>
              )}
            </select>
            <button
              onClick={handleBulkApply}
              className="px-3 py-1.5 bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#2c3338] text-xs font-semibold rounded border border-[#8c8f94] transition-colors cursor-pointer"
            >
              Apply
            </button>

            <select
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-medium text-slate-700 focus:outline-none focus:border-[#2271b1]"
            >
              <option value="all">All Plans / Payments</option>
              <option value="unpaid">Free / Unpaid Only</option>
              <option value="paid">Paid Plans Only</option>
            </select>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Search Institutes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-56 px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2271b1]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#f0f0f1] hover:bg-[#dcdcde] text-[#2c3338] text-xs font-semibold rounded border border-[#8c8f94] transition-colors whitespace-nowrap cursor-pointer"
            >
              Search Institutes
            </button>
          </form>
        </div>
      </div>

      {/* Institutes Table (Sticky header + scrollable body) */}
      <div className="flex-1 min-h-0 flex flex-col">
        <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden flex flex-col max-h-full">
          <div className="flex-auto min-h-0 overflow-auto max-h-[70vh] md:max-h-none custom-scrollbar">
            <table className="w-full text-left text-xs text-slate-600 border-separate border-spacing-0">
              <thead className="sticky top-0 z-10 bg-[#f6f7f7] text-slate-700 uppercase text-[11px] tracking-wider font-bold shadow-[0_1px_0_0_#e2e8f0]">
                <tr>
                  <th className={`${thBaseClass} py-3 px-3 w-10 text-center`}>
                    <input
                      type="checkbox"
                      checked={
                        institutes.length > 0 &&
                        institutes.every((inst) => selectedIds.includes(inst._id))
                      }
                      onChange={handleSelectAll}
                      className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                    />
                  </th>
                  <th className={`${thBaseClass} py-3 px-3 w-12 text-center text-slate-500 font-semibold`}>
                    #
                  </th>
                  <th className={`${thBaseClass} py-3 px-4`}>Institute</th>
                  <th className={`${thBaseClass} py-3 px-4`}>Author</th>
                  <th className={`${thBaseClass} py-3 px-4`}>State</th>
                  <th className={`${thBaseClass} py-3 px-4`}>Plan</th>
                  <th className={`${thBaseClass} py-3 px-4`}>Status</th>
                  <th className={`${thBaseClass} py-3 px-4 text-right w-36`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center border-b border-slate-200">
                      <AdminLoader
                        text="Loading Institutes..."
                        subtext="Retrieving institute directory records from database"
                        minHeight="min-h-[260px]"
                      />
                    </td>
                  </tr>
                ) : fetchError ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center border-b border-slate-200">
                      <div className="flex flex-col items-center justify-center gap-2.5 max-w-md mx-auto text-slate-700">
                        <AlertCircle size={32} className="text-red-500" />
                        <p className="font-semibold text-xs text-slate-800">{fetchError}</p>
                        <button
                          onClick={fetchInstitutes}
                          className="mt-1 px-3 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        >
                          <RefreshCw size={12} />
                          <span>Retry Loading</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : institutes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 border-b border-slate-200">
                      No institutes found.
                    </td>
                  </tr>
                ) : (
                institutes.map((inst, idx) => {
                  const isChecked = selectedIds.includes(inst._id);
                  const statusNormalized = (inst.status || 'publish').toLowerCase();
                  const isPublished =
                    statusNormalized === 'publish' || statusNormalized === 'published';
                  const isRejected = statusNormalized === 'rejected';
                  const isTrash = statusNormalized === 'trash';
                  const isUpdating = updatingId === inst._id;
                  const planInfo = getInstitutePlanDisplay(inst);

                  return (
                    <tr
                      key={inst._id || idx}
                      className={`hover:bg-[#f9fafb] transition-colors align-top ${
                        isChecked ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <td className={`${tdBaseClass} py-3 px-3 text-center`}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectOne(inst._id)}
                          className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                        />
                      </td>
                      <td className={`${tdBaseClass} py-3 px-3 text-center text-slate-500 font-mono text-[11px]`}>
                        {(page - 1) * 15 + idx + 1}
                      </td>

                      {/* Institute Name, Thumbnail & Quick Edit/View Links */}
                      <td className={`${tdBaseClass} py-3 px-4 max-w-md`}>
                        <div className="flex items-start gap-3">
                          <Link
                            href={`/institute/${inst.slug || inst._id}`}
                            target="_blank"
                            className="shrink-0 hover:opacity-90 transition-opacity"
                            title="View Public Profile"
                          >
                            <InstituteThumbnail inst={inst} />
                          </Link>
                          <div className="min-w-0">
                            <Link
                              href={`/institute/${inst.slug || inst._id}`}
                              target="_blank"
                              className="font-bold text-[#2271b1] hover:underline line-clamp-1 text-xs"
                              title="View Public Profile"
                            >
                              {inst.name}
                            </Link>
                            <div className="text-[10.5px] text-slate-400 mt-0.5">
                              Posted: {formatTimeAgo(inst.createdAt || inst.created_at)} | Edited:{' '}
                              {formatDisplayDate(inst.updatedAt || inst.updated_at || inst.createdAt)}
                            </div>
                            <div className="flex items-center gap-2.5 mt-1 text-[11px] font-semibold">
                              <Link
                                href={`/edu-admin/institutes/edit/${inst.slug || inst._id}`}
                                className="text-[#1a56db] hover:underline inline-flex items-center gap-0.5"
                              >
                                <Edit2 size={10} /> Edit
                              </Link>
                              <span className="text-slate-300">|</span>
                              <Link
                                href={`/institute/${inst.slug || inst._id}`}
                                target="_blank"
                                className="text-slate-500 hover:text-slate-800 hover:underline inline-flex items-center gap-0.5"
                              >
                                <ExternalLink size={10} /> View
                              </Link>
                            </div>
                            {isRejected && inst.rejection_reason && (
                              <p className="mt-1 text-[10px] text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 inline-block">
                                Reason: {inst.rejection_reason}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Author */}
                      <td className={`${tdBaseClass} py-3 px-4 text-slate-700 whitespace-nowrap`}>
                        {inst.author?.name || 'Admin'}
                      </td>

                      {/* State */}
                      <td className={`${tdBaseClass} py-3 px-4 text-slate-700 whitespace-nowrap`}>
                        {inst.state?.name || inst.city || '—'}
                      </td>

                      {/* PLAN COLUMN (Matches Reference: Free Plan red pill + ↑ Change Plan button) */}
                      <td className={`${tdBaseClass} py-3 px-4 whitespace-nowrap`}>
                        <div className="flex flex-col items-start gap-1.5">
                          {planInfo.paid ? (
                            <>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                <Crown size={11} className="text-amber-500" />
                                <span>{planInfo.label}</span>
                              </span>
                              <span className="text-[10px] font-semibold text-slate-500 pl-0.5">
                                {planInfo.price > 0 ? `${formatRupees(planInfo.price)} · Paid` : 'Paid Active'}
                                {inst.plan_expires_at
                                  ? ` · Exp ${formatDisplayDate(inst.plan_expires_at)}`
                                  : ''}
                              </span>
                            </>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-lg bg-rose-100/80 text-rose-600 text-[11px] font-bold">
                              {planInfo.label}
                            </span>
                          )}

                          {!isTrash && (
                            <button
                              type="button"
                              onClick={() => openChangePlanModal(inst)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1a56db] hover:bg-[#1e429f] text-white text-[11px] font-bold transition-colors shadow-2xs cursor-pointer"
                            >
                              <ArrowUp size={11} className="stroke-[2.5]" />
                              <span>Change Plan</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Status Dropdown */}
                      <td className={`${tdBaseClass} py-3 px-4 whitespace-nowrap`}>
                        <div className="relative inline-flex items-center">
                          <select
                            value={
                              isPublished
                                ? 'publish'
                                : statusNormalized === 'pending'
                                ? 'pending'
                                : isRejected
                                ? 'rejected'
                                : isTrash
                                ? 'trash'
                                : 'draft'
                            }
                            disabled={isUpdating}
                            onChange={(e) =>
                              handleStatusChange(inst._id, e.target.value, inst.name)
                            }
                            className={`text-xs font-semibold rounded-md px-2 py-1 border cursor-pointer appearance-none pr-6 focus:outline-none transition-all shadow-2xs ${
                              isPublished
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : statusNormalized === 'pending'
                                ? 'bg-amber-50 text-amber-700 border-amber-300'
                                : isRejected || isTrash
                                ? 'bg-rose-50 text-rose-700 border-rose-300'
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            } ${isUpdating ? 'opacity-50 pointer-events-none' : ''}`}
                          >
                            <option value="publish">Published</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Rejected</option>
                            <option value="draft">Draft</option>
                            <option value="trash">Trash</option>
                          </select>
                          {isUpdating ? (
                            <span className="absolute right-1.5 w-3 h-3 border-2 border-slate-400 border-t-blue-600 rounded-full animate-spin pointer-events-none" />
                          ) : (
                            <ChevronDown
                              size={12}
                              className="absolute right-1.5 pointer-events-none text-slate-500"
                            />
                          )}
                        </div>
                      </td>

                      {/* ACTION COLUMN AT END (Matches Reference: Stacked Approve, Reject, WhatsApp, Delete) */}
                      <td className={`${tdBaseClass} py-3 px-4 text-right`}>
                        {isTrash ? (
                          <div className="flex flex-col gap-1.5 w-[112px] ml-auto">
                            <button
                              type="button"
                              onClick={() => handleRestore(inst._id, inst.name)}
                              className="w-full py-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <RotateCcw size={11} />
                              <span>Restore</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(inst._id, inst.name, true)}
                              className="w-full py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 size={11} />
                              <span>Delete</span>
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-1.5 w-[112px] ml-auto">
                            <button
                              type="button"
                              disabled={isUpdating || isPublished}
                              onClick={() => handleStatusChange(inst._id, 'publish', inst.name)}
                              className={`w-full py-1 px-2.5 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 border transition-colors ${
                                isPublished
                                  ? 'bg-emerald-50/70 text-emerald-600/70 border-emerald-200/50 cursor-default'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200/80 cursor-pointer'
                              }`}
                            >
                              <Check size={11} className="stroke-[2.5]" />
                              <span>{isPublished ? 'Approved' : 'Approve'}</span>
                            </button>

                            <button
                              type="button"
                              disabled={isUpdating || isRejected}
                              onClick={() =>
                                setRejectModal({
                                  isOpen: true,
                                  institute: inst,
                                  reason: '',
                                  saving: false,
                                })
                              }
                              className={`w-full py-1 px-2.5 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 border transition-colors ${
                                isRejected
                                  ? 'bg-rose-50/70 text-rose-500/70 border-rose-200/50 cursor-default'
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200/80 cursor-pointer'
                              }`}
                            >
                              <X size={11} className="stroke-[2.5]" />
                              <span>{isRejected ? 'Rejected' : 'Reject'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenWhatsApp(inst)}
                              className="w-full py-1 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <MessageCircle size={11} className="stroke-[2.2]" />
                              <span>WhatsApp</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openDeleteModal(inst._id, inst.name, false)}
                              className="w-full py-1 px-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 rounded-md text-[11px] font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                            >
                              <Trash2 size={11} />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="shrink-0 p-3 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div>
              Showing {total === 0 ? 0 : Math.min((page - 1) * 15 + 1, total)} to{' '}
              {Math.min(page * 15, total)} of {total.toLocaleString()} results
            </div>

            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 text-slate-700 text-xs cursor-pointer"
              >
                «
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
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="px-2 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 text-slate-700 text-xs cursor-pointer"
              >
                »
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Change Institute Plan */}
      {planModal.isOpen && planModal.institute && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Crown size={17} className="text-[#1a56db]" />
                  <span>Change Subscription Plan</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                  {planModal.institute.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlanModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveInstitutePlan} className="space-y-4 text-xs">
              {/* Plan Selection List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">Select Subscription Plan (INR ₹)</label>
                  <Link
                    href="/edu-admin/institutes/plans"
                    className="text-[11px] font-semibold text-[#1a56db] hover:underline"
                  >
                    Manage Plans ↗
                  </Link>
                </div>

                {loadingPlans ? (
                  <div className="py-6 text-center text-slate-500">
                    <Loader2 size={18} className="animate-spin mx-auto mb-1 text-[#1a56db]" />
                    Loading available plans...
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {availablePlans.map((pl) => {
                      const isSelected = planModal.selectedPlanId === pl._id;
                      const isFree = Boolean(pl.is_free) || Number(pl.price) === 0;
                      return (
                        <label
                          key={pl._id}
                          onClick={() => handleSelectPlanInModal(pl)}
                          className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#1a56db] bg-blue-50/50 ring-2 ring-[#1a56db]/20'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="selectedPlanId"
                              checked={isSelected}
                              onChange={() => handleSelectPlanInModal(pl)}
                              className="text-[#1a56db]"
                            />
                            <div>
                              <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{pl.name}</span>
                                {pl.status === 'inactive' && (
                                  <span className="text-[9px] px-1.5 py-0.2 bg-slate-100 text-slate-500 rounded">
                                    Inactive
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {isFree ? 'Free Tier' : `Validity: ${pl.validity || '1 Year'}`}
                              </p>
                            </div>
                          </div>
                          <span className="font-black text-sm text-slate-900">
                            {formatRupees(pl.price)}
                            <span className="text-[10px] font-semibold text-slate-500">
                              /{formatValidityUnitLabel(pl)}
                            </span>
                          </span>
                        </label>
                      );
                    })}

                    <label
                      onClick={() => handleSelectPlanInModal(null)}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                        !planModal.selectedPlanId || planModal.selectedPlanId === 'free'
                          ? 'border-rose-400 bg-rose-50/40 ring-2 ring-rose-200'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="selectedPlanId"
                          checked={!planModal.selectedPlanId || planModal.selectedPlanId === 'free'}
                          onChange={() => handleSelectPlanInModal(null)}
                          className="text-rose-600"
                        />
                        <div>
                          <p className="font-bold text-slate-900">Reset to Default Free Plan</p>
                          <p className="text-[11px] text-slate-500">No active paid subscription</p>
                        </div>
                      </div>
                      <span className="font-black text-sm text-slate-700">₹0</span>
                    </label>
                  </div>
                )}
              </div>

              {/* Payment Status & Admin Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Payment Status</label>
                  <select
                    value={planModal.paymentStatus}
                    onChange={(e) =>
                      setPlanModal((prev) => ({ ...prev, paymentStatus: e.target.value }))
                    }
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold outline-none focus:border-[#1a56db]"
                  >
                    <option value="paid">Paid / Active</option>
                    <option value="free">Free Plan</option>
                    <option value="unpaid">Unpaid / Pending Payment</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Payment Reference / Note</label>
                  <input
                    type="text"
                    value={planModal.notes}
                    onChange={(e) => setPlanModal((prev) => ({ ...prev, notes: e.target.value }))}
                    placeholder="e.g. UPI / Cash / Razorpay ID"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#1a56db]"
                  />
                </div>
              </div>

              {planModal.paymentStatus === 'paid' && planModal.institute.status !== 'publish' && (
                <label className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer font-semibold text-emerald-800">
                  <input
                    type="checkbox"
                    checked={planModal.approveOnPaid}
                    onChange={(e) =>
                      setPlanModal((prev) => ({ ...prev, approveOnPaid: e.target.checked }))
                    }
                    className="rounded text-emerald-600"
                  />
                  <span>Also Approve &amp; Publish institute immediately</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPlanModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={planModal.saving}
                  className="px-5 py-2 bg-[#1a56db] hover:bg-[#1e429f] text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {planModal.saving && <Loader2 size={13} className="animate-spin" />}
                  <span>Save Plan Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reject Institute */}
      {rejectModal.isOpen && rejectModal.institute && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-rose-600 flex items-center gap-2">
                <X size={18} className="stroke-[2.5]" />
                <span>Reject Institute Listing</span>
              </h3>
              <button
                type="button"
                onClick={() => setRejectModal({ isOpen: false, institute: null, reason: '', saving: false })}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-3.5 text-xs">
              <p className="text-slate-600">
                Are you sure you want to reject{' '}
                <strong className="text-slate-900">{rejectModal.institute.name}</strong>? Rejected listings remain hidden from public search.
              </p>

              <div className="flex flex-wrap gap-1.5">
                {[
                  'Incomplete Contact / Address',
                  'Duplicate Institute Entry',
                  'Unverified Academy Details',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectModal((prev) => ({ ...prev, reason: preset }))}
                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Rejection Reason (Optional)</label>
                <textarea
                  rows={2}
                  value={rejectModal.reason}
                  onChange={(e) => setRejectModal((prev) => ({ ...prev, reason: e.target.value }))}
                  placeholder="Enter reason for rejection..."
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectModal({ isOpen: false, institute: null, reason: '', saving: false })}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rejectModal.saving}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {rejectModal.saving && <Loader2 size={13} className="animate-spin" />}
                  <span>Confirm Reject</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        isLoading={deleteModal.isLoading}
        itemName={deleteModal.title}
        type={deleteModal.isTrash ? 'danger' : 'warning'}
        title={
          deleteModal.isTrash
            ? deleteModal.isBulk
              ? 'Permanently Delete Selected Institutes?'
              : 'Permanently Delete Institute?'
            : deleteModal.isBulk
            ? 'Move Selected Institutes to Trash?'
            : 'Move Institute to Trash?'
        }
        description={
          deleteModal.isTrash
            ? 'Warning: This action cannot be undone. All data associated with this institute will be permanently erased.'
            : 'This institute will be moved to the Trash folder and can be restored later.'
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

export default function InstitutesListPage() {
  return (
    <Suspense fallback={<AdminLoader text="Loading Institutes..." minHeight="min-h-[300px]" />}>
      <InstitutesListContent />
    </Suspense>
  );
}
