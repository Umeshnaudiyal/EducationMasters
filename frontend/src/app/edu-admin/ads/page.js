'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  Megaphone,
  Search,
  RefreshCw,
  Plus,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Eye,
  ExternalLink,
  RotateCcw,
  Code,
  Image as ImageIcon,
  Check,
  X,
  Sliders,
  Layers,
  Sparkles,
  MousePointerClick,
  BarChart2,
  Tv,
  Layout,
  FileText,
  Building2,
  HelpCircle,
  Power,
  List,
  LayoutGrid,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Clock,
  MapPin,
  Globe,
} from 'lucide-react';
import { INDIAN_STATES_DATA } from '@/utils/indianStatesData';
import { useRBAC } from '@/context/RBACContext';
import { useToast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';
import { AD_SLOTS } from '@/config/adSlots';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';

export default function AdminAdManagementPage() {
  const { data: session } = useSession();
  const { hasPermission, userRole } = useRBAC();
  const { showToast } = useToast();

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSlots: AD_SLOTS.length,
    activeCustomAds: 0,
    usingDefault: AD_SLOTS.length,
    totalImpressions: 0,
    totalClicks: 0,
  });

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // View Mode: 'list' (default compact view) | 'grid'
  const [viewMode, setViewMode] = useState('list');

  // Pagination: Default 25 items per page
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [statePickerSearch, setStatePickerSearch] = useState('');

  // Quick Preview modal state
  const [previewModalSlot, setPreviewModalSlot] = useState(null);
  const [previewModalTab, setPreviewModalTab] = useState('default'); // 'default' | 'live'

  // Preview Mode for each slot in grid cards: { [slotKey]: 'live' | 'default' }
  const [previewModes, setPreviewModes] = useState({});

  // Edit / Customize Modal state
  const [editingSlot, setEditingSlot] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    ad_type: 'carousel', // 'carousel' | 'custom_code'
    slides: [
      {
        image_url: '',
        target_url: '',
        alt_text: '',
      },
    ],
    rotation_interval: 30, // 30s per slide
    open_in_new_tab: true,
    rel: 'sponsored nofollow noopener noreferrer',
    code: '',
    active: true,
    target_states: [],
    apply_to_pages: 'both',
    notes: '',
  });

  const [uploadingSlideIdx, setUploadingSlideIdx] = useState(null);
  const [modalPreviewIdx, setModalPreviewIdx] = useState(0);

  // Media Library Popup State
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [targetSlideIdxForMedia, setTargetSlideIdxForMedia] = useState(0);

  const handleOpenMediaPopup = (slideIdx) => {
    setTargetSlideIdxForMedia(slideIdx);
    setMediaModalOpen(true);
  };

  const handleMediaSelected = (media) => {
    if (!media) return;
    const mediaUrl =
      media.url ||
      media.file_url ||
      (media.file ? (media.file.startsWith('http') ? media.file : `${BACKEND_URL}/${media.file.replace(/^\/+/, '')}`) : '');
    const mediaAlt = media.alt || media.name || '';

    setFormData((prev) => {
      const nextSlides = [...prev.slides];
      if (nextSlides[targetSlideIdxForMedia]) {
        nextSlides[targetSlideIdxForMedia] = {
          ...nextSlides[targetSlideIdxForMedia],
          image_url: mediaUrl,
          alt_text: nextSlides[targetSlideIdxForMedia].alt_text || mediaAlt,
        };
      }
      return { ...prev, slides: nextSlides };
    });
    setMediaModalOpen(false);
    showToast('Image selected from Media Library!', 'success');
  };

  // Auto-rotate modal preview every 30s if multiple slides
  useEffect(() => {
    if (!isModalOpen || formData.ad_type !== 'carousel' || formData.slides.length <= 1) return;
    const timer = setInterval(() => {
      setModalPreviewIdx((prev) => (prev + 1) % formData.slides.length);
    }, 30000);
    return () => clearInterval(timer);
  }, [isModalOpen, formData.ad_type, formData.slides.length]);

  const handleAddSlide = () => {
    setFormData((prev) => ({
      ...prev,
      slides: [...prev.slides, { image_url: '', target_url: '', alt_text: '' }],
    }));
  };

  const handleRemoveSlide = (idx) => {
    setFormData((prev) => {
      const next = prev.slides.filter((_, i) => i !== idx);
      return { ...prev, slides: next.length > 0 ? next : [{ image_url: '', target_url: '', alt_text: '' }] };
    });
  };

  const handleMoveSlide = (idx, dir) => {
    setFormData((prev) => {
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.slides.length) return prev;
      const next = [...prev.slides];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return { ...prev, slides: next };
    });
  };

  const handleSlideChange = (idx, field, value) => {
    setFormData((prev) => {
      const next = [...prev.slides];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, slides: next };
    });
  };

  const handleUploadSlideFile = async (e, idx) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WebP)', 'error');
      return;
    }

    setUploadingSlideIdx(idx);
    try {
      const token = getAuthToken();
      const body = new FormData();
      body.append('file', file);
      body.append('title', file.name);

      const res = await fetch(`${BACKEND_URL}/apis/v1/media/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body,
      });

      const json = await res.json();
      const uploadedUrl = json.data?.file_url || json.data?.url || json.data?.file;
      if (json.success && uploadedUrl) {
        setFormData((prev) => {
          const next = [...prev.slides];
          next[idx] = {
            ...next[idx],
            image_url: uploadedUrl,
            alt_text: next[idx].alt_text || file.name.replace(/\.[^/.]+$/, ''),
          };
          return { ...prev, slides: next };
        });
        showToast('Image uploaded successfully!', 'success');
      } else {
        showToast(json.message || 'Image upload failed. Please try again.', 'error');
      }
    } catch (err) {
      console.error('Ad image upload error:', err);
      showToast('Error uploading image to server.', 'error');
    } finally {
      setUploadingSlideIdx(null);
      e.target.value = '';
    }
  };

  // Extract auth token
  const getAuthToken = useCallback(() => {
    return (
      session?.user?.accessToken ||
      (typeof window !== 'undefined' ? localStorage.getItem('token') : '')
    );
  }, [session]);

  // Fetch all slots and adverts
  const fetchAdSlots = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/adverts/slots`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const json = await res.json();
      const adsBySlotKey = {};
      if (json.success && Array.isArray(json.data)) {
        json.data.forEach((item) => {
          if (item && item.advert && item.key) {
            adsBySlotKey[item.key] = item.advert;
          }
        });
      }

      let activeCustomCount = 0;
      let totalImpressions = 0;
      let totalClicks = 0;

      // Always guarantee EVERY slot from AD_SLOTS registry is present
      const mergedSlots = AD_SLOTS.map((slot) => {
        const configuredAd = adsBySlotKey[slot.key] || null;
        const isCustomActive = !!(configuredAd && configuredAd.active);

        if (isCustomActive) activeCustomCount++;
        if (configuredAd) {
          totalImpressions += configuredAd.impressions || 0;
          totalClicks += configuredAd.clicks || 0;
        }

        return {
          ...slot,
          advert: configuredAd,
          isConfigured: !!configuredAd,
          isCustomActive,
          status: !configuredAd ? 'default' : configuredAd.active ? 'active' : 'paused',
        };
      });

      setSlots(mergedSlots);
      setStats({
        totalSlots: AD_SLOTS.length,
        activeCustomAds: activeCustomCount,
        usingDefault: AD_SLOTS.length - activeCustomCount,
        totalImpressions,
        totalClicks,
      });
    } catch (err) {
      console.error('Failed to load ad slots:', err);
      showToast('Could not connect to backend advert service. Showing offline list.', 'warning');
      setSlots(
        AD_SLOTS.map((s) => ({
          ...s,
          advert: null,
          isConfigured: false,
          isCustomActive: false,
          status: 'default',
        }))
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthToken, showToast]);

  useEffect(() => {
    fetchAdSlots();
  }, [fetchAdSlots]);

  // Open Edit Modal
  const handleOpenEdit = (slot) => {
    setEditingSlot(slot);
    setModalPreviewIdx(0);
    const currentAd = slot.advert;

    if (currentAd) {
      let initialSlides = [];
      if (Array.isArray(currentAd.slides) && currentAd.slides.length > 0) {
        initialSlides = currentAd.slides.map((s) => ({
          image_url: s.image_url || '',
          target_url: s.target_url || '',
          alt_text: s.alt_text || '',
        }));
      } else if (currentAd.image_url) {
        initialSlides = [
          {
            image_url: currentAd.image_url,
            target_url: currentAd.target_url || currentAd.hlink || '',
            alt_text: currentAd.title || '',
          },
        ];
      } else {
        initialSlides = [{ image_url: '', target_url: '', alt_text: '' }];
      }

      setFormData({
        ad_type: currentAd.ad_type === 'custom_code' ? 'custom_code' : 'carousel',
        slides: initialSlides,
        rotation_interval: currentAd.rotation_interval || 30,
        open_in_new_tab: currentAd.open_in_new_tab !== false,
        rel: currentAd.rel || 'sponsored nofollow noopener noreferrer',
        code: currentAd.code || '',
        active: currentAd.active !== false,
        target_states: Array.isArray(currentAd.target_states) ? currentAd.target_states : [],
        apply_to_pages: currentAd.apply_to_pages || 'both',
        notes: currentAd.notes || '',
      });
    } else {
      setFormData({
        ad_type: 'carousel',
        slides: [
          {
            image_url: '',
            target_url: '',
            alt_text: `${slot.name} Promotion`,
          },
        ],
        rotation_interval: 30,
        open_in_new_tab: true,
        rel: 'sponsored nofollow noopener noreferrer',
        code: '',
        active: true,
        target_states: [],
        apply_to_pages: 'both',
        notes: '',
      });
    }
    setStatePickerSearch('');
    setIsModalOpen(true);
  };

  // Save Ad Form Submit
  const handleSaveAd = async (e) => {
    e.preventDefault();
    if (!editingSlot) return;

    const validSlides = formData.slides.filter((s) => s.image_url && s.image_url.trim());

    if (formData.ad_type === 'carousel' && validSlides.length === 0) {
      showToast('Please add at least one slide with an image URL or uploaded file.', 'error');
      return;
    }

    if (formData.ad_type === 'custom_code' && !formData.code.trim()) {
      showToast('Please paste your Google AdSense or HTML script code.', 'error');
      return;
    }

    setSaving(true);
    try {
      const token = getAuthToken();
      const payload = {
        slot_key: editingSlot.key,
        name: editingSlot.name,
        ad_type: formData.ad_type,
        slides: validSlides,
        image_url: validSlides[0]?.image_url || '',
        target_url: validSlides[0]?.target_url || '',
        title: validSlides[0]?.alt_text || editingSlot.name,
        rotation_interval: 30,
        open_in_new_tab: formData.open_in_new_tab,
        rel: 'sponsored nofollow noopener noreferrer',
        code: formData.code,
        active: formData.active,
        notes: formData.notes,
        dimensions: editingSlot.dimensions,
      };

      const res = await fetch(`${BACKEND_URL}/apis/v1/adverts/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        showToast(json.message || 'Ad space successfully saved!', 'success');
        setIsModalOpen(false);
        fetchAdSlots();
      } else {
        showToast(json.message || 'Failed to save ad', 'error');
      }
    } catch (err) {
      console.error('Save ad error:', err);
      showToast('Error saving ad to backend.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Toggle Active/Paused Status
  const handleToggleStatus = async (slot) => {
    if (!slot.advert) {
      // If not configured yet, prompt to customize
      handleOpenEdit(slot);
      return;
    }

    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/adverts/${slot.key}/toggle`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const json = await res.json();
      if (json.success) {
        showToast(json.message, 'success');
        fetchAdSlots();
      } else {
        showToast(json.message || 'Failed to toggle ad status', 'error');
      }
    } catch (err) {
      console.error('Toggle error:', err);
      showToast('Failed to toggle status.', 'error');
    }
  };

  // Reset Slot to Default Static View
  const handleResetToDefault = async (slot) => {
    if (!slot.advert) {
      showToast('This space is already displaying its static default view.', 'info');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to reset "${slot.name}" to its original default static view?\n\nThis will remove the custom dynamic ad configuration.`
    );
    if (!confirmed) return;

    try {
      const token = getAuthToken();
      const res = await fetch(`${BACKEND_URL}/apis/v1/adverts/${slot.key}/reset`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const json = await res.json();
      if (json.success) {
        showToast(`"${slot.name}" has been reset to default static view.`, 'success');
        fetchAdSlots();
      } else {
        showToast(json.message || 'Failed to reset ad', 'error');
      }
    } catch (err) {
      console.error('Reset error:', err);
      showToast('Error resetting ad space.', 'error');
    }
  };

  // Filtered Slots
  const filteredSlots = useMemo(() => {
    return slots.filter((slot) => {
      // Category filter
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'subjects') {
          if (!['subjects', 'categories', 'departments'].includes(slot.category)) return false;
        } else if (categoryFilter === 'listings') {
          if (slot.category !== 'listings') return false;
        } else if (categoryFilter === 'state') {
          if (slot.category !== 'state') return false;
        } else if (slot.category !== categoryFilter) {
          return false;
        }
      }

      // Status filter
      if (statusFilter === 'active' && !slot.isCustomActive) return false;
      if (statusFilter === 'default' && slot.status !== 'default') return false;
      if (statusFilter === 'paused' && slot.status !== 'paused') return false;

      // Search query
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = slot.name.toLowerCase().includes(q);
        const matchesPage = slot.page.toLowerCase().includes(q);
        const matchesKey = slot.key.toLowerCase().includes(q);
        const matchesSection = (slot.section || '').toLowerCase().includes(q);
        const matchesDimensions = (slot.dimensions || '').toLowerCase().includes(q);
        const matchesStates = Array.isArray(slot.advert?.target_states) && slot.advert.target_states.some((s) => s.toLowerCase().includes(q));
        return matchesName || matchesPage || matchesKey || matchesSection || matchesDimensions || matchesStates;
      }

      return true;
    });
  }, [slots, categoryFilter, statusFilter, search]);

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, statusFilter, search, pageSize]);

  // Pagination calculations
  const totalFiltered = filteredSlots.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / (pageSize === 'all' ? totalFiltered || 1 : Number(pageSize))));
  const paginatedSlots = useMemo(() => {
    if (pageSize === 'all') return filteredSlots;
    const size = Number(pageSize);
    const start = (currentPage - 1) * size;
    return filteredSlots.slice(start, start + size);
  }, [filteredSlots, currentPage, pageSize]);

  // States list filtered for modal state picker
  const filteredStatesForPicker = useMemo(() => {
    if (!statePickerSearch.trim()) return INDIAN_STATES_DATA;
    const q = statePickerSearch.toLowerCase().trim();
    return INDIAN_STATES_DATA.filter((s) => s.name.toLowerCase().includes(q) || s.slug.includes(q));
  }, [statePickerSearch]);

  // Toggle preview mode for a card
  const togglePreviewMode = (key) => {
    setPreviewModes((prev) => ({
      ...prev,
      [key]: prev[key] === 'default' ? 'live' : 'default',
    }));
  };

  return (
    <div className="space-y-4 w-full max-w-full pb-16">
      {/* ================= PAGE HEADER ================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-sm shadow-blue-500/25">
              <Megaphone size={20} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Ad Management System
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  Admin Only
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Manage, customize, and dynamically replace static website ad spaces with image banners, Google AdSense, or custom scripts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchAdSlots}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Refresh ad spaces status"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin text-blue-600' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ================= STATS OVERVIEW CARDS ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Total Ad Spaces</span>
            <Layout size={15} className="text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.totalSlots}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Predefined website placements</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Dynamic Ads Active</span>
            <Sparkles size={15} className="text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{stats.activeCustomAds}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Replaced static defaults</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Using Default Static View</span>
            <Layers size={15} className="text-slate-500" />
          </div>
          <div className="text-2xl font-bold text-slate-700">{stats.usingDefault}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Showing built-in static ads</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-1">
            <span>Total Tracked Clicks</span>
            <MousePointerClick size={15} className="text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-purple-600">
            {(stats.totalClicks || 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Total candidate interactions</p>
        </div>
      </div>

      {/* ================= FILTER & SEARCH BAR ================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 custom-scrollbar">
            {[
              { id: 'all', label: 'All Spaces', count: slots.length },
              { id: 'listings', label: 'Jobs & Listings', count: slots.filter((s) => s.category === 'listings').length },
              { id: 'state', label: 'State Pages', count: slots.filter((s) => s.category === 'state').length },
              { id: 'sidebar', label: 'Right Sidebar', count: slots.filter((s) => s.category === 'sidebar').length },
              { id: 'home', label: 'Home Page', count: slots.filter((s) => s.category === 'home').length },
              { id: 'article', label: 'Articles & Posts', count: slots.filter((s) => s.category === 'article').length },
              { id: 'mcq', label: 'MCQ Practice', count: slots.filter((s) => s.category === 'mcq').length },
              { id: 'institutes', label: 'Institutes', count: slots.filter((s) => s.category === 'institutes').length },
              { id: 'subjects', label: 'Subjects & Depts', count: slots.filter((s) => ['subjects', 'categories', 'departments'].includes(s.category)).length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${categoryFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${categoryFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Status Dropdown & View Mode Switcher */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <span className="text-xs text-slate-500 font-medium hidden sm:inline">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-slate-700 font-medium focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Dynamic Ads Only</option>
              <option value="default">Using Default View Only</option>
              <option value="paused">Paused Only</option>
            </select>

            {/* View Mode Toggle: List View (default) vs Grid Cards */}
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-xl border border-slate-200/80">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${viewMode === 'list'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
                title="List View (Compact - Covers less height)"
              >
                <List size={13} />
                <span>List View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${viewMode === 'grid'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
                title="Card Grid View"
              >
                <LayoutGrid size={13} />
                <span className="hidden sm:inline">Cards</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search input */}
        <div className="relative flex items-center">
          <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ad spaces by title, page (e.g. Home, Article, MCQ, Institutes), or dimensions..."
            className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 hover:bg-white focus:bg-white text-slate-800 placeholder-slate-400 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ================= AD SLOTS LIST GRID ================= */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Loading ad slots &amp; monetization spaces...</p>
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
            <Search size={20} />
          </div>
          <h3 className="text-sm font-bold text-slate-800">No matching ad spaces found</h3>
          <p className="text-xs text-slate-500">
            Try adjusting your search query or switching to &ldquo;All Spaces&rdquo;.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        /* ================= HIGH-DENSITY COMPACT LIST VIEW ================= */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 select-none">
                  <th className="py-2.5 px-3.5 w-10 text-center">#</th>
                  <th className="py-2.5 px-4 min-w-[300px]">Ad Space / Page Placement</th>
                  <th className="py-2.5 px-4 min-w-[130px]">Dimensions</th>
                  <th className="py-2.5 px-4 min-w-[140px]">Current Status</th>
                  <th className="py-2.5 px-4 min-w-[240px]">Active Display / Source</th>
                  <th className="py-2.5 px-4 min-w-[120px] text-center">Interactions</th>
                  <th className="py-2.5 px-4 min-w-[210px] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedSlots.map((slot, idx) => {
                  const globalIdx = pageSize === "all" ? idx + 1 : (currentPage - 1) * Number(pageSize) + idx + 1;
                  const hasCustom = !!slot.advert;
                  const isLiveCustom = slot.isCustomActive;

                  return (
                    <tr
                      key={slot.key}
                      className="hover:bg-blue-50/30 transition-colors group"
                    >
                      {/* Index */}
                      <td className="py-2.5 px-3.5 text-center font-mono text-[11px] text-slate-400">
                        {globalIdx}
                      </td>

                      {/* Name & Placement */}
                      <td className="py-2.5 px-4">
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-900 text-xs sm:text-[13px] leading-snug">
                              {slot.name}
                            </span>
                            {slot.category === 'state' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                State Ad
                              </span>
                            )}
                            {slot.advert?.target_states && slot.advert.target_states.length > 0 && !slot.advert.target_states.includes('all') && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-100 text-purple-800 border border-purple-200" title={slot.advert.target_states.join(', ')}>
                                {slot.advert.target_states.length === 1 ? slot.advert.target_states[0] : `${slot.advert.target_states.length} States`}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500">
                            <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200/70">
                              {slot.page}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-600 line-clamp-1">{slot.section}</span>
                            <span className="text-slate-300">•</span>
                            <code className="text-[10px] text-blue-600 font-mono font-medium">{slot.key}</code>
                          </div>
                        </div>
                      </td>

                      {/* Dimensions */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="inline-block font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70">
                          {slot.dimensions}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5">
                          {slot.recommendedSize}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {isLiveCustom ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Dynamic Active
                          </span>
                        ) : slot.status === 'paused' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Paused (Default)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            Default Static
                          </span>
                        )}
                      </td>

                      {/* Active Content / Source */}
                      <td className="py-2.5 px-4">
                        {isLiveCustom ? (
                          slot.advert.ad_type === 'custom_code' ? (
                            <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-semibold">
                              <Code size={13} className="shrink-0" />
                              <span className="truncate max-w-[220px]">Custom Script / AdSense</span>
                            </div>
                          ) : (slot.advert.slides?.length > 0 || slot.advert.image_url) ? (
                            <div className="flex items-center gap-2">
                              <img
                                src={slot.advert.slides?.[0]?.image_url || slot.advert.image_url}
                                alt=""
                                className="w-8 h-8 rounded object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 text-xs truncate max-w-[200px] flex items-center gap-1.5">
                                  {slot.advert.slides?.length > 1 ? (
                                    <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded font-bold">
                                      Carousel ({slot.advert.slides.length} Images • 30s)
                                    </span>
                                  ) : (
                                    <span>Single Image Ad</span>
                                  )}
                                </p>
                                <span className="text-[10px] text-slate-500 truncate block max-w-[200px]">
                                  {slot.advert.slides?.[0]?.alt_text || slot.advert.slides?.[0]?.target_url || slot.advert.target_url || slot.advert.name}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="font-bold text-slate-800 text-xs truncate max-w-[220px] block">
                              {slot.advert.title || 'Dynamic Text Banner'}
                            </span>
                          )
                        ) : (
                          <div className="min-w-0">
                            <span className="text-slate-700 font-semibold text-xs block truncate max-w-[240px]">
                              {slot.defaultType}
                            </span>
                            <span className="text-[10px] text-slate-400 line-clamp-1 max-w-[240px]">
                              {slot.description}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Impressions / Clicks */}
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <div className="font-mono text-xs text-slate-700 font-bold">
                          {(slot.advert?.impressions || 0).toLocaleString()}{' '}
                          <span className="text-[10px] font-normal text-slate-400">imp</span>
                        </div>
                        <div className="font-mono text-[11px] text-blue-600 font-semibold">
                          {(slot.advert?.clicks || 0).toLocaleString()}{' '}
                          <span className="text-[10px] font-normal text-slate-400">clicks</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Preview Eye Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewModalSlot(slot);
                              setPreviewModalTab(isLiveCustom ? 'live' : 'default');
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 rounded-lg transition cursor-pointer"
                            title="Preview Default Static & Live Custom Ad"
                          >
                            <Eye size={13} />
                          </button>

                          {/* Pause / Resume Button */}
                          {hasCustom && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(slot)}
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${slot.advert.active
                                ? 'text-amber-600 hover:bg-amber-50 border-amber-200 hover:border-amber-300'
                                : 'text-emerald-600 hover:bg-emerald-50 border-emerald-200 hover:border-emerald-300'
                                }`}
                              title={slot.advert.active ? 'Pause Custom Ad (Revert to Static Default)' : 'Activate Custom Ad'}
                            >
                              <Power size={13} />
                            </button>
                          )}

                          {/* Reset Button */}
                          {hasCustom && (
                            <button
                              type="button"
                              onClick={() => handleResetToDefault(slot)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition cursor-pointer"
                              title="Reset to Default Static View"
                            >
                              <RotateCcw size={13} />
                            </button>
                          )}

                          {/* Add / Edit Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(slot)}
                            className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-lg transition shadow-2xs flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Edit3 size={11} />
                            <span>{hasCustom ? 'Edit' : '+ Add Ad'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

            {/* Pagination Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-t border-slate-200 select-none">
              <div className="flex items-center gap-2 text-xs text-slate-600 flex-wrap">
                <span>Showing</span>
                <span className="font-bold text-slate-900">
                  {totalFiltered === 0 ? 0 : (currentPage - 1) * (pageSize === 'all' ? totalFiltered : Number(pageSize)) + 1}
                </span>
                <span>to</span>
                <span className="font-bold text-slate-900">
                  {pageSize === 'all' ? totalFiltered : Math.min(currentPage * Number(pageSize), totalFiltered)}
                </span>
                <span>of</span>
                <span className="font-bold text-slate-900">{totalFiltered}</span>
                <span>ad spaces</span>

                <span className="mx-2 text-slate-300">|</span>

                <span className="text-slate-500">Show:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(e.target.value === 'all' ? 'all' : Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-bold text-slate-700 focus:outline-none focus:border-blue-500"
                >
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                  <option value="all">Show All</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Previous
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-7 h-7 text-xs font-bold rounded flex items-center justify-center transition cursor-pointer ${
                        currentPage === pageNum
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
        </div>
      ) : (
        /* ================= GRID CARD VIEW ================= */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {paginatedSlots.map((slot) => {
            const hasCustom = !!slot.advert;
            const isLiveCustom = slot.isCustomActive;
            const previewMode = previewModes[slot.key] || (isLiveCustom ? 'live' : 'default');

            return (
              <div
                key={slot.key}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden group"
              >
                {/* Slot Card Header */}
                <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-slate-50/70 to-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200/80 uppercase tracking-wider">
                          {slot.page}
                        </span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/70">
                          {slot.dimensions}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug truncate">
                        {slot.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {slot.section}
                      </p>
                    </div>

                    {/* Status Pill */}
                    <div className="shrink-0">
                      {isLiveCustom ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          Dynamic Active
                        </span>
                      ) : slot.status === 'paused' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          Paused (Using Default)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs">
                          <span className="w-2 h-2 rounded-full bg-slate-400" />
                          Default Static View
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Body & Preview Container */}
                <div className="p-4 sm:p-5 space-y-3.5 flex-1 flex flex-col justify-between">
                  {/* Preview Selector Toolbar */}
                  <div className="flex items-center justify-between text-xs pb-1">
                    <span className="font-semibold text-slate-600 flex items-center gap-1">
                      <Eye size={13} className="text-blue-600" />
                      Visual Live Preview:
                    </span>
                    {hasCustom && (
                      <button
                        type="button"
                        onClick={() => togglePreviewMode(slot.key)}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
                      >
                        {previewMode === 'default' ? 'Switch to Dynamic Ad' : 'View Default Static Ad'}
                      </button>
                    )}
                  </div>

                  {/* Visual Preview Box */}
                  <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3 min-h-[110px] flex items-center justify-center relative overflow-hidden">
                    {previewMode === 'live' && hasCustom ? (
                      slot.advert.ad_type === 'custom_code' ? (
                        <div className="w-full text-center space-y-1 p-2 bg-white rounded-lg border border-slate-200 shadow-2xs">
                          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-indigo-700">
                            <Code size={13} /> Custom Script / Google AdSense Code
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono truncate max-w-sm mx-auto">
                            {slot.advert.code.slice(0, 80)}...
                          </p>
                        </div>
                      ) : slot.advert.image_url ? (
                        <div className="w-full text-center space-y-1">
                          <img
                            src={slot.advert.image_url}
                            alt="Dynamic ad preview"
                            className="max-h-24 w-auto mx-auto rounded object-contain shadow-2xs border border-slate-200"
                          />
                          {slot.advert.title && (
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {slot.advert.title}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="w-full p-2.5 bg-gradient-to-r from-purple-900 to-indigo-900 text-white rounded-lg text-xs flex items-center justify-between gap-2">
                          <span className="font-bold truncate">{slot.advert.title || 'Dynamic Ad'}</span>
                          <span className="bg-amber-400 text-slate-900 font-bold px-2 py-0.5 rounded text-[10px] shrink-0">
                            {slot.advert.button_text || 'Learn More'}
                          </span>
                        </div>
                      )
                    ) : (
                      /* Default Static View Preview */
                      <div className="w-full text-center space-y-1.5 p-2 bg-white rounded-lg border border-slate-200 shadow-2xs">
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-slate-50 text-slate-600 border border-slate-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          Default: {slot.defaultType}
                        </div>
                        <p className="text-xs text-slate-600 font-medium leading-snug">
                          {slot.description}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Ad Details / Performance stats */}
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100">
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Slot Key:</span>
                      <span className="font-mono text-slate-700 font-bold text-[11px] truncate block">
                        {slot.key}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Active State:</span>
                      <span className="font-bold text-[11px]">
                        {isLiveCustom ? (
                          <span className="text-emerald-600">Dynamic Active</span>
                        ) : (
                          <span className="text-slate-500">Built-in Static</span>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer Bar */}
                <div className="p-3 sm:px-5 sm:py-3.5 bg-slate-50/90 border-t border-slate-200/80 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {/* Reset to Default */}
                    <button
                      type="button"
                      onClick={() => handleResetToDefault(slot)}
                      disabled={!hasCustom}
                      className="px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 rounded-lg transition disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1 cursor-pointer"
                      title="Reset to default static view"
                    >
                      <RotateCcw size={12} />
                      <span className="hidden sm:inline">Reset Default</span>
                    </button>

                    {/* Toggle Active Switch */}
                    {hasCustom && (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(slot)}
                        className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition flex items-center gap-1 cursor-pointer ${slot.advert.active
                          ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          }`}
                      >
                        <Power size={12} />
                        <span>{slot.advert.active ? 'Pause Ad' : 'Activate'}</span>
                      </button>
                    )}
                  </div>

                  {/* Customize / Edit Button */}
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(slot)}
                    className="px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-lg transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 size={12} />
                    <span>{hasCustom ? 'Edit Ad' : 'Add Custom Ad'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= QUICK PREVIEW MODAL ================= */}
      {previewModalSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-blue-50/30 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Eye size={17} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-900 text-base leading-tight truncate">
                    Ad Space Preview: {previewModalSlot.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Dimensions: <span className="font-mono text-blue-700 font-bold">{previewModalSlot.dimensions}</span> • Placement: {previewModalSlot.page}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalSlot(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Preview Tabs */}
            <div className="px-5 pt-3 pb-2 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              <button
                type="button"
                onClick={() => setPreviewModalTab('default')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${previewModalTab === 'default'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
              >
                <Layers size={13} />
                <span>Default Static Ad</span>
              </button>
              {previewModalSlot.advert && (
                <button
                  type="button"
                  onClick={() => setPreviewModalTab('live')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${previewModalTab === 'live'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                >
                  <Sparkles size={13} />
                  <span>Custom Dynamic Ad</span>
                </button>
              )}
            </div>

            {/* Modal Body Preview Box */}
            <div className="p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-4 flex-1">
              {previewModalTab === 'live' && previewModalSlot.advert ? (
                /* Dynamic Ad Preview */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold">Format: {previewModalSlot.advert.ad_type === 'custom_code' ? 'Custom Script / AdSense' : 'Image Banner'}</span>
                    <span className="font-mono text-emerald-600 font-bold">Live Ad Status: {previewModalSlot.advert.active ? 'Active' : 'Paused'}</span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-center min-h-[140px]">
                    {previewModalSlot.advert.ad_type === 'custom_code' ? (
                      <div className="w-full text-center space-y-1.5 p-3 bg-white rounded-lg border border-slate-200 shadow-2xs">
                        <div className="flex items-center justify-center gap-1 text-xs font-bold text-indigo-700">
                          <Code size={14} /> Custom Script / Google AdSense Code
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono truncate max-w-md mx-auto">
                          {previewModalSlot.advert.code}
                        </p>
                      </div>
                    ) : previewModalSlot.advert.image_url ? (
                      <div className="w-full text-center space-y-2">
                        <img
                          src={previewModalSlot.advert.image_url}
                          alt="Dynamic ad preview"
                          className="max-h-48 w-auto mx-auto rounded-lg object-contain shadow-2xs border border-slate-200"
                        />
                        {previewModalSlot.advert.title && (
                          <p className="text-sm font-bold text-slate-900">
                            {previewModalSlot.advert.title}
                          </p>
                        )}
                        {previewModalSlot.advert.target_url && (
                          <a
                            href={previewModalSlot.advert.target_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
                          >
                            <span>Target: {previewModalSlot.advert.target_url}</span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="w-full p-4 bg-gradient-to-r from-purple-900 to-indigo-900 text-white rounded-xl flex items-center justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-sm">{previewModalSlot.advert.title || 'Dynamic Ad'}</h4>
                          <p className="text-xs text-purple-200">{previewModalSlot.advert.subtitle}</p>
                        </div>
                        <span className="bg-amber-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs shrink-0">
                          {previewModalSlot.advert.button_text || 'Learn More'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Default Static Ad Preview */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold">Default Type: {previewModalSlot.defaultType}</span>
                    <span className="font-mono text-slate-600">Built-In Layout</span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center space-y-2 min-h-[140px] flex flex-col items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      Default: {previewModalSlot.defaultType}
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 font-medium max-w-md mx-auto leading-relaxed">
                      {previewModalSlot.description}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      This is the exact built-in ad currently shown to all visitors on the live site when no dynamic ad is active.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setPreviewModalSlot(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition cursor-pointer"
              >
                Close Preview
              </button>

              <div className="flex items-center gap-2">
                {previewModalSlot.advert && (
                  <button
                    type="button"
                    onClick={() => {
                      const s = previewModalSlot;
                      setPreviewModalSlot(null);
                      handleResetToDefault(s);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-xl transition cursor-pointer"
                  >
                    Reset to Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const s = previewModalSlot;
                    setPreviewModalSlot(null);
                    handleOpenEdit(s);
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 size={13} />
                  <span>{previewModalSlot.advert ? 'Edit Ad' : '+ Add Custom Ad'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= EDIT / CUSTOMIZE AD MODAL ================= */}
      {isModalOpen && editingSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl my-6 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-blue-50/30 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Megaphone size={17} />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base sm:text-lg leading-tight">
                    Customize Ad: {editingSlot.name}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Dimensions: <span className="font-mono text-blue-700 font-bold">{editingSlot.dimensions}</span>
                    {editingSlot.recommendedSize && (
                      <> • Recommended: <span className="font-semibold text-slate-700">{editingSlot.recommendedSize}</span></>
                    )}
                    {' '}• Placement: {editingSlot.page}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form Scrollable Body */}
            <form onSubmit={handleSaveAd} noValidate className="p-4 sm:p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
              {/* Ad Format Selector Tabs */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Select Ad Format:
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, ad_type: 'carousel' }))}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${formData.ad_type === 'carousel'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <ImageIcon size={14} />
                    <span>Upload Ad Images / Carousel</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, ad_type: 'custom_code' }))}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${formData.ad_type === 'custom_code'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <Code size={14} />
                    <span>Google AdSense / Custom Script</span>
                  </button>
                </div>
              </div>

              {/* FORMAT 1: UPLOAD AD IMAGES / CAROUSEL */}
              {formData.ad_type === 'carousel' ? (
                <div className="space-y-4 pt-1">
                  {/* Carousel Policy Banner */}
                  <div className="p-3 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs text-blue-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-blue-800">
                      <Clock size={13} className="text-blue-600" />
                      <span>Round-Robin Carousel • 30s Rotation per Image</span>
                    </div>
                    <p className="text-[11px] text-blue-700 leading-relaxed">
                      Upload or link multiple promotional images. Each ad will display for <strong>30 seconds</strong> in a continuous round-robin sequence. Images render purely with their <strong>Alt Text</strong> (no text overlays), and all links use <code>rel=&ldquo;sponsored nofollow&rdquo;</code> for clean SEO compliance.
                    </p>
                  </div>

                  {/* Slides List */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Carousel Images ({formData.slides.length}):
                      </label>
                      <button
                        type="button"
                        onClick={handleAddSlide}
                        className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>Add Slide Image</span>
                      </button>
                    </div>

                    {formData.slides.map((slide, sIdx) => {
                      const isUploadingThis = uploadingSlideIdx === sIdx;

                      return (
                        <div
                          key={sIdx}
                          className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3 relative group transition hover:border-slate-300"
                        >
                          {/* Slide Card Header */}
                          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">
                                {sIdx + 1}
                              </span>
                              <span>Slide #{sIdx + 1}</span>
                              <span className="text-[10px] text-slate-500 font-normal">
                                (Displays for 30s)
                              </span>
                            </span>

                            <div className="flex items-center gap-1">
                              {/* Move Up */}
                              <button
                                type="button"
                                disabled={sIdx === 0}
                                onClick={() => handleMoveSlide(sIdx, -1)}
                                className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded cursor-pointer"
                                title="Move Up"
                              >
                                <ArrowUp size={12} />
                              </button>
                              {/* Move Down */}
                              <button
                                type="button"
                                disabled={sIdx === formData.slides.length - 1}
                                onClick={() => handleMoveSlide(sIdx, 1)}
                                className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded cursor-pointer"
                                title="Move Down"
                              >
                                <ArrowDown size={12} />
                              </button>
                              {/* Delete */}
                              {formData.slides.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSlide(sIdx)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer ml-1"
                                  title="Delete Slide"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Image Upload & URL Row */}
                          <div className="space-y-2">
                            <label className="block text-[11px] font-bold text-slate-700">
                              Ad Image:
                            </label>
                            <div className="flex flex-col sm:flex-row items-center gap-2">
                              {/* Thumbnail preview if URL exists */}
                              {slide.image_url ? (
                                <div className="w-16 h-12 rounded border border-slate-200 overflow-hidden shrink-0 bg-white flex items-center justify-center">
                                  <img
                                    src={slide.image_url}
                                    alt="Preview"
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                </div>
                              ) : null}

                              {/* Add Media Button */}
                              <button
                                type="button"
                                onClick={() => handleOpenMediaPopup(sIdx)}
                                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-lg text-xs font-bold transition inline-flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
                              >
                                <ImageIcon size={13} />
                                <span>Add Media</span>
                              </button>

                              {/* Direct URL or Relative Path input */}
                              <input
                                type="text"
                                value={slide.image_url}
                                onChange={(e) => handleSlideChange(sIdx, 'image_url', e.target.value)}
                                placeholder="/uploads/... or https://example.com/banner.png"
                                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                              />
                            </div>
                          </div>

                          {/* Target URL and Alt Text in 2 columns */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                                Destination / Promotional Click URL:
                              </label>
                              <input
                                type="text"
                                value={slide.target_url}
                                onChange={(e) => handleSlideChange(sIdx, 'target_url', e.target.value)}
                                placeholder="https://yourbrand.com/promotion or /mock-tests"
                                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-bold text-slate-700 mb-0.5">
                                Image Alt Text <span className="text-slate-400 font-normal">(for SEO &amp; Screen Readers)</span>:
                              </label>
                              <input
                                type="text"
                                value={slide.alt_text}
                                onChange={(e) => handleSlideChange(sIdx, 'alt_text', e.target.value)}
                                placeholder="e.g. Free SSC Mock Test Series Pass"
                                className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleAddSlide}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition border border-dashed border-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Add Another Carousel Slide Image</span>
                    </button>
                  </div>

                  {/* SEO & Link Options */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.open_in_new_tab}
                        onChange={(e) => setFormData((prev) => ({ ...prev, open_in_new_tab: e.target.checked }))}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span>Open promotional link in new tab (target=&ldquo;_blank&rdquo;)</span>
                    </label>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono bg-slate-200/80 px-1.5 py-0.5 rounded text-slate-700 text-[10px]">
                        rel=&ldquo;sponsored nofollow noopener noreferrer&rdquo;
                      </span>
                      <span>Promotional link attributes applied automatically.</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* FORMAT 2: CUSTOM SCRIPT / GOOGLE ADSENSE CODE */
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>HTML / JavaScript / Google AdSense Tag</span>
                      <span className="text-[11px] text-blue-600 font-normal">Supports &lt;script&gt;, &lt;ins&gt; and &lt;iframe&gt;</span>
                    </label>
                    <textarea
                      rows={7}
                      value={formData.code}
                      onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value }))}
                      placeholder={`<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-..." crossorigin="anonymous"></script>
<ins class="adsbygoogle"
     style="display:block"
     data-ad-client="ca-pub-..."
     data-ad-slot="1234567890"
     data-ad-format="auto"></ins>
<script>
     (adsbygoogle = window.adsbygoogle || []).push({});
</script>`}
                      className="w-full text-xs font-mono bg-slate-900 text-emerald-400 border border-slate-700 rounded-xl p-3 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Tip: Paste your official AdSense ad unit code or direct sponsor script snippet here. The system safely mounts and initializes it in real time.
                  </p>
                </div>
              )}

              {/* TARGET STATES & PLACEMENT SECTION */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                      Target States &amp; Placement:
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Choose whether this ad appears across all state pages or specific selected states.
                    </span>
                  </div>
                  {formData.target_states && formData.target_states.length > 0 && !formData.target_states.includes('all') && (
                    <span className="text-[11px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                      {formData.target_states.length} {formData.target_states.length === 1 ? 'State' : 'States'} Selected
                    </span>
                  )}
                </div>

                {/* Radio buttons for All States vs Specific */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, target_states: [] }))}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                      (!formData.target_states || formData.target_states.length === 0 || formData.target_states.includes('all'))
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Globe size={13} />
                    <span>All States (Pan-India)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!formData.target_states || formData.target_states.length === 0 || formData.target_states.includes('all')) {
                        setFormData((prev) => ({ ...prev, target_states: ['uttarakhand'] }));
                      }
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                      formData.target_states && formData.target_states.length > 0 && !formData.target_states.includes('all')
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <MapPin size={13} />
                    <span>Specific States Only</span>
                  </button>
                </div>

                {/* Specific States Multi-Select Picker */}
                {formData.target_states && formData.target_states.length > 0 && !formData.target_states.includes('all') && (
                  <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Selected States ({formData.target_states.length}):
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, target_states: INDIAN_STATES_DATA.map((s) => s.slug) }))}
                          className="text-[11px] text-blue-600 hover:underline font-bold cursor-pointer"
                        >
                          Select All (36)
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, target_states: [] }))}
                          className="text-[11px] text-slate-500 hover:underline cursor-pointer"
                        >
                          Clear All
                        </button>
                      </div>
                    </div>

                    {/* Selected state tags */}
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 bg-slate-50 rounded-lg border border-slate-200/80 custom-scrollbar">
                      {formData.target_states.map((slug) => {
                        const st = INDIAN_STATES_DATA.find((s) => s.slug === slug);
                        return (
                          <span
                            key={slug}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800"
                          >
                            <span>{st?.name || slug}</span>
                            <button
                              type="button"
                              onClick={() => setFormData((prev) => ({
                                ...prev,
                                target_states: prev.target_states.filter((s) => s !== slug),
                              }))}
                              className="hover:text-red-600 font-bold ml-0.5 cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                    </div>

                    {/* State Search & Checkboxes */}
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        value={statePickerSearch}
                        onChange={(e) => setStatePickerSearch(e.target.value)}
                        placeholder="Search states (e.g. Uttarakhand, Delhi, UP, Bihar)..."
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                      />
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-36 overflow-y-auto p-1 border border-slate-100 rounded-lg custom-scrollbar">
                        {filteredStatesForPicker.map((st) => {
                          const isChecked = formData.target_states.includes(st.slug);
                          return (
                            <label
                              key={st.slug}
                              className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs cursor-pointer transition select-none ${
                                isChecked ? 'bg-blue-50 text-blue-900 font-bold' : 'hover:bg-slate-50 text-slate-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormData((prev) => ({
                                      ...prev,
                                      target_states: [...(prev.target_states || []), st.slug],
                                    }));
                                  } else {
                                    setFormData((prev) => ({
                                      ...prev,
                                      target_states: (prev.target_states || []).filter((s) => s !== st.slug),
                                    }));
                                  }
                                }}
                                className="rounded text-blue-600 focus:ring-blue-500"
                              />
                              <span className="truncate">{st.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Apply To Page Types */}
                <div className="space-y-1 pt-1.5 border-t border-slate-200/80">
                  <span className="text-[11px] font-bold text-slate-700 block">Apply To Page Types:</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'both', label: 'Both Jobs & Portal' },
                      { id: 'jobs_only', label: 'State Jobs Only (/jobs)' },
                      { id: 'portal_only', label: 'Normal Portal Only' },
                    ].map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, apply_to_pages: pt.id }))}
                        className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition text-center border cursor-pointer ${
                          formData.apply_to_pages === pt.id
                            ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Status Switch */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Ad Status:</span>
                  <span className="text-[11px] text-slate-500">
                    {formData.active
                      ? 'Active: Replaces the default static ad on the live website immediately.'
                      : 'Paused: Keeps the ad saved, but leaves the default static view visible on live site.'}
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData((prev) => ({ ...prev, active: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                </label>
              </div>

              {/* Live Preview Inside Modal */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 block">
                    Interactive Ad Preview:
                  </span>
                  {formData.ad_type === 'carousel' && formData.slides.length > 1 && (
                    <span className="text-[11px] text-blue-600 font-semibold flex items-center gap-1">
                      <Clock size={11} /> Slide {modalPreviewIdx + 1} of {formData.slides.length} (Rotates every 30s)
                    </span>
                  )}
                </div>
                <div className="p-4 bg-slate-100 rounded-xl border border-slate-200 flex flex-col items-center justify-center min-h-[90px] relative">
                  {formData.ad_type === 'custom_code' ? (
                    <div className="text-center font-mono text-xs text-slate-600">
                      [Custom Script Snippet Rendered: {formData.code.length} characters]
                    </div>
                  ) : formData.slides.length > 0 && formData.slides[modalPreviewIdx]?.image_url ? (
                    <div className="w-full flex flex-col items-center gap-2">
                      <div className="relative group/prev max-h-36 overflow-hidden rounded-sm border border-slate-300 bg-white shadow-2xs">
                        <img
                          src={formData.slides[modalPreviewIdx].image_url}
                          alt={formData.slides[modalPreviewIdx].alt_text || 'Preview'}
                          className="max-h-36 w-auto rounded-sm object-contain"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <span className="absolute top-1 right-1 text-[9px] font-bold text-slate-600 bg-white/90 px-1 py-0.5 rounded shadow-2xs">
                          Ad
                        </span>
                      </div>

                      {/* Preview Dots / Selector */}
                      {formData.slides.length > 1 && (
                        <div className="flex items-center gap-1 pt-1">
                          {formData.slides.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setModalPreviewIdx(i)}
                              className={`h-1.5 rounded-full transition-all cursor-pointer ${i === modalPreviewIdx ? 'w-4 bg-blue-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                                }`}
                              title={`Preview Slide ${i + 1}`}
                            />
                          ))}
                        </div>
                      )}

                      <div className="text-center space-y-0.5">
                        <p className="text-[11px] text-slate-600 font-medium">
                          Alt: &ldquo;<span className="font-semibold text-slate-800">{formData.slides[modalPreviewIdx].alt_text || 'None specified'}</span>&rdquo;
                        </p>
                        {formData.slides[modalPreviewIdx].target_url && (
                          <p className="text-[10px] text-blue-600 truncate max-w-sm">
                            Click Link: {formData.slides[modalPreviewIdx].target_url}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 text-xs text-slate-500">
                      Upload or enter an image link above to see live carousel preview.
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Action Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving Ad...</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      <span>Save &amp; Apply Ad</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WordPress Style Media Library Modal Popup */}
      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        onSelect={handleMediaSelected}
        targetType="ad"
      />
    </div>
  );
}
