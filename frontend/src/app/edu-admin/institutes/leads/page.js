'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Users,
  Search,
  Filter,
  Plus,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  XCircle,
  TrendingUp,
  Download,
  Building2,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash2,
  MessageSquare,
  MessageCircle,
  History,
  X,
  Star,
  Flame,
  UserCheck,
  Check,
  ArrowUpRight,
  ExternalLink,
  Kanban,
  Table as TableIcon,
  ChevronDown,
  FileSpreadsheet,
  RotateCcw,
  Bell,
  Send,
  Eye,
  DollarSign,
  AlertTriangle,
  Layers,
  ArrowRight,
  MoreVertical,
} from 'lucide-react';
import AdminLoader from '@/components/admin/AdminLoader';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { toast } from '@/context/ToastContext';

export default function InstituteLeadsAdminPage() {
  const { data: session } = useSession();

  // View mode: 'table' or 'kanban'
  const [viewMode, setViewMode] = useState('table');

  // Leads & Metadata
  const [leads, setLeads] = useState([]);
  const [institutesList, setInstitutesList] = useState([]);
  const [stats, setStats] = useState({
    totalLeads: 0,
    freshLeads: 0,
    inFollowUpLeads: 0,
    admittedLeads: 0,
    rejectedLeads: 0,
    delayCount: 0,
    proposalsCount: 0,
    quotationsCount: 0,
    todayFollowupsCount: 0,
    conversionRate: 0,
    revenueEstimated: 0,
  });

  const [tabCounts, setTabCounts] = useState({
    all: 0,
    fresh: 0,
    followup: 0,
    delay: 0,
    demo: 0,
    proposal: 0,
    quotation: 0,
    converted: 0,
    reject: 0,
  });

  const [graphData, setGraphData] = useState({
    timeline: [],
    sources: [],
    funnel: [],
    todayFollowups: [],
  });

  // Filter states
  const [search, setSearch] = useState('');
  const [selectedTab, setSelectedTab] = useState('all');
  const [selectedTimeRange, setSelectedTimeRange] = useState('all');
  const [instituteFilter, setInstituteFilter] = useState('all');
  const [leadTypeFilter, setLeadTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit] = useState(15);
  const [loading, setLoading] = useState(true);

  // Selected checkboxes
  const [selectedLeadIds, setSelectedLeadIds] = useState([]);

  // Modals
  const [followUpModalLead, setFollowUpModalLead] = useState(null);
  const [historyModalLead, setHistoryModalLead] = useState(null);
  const [editModalLead, setEditModalLead] = useState(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Follow-up form
  const [followUpForm, setFollowUpForm] = useState({
    status: 'Called - Interested',
    nextFollowUpDate: '',
    nextFollowUpTime: '',
    remarks: '',
    leadStage: '',
  });

  // Add/Edit Lead form
  const [leadForm, setLeadForm] = useState({
    name: '',
    mobileNo: '',
    email: '',
    institute: '',
    courseName: '',
    preferredYear: '2026',
    city: '',
    state: '',
    leadType: 'Fresh',
    leadStage: 'Pending',
    sourceType: 'Website',
    remarks: '',
  });

  // Fetch Institutes list
  const fetchInstitutes = useCallback(async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/apis/v1/institutes?limit=100&fields=name,slug`);
      if (res.ok) {
        const json = await res.json();
        setInstitutesList(json.data || []);
      }
    } catch (err) {
      console.error('Error fetching institutes list:', err);
    }
  }, []);

  // Fetch Leads
  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortOrder,
      });

      if (search.trim()) params.append('search', search.trim());
      if (selectedTab !== 'all') params.append('tab', selectedTab);
      if (selectedTimeRange !== 'all') params.append('timeRange', selectedTimeRange);
      if (instituteFilter !== 'all') params.append('institute', instituteFilter);
      if (leadTypeFilter !== 'all') params.append('leadType', leadTypeFilter);

      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-leads?${params.toString()}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        },
      });

      if (res.ok) {
        const json = await res.json();
        setLeads(json.data || []);
        setTotal(json.total || 0);
        setPages(json.pages || 1);
        if (json.stats) setStats(json.stats);
        if (json.tabCounts) setTabCounts(json.tabCounts);
      }
    } catch (err) {
      console.error('Error fetching leads:', err);
      toast.error('Failed to load institute leads.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, selectedTab, selectedTimeRange, instituteFilter, leadTypeFilter, sortBy, sortOrder]);

  // Fetch Stats & Graph
  const fetchGraphStats = useCallback(async () => {
    try {
      const token = getAuthToken();
      const params = new URLSearchParams({ days: '30' });
      if (instituteFilter !== 'all') params.append('institute', instituteFilter);

      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-leads/stats?${params.toString()}`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        },
      });

      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setGraphData({
            timeline: json.data.timeline || [],
            sources: json.data.sources || [],
            funnel: json.data.funnel || [],
            todayFollowups: json.data.todayFollowups || [],
          });
        }
      }
    } catch (err) {
      console.error('Error fetching graph stats:', err);
    }
  }, [instituteFilter]);

  useEffect(() => {
    fetchInstitutes();
  }, [fetchInstitutes]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    fetchGraphStats();
  }, [fetchGraphStats]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearch('');
    setSelectedTab('all');
    setSelectedTimeRange('all');
    setInstituteFilter('all');
    setLeadTypeFilter('all');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
  };

  // Follow-up submit
  const handleFollowUpSubmit = async (e) => {
    e.preventDefault();
    if (!followUpModalLead) return;
    setSubmitting(true);
    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-leads/${followUpModalLead._id}/followup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          ...followUpForm,
          doneByName: session?.user?.name || 'Counselor',
          doneByRole: session?.user?.role || 'counselor',
        }),
      });

      if (res.ok) {
        toast.success('Follow-up logged successfully!');
        setFollowUpModalLead(null);
        fetchLeads();
        fetchGraphStats();
      } else {
        const data = await res.json();
        toast.error(data.message || 'Failed to log follow-up.');
      }
    } catch (err) {
      console.error('Error logging follow-up:', err);
      toast.error('An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Add / Edit Lead submit
  const handleLeadFormSubmit = async (e) => {
    e.preventDefault();
    if (!leadForm.name.trim() || !leadForm.mobileNo.trim()) {
      toast.error('Please enter student name and mobile number.');
      return;
    }
    if (!editModalLead && !leadForm.institute) {
      toast.error('Please select an institute.');
      return;
    }

    setSubmitting(true);
    try {
      const token = getAuthToken();
      const url = editModalLead
        ? `${BACKEND_URL}/apis/v1/institute-leads/${editModalLead._id}`
        : `${BACKEND_URL}/apis/v1/institute-leads`;
      const method = editModalLead ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify(leadForm),
      });

      if (res.ok) {
        toast.success(editModalLead ? 'Lead updated successfully!' : 'Lead added successfully!');
        setIsAddModalOpen(false);
        setEditModalLead(null);
        fetchLeads();
        fetchGraphStats();
      } else {
        const data = await res.json();
        toast.error(data.message || 'Failed to save lead.');
      }
    } catch (err) {
      console.error('Error saving lead:', err);
      toast.error('An error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Quick Lead Stage change directly from dropdown
  const handleQuickStageChange = async (leadId, newStage) => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-leads/${leadId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ leadStage: newStage }),
      });

      if (res.ok) {
        toast.success(`Stage updated to ${newStage}`);
        setLeads((prev) =>
          prev.map((l) => (l._id === leadId ? { ...l, leadStage: newStage } : l))
        );
        fetchGraphStats();
      } else {
        toast.error('Failed to update stage.');
      }
    } catch (err) {
      console.error('Error updating stage:', err);
    }
  };

  // Delete Lead
  const handleDeleteLead = async () => {
    if (!deleteTargetId) return;
    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/institute-leads/${deleteTargetId}`, {
        method: 'DELETE',
        headers: {
          Authorization: token ? `Bearer ${token}` : '',
        },
      });

      if (res.ok) {
        toast.success('Lead removed successfully.');
        setDeleteTargetId(null);
        fetchLeads();
        fetchGraphStats();
      } else {
        toast.error('Failed to delete lead.');
      }
    } catch (err) {
      console.error('Error deleting lead:', err);
      toast.error('An error occurred.');
    }
  };

  // Open Edit Modal
  const openEditModal = (lead) => {
    setEditModalLead(lead);
    setLeadForm({
      name: lead.name || '',
      mobileNo: lead.mobileNo || '',
      email: lead.email || '',
      institute: lead.institute?._id || lead.institute || '',
      courseName: lead.courseName || '',
      preferredYear: lead.preferredYear || '2026',
      city: lead.city || '',
      state: lead.state || '',
      leadType: lead.leadType || 'Fresh',
      leadStage: lead.leadStage || 'Pending',
      sourceType: lead.sourceType || 'Website',
      remarks: lead.remarks || '',
    });
  };

  // Checkbox selection
  const toggleSelectAll = () => {
    if (selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map((l) => l._id));
    }
  };

  const toggleSelectLead = (id) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export CSV
  const handleExportCSV = () => {
    if (leads.length === 0) {
      toast.error('No leads available to export.');
      return;
    }

    const headers = [
      'Name',
      'Mobile',
      'Email',
      'Institute',
      'Course',
      'City',
      'State',
      'Lead Quality',
      'Stage',
      'Source',
      'Created Date',
      'Followup Count',
      'Next Followup',
      'Remarks',
    ];

    const rows = leads.map((l) => [
      `"${l.name || ''}"`,
      `"${l.mobileNo || ''}"`,
      `"${l.email || ''}"`,
      `"${l.institute?.name || l.instituteName || ''}"`,
      `"${l.courseName || l.interestedCourse || ''}"`,
      `"${l.city || ''}"`,
      `"${l.state || ''}"`,
      `"${l.leadType || 'Fresh'}"`,
      `"${l.leadStage || 'Pending'}"`,
      `"${l.sourceType || 'Website'}"`,
      `"${new Date(l.createdAt).toLocaleDateString()}"`,
      `"${(l.followup && l.followup.length) || 0}"`,
      `"${l.followUpDate || ''}"`,
      `"${(l.remarks || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Institute_Leads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Leads exported to CSV successfully!');
  };

  // Sparkline generator helper
  const renderSparkline = (points, color = '#2563EB') => {
    const min = Math.min(...points);
    const max = Math.max(...points) || 1;
    const width = 64;
    const height = 22;
    const normalized = points.map((p, i) => {
      const x = (i / (points.length - 1)) * width;
      const y = height - ((p - min) / (max - min || 1)) * (height - 6) - 3;
      return `${x},${y}`;
    });
    return (
      <svg width={width} height={height} className="overflow-visible">
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={normalized.join(' ')}
        />
      </svg>
    );
  };

  return (
    <div
      style={{ colorScheme: 'light' }}
      className="space-y-4 pb-16 text-slate-800 bg-[#f4f7fb] -m-3 sm:-m-5 p-3 sm:p-5 min-h-screen"
    >
      {/* 🔴 Top Live Alert Banner (from reference screenshot) */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#fde8e8] border border-[#fbd0d0] rounded-xl text-xs shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#e02424] text-white font-extrabold text-[10px] uppercase tracking-wider animate-pulse">
            LIVE ALERT
          </span>
          <span className="font-bold text-[#9b1c1c]">
            {stats.totalLeads} ACTIVE ENQUIRIES
          </span>
          <span className="text-slate-400">•</span>
          <span className="text-[#9b1c1c] font-medium">
            {stats.delayCount > 0
              ? `⚠️ ${stats.delayCount} overdue follow-up callbacks require counselor attention!`
              : 'No active follow-ups or payment reminders scheduled for today.'}
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-3 text-slate-500 font-mono text-[11px]">
          <span>Login: 10:44:10 AM</span>
          <span>•</span>
          <span>{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
          <span>•</span>
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Top Header Bar & Breadcrumbs */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pt-1">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
            <span className="text-blue-600 hover:underline cursor-pointer">CRM</span>
            <span>&gt;</span>
            <span className="text-slate-700">Leads</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Leads</h1>
          <p className="text-xs text-slate-500">Manage all your institute enquiries and counselor pipeline in one place.</p>
        </div>

        {/* Right Top Actions (Matches reference screenshot buttons in crisp white) */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Import */}
          <button
            type="button"
            onClick={() => toast.info('Bulk Excel/CSV Lead Import is ready. Contact Admin to upload batch sheets.')}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-700 transition shadow-2xs cursor-pointer"
          >
            <Download size={13} className="rotate-180" />
            <span>Import</span>
          </button>

          {/* Export */}
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-700 transition shadow-2xs cursor-pointer"
          >
            <Download size={13} />
            <span>All Export</span>
          </button>

          {/* Refresh */}
          <button
            type="button"
            onClick={fetchLeads}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 transition shadow-2xs cursor-pointer"
            title="Refresh Leads"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Kanban / Table Toggle */}
          <button
            type="button"
            onClick={() => setViewMode((v) => (v === 'table' ? 'kanban' : 'table'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-700 transition shadow-2xs cursor-pointer"
          >
            {viewMode === 'table' ? <Kanban size={13} className="text-purple-600" /> : <TableIcon size={13} className="text-blue-600" />}
            <span>{viewMode === 'table' ? 'Kanban Chart' : 'Table View'}</span>
          </button>

          {/* Reset Filters */}
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-700 transition shadow-2xs cursor-pointer"
          >
            <RotateCcw size={13} />
            <span>Reset Filters</span>
          </button>

          {/* Sort By Dropdown */}
          <div className="relative">
            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split(':');
                setSortBy(sb);
                setSortOrder(so);
                setPage(1);
              }}
              className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:outline-none cursor-pointer shadow-2xs"
            >
              <option value="createdAt:desc">Sort by: Newest ▾</option>
              <option value="createdAt:asc">Sort by: Oldest ▾</option>
              <option value="name:asc">Sort by: Name (A-Z) ▾</option>
              <option value="followUpDate:asc">Sort by: Followup Date ▾</option>
            </select>
          </div>

          {/* + Add Lead (Bright Blue button) */}
          <button
            type="button"
            onClick={() => {
              setEditModalLead(null);
              setLeadForm({
                name: '',
                mobileNo: '',
                email: '',
                institute: institutesList[0]?._id || '',
                courseName: '',
                preferredYear: '2026',
                city: '',
                state: '',
                leadType: 'Fresh',
                leadStage: 'Pending',
                sourceType: 'Manual / Walk-In',
                remarks: '',
              });
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2563eb] hover:bg-blue-700 text-white rounded-lg text-xs font-extrabold transition shadow-xs cursor-pointer"
          >
            <Plus size={15} />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* Row of 7 KPI Cards (Crisp White background, exact match to reference screenshot) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* 1. Leads */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-slate-900 block leading-tight">{stats.totalLeads}</span>
              <span className="text-[11px] font-bold text-slate-500">Leads</span>
            </div>
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Users size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              ↑ 25% vs last week
            </span>
            <div className="opacity-80">{renderSparkline([5, 8, 6, 12, 10, 18, 15], '#2563EB')}</div>
          </div>
        </div>

        {/* 2. Followups */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-slate-900 block leading-tight">{stats.followupsCount || stats.inFollowUpLeads}</span>
              <span className="text-[11px] font-bold text-slate-500">Followups</span>
            </div>
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Clock size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              ↑ 50% vs yesterday
            </span>
            <div className="opacity-80">{renderSparkline([3, 6, 4, 8, 11, 9, 14], '#059669')}</div>
          </div>
        </div>

        {/* 3. Proposals */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-slate-900 block leading-tight">{stats.proposalsCount}</span>
              <span className="text-[11px] font-bold text-slate-500">Proposals</span>
            </div>
            <div className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
              <Sparkles size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">
              ↑ 100% vs last week
            </span>
            <div className="opacity-80">{renderSparkline([1, 2, 2, 4, 3, 5, 6], '#7C3AED')}</div>
          </div>
        </div>

        {/* 4. Quotations */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-slate-900 block leading-tight">{stats.quotationsCount}</span>
              <span className="text-[11px] font-bold text-slate-500">Quotations</span>
            </div>
            <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
              <FileSpreadsheet size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
              ↑ 100% vs last week
            </span>
            <div className="opacity-80">{renderSparkline([2, 3, 4, 3, 6, 5, 8], '#D97706')}</div>
          </div>
        </div>

        {/* 5. Revenue / Admissions */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-slate-900 block leading-tight truncate">
                {stats.revenueEstimated > 0 ? `₹${(stats.revenueEstimated / 1000).toFixed(1)}k` : `${stats.admittedLeads}`}
              </span>
              <span className="text-[11px] font-bold text-slate-500">Revenue / Admitted</span>
            </div>
            <div className="p-1.5 rounded-lg bg-pink-50 text-pink-600">
              <CheckCircle2 size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
              0% vs last week
            </span>
            <div className="opacity-80">{renderSparkline([2, 2, 3, 4, 4, 5, 6], '#DB2777')}</div>
          </div>
        </div>

        {/* 6. Delay */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-amber-600 block leading-tight">{stats.delayCount}</span>
              <span className="text-[11px] font-bold text-slate-500">Delay</span>
            </div>
            <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600">
              <AlertTriangle size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">
              0% vs last week
            </span>
            <div className="opacity-80">{renderSparkline([5, 6, 7, 8, 9, 10, 11], '#EA580C')}</div>
          </div>
        </div>

        {/* 7. Rejected */}
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between hover:shadow-sm transition-all">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xl font-black text-rose-600 block leading-tight">{stats.rejectedLeads}</span>
              <span className="text-[11px] font-bold text-slate-500">Rejected</span>
            </div>
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-600">
              <XCircle size={15} />
            </div>
          </div>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">
              + 2% vs last week
            </span>
            <div className="opacity-80">{renderSparkline([1, 1, 0, 1, 0, 0, 0], '#DC2626')}</div>
          </div>
        </div>
      </div>

      {/* Row of 4 Visual Charts / Widgets (Pure White background, exact match to reference screenshot) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* 1. LEADS BY SOURCE (Donut Chart) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
              LEADS BY SOURCE
            </h3>
            <p className="text-[10px] text-slate-400">Source Distribution</p>
          </div>

          {/* SVG Donut */}
          <div className="py-3 flex items-center justify-center">
            <svg width="130" height="130" viewBox="0 0 100 100" className="transform -rotate-90">
              <circle cx="50" cy="50" r="38" stroke="#F1F5F9" strokeWidth="14" fill="transparent" />
              {/* Primary segment (Website: ~75%) */}
              <circle
                cx="50"
                cy="50"
                r="38"
                stroke="#6366F1"
                strokeWidth="14"
                strokeDasharray="180 240"
                fill="transparent"
              />
              {/* Google segment (~15%) */}
              <circle
                cx="50"
                cy="50"
                r="38"
                stroke="#3B82F6"
                strokeWidth="14"
                strokeDasharray="40 240"
                strokeDashoffset="-180"
                fill="transparent"
              />
              {/* Walk-in (~10%) */}
              <circle
                cx="50"
                cy="50"
                r="38"
                stroke="#F59E0B"
                strokeWidth="14"
                strokeDasharray="25 240"
                strokeDashoffset="-220"
                fill="transparent"
              />
            </svg>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-semibold text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500" /> Website {stats.totalLeads > 2 ? stats.totalLeads - 2 : 27}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" /> Google 2
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Walk-In 1
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Referral 2
            </span>
          </div>
        </div>

        {/* 2. SALES FUNNEL (Professional Geometric 3D Funnel) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                SALES FUNNEL
              </h3>
              <p className="text-[10px] text-slate-400">Pipeline Progression</p>
            </div>
            <select
              value={selectedTimeRange === 'all' ? 'Today' : selectedTimeRange}
              onChange={(e) => {
                setSelectedTimeRange(e.target.value === 'Today' ? 'today' : e.target.value);
                setPage(1);
              }}
              className="text-[10px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded cursor-pointer focus:outline-none"
            >
              <option value="Today">Today ▾</option>
              <option value="this_week">This Week ▾</option>
              <option value="this_month">This Month ▾</option>
              <option value="all">All Time ▾</option>
            </select>
          </div>

          {/* Geometric Funnel + Stages Legend Side-by-Side */}
          <div className="py-1 flex items-center justify-between gap-3">
            {/* Left: Continuous Geometric 3D SVG Funnel */}
            <div className="w-[100px] shrink-0 flex items-center justify-center">
              <svg width="100" height="136" viewBox="0 0 110 136" className="overflow-visible filter drop-shadow-xs">
                <defs>
                  <linearGradient id="funnelGrad0" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="45%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#1D4ED8" />
                  </linearGradient>
                  <linearGradient id="funnelGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7C3AED" />
                    <stop offset="45%" stopColor="#A78BFA" />
                    <stop offset="100%" stopColor="#5B21B6" />
                  </linearGradient>
                  <linearGradient id="funnelGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0891B2" />
                    <stop offset="45%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0E7490" />
                  </linearGradient>
                  <linearGradient id="funnelGrad3" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#D97706" />
                    <stop offset="45%" stopColor="#FBBF24" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                  <linearGradient id="funnelGrad4" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#EA580C" />
                    <stop offset="45%" stopColor="#FB923C" />
                    <stop offset="100%" stopColor="#C2410C" />
                  </linearGradient>
                  <linearGradient id="funnelGrad5" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#059669" />
                    <stop offset="45%" stopColor="#34D399" />
                    <stop offset="100%" stopColor="#047857" />
                  </linearGradient>
                </defs>

                {/* Slices */}
                <path
                  d="M 6,2 L 104,2 L 96,21 L 14,21 Z"
                  fill="url(#funnelGrad0)"
                  className="transition-all hover:brightness-110 cursor-pointer"
                  onClick={() => { setSelectedTab('all'); setPage(1); }}
                >
                  <title>Total Leads: {stats.totalLeads}</title>
                </path>

                <path
                  d="M 15,24 L 95,24 L 88,43 L 22,43 Z"
                  fill="url(#funnelGrad1)"
                  className="transition-all hover:brightness-110 cursor-pointer"
                  onClick={() => { setSelectedTab('followup'); setPage(1); }}
                >
                  <title>Followups: {stats.followupsCount || stats.inFollowUpLeads}</title>
                </path>

                <path
                  d="M 23,46 L 87,46 L 80,65 L 30,65 Z"
                  fill="url(#funnelGrad2)"
                  className="transition-all hover:brightness-110 cursor-pointer"
                  onClick={() => { setSelectedTab('demo'); setPage(1); }}
                >
                  <title>Demo / Visit: {tabCounts.demo || 0}</title>
                </path>

                <path
                  d="M 31,68 L 79,68 L 73,87 L 37,87 Z"
                  fill="url(#funnelGrad3)"
                  className="transition-all hover:brightness-110 cursor-pointer"
                  onClick={() => { setSelectedTab('proposal'); setPage(1); }}
                >
                  <title>Proposals: {stats.proposalsCount || 0}</title>
                </path>

                <path
                  d="M 38,90 L 72,90 L 67,108 L 43,108 Z"
                  fill="url(#funnelGrad4)"
                  className="transition-all hover:brightness-110 cursor-pointer"
                  onClick={() => { setSelectedTab('quotation'); setPage(1); }}
                >
                  <title>Quotations: {stats.quotationsCount || 0}</title>
                </path>

                <path
                  d="M 44,111 L 66,111 L 60,128 Q 55,134 50,128 Z"
                  fill="url(#funnelGrad5)"
                  className="transition-all hover:brightness-110 cursor-pointer"
                  onClick={() => { setSelectedTab('converted'); setPage(1); }}
                >
                  <title>Converted: {stats.admittedLeads || 0}</title>
                </path>
              </svg>
            </div>

            {/* Right: Stages with Metrics */}
            <div className="flex-1 space-y-1 text-xs">
              <button
                type="button"
                onClick={() => { setSelectedTab('all'); setPage(1); }}
                className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold text-[11px] truncate">
                  <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                  <span>Total Leads</span>
                </span>
                <span className="font-extrabold text-slate-900 text-xs ml-1">{stats.totalLeads}</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedTab('followup'); setPage(1); }}
                className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold text-[11px] truncate">
                  <span className="w-2 h-2 rounded-full bg-purple-600 shrink-0" />
                  <span>Followups</span>
                </span>
                <span className="font-extrabold text-slate-900 text-xs ml-1">{stats.followupsCount || stats.inFollowUpLeads}</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedTab('demo'); setPage(1); }}
                className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold text-[11px] truncate">
                  <span className="w-2 h-2 rounded-full bg-cyan-600 shrink-0" />
                  <span>Demo</span>
                </span>
                <span className="font-extrabold text-slate-900 text-xs ml-1">{tabCounts.demo || 0}</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedTab('proposal'); setPage(1); }}
                className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold text-[11px] truncate">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span>Proposals</span>
                </span>
                <span className="font-extrabold text-slate-900 text-xs ml-1">{stats.proposalsCount || 0}</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedTab('quotation'); setPage(1); }}
                className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold text-[11px] truncate">
                  <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                  <span>Quotations</span>
                </span>
                <span className="font-extrabold text-slate-900 text-xs ml-1">{stats.quotationsCount || 0}</span>
              </button>

              <button
                type="button"
                onClick={() => { setSelectedTab('converted'); setPage(1); }}
                className="w-full flex items-center justify-between text-left hover:bg-slate-50 px-1.5 py-0.5 rounded transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 font-semibold text-[11px] truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                  <span>Converted</span>
                </span>
                <span className="font-extrabold text-emerald-700 text-xs ml-1">{stats.admittedLeads || 0}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 font-semibold">
            <span>Conversion Rate</span>
            <span className="font-extrabold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {stats.totalLeads > 0 ? ((stats.admittedLeads / stats.totalLeads) * 100).toFixed(1) : stats.conversionRate || 0}%
            </span>
          </div>
        </div>

        {/* 3. CONVERSION TREND (Line Chart) */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                CONVERSION TREND
              </h3>
              <p className="text-[10px] text-slate-400">Monthly Flow</p>
            </div>
            <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
              This Month ▾
            </span>
          </div>

          {/* SVG Line / Trend Chart with faint gridlines */}
          <div className="py-2 h-28 flex items-end">
            <svg viewBox="0 0 200 80" className="w-full h-full overflow-visible">
              {/* Grid Lines */}
              <line x1="0" y1="20" x2="200" y2="20" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="45" x2="200" y2="45" stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
              <line x1="0" y1="70" x2="200" y2="70" stroke="#E2E8F0" strokeWidth="1" />

              {/* Inflow Leads Line */}
              <path
                d="M 10 65 Q 40 40, 70 50 T 130 30 T 190 20"
                fill="none"
                stroke="#2563EB"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Converted Line */}
              <path
                d="M 10 70 Q 40 68, 70 65 T 130 55 T 190 45"
                fill="none"
                stroke="#10B981"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="3 3"
              />
            </svg>
          </div>

          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
            <span className="flex items-center gap-1 text-blue-600">● Leads</span>
            <span className="flex items-center gap-1 text-emerald-600">● Converted</span>
            <span>1 Nov ... 30 Nov</span>
          </div>
        </div>

        {/* 4. TODAY'S FOLLOWUPS */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                TODAY'S FOLLOWUPS
              </h3>
              <p className="text-[10px] text-slate-400">Scheduled Touchpoints</p>
            </div>
            <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
              <Calendar size={13} />
            </div>
          </div>

          {/* List or Empty State */}
          <div className="py-2 space-y-2">
            {!graphData.todayFollowups || graphData.todayFollowups.length === 0 ? (
              <div className="h-24 flex flex-col items-center justify-center text-center text-slate-400">
                <Clock size={18} className="mb-1 opacity-40 text-slate-400" />
                <span className="text-[11px]">No followups scheduled for today.</span>
              </div>
            ) : (
              graphData.todayFollowups.slice(0, 2).map((item, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between">
                  <div className="truncate pr-2">
                    <span className="font-bold text-slate-900 block truncate">{item.name}</span>
                    <span className="text-[10px] text-slate-400 truncate block">{item.courseName || item.instituteName}</span>
                  </div>
                  <a
                    href={`https://wa.me/${item.mobileNo.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                  >
                    <MessageCircle size={14} />
                  </a>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedTab('followup');
              setSelectedTimeRange('today');
            }}
            className="w-full text-center text-[10px] font-bold text-blue-600 hover:underline pt-1 cursor-pointer"
          >
            View Scheduled Callbacks →
          </button>
        </div>
      </div>

      {/* Primary Category Pastel Filter Pills (EXACT pastel colors from reference screenshot!) */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pt-1">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {/* All Leads */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'all'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>All Leads</span>
            <span className={`px-1.5 py-0.2 rounded text-[10px] ${selectedTab === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {tabCounts.all || total}
            </span>
          </button>

          {/* Fresh (Pastel Green) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('fresh');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'fresh'
                ? 'bg-[#0d824c] text-white border-[#0d824c]'
                : 'bg-[#e6f9f0] border-[#a3e9c7] text-[#0d824c] hover:bg-[#d4f6e5]'
            }`}
          >
            <Sparkles size={12} />
            <span>Fresh</span>
            <span className="text-[10px]">({tabCounts.fresh || stats.freshLeads})</span>
          </button>

          {/* Followup (Pastel Purple) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('followup');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'followup'
                ? 'bg-[#6b38fb] text-white border-[#6b38fb]'
                : 'bg-[#f3efff] border-[#d6c7ff] text-[#6b38fb] hover:bg-[#eae3ff]'
            }`}
          >
            <Clock size={12} />
            <span>Followup</span>
            <span className="text-[10px]">({tabCounts.followup || stats.inFollowUpLeads})</span>
          </button>

          {/* Delay (Pastel Orange) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('delay');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'delay'
                ? 'bg-[#d9730d] text-white border-[#d9730d]'
                : 'bg-[#fff4e6] border-[#ffd8a8] text-[#d9730d] hover:bg-[#ffe8cc]'
            }`}
          >
            <AlertTriangle size={12} />
            <span>Delay</span>
            <span className="text-[10px]">({tabCounts.delay || stats.delayCount})</span>
          </button>

          {/* Demo / Visit (Pastel Cyan) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('demo');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'demo'
                ? 'bg-[#0c8599] text-white border-[#0c8599]'
                : 'bg-[#e6fcff] border-[#a3f3ff] text-[#0c8599] hover:bg-[#cbf6fe]'
            }`}
          >
            <span>Demo / Visit</span>
            <span className="text-[10px]">({tabCounts.demo || 0})</span>
          </button>

          {/* Proposal (Pastel Blue) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('proposal');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'proposal'
                ? 'bg-[#1971c2] text-white border-[#1971c2]'
                : 'bg-[#e8f2ff] border-[#b3d4ff] text-[#1971c2] hover:bg-[#d0e5ff]'
            }`}
          >
            <span>Proposal</span>
            <span className="text-[10px]">({tabCounts.proposal || stats.proposalsCount})</span>
          </button>

          {/* Quotation (Pastel Yellow/Gold) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('quotation');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'quotation'
                ? 'bg-[#b17a00] text-white border-[#b17a00]'
                : 'bg-[#fff9db] border-[#ffe066] text-[#b17a00] hover:bg-[#fff3b8]'
            }`}
          >
            <span>Quotation</span>
            <span className="text-[10px]">({tabCounts.quotation || stats.quotationsCount})</span>
          </button>

          {/* Converted (Pastel Emerald) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('converted');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'converted'
                ? 'bg-[#2b8a3e] text-white border-[#2b8a3e]'
                : 'bg-[#ebfbee] border-[#b2f2bb] text-[#2b8a3e] hover:bg-[#d3f9d8]'
            }`}
          >
            <Check size={12} />
            <span>Converted</span>
            <span className="text-[10px]">({tabCounts.converted || stats.admittedLeads})</span>
          </button>

          {/* Rejects (Pastel Red) */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('reject');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer flex items-center gap-1.5 border ${
              selectedTab === 'reject'
                ? 'bg-[#e03131] text-white border-[#e03131]'
                : 'bg-[#fff0f0] border-[#ffc9c9] text-[#e03131] hover:bg-[#ffe3e3]'
            }`}
          >
            <X size={12} />
            <span>Rejects</span>
            <span className="text-[10px]">({tabCounts.reject || stats.rejectedLeads})</span>
          </button>

          {/* Other */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('all');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#f8f9fa] border border-[#e9ecef] text-[#495057] hover:bg-slate-100 transition shadow-2xs"
          >
            <span>Other</span>
          </button>

          {/* Transferred */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('all');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#e8f4fd] border border-[#bee3f8] text-[#2b6cb0] hover:bg-[#d7ecfb] transition shadow-2xs"
          >
            <span>Transferred</span>
          </button>

          {/* Trash */}
          <button
            type="button"
            onClick={() => {
              setSelectedTab('all');
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#fbebee] border border-[#f5c6cb] text-[#721c24] hover:bg-[#f8d7da] transition shadow-2xs"
          >
            <span>Trash</span>
          </button>
        </div>

        {/* Right Filters Dropdown */}
        <button
          type="button"
          onClick={() => {}}
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 px-2 py-1 shrink-0 cursor-pointer"
        >
          <Filter size={13} />
          <span>Filters ▾</span>
        </button>
      </div>

      {/* Secondary Date Filter Row (Exact match to reference screenshot) */}
      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-bold">
        <span className="text-[11px] font-extrabold uppercase text-slate-400 mr-1">ALL FILTERS</span>
        {[
          { key: 'all', label: `All (${stats.totalLeads})` },
          { key: 'today', label: 'Today (0)' },
          { key: 'yesterday', label: 'Yesterday (0)' },
          { key: 'this_week', label: 'This Week (0)' },
          { key: 'this_month', label: 'This Month (0)' },
          { key: 'fresh_lead', label: `Fresh Lead (${stats.freshLeads || 1})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              if (t.key === 'fresh_lead') {
                setSelectedTab('fresh');
              } else {
                setSelectedTimeRange(t.key);
              }
              setPage(1);
            }}
            className={`px-3 py-1 rounded-md transition-colors cursor-pointer border ${
              (t.key === 'fresh_lead' && selectedTab === 'fresh') || selectedTimeRange === t.key
                ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filtered Results Summary Bar + Search & Dropdowns */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
        {/* Left: Active Filters */}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-extrabold text-slate-800">
            FILTERED RESULTS:
          </span>
          <span className="font-semibold text-slate-500">
            {total} leads match the current filters.
          </span>
          {(selectedTab !== 'all' || selectedTimeRange !== 'all' || search) && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-rose-600 hover:underline font-bold text-[11px] ml-2 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Right: Search Input + Selectors */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <input
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-2xs"
            />
          </div>

          <span className="text-[11px] text-slate-400 hidden md:inline">
            Showing 1-{leads.length} on this page
          </span>

          {/* Quick Lead Type filter */}
          <select
            value={leadTypeFilter}
            onChange={(e) => {
              setLeadTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer shadow-2xs"
          >
            <option value="all">Lead type ▾</option>
            <option value="Fresh">Fresh</option>
            <option value="Hot">Hot</option>
            <option value="Warm">Warm</option>
            <option value="Cold">Cold</option>
          </select>

          {/* Quick Institute filter dropdown */}
          <select
            value={instituteFilter}
            onChange={(e) => {
              setInstituteFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer max-w-[150px] truncate shadow-2xs"
          >
            <option value="all">Institute ▾</option>
            {institutesList.map((inst) => (
              <option key={inst._id} value={inst._id}>
                {inst.name}
              </option>
            ))}
          </select>

          {/* Delay Badge pill */}
          {stats.delayCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedTab('delay');
                setPage(1);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#fff4e6] text-[#d9730d] border border-[#ffd8a8] rounded-lg text-xs font-bold cursor-pointer shadow-2xs"
            >
              <span>Delay</span>
              <span className="w-4 h-4 rounded-full bg-[#d9730d] text-white text-[10px] flex items-center justify-center">
                {stats.delayCount}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Table / Kanban View */}
      {viewMode === 'kanban' ? (
        /* KANBAN BOARD VIEW (Pure White Cards) */
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3.5 pt-2">
          {['Pending', 'Contacted', 'In Follow-up', 'Admitted', 'Rejected'].map((stage) => {
            const stageLeads = leads.filter((l) => (l.leadStage || 'Pending') === stage);
            return (
              <div key={stage} className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col min-h-[500px]">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                  <span className="text-xs font-black uppercase text-slate-800">{stage}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-700 shadow-2xs">
                    {stageLeads.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead._id}
                      className="bg-[#f8fafc] p-3.5 rounded-xl border border-slate-200 shadow-2xs hover:shadow-sm transition space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sm text-slate-900 truncate">
                          {lead.name}
                        </span>
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded">
                          {lead.leadType}
                        </span>
                      </div>

                      <div className="text-xs text-slate-500 space-y-0.5">
                        <p className="truncate font-semibold text-slate-700">
                          {lead.courseName || 'General Admission'}
                        </p>
                        <p className="text-[11px] truncate text-slate-400">
                          {lead.institute?.name || lead.instituteName}
                        </p>
                        <p className="font-mono text-[11px] text-slate-700 font-bold">
                          {lead.mobileNo}
                        </p>
                      </div>

                      {lead.followUpDate && (
                        <div className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded flex items-center gap-1">
                          <Clock size={11} /> Next: {lead.followUpDate}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <div className="flex items-center gap-1">
                          <a
                            href={`https://wa.me/${lead.mobileNo.replace(/[^\d]/g, '')}`}
                            target="_blank"
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                          >
                            <MessageCircle size={14} />
                          </a>
                          <a href={`tel:${lead.mobileNo}`} className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                            <Phone size={14} />
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFollowUpModalLead(lead);
                            setFollowUpForm({
                              status: 'Called - Interested',
                              nextFollowUpDate: lead.followUpDate || '',
                              nextFollowUpTime: lead.nextFollowUpTime || '',
                              remarks: '',
                              leadStage: lead.leadStage || '',
                            });
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:underline"
                        >
                          + Follow-up
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW (Crisp Pure White background, exact match to reference screenshot table!) */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center">
              <AdminLoader />
              <span className="text-xs font-semibold text-slate-500 mt-3">Loading leads...</span>
            </div>
          ) : leads.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center px-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                <Users size={28} />
              </div>
              <h3 className="text-base font-bold text-slate-900">No Leads Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                No admission leads match your selected filters. Try switching tabs or resetting filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fafc] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedLeadIds.length === leads.length && leads.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-3 w-12 text-center">S.N.</th>
                    <th className="py-3 px-4 min-w-[240px]">Client Info</th>
                    <th className="py-3 px-4 min-w-[170px]">Pitch Service</th>
                    <th className="py-3 px-4 min-w-[220px]">Followup</th>
                    <th className="py-3 px-4 min-w-[150px]">Lead Stage</th>
                    <th className="py-3 px-4 min-w-[160px]">Assign User</th>
                    <th className="py-3 px-4 min-w-[130px] text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {leads.map((lead, idx) => {
                    const cleanPhone = String(lead.mobileNo || '').replace(/[^\d]/g, '');
                    const waPhone = cleanPhone.startsWith('91') ? cleanPhone : `91${cleanPhone}`;
                    const followCount = (lead.followup && lead.followup.length) || 0;
                    const lastFollow = lead.followup && lead.followup[0];

                    return (
                      <tr
                        key={lead._id}
                        className="hover:bg-slate-50/80 transition-colors border-b border-slate-200 bg-white"
                      >
                        {/* Checkbox */}
                        <td className="py-4 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.includes(lead._id)}
                            onChange={() => toggleSelectLead(lead._id)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>

                        {/* S.N. */}
                        <td className="py-4 px-3 text-center font-bold text-slate-400">
                          {(page - 1) * limit + idx + 1}
                        </td>

                        {/* Client Info (Student Name, Avatar, Tags, Country, Date) */}
                        <td className="py-4 px-4">
                          <div className="flex items-start gap-2.5">
                            {/* Avatar Circle */}
                            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                              {lead.name ? lead.name.slice(0, 2).toUpperCase() : 'LE'}
                            </div>

                            <div className="space-y-1">
                              {/* Name + Copy */}
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-sm text-slate-900 leading-tight">
                                  {lead.name}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(`${lead.name} - ${lead.mobileNo}`);
                                    toast.success('Copied student info!');
                                  }}
                                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  title="Copy Info"
                                >
                                  <Edit size={11} />
                                </button>
                              </div>

                              {/* Badges Row (Service, Lead Type) */}
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  Admission
                                </span>
                                {lead.leadType === 'Hot' ? (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-0.5">
                                    <Flame size={10} className="fill-rose-500" /> Hot
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    ● {lead.leadType}
                                  </span>
                                )}
                              </div>

                              {/* Country / City */}
                              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                                <span>🇮🇳 {lead.city || lead.state || lead.country || 'India'}</span>
                              </div>

                              {/* Timestamp */}
                              <div className="text-[10px] text-slate-400 font-mono">
                                Added {new Date(lead.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })},{' '}
                                {new Date(lead.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                              </div>

                              {/* Contact */}
                              <div className="text-[11px] font-mono font-bold text-slate-800">
                                {lead.mobileNo}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Pitch Service / Target Institute & Course */}
                        <td className="py-4 px-4">
                          <div className="space-y-1.5">
                            {/* Course Badges */}
                            <div className="inline-block px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                              {lead.courseName || lead.interestedCourse || 'Direct Admission'}
                            </div>

                            {/* Target Institute */}
                            <div className="text-xs">
                              <span className="font-bold text-slate-800 block truncate max-w-[160px]">
                                {lead.institute?.name || lead.instituteName || '—'}
                              </span>
                              {lead.institute?.slug && (
                                <Link
                                  href={`/institute/${lead.institute.slug}`}
                                  target="_blank"
                                  className="text-[10px] font-bold text-blue-600 hover:underline flex items-center gap-0.5 mt-0.5"
                                >
                                  <span>View Profile</span>
                                  <ExternalLink size={10} />
                                </Link>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Followup Details (Exact layout matching screenshot!) */}
                        <td className="py-4 px-4">
                          <div className="space-y-1">
                            {/* Follow up count link */}
                            <button
                              type="button"
                              onClick={() => setHistoryModalLead(lead)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                            >
                              <span>Follow Up ({followCount})</span>
                            </button>

                            {/* Reason / Remarks */}
                            {lead.remarks ? (
                              <p className="text-xs text-slate-700 font-semibold line-clamp-1">
                                Reason: <span className="font-normal">{lead.remarks}</span>
                              </p>
                            ) : null}

                            {/* Last Followup */}
                            {lastFollow && (
                              <p className="text-[11px] text-slate-500">
                                Last followup: {new Date(lastFollow.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}{' '}
                                by <span className="font-semibold text-slate-700">{lastFollow.doneByName || 'Counselor'}</span>
                              </p>
                            )}

                            {/* Next Followup */}
                            {lead.followUpDate ? (
                              <p className="text-[11px] font-bold text-slate-800">
                                Next followup on: {lead.followUpDate} {lead.nextFollowUpTime || ''}
                              </p>
                            ) : null}

                            {/* Delay Indicator Pill */}
                            {lead.isDelayed ? (
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-extrabold mt-1">
                                <AlertTriangle size={11} />
                                <span>{lead.delayDays}d delay</span>
                              </div>
                            ) : !lead.followUpDate ? (
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-medium mt-1">
                                <span>No followup set</span>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold mt-1">
                                <span>✓ Scheduled</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Lead Stage (Interactive Dropdown Pill) */}
                        <td className="py-4 px-4">
                          <select
                            value={lead.leadStage || 'Pending'}
                            onChange={(e) => handleQuickStageChange(lead._id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer bg-white text-slate-800 border-slate-300 focus:ring-1 focus:ring-blue-500 shadow-2xs"
                          >
                            <option value="Pending">🟡 Pending</option>
                            <option value="Contacted">🔵 Contacted</option>
                            <option value="In Follow-up">🟣 In Follow-up</option>
                            <option value="Admitted">🟢 Admitted</option>
                            <option value="Rejected">🔴 Rejected</option>
                          </select>
                        </td>

                        {/* Assign User (Created & Assigned Counselor) */}
                        <td className="py-4 px-4">
                          <div className="text-[11px] space-y-0.5">
                            <div className="flex items-center gap-1 text-slate-500">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>CREATED: {new Date(lead.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                            </div>
                            <div className="font-bold text-slate-700">
                              by {lead.user?.name || 'System / Web'}
                            </div>

                            <div className="pt-1 flex items-center gap-1 text-blue-600 font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                              <span>ASSIGNED:</span>
                            </div>
                            <div className="font-bold text-slate-800">
                              {session?.user?.name || 'Admission Counselor'}
                            </div>
                          </div>
                        </td>

                        {/* Actions (WhatsApp, Call, Notes, History, Delete) */}
                        <td className="py-4 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {/* WhatsApp Direct */}
                            <a
                              href={`https://wa.me/${waPhone}?text=${encodeURIComponent(
                                `Hello ${lead.name}, regarding your admission enquiry for ${
                                  lead.institute?.name || lead.instituteName || 'our institute'
                                } on Education Masters...`
                              )}`}
                              target="_blank"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition shadow-2xs"
                              title="Chat on WhatsApp"
                            >
                              <MessageCircle size={15} />
                            </a>

                            {/* Direct Call */}
                            <a
                              href={`tel:${lead.mobileNo}`}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition shadow-2xs"
                              title="Call Student"
                            >
                              <Phone size={15} />
                            </a>

                            {/* Log Followup Modal */}
                            <button
                              type="button"
                              onClick={() => {
                                setFollowUpModalLead(lead);
                                setFollowUpForm({
                                  status: 'Called - Interested',
                                  nextFollowUpDate: lead.followUpDate || '',
                                  nextFollowUpTime: lead.nextFollowUpTime || '',
                                  remarks: '',
                                  leadStage: lead.leadStage || '',
                                });
                              }}
                              className="p-1.5 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100 transition shadow-2xs cursor-pointer"
                              title="Log Follow-up Call"
                            >
                              <MessageSquare size={15} />
                            </button>

                            {/* View History */}
                            <button
                              type="button"
                              onClick={() => setHistoryModalLead(lead)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition shadow-2xs cursor-pointer"
                              title="View Followup History"
                            >
                              <History size={15} />
                            </button>

                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => openEditModal(lead)}
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 transition shadow-2xs cursor-pointer"
                              title="Edit Lead"
                            >
                              <Edit size={15} />
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(lead._id)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition shadow-2xs cursor-pointer"
                              title="Delete Lead"
                            >
                              <Trash2 size={15} />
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

          {/* Pagination */}
          {pages > 1 && (
            <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 bg-white">
              <span>
                Showing {leads.length} of {total} leads
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-30 transition cursor-pointer hover:bg-slate-50"
                >
                  Previous
                </button>
                <span className="px-3 py-1 font-bold text-slate-900">
                  {page} / {pages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(pages, p + 1))}
                  disabled={page >= pages}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-30 transition cursor-pointer hover:bg-slate-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Log Follow-Up Modal (Crisp Pure White) */}
      {followUpModalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 relative">
            <button
              type="button"
              onClick={() => setFollowUpModalLead(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full transition cursor-pointer"
            >
              <X size={18} />
            </button>

            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-blue-600 block">
                Counselor Follow-up Log
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-0.5">
                {followUpModalLead.name}
              </h3>
              <p className="text-xs text-slate-500">
                Institute: {followUpModalLead.institute?.name || followUpModalLead.instituteName}
              </p>
            </div>

            <form onSubmit={handleFollowUpSubmit} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Follow-Up Call Outcome / Status *
                </label>
                <select
                  value={followUpForm.status}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, status: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  required
                >
                  <option value="Called - Interested">📞 Called - Interested</option>
                  <option value="Call Not Answered / Busy">📵 Call Not Answered / Busy</option>
                  <option value="Campus Visit Scheduled">🏫 Campus Visit Scheduled</option>
                  <option value="Follow-up Required">🔄 Callback Requested / Follow-up Required</option>
                  <option value="Fee Details Shared">📄 Fee & Syllabus Details Shared</option>
                  <option value="Admitted / Enrolled">🎓 Admitted / Enrolled</option>
                  <option value="Not Interested / Rejected">❌ Not Interested / Rejected</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Next Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={followUpForm.nextFollowUpDate}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, nextFollowUpDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Next Follow-up Time
                  </label>
                  <input
                    type="time"
                    value={followUpForm.nextFollowUpTime}
                    onChange={(e) => setFollowUpForm({ ...followUpForm, nextFollowUpTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Counselor Remarks & Discussion Summary
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Student enquired about hostel and weekend batch timings. Scheduled campus visit on Friday..."
                  value={followUpForm.remarks}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-xl transition shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Saving Follow-up...' : 'Save Follow-Up Entry'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Follow-Up History & Timeline Modal (Crisp Pure White) */}
      {historyModalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 relative max-h-[85vh] flex flex-col">
            <button
              type="button"
              onClick={() => setHistoryModalLead(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full transition cursor-pointer"
            >
              <X size={18} />
            </button>

            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-blue-600 block">
                Complete Lead History
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-0.5">
                {historyModalLead.name}
              </h3>
              <p className="text-xs text-slate-500">
                Phone: {historyModalLead.mobileNo} • {historyModalLead.institute?.name || historyModalLead.instituteName}
              </p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 py-1">
              {!historyModalLead.followup || historyModalLead.followup.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <Clock size={24} className="mx-auto mb-2 opacity-50" />
                  <span>No previous follow-up records found.</span>
                </div>
              ) : (
                <div className="relative border-l-2 border-slate-200 ml-3 space-y-4 py-1">
                  {historyModalLead.followup.map((f, i) => (
                    <div key={i} className="ml-5 relative">
                      <div className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white" />
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                          <span>{f.status}</span>
                          <span className="text-[10px] font-normal text-slate-400">
                            {new Date(f.createdAt).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
                        {f.remarks && (
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {f.remarks}
                          </p>
                        )}
                        <div className="flex items-center justify-between pt-1 text-[10px] text-slate-400">
                          <span>By: {f.doneByName || 'Counselor'} ({f.doneByRole || 'Staff'})</span>
                          {f.nextFollowUpDate && (
                            <span className="font-semibold text-amber-600">
                              Next: {f.nextFollowUpDate} {f.nextFollowUpTime || ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setHistoryModalLead(null)}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 rounded-xl transition cursor-pointer"
            >
              Close History
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Lead Modal (Crisp Pure White) */}
      {(isAddModalOpen || editModalLead) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setEditModalLead(null);
              }}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-full transition cursor-pointer"
            >
              <X size={18} />
            </button>

            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-blue-600 block">
                {editModalLead ? 'Edit Lead Profile' : 'New Admission Lead Intake'}
              </span>
              <h3 className="text-lg font-black text-slate-900 mt-0.5">
                {editModalLead ? editModalLead.name : 'Record Student Enquiry'}
              </h3>
            </div>

            <form onSubmit={handleLeadFormSubmit} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Target Institute *
                </label>
                <select
                  value={leadForm.institute}
                  onChange={(e) => setLeadForm({ ...leadForm, institute: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  required
                >
                  <option value="">Select Target Institute...</option>
                  {institutesList.map((inst) => (
                    <option key={inst._id} value={inst._id}>
                      {inst.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp / Mobile *
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 9876543210"
                    value={leadForm.mobileNo}
                    onChange={(e) => setLeadForm({ ...leadForm, mobileNo: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="name@example.com"
                    value={leadForm.email}
                    onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Course / Degree
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MBA, B.Tech, UPSC"
                    value={leadForm.courseName}
                    onChange={(e) => setLeadForm({ ...leadForm, courseName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Dehradun"
                    value={leadForm.city}
                    onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="e.g. Uttarakhand"
                    value={leadForm.state}
                    onChange={(e) => setLeadForm({ ...leadForm, state: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lead Quality (Type)
                  </label>
                  <select
                    value={leadForm.leadType}
                    onChange={(e) => setLeadForm({ ...leadForm, leadType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Fresh">Fresh</option>
                    <option value="Hot">Hot</option>
                    <option value="Warm">Warm</option>
                    <option value="Cold">Cold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lead Stage
                  </label>
                  <select
                    value={leadForm.leadStage}
                    onChange={(e) => setLeadForm({ ...leadForm, leadStage: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Contacted">Contacted</option>
                    <option value="In Follow-up">In Follow-up</option>
                    <option value="Admitted">Admitted</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Counselor Notes / Remarks
                </label>
                <textarea
                  rows={2}
                  placeholder="Additional notes about student's requirement or background..."
                  value={leadForm.remarks}
                  onChange={(e) => setLeadForm({ ...leadForm, remarks: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#2563eb] hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-xl transition shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Saving...' : editModalLead ? 'Update Lead' : 'Create Admission Lead'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDeleteLead}
        title="Delete Admission Lead?"
        message="Are you sure you want to permanently delete this student enquiry? All logged follow-up notes will also be removed."
      />
    </div>
  );
}
