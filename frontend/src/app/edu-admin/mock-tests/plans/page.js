'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  CreditCard,
  Check,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  RefreshCw,
  Search,
  Copy,
  Layers,
  Zap,
  Tag,
  ShieldCheck,
  Eye,
  CheckCheck,
  Clock,
  Calendar,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { slugify } from '@/utils/slug';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

const API_BASE = BACKEND_URL;

// Professional Color Themes for Card Border, Badge & Tagline
const THEMES = {
  emerald: {
    id: 'emerald',
    name: 'Emerald (Free)',
    border: 'border-emerald-500 ring-4 ring-emerald-500/20',
    badge: 'bg-emerald-600 text-white',
    pill: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    taglineText: 'text-emerald-800 font-semibold',
    taglineBox: 'bg-emerald-50/90 border border-emerald-200/90 text-emerald-950 font-medium',
    check: 'bg-emerald-100 text-emerald-700',
    button: 'bg-emerald-600 hover:bg-emerald-700',
    swatchBg: 'bg-emerald-500',
  },
  amber: {
    id: 'amber',
    name: 'Amber (Popular)',
    border: 'border-amber-500 ring-4 ring-amber-500/20',
    badge: 'bg-amber-500 text-white',
    pill: 'bg-amber-50 text-amber-900 border border-amber-200',
    taglineText: 'text-amber-800 font-semibold',
    taglineBox: 'bg-amber-50/90 border border-amber-200/90 text-amber-950 font-medium',
    check: 'bg-amber-100 text-amber-700',
    button: 'bg-amber-600 hover:bg-amber-700',
    swatchBg: 'bg-amber-500',
  },
  purple: {
    id: 'purple',
    name: 'Purple (Value)',
    border: 'border-purple-500 ring-4 ring-purple-500/20',
    badge: 'bg-purple-600 text-white',
    pill: 'bg-purple-50 text-purple-800 border border-purple-200',
    taglineText: 'text-purple-800 font-semibold',
    taglineBox: 'bg-purple-50/90 border border-purple-200/90 text-purple-950 font-medium',
    check: 'bg-purple-100 text-purple-700',
    button: 'bg-purple-600 hover:bg-purple-700',
    swatchBg: 'bg-purple-500',
  },
  blue: {
    id: 'blue',
    name: 'Blue (Pro)',
    border: 'border-blue-500 ring-4 ring-blue-500/20',
    badge: 'bg-blue-600 text-white',
    pill: 'bg-blue-50 text-blue-800 border border-blue-200',
    taglineText: 'text-blue-800 font-semibold',
    taglineBox: 'bg-blue-50/90 border border-blue-200/90 text-blue-950 font-medium',
    check: 'bg-blue-100 text-blue-700',
    button: 'bg-[#2271b1] hover:bg-[#135e96]',
    swatchBg: 'bg-blue-500',
  },
  rose: {
    id: 'rose',
    name: 'Rose (Special)',
    border: 'border-rose-500 ring-4 ring-rose-500/20',
    badge: 'bg-rose-600 text-white',
    pill: 'bg-rose-50 text-rose-800 border border-rose-200',
    taglineText: 'text-rose-800 font-semibold',
    taglineBox: 'bg-rose-50/90 border border-rose-200/90 text-rose-950 font-medium',
    check: 'bg-rose-100 text-rose-700',
    button: 'bg-rose-600 hover:bg-rose-700',
    swatchBg: 'bg-rose-500',
  },
  indigo: {
    id: 'indigo',
    name: 'Indigo (Pass)',
    border: 'border-indigo-500 ring-4 ring-indigo-500/20',
    badge: 'bg-indigo-600 text-white',
    pill: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
    taglineText: 'text-indigo-800 font-semibold',
    taglineBox: 'bg-indigo-50/90 border border-indigo-200/90 text-indigo-950 font-medium',
    check: 'bg-indigo-100 text-indigo-700',
    button: 'bg-indigo-600 hover:bg-indigo-700',
    swatchBg: 'bg-indigo-500',
  },
  teal: {
    id: 'teal',
    name: 'Teal (Starter)',
    border: 'border-teal-500 ring-4 ring-teal-500/20',
    badge: 'bg-teal-600 text-white',
    pill: 'bg-teal-50 text-teal-800 border border-teal-200',
    taglineText: 'text-teal-800 font-semibold',
    taglineBox: 'bg-teal-50/90 border border-teal-200/90 text-teal-950 font-medium',
    check: 'bg-teal-100 text-teal-700',
    button: 'bg-teal-600 hover:bg-teal-700',
    swatchBg: 'bg-teal-500',
  },
};

const BADGE_PRESETS = [
  { label: '100% FREE', theme: 'emerald' },
  { label: 'MOST POPULAR', theme: 'amber' },
  { label: 'BEST VALUE', theme: 'purple' },
  { label: 'POPULAR PASS', theme: 'indigo' },
  { label: 'RECOMMENDED', theme: 'blue' },
  { label: 'LIMITED OFFER', theme: 'rose' },
];

const resolvePlanTheme = (item) => {
  if (item?.color_theme && THEMES[item.color_theme]) {
    return THEMES[item.color_theme];
  }
  const badgeStr = (item?.badge || '').toLowerCase();
  if (badgeStr.includes('free') || item?.is_free || Number(item?.price) === 0) {
    return THEMES.emerald;
  }
  if (badgeStr.includes('popular') || item?.is_popular) {
    return THEMES.amber;
  }
  if (badgeStr.includes('value')) {
    return THEMES.purple;
  }
  if (badgeStr.includes('pass')) {
    return THEMES.indigo;
  }
  if (badgeStr.includes('offer') || badgeStr.includes('hot') || badgeStr.includes('limited')) {
    return THEMES.rose;
  }
  if (badgeStr.includes('recommend') || badgeStr.includes('pro')) {
    return THEMES.blue;
  }
  return THEMES.purple;
};

const renderTagline = (tagline, taglineColor, theme) => {
  if (!tagline) return null;
  if (taglineColor === 'theme_text') {
    return (
      <p className={`text-xs mt-1.5 leading-relaxed ${theme.taglineText}`}>
        {tagline}
      </p>
    );
  }
  if (taglineColor === 'slate_dark') {
    return (
      <p className="text-xs mt-1.5 leading-relaxed text-slate-800 font-semibold">
        {tagline}
      </p>
    );
  }
  if (taglineColor === 'slate_muted') {
    return (
      <p className="text-xs mt-1.5 leading-relaxed text-slate-600 font-medium">
        {tagline}
      </p>
    );
  }
  // Default: theme_box (styled background box with themed border and high contrast)
  return (
    <div className={`mt-2 p-2 rounded-xl text-xs leading-relaxed ${theme.taglineBox}`}>
      {tagline}
    </div>
  );
};

// Professional Expiration Tenure Presets & Helpers
const TENURE_PRESETS = [
  { label: '30 Days', value: 30, unit: 'days' },
  { label: '60 Days', value: 60, unit: 'days' },
  { label: '90 Days', value: 90, unit: 'days' },
  { label: '1 Month', value: 1, unit: 'months' },
  { label: '3 Months', value: 3, unit: 'months' },
  { label: '6 Months', value: 6, unit: 'months' },
  { label: '1 Year', value: 1, unit: 'years' },
  { label: '2 Years', value: 2, unit: 'years' },
  { label: 'Lifetime', value: 1, unit: 'lifetime' },
];

const computeTenureHelper = (val, unit) => {
  const num = unit === 'lifetime' ? 1 : Math.max(1, Number(val) || 1);
  let label = `${num} Year${num > 1 ? 's' : ''}`;
  let days = 365;

  if (unit === 'days') {
    label = `${num} Day${num > 1 ? 's' : ''}`;
    days = num;
  } else if (unit === 'months') {
    label = `${num} Month${num > 1 ? 's' : ''}`;
    days = Math.round(num * 30.4375);
  } else if (unit === 'years') {
    label = `${num} Year${num > 1 ? 's' : ''}`;
    days = num * 365;
  } else if (unit === 'lifetime') {
    label = 'Lifetime';
    days = 36500;
  }

  return { label, days, num };
};

const parsePlanTenure = (plan) => {
  if (plan.duration_unit) {
    return {
      duration_value: plan.duration_unit === 'lifetime' ? 1 : Number(plan.duration_value) || 1,
      duration_unit: plan.duration_unit,
    };
  }
  const str = (plan.validity || '').toLowerCase();
  const days = Number(plan.validity_days) || 365;

  if (str.includes('lifetime') || days >= 36500) {
    return { duration_value: 1, duration_unit: 'lifetime' };
  }
  if (str.includes('day')) {
    const match = str.match(/\d+/);
    return { duration_value: match ? Number(match[0]) : days, duration_unit: 'days' };
  }
  if (str.includes('month')) {
    const match = str.match(/\d+/);
    return { duration_value: match ? Number(match[0]) : Math.round(days / 30), duration_unit: 'months' };
  }
  if (str.includes('year')) {
    const match = str.match(/\d+/);
    return { duration_value: match ? Number(match[0]) : Math.round(days / 365), duration_unit: 'years' };
  }
  if (days <= 60) return { duration_value: days, duration_unit: 'days' };
  if (days < 365) return { duration_value: Math.round(days / 30), duration_unit: 'months' };
  return { duration_value: Math.round(days / 365) || 1, duration_unit: 'years' };
};

export default function MockTestPlansManagePage() {
  const { data: session } = useSession();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverMessage, setServerMessage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    tagline: '',
    tagline_color: 'theme_box',
    color_theme: 'amber',
    price: 299,
    original_price: 599,
    validity: '1 Year',
    validity_days: 365,
    duration_value: 1,
    duration_unit: 'years',
    is_free: false,
    is_popular: true,
    badge: 'MOST POPULAR',
    features: [
      'Access to All Full Length & Sectional Tests',
      'Detailed Step-by-Step Solutions',
      'All India Rank & Percentile Report',
      'Unlimited Re-attempts & Deep Analytics',
    ],
    button_text: 'Select ₹299 Plan',
    status: 'active',
    order: 0,
  });

  const [formErrors, setFormErrors] = useState({});

  // Input Refs for client-side error scrolling & focusing
  const nameRef = useRef(null);
  const slugRef = useRef(null);
  const priceRef = useRef(null);
  const validityRef = useRef(null);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, item: null, isLoading: false });

  // Fetch plans
  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const res = await fetch(`${API_BASE}/apis/v1/mock-test-plans/admin/all`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.success) {
        setPlans(data.data || []);
      } else {
        setPlans([]);
      }
    } catch (err) {
      console.error('Fetch plans error:', err);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  // Open Create Form
  const handleOpenCreate = () => {
    setEditingPlan(null);
    setFormErrors({});
    setFormData({
      name: '',
      slug: '',
      tagline: 'Full access to mock tests with solutions and analytics.',
      tagline_color: 'theme_box',
      color_theme: 'indigo',
      price: 299,
      original_price: 599,
      validity: '1 Year',
      validity_days: 365,
      duration_value: 1,
      duration_unit: 'years',
      is_free: false,
      is_popular: false,
      badge: 'POPULAR PASS',
      features: [
        'Access to All Full Length & Sectional Tests',
        'Detailed Step-by-Step Solutions',
        'All India Rank & Percentile Report',
        'Unlimited Re-attempts & Deep Analytics',
      ],
      button_text: 'Select ₹299 Plan',
      status: 'active',
      order: 0,
    });
    setIsFormOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (plan) => {
    setEditingPlan(plan);
    setFormErrors({});
    const parsedTenure = parsePlanTenure(plan);
    setFormData({
      name: plan.name || '',
      slug: plan.slug || '',
      tagline: plan.tagline || '',
      tagline_color: plan.tagline_color || 'theme_box',
      color_theme: plan.color_theme || '',
      price: plan.price ?? 0,
      original_price: plan.original_price ?? 0,
      validity: plan.validity || '1 Year',
      validity_days: plan.validity_days || 365,
      duration_value: parsedTenure.duration_value,
      duration_unit: parsedTenure.duration_unit,
      is_free: Boolean(plan.is_free),
      is_popular: Boolean(plan.is_popular),
      badge: plan.badge || '',
      features: Array.isArray(plan.features) && plan.features.length > 0 ? plan.features : [''],
      button_text: plan.button_text || 'Select Plan',
      status: plan.status || 'active',
      order: plan.order ?? 0,
    });
    setIsFormOpen(true);
  };

  // Duplicate Plan
  const handleDuplicate = (plan) => {
    setEditingPlan(null);
    setFormErrors({});
    const parsedTenure = parsePlanTenure(plan);
    setFormData({
      name: `${plan.name} (Copy)`,
      slug: `${plan.slug}-copy`,
      tagline: plan.tagline || '',
      tagline_color: plan.tagline_color || 'theme_box',
      color_theme: plan.color_theme || '',
      price: plan.price ?? 0,
      original_price: plan.original_price ?? 0,
      validity: plan.validity || '1 Year',
      validity_days: plan.validity_days || 365,
      duration_value: parsedTenure.duration_value,
      duration_unit: parsedTenure.duration_unit,
      is_free: Boolean(plan.is_free),
      is_popular: false,
      badge: plan.badge || '',
      features: Array.isArray(plan.features) ? [...plan.features] : [],
      button_text: plan.button_text || 'Select Plan',
      status: 'active',
      order: (plan.order || 0) + 1,
    });
    setIsFormOpen(true);
  };

  // Badge Preset Handler with Theme sync
  const applyBadgePreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      badge: preset.label,
      color_theme: preset.theme,
    }));
  };

  // Expiration Tenure Handlers
  const applyTenurePreset = (val, unit) => {
    const { label, days, num } = computeTenureHelper(val, unit);
    setFormData((prev) => ({
      ...prev,
      duration_value: num,
      duration_unit: unit,
      validity: label,
      validity_days: days,
    }));
    if (formErrors.validity) {
      setFormErrors((prev) => ({ ...prev, validity: null }));
    }
  };

  const handleDurationChange = (val, unit) => {
    const nextUnit = unit !== undefined ? unit : formData.duration_unit;
    const nextVal = nextUnit === 'lifetime' ? 1 : val !== undefined ? val : formData.duration_value;
    const { label, days, num } = computeTenureHelper(nextVal, nextUnit);
    setFormData((prev) => ({
      ...prev,
      duration_value: num,
      duration_unit: nextUnit,
      validity: label,
      validity_days: days,
    }));
    if (formErrors.validity) {
      setFormErrors((prev) => ({ ...prev, validity: null }));
    }
  };

  // Handle Field Changes
  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'badge') {
        const bLower = (value || '').toLowerCase();
        if (bLower.includes('free')) next.color_theme = 'emerald';
        else if (bLower.includes('popular')) next.color_theme = 'amber';
        else if (bLower.includes('value')) next.color_theme = 'purple';
        else if (bLower.includes('pass')) next.color_theme = 'indigo';
        else if (bLower.includes('offer') || bLower.includes('limited') || bLower.includes('hot')) next.color_theme = 'rose';
        else if (bLower.includes('recommend') || bLower.includes('pro')) next.color_theme = 'blue';
      }
      if (field === 'price') {
        const numPrice = Number(value);
        if (numPrice === 0) {
          next.is_free = true;
          if (!prev.button_text || prev.button_text.includes('₹')) {
            next.button_text = 'Select Free Plan';
          }
          if (!prev.badge || prev.badge === 'POPULAR PASS' || prev.badge === 'MOST POPULAR') {
            next.badge = '100% FREE';
            next.color_theme = 'emerald';
          }
        } else {
          next.is_free = false;
          if (next.button_text === 'Select Free Plan') {
            next.button_text = `Select ₹${numPrice} Plan`;
          }
        }
      }
      return next;
    });

    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  // Features list handlers
  const addFeature = () => {
    setFormData((prev) => ({ ...prev, features: [...prev.features, ''] }));
  };

  const updateFeature = (index, value) => {
    setFormData((prev) => {
      const next = [...prev.features];
      next[index] = value;
      return { ...prev, features: next };
    });
  };

  const removeFeature = (index) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  // Client-side Validation with Ref Scrolling
  const validateForm = () => {
    const errors = {};
    let firstErrorRef = null;

    if (!formData.name?.trim()) {
      errors.name = 'Plan Name is required';
      firstErrorRef = nameRef;
    }

    if (!formData.slug?.trim()) {
      errors.slug = 'Plan URL Slug is required';
      firstErrorRef = firstErrorRef || slugRef;
    }

    if (formData.price === undefined || formData.price === null || formData.price === '') {
      errors.price = 'Price is required (0 for Free)';
      firstErrorRef = firstErrorRef || priceRef;
    }

    if (!formData.validity?.trim()) {
      errors.validity = 'Validity label is required (e.g. 1 Year, 6 Months)';
      firstErrorRef = firstErrorRef || validityRef;
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      if (firstErrorRef?.current) {
        firstErrorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstErrorRef.current.focus();
      }
      setServerMessage({
        type: 'error',
        text: 'Please fill in all required fields marked in red.',
      });
      return false;
    }

    return true;
  };

  // Save Plan
  const handleSavePlan = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setServerMessage(null);

    if (!validateForm()) return;

    try {
      setSaving(true);
      const token = getAuthToken(session);
      const url = editingPlan
        ? `${API_BASE}/apis/v1/mock-test-plans/${editingPlan._id}`
        : `${API_BASE}/apis/v1/mock-test-plans`;
      const method = editingPlan ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        name: formData.name.trim(),
        slug: slugify(formData.slug),
        price: Number(formData.price) || 0,
        original_price: Number(formData.original_price) || 0,
        validity_days: Number(formData.validity_days) || 365,
        features: formData.features.filter((f) => f && f.trim()),
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const msg = editingPlan ? 'Plan updated successfully.' : 'Plan created successfully.';
        setServerMessage({
          type: 'success',
          text: msg,
        });
        toast.success(msg);
        setIsFormOpen(false);
        fetchPlans();
      } else {
        if (data.errors) {
          setFormErrors(data.errors);
          if (data.errors.slug && slugRef.current) {
            slugRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            slugRef.current.focus();
          } else if (data.errors.name && nameRef.current) {
            nameRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            nameRef.current.focus();
          }
        }
        const errMsg = data.message || 'Failed to save plan. Please check the form.';
        setServerMessage({
          type: 'error',
          text: errMsg,
        });
        toast.error(errMsg);
      }
    } catch (err) {
      console.error('Save plan error:', err);
      const errMsg = 'Network error occurred while saving plan.';
      setServerMessage({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  // Toggle status directly
  const handleToggleStatus = async (plan) => {
    const newStatus = plan.status === 'active' ? 'inactive' : 'active';
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${API_BASE}/apis/v1/mock-test-plans/${plan._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPlans((prev) =>
          prev.map((p) => (p._id === plan._id ? { ...p, status: newStatus } : p))
        );
        const msg = `Plan status set to ${newStatus}.`;
        setServerMessage({
          type: 'success',
          text: msg,
        });
        toast.success(msg);
      }
    } catch (err) {
      console.error('Status toggle error:', err);
      toast.error('Failed to toggle status');
    }
  };

  // Delete Plan
  const handleDeletePlan = async () => {
    if (!deleteModal.item) return;
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const token = getAuthToken(session);
      const res = await fetch(`${API_BASE}/apis/v1/mock-test-plans/${deleteModal.item._id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setServerMessage({ type: 'success', text: 'Plan deleted successfully.' });
        toast.success('Plan deleted successfully.');
        fetchPlans();
      } else {
        const errMsg = data.message || 'Failed to delete plan.';
        setServerMessage({ type: 'error', text: errMsg });
        toast.error(errMsg);
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Error deleting plan.');
    } finally {
      setDeleteModal({ isOpen: false, item: null, isLoading: false });
    }
  };

  // Filtered plans
  const filteredPlans = plans.filter((plan) => {
    const matchesSearch =
      !searchQuery ||
      plan.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plan.tagline?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      plan.badge?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' || plan.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Calculate discount percentage
  const discountPercent =
    formData.original_price > formData.price
      ? Math.round(((formData.original_price - formData.price) / formData.original_price) * 100)
      : 0;

  const activeTheme = resolvePlanTheme(formData);

  return (
    <div className="space-y-6 w-full font-sans text-slate-800 pb-24">
      {/* Toast Alert */}
      {serverMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2.5 border animate-in slide-in-from-top-2 ${
            serverMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {serverMessage.type === 'error' ? (
            <AlertCircle size={15} className="text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
          )}
          <span>{serverMessage.text}</span>
          <button
            type="button"
            onClick={() => setServerMessage(null)}
            className="text-slate-400 hover:text-slate-700 font-bold ml-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link href="/edu-admin/mock-tests" className="hover:text-[#2271b1] flex items-center gap-1 font-semibold">
              <ArrowLeft size={13} />
              <span>Mock Tests Hub</span>
            </Link>
            <span>/</span>
            <span className="text-[#2271b1] font-semibold">Master Pricing Plans</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CreditCard className="text-[#2271b1]" size={24} />
            <span>Master Pricing Plans & Passes Pool</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Create and maintain reusable subscription passes (Free, Pro, Premium) available to attach to any Mock Test Series.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchPlans}
            className="p-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs hover:shadow-md cursor-pointer"
          >
            <Plus size={16} />
            <span>Create Master Plan</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search plans by name or badge..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-[#2271b1] outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-slate-500">Status:</span>
          <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({plans.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'active'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active ({plans.filter((p) => p.status === 'active').length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1 rounded-lg transition-all ${
                statusFilter === 'inactive'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inactive ({plans.filter((p) => p.status === 'inactive').length})
            </button>
          </div>
        </div>
      </div>

      {/* Plans Grid (Live Cards Matching Reference UI) */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200">
          <Loader2 size={24} className="animate-spin text-[#2271b1] mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-500">Loading master pricing plans...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <CreditCard size={36} className="text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            {plans.length === 0 ? 'No Master Plans Created Yet' : 'No Plans Found Matching Filters'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {plans.length === 0
              ? 'Create standard plan tiers (Free Demo, 1 Year Pass, 2 Years Pass) to easily attach to series.'
              : 'Try changing your search query or status filter.'}
          </p>
          {plans.length === 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2271b1] text-white text-xs font-semibold rounded-xl hover:bg-[#135e96] cursor-pointer"
            >
              <Plus size={14} />
              <span>Create First Plan</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-5 items-stretch">
          {filteredPlans.map((plan) => {
            const planTheme = resolvePlanTheme(plan);
            const isPopular = plan.is_popular;
            const isFree = plan.is_free || Number(plan.price) === 0;
            const isActive = plan.status === 'active';

            return (
              <div
                key={plan._id}
                className={`w-full sm:w-[290px] max-w-[300px] rounded-3xl border-2 p-5 flex flex-col justify-between relative transition-all duration-300 shadow-xs hover:shadow-xl bg-white ${
                  !isActive
                    ? 'opacity-65 border-dashed border-slate-300'
                    : planTheme.border
                }`}
              >
                {/* Top Badge */}
                {plan.badge && (
                  <span
                    className={`absolute -top-3 right-6 px-3 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider shadow-sm ${planTheme.badge}`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div className="space-y-3.5">
                  {/* Status Indicator & Plan Name Pill */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-lg uppercase tracking-wider ${planTheme.pill}`}
                    >
                      {plan.name}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(plan)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase transition-all cursor-pointer ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                      }`}
                      title="Click to toggle active status"
                    >
                      {isActive ? '● Active' : '○ Inactive'}
                    </button>
                  </div>

                  {/* Price */}
                  <div>
                    <div className="flex items-baseline gap-1 text-slate-900 font-bold">
                      <span className="text-2xl sm:text-3xl">
                        {isFree ? 'FREE' : `₹${plan.price}`}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        / {plan.validity}
                      </span>
                    </div>

                    {plan.original_price > plan.price && (
                      <div className="flex items-center gap-2 text-xs mt-0.5">
                        <span className="text-slate-400 line-through text-[11px]">
                          ₹{plan.original_price}
                        </span>
                        <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded font-bold text-[9px]">
                          SAVE {Math.round(((plan.original_price - plan.price) / plan.original_price) * 100)}%
                        </span>
                      </div>
                    )}

                    {renderTagline(plan.tagline, plan.tagline_color, planTheme)}
                  </div>

                  {/* Features Checklist */}
                  <div className="space-y-2 pt-2.5 border-t border-slate-100">
                    {(plan.features || []).map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 font-medium">
                        <div
                          className={`p-0.5 rounded-full mt-0.5 shrink-0 ${planTheme.check}`}
                        >
                          <Check size={10} className="stroke-[3]" />
                        </div>
                        <span className="leading-tight">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom CTA & Admin Controls */}
                <div className="pt-5 space-y-2.5">
                  <div
                    className={`w-full py-2 rounded-xl text-center text-xs font-bold text-white shadow-xs select-none transition-colors ${planTheme.button}`}
                  >
                    {plan.button_text || 'Select Plan'}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-[10px] text-slate-400 font-mono">
                      /{plan.slug}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(plan)}
                        className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                        title="Duplicate Plan"
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(plan)}
                        className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs"
                      >
                        <Edit2 size={11} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteModal({ isOpen: true, item: plan, isLoading: false })}
                        className="p-1 hover:bg-rose-50 text-rose-600 rounded-lg transition-colors cursor-pointer"
                        title="Delete Plan"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Professional Plan Form Modal with Live Real-Time Card Preview */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto no-scrollbar hide-scrollbar [&::-webkit-scrollbar]:hidden [scrollbar-width:none] animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-5xl w-full shadow-2xl my-auto flex flex-col max-h-[92vh] overflow-hidden">
            {/* Fixed Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6 pb-4 shrink-0 bg-white z-20">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CreditCard className="text-[#2271b1]" size={20} />
                  <span>{editingPlan ? 'Edit Pricing Plan' : 'Create Master Pricing Plan'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure plan settings with live side-by-side visual preview.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center font-bold text-sm cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6 no-scrollbar hide-scrollbar [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
              {/* Modal Body: Left Inputs + Right Live Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Fields */}
              <form onSubmit={handleSavePlan} className="lg:col-span-7 space-y-4 text-xs">
                {/* Plan Name & Slug */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-800">
                      Plan Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={nameRef}
                      type="text"
                      value={formData.name}
                      onChange={(e) => {
                        handleFieldChange('name', e.target.value);
                        if (!editingPlan) handleFieldChange('slug', slugify(e.target.value));
                      }}
                      placeholder="e.g. Pro Plan, 1 Year Pass"
                      className={`w-full p-2.5 bg-white border rounded-xl outline-none transition-all ${
                        formErrors.name
                          ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                          : 'border-slate-300 focus:border-[#2271b1]'
                      }`}
                    />
                    {formErrors.name && (
                      <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1 mt-1">
                        <AlertCircle size={11} /> {formErrors.name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-800">
                      URL Slug <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={slugRef}
                      type="text"
                      value={formData.slug}
                      onChange={(e) => handleFieldChange('slug', slugify(e.target.value))}
                      placeholder="e.g. pro-plan"
                      className={`w-full p-2.5 bg-white border font-mono rounded-xl outline-none transition-all ${
                        formErrors.slug
                          ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                          : 'border-slate-300 focus:border-[#2271b1]'
                      }`}
                    />
                    {formErrors.slug && (
                      <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1 mt-1">
                        <AlertCircle size={11} /> {formErrors.slug}
                      </p>
                    )}
                  </div>
                </div>

                {/* Badge & Presets & Theme */}
                <div className="space-y-2">
                  <label className="font-semibold text-slate-800 flex items-center justify-between text-xs">
                    <span>Badge / Highlight Tag</span>
                    <span className="text-[10px] text-slate-400">Presets & Theme below:</span>
                  </label>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => handleFieldChange('badge', e.target.value)}
                    placeholder="e.g. MOST POPULAR, 100% FREE, BEST VALUE"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-xs font-semibold"
                  />
                  {/* Preset Badges with Theme Colors */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {BADGE_PRESETS.map((preset) => {
                      const t = THEMES[preset.theme];
                      const isSelected =
                        formData.badge === preset.label &&
                        (formData.color_theme === preset.theme || !formData.color_theme);
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => applyBadgePreset(preset)}
                          className={`px-2 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider transition-all cursor-pointer border ${
                            isSelected
                              ? `${t.badge} shadow-xs ring-2 ring-offset-1 ring-slate-400 border-transparent`
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          + {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Explicit Border & Badge Color Swatch Picker */}
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600">Border & Badge Color:</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Object.values(THEMES).map((t) => {
                        const activeT = resolvePlanTheme(formData);
                        const isChosen = (formData.color_theme || activeT.id) === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => handleFieldChange('color_theme', t.id)}
                            title={t.name}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all cursor-pointer ${
                              isChosen
                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${t.swatchBg}`} />
                            <span>{t.id.toUpperCase()}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Price & Original Price */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-800">
                      Price (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      ref={priceRef}
                      type="number"
                      min="0"
                      value={formData.price}
                      onChange={(e) => handleFieldChange('price', Number(e.target.value))}
                      placeholder="0"
                      className={`w-full p-2.5 bg-white border font-bold rounded-xl outline-none transition-all ${
                        formErrors.price
                          ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                          : 'border-slate-300 focus:border-[#2271b1]'
                      }`}
                    />
                    {formErrors.price && (
                      <p className="text-[11px] text-rose-600 font-semibold">{formErrors.price}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-800">Original Price / MRP (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.original_price}
                      onChange={(e) => handleFieldChange('original_price', Number(e.target.value))}
                      placeholder="0"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1]"
                    />
                  </div>
                </div>

                {/* Expiration Tenure ("Expire Tenure") Section */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                      <Clock size={14} className="text-[#2271b1]" />
                      <span>Expiration Tenure ("Expire Tenure")</span>
                      <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Select duration or presets
                    </span>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div className="flex flex-wrap gap-1.5">
                    {TENURE_PRESETS.map((p) => {
                      const isSelected =
                        formData.duration_unit === p.unit &&
                        (p.unit === 'lifetime' || formData.duration_value === p.value);
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => applyTenurePreset(p.value, p.unit)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#2271b1] text-white shadow-xs'
                              : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Number + Unit Controls */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">Duration Value</label>
                      <input
                        type="number"
                        min="1"
                        disabled={formData.duration_unit === 'lifetime'}
                        value={formData.duration_unit === 'lifetime' ? 1 : formData.duration_value}
                        onChange={(e) => handleDurationChange(Math.max(1, Number(e.target.value)), formData.duration_unit)}
                        placeholder="1"
                        className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none focus:border-[#2271b1] disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">Duration Unit</label>
                      <select
                        value={formData.duration_unit}
                        onChange={(e) => handleDurationChange(formData.duration_value, e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none focus:border-[#2271b1] cursor-pointer"
                      >
                        <option value="days">Days</option>
                        <option value="months">Months</option>
                        <option value="years">Years</option>
                        <option value="lifetime">Lifetime (No Expiry)</option>
                      </select>
                    </div>
                  </div>

                  {/* Live Tenure Summary & Advanced Label Override */}
                  <div className="pt-2 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="text-slate-600 font-medium flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Active Expiry:</span>
                      <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {formData.validity || '1 Year'}
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        ({formData.validity_days} days)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        ref={validityRef}
                        type="text"
                        value={formData.validity}
                        onChange={(e) => handleFieldChange('validity', e.target.value)}
                        placeholder="Custom label e.g. 1 Year"
                        className="p-1 px-2 text-[11px] bg-white border border-slate-200 rounded-lg outline-none focus:border-[#2271b1] w-36 font-semibold"
                        title="Display label on cards and checkout"
                      />
                    </div>
                  </div>
                </div>

                {/* Display Order */}
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Display Order</label>
                  <input
                    type="number"
                    value={formData.order}
                    onChange={(e) => handleFieldChange('order', Number(e.target.value))}
                    placeholder="0"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1]"
                  />
                </div>

                {/* Tagline & Tagline Style */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-800 text-xs">Tagline Description</label>
                    <span className="text-[10px] text-slate-400">Under price</span>
                  </div>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => handleFieldChange('tagline', e.target.value)}
                    placeholder="Short summary under price (e.g. Full 1 year access to all mock tests)"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-xs"
                  />
                  {/* Tagline Style / Color selector */}
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-600">Tagline Style:</span>
                    <select
                      value={formData.tagline_color || 'theme_box'}
                      onChange={(e) => handleFieldChange('tagline_color', e.target.value)}
                      className="text-xs p-1.5 bg-white border border-slate-300 rounded-lg outline-none font-semibold text-slate-700"
                    >
                      <option value="theme_box">Themed Accent Box (Highlighted)</option>
                      <option value="theme_text">Themed Bold Text</option>
                      <option value="slate_dark">Dark Charcoal Text</option>
                      <option value="slate_muted">Muted Slate Text</option>
                    </select>
                  </div>
                </div>

                {/* Features Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <CheckCheck size={14} className="text-[#2271b1]" />
                      <span>Plan Features Checklist</span>
                    </label>
                    <button
                      type="button"
                      onClick={addFeature}
                      className="text-[#2271b1] font-bold hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <Plus size={13} />
                      <span>Add Feature</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1 no-scrollbar hide-scrollbar [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                    {formData.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-400 w-4">{idx + 1}.</span>
                        <input
                          type="text"
                          value={feat}
                          onChange={(e) => updateFeature(idx, e.target.value)}
                          placeholder="Feature item description..."
                          className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:border-[#2271b1] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeFeature(idx)}
                          className="text-slate-400 hover:text-rose-500 font-bold p-1 cursor-pointer"
                          title="Remove feature"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Button Text */}
                <div className="space-y-1">
                  <label className="font-semibold text-slate-800">Button Call-To-Action Text</label>
                  <input
                    type="text"
                    value={formData.button_text}
                    onChange={(e) => handleFieldChange('button_text', e.target.value)}
                    placeholder="e.g. Select ₹299 Plan, Get Started Free"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1]"
                  />
                </div>

                {/* Toggles */}
                <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-100">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={formData.is_popular}
                      onChange={(e) => handleFieldChange('is_popular', e.target.checked)}
                      className="rounded border-slate-300 text-amber-500 w-4 h-4"
                    />
                    <span>Highlight as Most Popular</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                    <input
                      type="checkbox"
                      checked={formData.status === 'active'}
                      onChange={(e) => handleFieldChange('status', e.target.checked ? 'active' : 'inactive')}
                      className="rounded border-slate-300 text-emerald-600 w-4 h-4"
                    />
                    <span>Active Status</span>
                  </label>
                </div>
              </form>

              {/* Right Column: Live Card Preview */}
              <div className="lg:col-span-5 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3 sticky top-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Eye size={14} className="text-[#2271b1]" />
                    <span>Live Student View Preview</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                    Real-time
                  </span>
                </div>

                {/* Live Card */}
                {(() => {
                  const previewTheme = resolvePlanTheme(formData);
                  return (
                    <div
                      className={`rounded-3xl border-2 p-5 flex flex-col justify-between relative transition-all duration-300 shadow-md bg-white ${previewTheme.border}`}
                    >
                      {/* Top Badge */}
                      {formData.badge && (
                        <span
                          className={`absolute -top-3 right-6 px-3.5 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider shadow-xs ${previewTheme.badge}`}
                        >
                          {formData.badge}
                        </span>
                      )}

                      <div className="space-y-3">
                        {/* Plan Name Pill */}
                        <span
                          className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-lg uppercase tracking-wider ${previewTheme.pill}`}
                        >
                          {formData.name || 'Plan Name'}
                        </span>

                        {/* Price */}
                        <div>
                          <div className="flex items-baseline gap-1 text-slate-900 font-bold">
                            <span className="text-3xl">
                              {formData.is_free || Number(formData.price) === 0 ? 'FREE' : `₹${formData.price || 0}`}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              / {formData.validity || '1 Year'}
                            </span>
                          </div>

                          {discountPercent > 0 && (
                            <div className="flex items-center gap-1.5 text-xs mt-0.5">
                              <span className="text-slate-400 line-through text-[11px]">
                                ₹{formData.original_price}
                              </span>
                              <span className="px-1.5 py-0.2 bg-emerald-50 text-emerald-700 rounded font-bold text-[9px]">
                                SAVE {discountPercent}%
                              </span>
                            </div>
                          )}

                          {renderTagline(formData.tagline, formData.tagline_color, previewTheme)}
                        </div>

                        {/* Features Checklist */}
                        <div className="space-y-2 pt-2.5 border-t border-slate-100">
                          {formData.features.filter((f) => f && f.trim()).length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic">No features added yet</p>
                          ) : (
                            formData.features
                              .filter((f) => f && f.trim())
                              .map((feat, idx) => (
                                <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-700 font-medium">
                                  <div
                                    className={`p-0.5 rounded-full mt-0.5 shrink-0 ${previewTheme.check}`}
                                  >
                                    <Check size={10} className="stroke-[3]" />
                                  </div>
                                  <span className="leading-tight">{feat}</span>
                                </div>
                              ))
                          )}
                        </div>
                      </div>

                      {/* Button */}
                      <div className="pt-4">
                        <div
                          className={`w-full py-2 rounded-xl text-center text-xs font-bold text-white shadow-xs select-none transition-colors ${previewTheme.button}`}
                        >
                          {formData.button_text || 'Select Plan'}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Fixed Modal Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 p-4 sm:p-5 border-t border-slate-100 shrink-0 bg-white z-20">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSavePlan}
              disabled={saving}
              className="px-6 py-2 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center gap-2 cursor-pointer"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              <span>{editingPlan ? 'Update Plan' : 'Save Plan to Pool'}</span>
            </button>
          </div>
        </div>
      </div>
    )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, item: null, isLoading: false })}
        onConfirm={handleDeletePlan}
        title={`Delete plan "${deleteModal.item?.name}"?`}
        message="Are you sure you want to delete this pricing plan from the master pool?"
        isLoading={deleteModal.isLoading}
      />
    </div>
  );
}
