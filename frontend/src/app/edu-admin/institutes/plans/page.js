'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  AlertCircle,
  Loader2,
  RefreshCw,
  Search,
  Copy,
  Building2,
  Phone,
  MessageCircle,
  Globe,
  Tag,
  Award,
  Zap,
  Clock,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Share2,
  Megaphone,
  LayoutGrid,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { slugify } from '@/utils/slug';
import {
  formatRupees,
  formatValidityUnitLabel,
  getValidityPillInfo,
  getDiscountPercent,
  getActiveFlashDeal,
  buildComparisonRows,
} from '@/utils/institutePlanHelpers';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

const API_BASE = BACKEND_URL;

const THEMES = {
  emerald: {
    id: 'emerald',
    name: 'Emerald (Free)',
    border: 'border-slate-200 hover:border-emerald-400',
    popularBorder: 'border-2 border-emerald-500 ring-1 ring-emerald-400/40',
    badge: 'bg-emerald-600 text-white',
    pill: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    swatchBg: 'bg-emerald-500',
  },
  amber: {
    id: 'amber',
    name: 'Amber / Orange (Popular)',
    border: 'border-amber-400',
    popularBorder: 'border-2 border-[#f58220] ring-1 ring-[#f58220]/30',
    badge: 'bg-[#f58220] text-white',
    pill: 'bg-amber-50 text-amber-900 border border-amber-200',
    swatchBg: 'bg-[#f58220]',
  },
  purple: {
    id: 'purple',
    name: 'Purple (Value)',
    border: 'border-slate-200 hover:border-purple-400',
    popularBorder: 'border-2 border-purple-500 ring-1 ring-purple-400/30',
    badge: 'bg-purple-600 text-white',
    pill: 'bg-purple-50 text-purple-800 border border-purple-200',
    swatchBg: 'bg-purple-500',
  },
  blue: {
    id: 'blue',
    name: 'Blue (Standard)',
    border: 'border-slate-200 hover:border-blue-400',
    popularBorder: 'border-2 border-[#1a56db] ring-1 ring-[#1a56db]/30',
    badge: 'bg-[#1a56db] text-white',
    pill: 'bg-blue-50 text-blue-800 border border-blue-200',
    swatchBg: 'bg-blue-600',
  },
  rose: {
    id: 'rose',
    name: 'Rose (Special)',
    border: 'border-slate-200 hover:border-rose-400',
    popularBorder: 'border-2 border-rose-500 ring-1 ring-rose-400/30',
    badge: 'bg-rose-600 text-white',
    pill: 'bg-rose-50 text-rose-800 border border-rose-200',
    swatchBg: 'bg-rose-500',
  },
  indigo: {
    id: 'indigo',
    name: 'Indigo (Partner)',
    border: 'border-slate-200 hover:border-indigo-400',
    popularBorder: 'border-2 border-indigo-500 ring-1 ring-indigo-400/30',
    badge: 'bg-indigo-600 text-white',
    pill: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
    swatchBg: 'bg-indigo-500',
  },
  teal: {
    id: 'teal',
    name: 'Teal (Growth)',
    border: 'border-slate-200 hover:border-teal-400',
    popularBorder: 'border-2 border-teal-500 ring-1 ring-teal-400/30',
    badge: 'bg-teal-600 text-white',
    pill: 'bg-teal-50 text-teal-800 border border-teal-200',
    swatchBg: 'bg-teal-500',
  },
};

const BADGE_PRESETS = [
  { label: 'POPULAR', theme: 'amber' },
  { label: 'MOST POPULAR', theme: 'amber' },
  { label: '100% FREE', theme: 'emerald' },
  { label: 'BEST VALUE', theme: 'purple' },
  { label: 'RECOMMENDED', theme: 'blue' },
  { label: 'LIMITED OFFER', theme: 'rose' },
];

const resolvePlanTheme = (item) => {
  if (item?.color_theme && THEMES[item.color_theme]) {
    return THEMES[item.color_theme];
  }
  const badgeStr = (item?.badge || '').toLowerCase();
  if (item?.is_popular || badgeStr.includes('popular')) return THEMES.amber;
  if (badgeStr.includes('free') || item?.is_free || Number(item?.price) === 0) return THEMES.emerald;
  if (badgeStr.includes('value')) return THEMES.purple;
  if (badgeStr.includes('partner')) return THEMES.indigo;
  if (badgeStr.includes('offer') || badgeStr.includes('limited')) return THEMES.rose;
  return THEMES.blue;
};

const TENURE_PRESETS = [
  { label: '30 Days', value: 30, unit: 'days' },
  { label: '90 Days', value: 90, unit: 'days' },
  { label: '3 Months', value: 3, unit: 'months' },
  { label: '6 Months', value: 6, unit: 'months' },
  { label: '1 Year', value: 1, unit: 'years' },
  { label: '2 Years', value: 2, unit: 'years' },
  { label: 'Lifetime', value: 1, unit: 'lifetime' },
];

const LEADS_PRESETS = [
  { label: '25 Leads', value: 25 },
  { label: '50 Leads', value: 50 },
  { label: '100 Leads', value: 100 },
  { label: '250 Leads', value: 250 },
  { label: '500 Leads', value: 500 },
  { label: 'Unlimited', value: -1 },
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

const DEFAULT_FORM_STATE = {
  name: '',
  slug: '',
  tagline: 'Most Popular',
  price: 1499,
  original_price: 2499,
  currency: 'INR',
  validity: 'Lifetime',
  validity_days: 36500,
  duration_value: 1,
  duration_unit: 'lifetime',
  is_free: false,
  is_popular: true,
  badge: 'POPULAR',
  color_theme: 'amber',
  tagline_color: 'slate_muted',
  features: [],
  max_leads: 250,
  show_contact_number: true,
  show_whatsapp: true,
  show_website_link: true,
  show_social_links: true,
  verified_badge: true,
  similar_institute_recommendation: true,
  homepage_banner_ads: false,
  top_placement_ads: false,
  sidebar_in_feed_ads: false,
  listing_approval: 'priority',
  lead_notifications: 'email_dashboard',
  ai_recommendation: true,
  priority_ranking: 'priority',
  analytics_access: true,
  custom_cta: true,
  comparison_rows: [],
  dynamic_features: {},
  button_text: 'Select ₹1,499 Plan',
  status: 'active',
  order: 1,
};

const FEATURE_ICON_MAP = {
  Sparkles,
  Zap,
  Megaphone,
  LayoutGrid,
  Award,
  Globe,
  CheckCircle2,
  Tag,
  Building2,
  Share2,
  Phone,
  MessageCircle,
};

const FEATURE_ICON_OPTIONS = Object.keys(FEATURE_ICON_MAP);

/**
 * Shared Card Component for both the Subscription Plans Grid and Live Modal Preview
 */
function SubscriptionPlanCard({
  plan,
  dynamicFeatures = [],
  isPreview = false,
  onToggleStatus,
  onEdit,
  onDuplicate,
  onDelete,
  onOpenFlashDeal,
  onToggleDealActive,
  onDeleteDeal,
}) {
  const [dealsExpanded, setDealsExpanded] = useState(false);

  const isActive = (plan.status || 'active') === 'active';
  const isPopular = Boolean(plan.is_popular);
  const theme = resolvePlanTheme(plan);
  const basePrice = Math.max(0, Number(plan.price) || 0);
  const originalPrice = Math.max(0, Number(plan.original_price) || 0);
  const discountPct = getDiscountPercent(basePrice, originalPrice);
  const validityInfo = getValidityPillInfo(plan);
  const validityUnit = formatValidityUnitLabel(plan);
  const comparisonRows = buildComparisonRows(plan, dynamicFeatures);
  const flashDeals = Array.isArray(plan.flash_deals) ? plan.flash_deals : [];
  const activeDeal = getActiveFlashDeal(plan);
  const topBadge = plan.badge?.trim() || (isPopular ? 'POPULAR' : '');

  return (
    <div
      className={`rounded-2xl bg-white p-6 flex flex-col justify-between relative transition-all duration-200 shadow-xs hover:shadow-lg ${
        !isActive ? 'opacity-70 border-2 border-dashed border-slate-300' : isPopular ? theme.popularBorder : `border ${theme.border}`
      }`}
    >
      {/* Top Floating Badge (Centered like Popular Ribbon in Reference) */}
      {topBadge && (
        <span
          className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider shadow-xs whitespace-nowrap ${
            isPopular ? 'bg-[#f58220] text-white' : theme.badge
          }`}
        >
          {topBadge}
        </span>
      )}

      <div>
        {/* Centered Header Section */}
        <div className="text-center space-y-2 pb-4 border-b border-slate-100">
          <h3 className="text-lg font-extrabold text-slate-900 leading-tight">
            {plan.name || 'Plan Name'}
          </h3>

          {plan.tagline && (
            <p className="text-xs font-medium text-slate-500 leading-snug">
              {plan.tagline}
            </p>
          )}

          {/* Strikethrough Original Price + Discount Badge */}
          {discountPct > 0 && (
            <div className="flex items-center justify-center gap-2 pt-0.5">
              <span className="text-xs font-semibold text-slate-400 line-through">
                {formatRupees(originalPrice)}
              </span>
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-full text-[10px] font-black tracking-wide">
                {discountPct}% OFF
              </span>
            </div>
          )}

          {/* Main Price Display in Indian Rupees (₹) */}
          <div className="flex items-baseline justify-center gap-1 pt-0.5">
            <span className="text-3xl font-black text-slate-950 tracking-tight">
              {formatRupees(basePrice)}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              / {validityUnit}
            </span>
          </div>

          {/* Active Flash Deal Banner if any */}
          {activeDeal && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-[10px] font-bold">
              <Zap size={11} className="fill-orange-500 text-orange-500" />
              <span>
                Flash Price: {formatRupees(activeDeal.effectivePrice)} ({activeDeal.discountPercent}% OFF)
              </span>
            </div>
          )}

          {/* Validity Pill Badge */}
          <div className="pt-1 flex justify-center">
            {validityInfo.isLifetime ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                Lifetime / No Expiry
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-semibold">
                <Clock size={12} />
                <span>{validityInfo.label}</span>
              </span>
            )}
          </div>

          {/* Status Toggle Pill */}
          <div className="pt-0.5 flex justify-center">
            {isPreview ? (
              <span className="px-3 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                Active
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onToggleStatus?.(plan)}
                className={`px-3 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                }`}
                title="Click to toggle active/inactive status"
              >
                {isActive ? 'Active' : 'Inactive'}
              </button>
            )}
          </div>
        </div>

        {/* Comparison Table Section */}
        <div className="pt-4 pb-3 space-y-2">
          <p className="text-xs font-bold text-slate-800">Comparison table:</p>
          <div className="space-y-1.5">
            {comparisonRows.map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 py-0.5 text-xs"
              >
                <span className="text-slate-600 font-medium leading-snug">
                  {row.label}
                </span>
                <span className="shrink-0 flex items-center">
                  {row.kind === 'text' ? (
                    <span className="font-bold text-slate-900">{row.value}</span>
                  ) : row.included ? (
                    <Check size={14} className="text-emerald-600 stroke-[2.5]" />
                  ) : (
                    <X size={14} className="text-rose-500 stroke-[2.5]" />
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Flash Deals Accordion & Admin Actions */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        {/* Flash Deals Collapsible */}
        <div>
          <button
            type="button"
            onClick={() => !isPreview && setDealsExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Zap size={13} className="text-orange-500 fill-orange-500" />
              <span className="text-orange-600">Flash Deals</span>
              {flashDeals.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-orange-100 text-orange-700 text-[10px] font-black">
                  {flashDeals.length}
                </span>
              )}
            </span>
            {dealsExpanded ? (
              <ChevronUp size={14} className="text-slate-400" />
            ) : (
              <ChevronDown size={14} className="text-slate-400" />
            )}
          </button>

          {!isPreview && dealsExpanded && (
            <div className="mt-2 p-2.5 bg-orange-50/60 border border-orange-200/80 rounded-xl space-y-2 text-[11px]">
              {flashDeals.length === 0 ? (
                <div className="text-center py-1 space-y-1.5">
                  <p className="text-slate-500">No flash deals configured for this plan.</p>
                  {basePrice > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenFlashDeal?.(plan)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-bold text-[10px] cursor-pointer"
                    >
                      <Plus size={11} /> Add Flash Deal
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {flashDeals.map((deal) => (
                    <div
                      key={deal._id || deal.title}
                      className="flex items-center justify-between gap-2 p-2 bg-white rounded-lg border border-orange-100"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{deal.title || 'Flash Deal'}</p>
                        <p className="text-[10px] text-orange-700 font-semibold">
                          {formatRupees(deal.flash_price)} ({deal.discount_percent}% OFF)
                          {deal.ends_at
                            ? ` · Ends ${new Date(deal.ends_at).toLocaleDateString('en-IN')}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleDealActive?.(plan._id, deal)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            deal.is_active !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {deal.is_active !== false ? 'On' : 'Off'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDeal?.(plan._id, deal._id)}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          title="Remove flash deal"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                  {basePrice > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenFlashDeal?.(plan)}
                      className="w-full py-1 text-orange-700 hover:bg-orange-100/70 rounded-lg font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus size={11} /> Add Another Deal
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons Row: Edit & Delete */}
        {!isPreview && (
          <>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onEdit?.(plan)}
                className="flex-1 py-2 bg-[#1a56db] hover:bg-[#1e429f] text-white rounded-xl text-xs font-bold transition-colors shadow-2xs cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete?.(plan)}
                className="flex-1 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => onDuplicate?.(plan)}
                className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                title="Duplicate Plan"
              >
                <Copy size={14} />
              </button>
            </div>

            <div className="text-center text-[11px] text-slate-400 font-medium pt-0.5">
              Order: {plan.order ?? 0} · Slug: {plan.slug}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function InstitutePlansManagePage() {
  const { data: session } = useSession();
  const [plans, setPlans] = useState([]);
  const [dynamicFeatures, setDynamicFeatures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [serverMessage, setServerMessage] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create / Edit Plan Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_FORM_STATE);
  const [formErrors, setFormErrors] = useState({});

  // Create / Edit Dynamic Comparison Feature Modal State
  const [featureModal, setFeatureModal] = useState({
    isOpen: false,
    editingId: null,
    label: '',
    type: 'boolean',
    icon: 'Sparkles',
    default_included: false,
    default_value: '',
    applyToCurrentPlan: true,
    saving: false,
  });

  // Create Flash Deal Modal State
  const [flashDealModal, setFlashDealModal] = useState({
    isOpen: false,
    planId: '',
    title: 'Limited Time Admission Offer',
    discount_percent: 25,
    flash_price: 0,
    starts_at: '',
    ends_at: '',
    saving: false,
  });

  // Refs for error scroll
  const nameRef = useRef(null);
  const slugRef = useRef(null);
  const priceRef = useRef(null);
  const validityRef = useRef(null);

  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    item: null,
    itemType: 'plan',
    isLoading: false,
  });

  // Fetch all plans & dynamic comparison features
  const fetchPlans = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const [plansRes, featuresRes] = await Promise.all([
        fetch(`${API_BASE}/apis/v1/institute-plans/admin/all`, { headers }),
        fetch(`${API_BASE}/apis/v1/institute-plans/features`, { headers }),
      ]);
      const data = await plansRes.json();
      const featData = await featuresRes.json().catch(() => null);
      if (data.success) {
        setPlans(data.data || []);
      } else {
        setPlans([]);
      }
      if (featData?.success && Array.isArray(featData.data)) {
        setDynamicFeatures(featData.data);
      }
    } catch (err) {
      console.error('Fetch institute plans error:', err);
      toast.error('Failed to load subscription plans');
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
    setServerMessage(null);
    setFormData({
      ...DEFAULT_FORM_STATE,
      order: plans.length + 1,
    });
    setIsFormOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (plan) => {
    setEditingPlan(plan);
    setFormErrors({});
    setServerMessage(null);
    const parsedTenure = parsePlanTenure(plan);
    const resolvedTheme = resolvePlanTheme(plan);
    setFormData({
      name: plan.name || '',
      slug: plan.slug || '',
      tagline: plan.tagline || '',
      price: plan.price ?? 0,
      original_price: plan.original_price ?? 0,
      currency: plan.currency || 'INR',
      validity: plan.validity || '1 Year',
      validity_days: plan.validity_days || 365,
      duration_value: parsedTenure.duration_value,
      duration_unit: parsedTenure.duration_unit,
      is_free: Boolean(plan.is_free),
      is_popular: Boolean(plan.is_popular),
      badge: plan.badge || '',
      color_theme: plan.color_theme || resolvedTheme.id,
      tagline_color: plan.tagline_color || 'slate_muted',
      features: Array.isArray(plan.features) ? plan.features : [],
      max_leads: plan.max_leads !== undefined ? plan.max_leads : 100,
      show_contact_number: plan.show_contact_number !== false,
      show_whatsapp: plan.show_whatsapp !== false,
      show_website_link: plan.show_website_link !== false,
      show_social_links: Boolean(plan.show_social_links),
      verified_badge: Boolean(plan.verified_badge),
      similar_institute_recommendation: Boolean(plan.similar_institute_recommendation),
      homepage_banner_ads: Boolean(plan.homepage_banner_ads),
      top_placement_ads: Boolean(plan.top_placement_ads),
      sidebar_in_feed_ads: Boolean(plan.sidebar_in_feed_ads),
      listing_approval: plan.listing_approval || 'standard',
      lead_notifications: plan.lead_notifications || 'none',
      ai_recommendation: Boolean(plan.ai_recommendation),
      priority_ranking: plan.priority_ranking || 'standard',
      analytics_access: Boolean(plan.analytics_access),
      custom_cta: Boolean(plan.custom_cta),
      comparison_rows: Array.isArray(plan.comparison_rows) ? plan.comparison_rows : [],
      dynamic_features:
        plan.dynamic_features && typeof plan.dynamic_features === 'object'
          ? { ...plan.dynamic_features }
          : {},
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
    setServerMessage(null);
    const parsedTenure = parsePlanTenure(plan);
    const resolvedTheme = resolvePlanTheme(plan);
    setFormData({
      name: `${plan.name} (Copy)`,
      slug: `${plan.slug}-copy`,
      tagline: plan.tagline || '',
      price: plan.price ?? 0,
      original_price: plan.original_price ?? 0,
      currency: plan.currency || 'INR',
      validity: plan.validity || '1 Year',
      validity_days: plan.validity_days || 365,
      duration_value: parsedTenure.duration_value,
      duration_unit: parsedTenure.duration_unit,
      is_free: Boolean(plan.is_free),
      is_popular: false,
      badge: plan.badge || '',
      color_theme: plan.color_theme || resolvedTheme.id,
      tagline_color: plan.tagline_color || 'slate_muted',
      features: Array.isArray(plan.features) ? [...plan.features] : [],
      max_leads: plan.max_leads !== undefined ? plan.max_leads : 100,
      show_contact_number: plan.show_contact_number !== false,
      show_whatsapp: plan.show_whatsapp !== false,
      show_website_link: plan.show_website_link !== false,
      show_social_links: Boolean(plan.show_social_links),
      verified_badge: Boolean(plan.verified_badge),
      similar_institute_recommendation: Boolean(plan.similar_institute_recommendation),
      homepage_banner_ads: Boolean(plan.homepage_banner_ads),
      top_placement_ads: Boolean(plan.top_placement_ads),
      sidebar_in_feed_ads: Boolean(plan.sidebar_in_feed_ads),
      listing_approval: plan.listing_approval || 'standard',
      lead_notifications: plan.lead_notifications || 'none',
      ai_recommendation: Boolean(plan.ai_recommendation),
      priority_ranking: plan.priority_ranking || 'standard',
      analytics_access: Boolean(plan.analytics_access),
      custom_cta: Boolean(plan.custom_cta),
      comparison_rows: Array.isArray(plan.comparison_rows) ? [...plan.comparison_rows] : [],
      dynamic_features:
        plan.dynamic_features && typeof plan.dynamic_features === 'object'
          ? { ...plan.dynamic_features }
          : {},
      button_text: plan.button_text || 'Select Plan',
      status: 'active',
      order: (plan.order || 0) + 1,
    });
    setIsFormOpen(true);
  };

  // Tenure handlers
  const applyTenurePreset = (val, unit) => {
    const { label, days, num } = computeTenureHelper(val, unit);
    setFormData((prev) => ({
      ...prev,
      duration_value: num,
      duration_unit: unit,
      validity: label,
      validity_days: days,
    }));
    if (formErrors.validity) setFormErrors((prev) => ({ ...prev, validity: null }));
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
    if (formErrors.validity) setFormErrors((prev) => ({ ...prev, validity: null }));
  };

  const applyBadgePreset = (preset) => {
    setFormData((prev) => ({
      ...prev,
      badge: preset.label,
      color_theme: preset.theme,
      is_popular: preset.theme === 'amber' || preset.label.includes('POPULAR'),
      is_free: preset.theme === 'emerald' || preset.label.includes('FREE'),
    }));
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'price') {
        const numPrice = Number(value);
        if (numPrice === 0) {
          next.is_free = true;
          next.button_text = 'Select Free Plan';
        } else {
          next.is_free = false;
          if (!prev.button_text || prev.button_text.includes('Select ')) {
            next.button_text = `Select ₹${numPrice.toLocaleString('en-IN')} Plan`;
          }
        }
      }
      return next;
    });
    if (formErrors[field]) setFormErrors((prev) => ({ ...prev, [field]: null }));
  };

  // Custom comparison rows handlers
  const addCustomRow = () => {
    setFormData((prev) => ({
      ...prev,
      comparison_rows: [
        ...(prev.comparison_rows || []),
        { label: '', type: 'boolean', included: true, value: '' },
      ],
    }));
  };

  const updateCustomRow = (idx, patch) => {
    setFormData((prev) => ({
      ...prev,
      comparison_rows: (prev.comparison_rows || []).map((row, i) =>
        i === idx ? { ...row, ...patch } : row
      ),
    }));
  };

  const removeCustomRow = (idx) => {
    setFormData((prev) => ({
      ...prev,
      comparison_rows: (prev.comparison_rows || []).filter((_, i) => i !== idx),
    }));
  };

  // Validation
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
      errors.price = 'Price in Rupees (₹) is required (0 for Free)';
      firstErrorRef = firstErrorRef || priceRef;
    }
    if (!formData.validity?.trim()) {
      errors.validity = 'Validity label is required';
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
        text: 'Please fill in all required fields highlighted in red.',
      });
      return false;
    }
    return true;
  };

  // Save Plan
  const handleSavePlan = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setServerMessage(null);
    if (!validateForm()) return;

    try {
      setSaving(true);
      const token = getAuthToken(session);
      const url = editingPlan
        ? `${API_BASE}/apis/v1/institute-plans/${editingPlan._id}`
        : `${API_BASE}/apis/v1/institute-plans`;
      const method = editingPlan ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        name: formData.name.trim(),
        slug: slugify(formData.slug),
        currency: 'INR',
        price: Number(formData.price) || 0,
        original_price: Number(formData.original_price) || 0,
        validity_days: Number(formData.validity_days) || 365,
        max_leads: Number(formData.max_leads),
        features: (formData.features || []).filter((f) => f && f.trim()),
        comparison_rows: (formData.comparison_rows || []).filter((r) => r && r.label?.trim()),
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
        const msg = editingPlan
          ? 'Subscription plan updated successfully.'
          : 'Subscription plan created successfully.';
        toast.success(msg);
        setIsFormOpen(false);
        fetchPlans();
      } else {
        if (data.errors) setFormErrors(data.errors);
        const errMsg = data.message || 'Failed to save plan.';
        setServerMessage({ type: 'error', text: errMsg });
        toast.error(errMsg);
      }
    } catch (err) {
      console.error('Save plan error:', err);
      toast.error('Network error occurred while saving plan.');
    } finally {
      setSaving(false);
    }
  };

  // Toggle status
  const handleToggleStatus = async (plan) => {
    const newStatus = plan.status === 'active' ? 'inactive' : 'active';
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${API_BASE}/apis/v1/institute-plans/${plan._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPlans((prev) => prev.map((p) => (p._id === plan._id ? { ...p, status: newStatus } : p)));
        toast.success(`Plan "${plan.name}" marked ${newStatus}.`);
      }
    } catch (err) {
      console.error('Status toggle error:', err);
      toast.error('Failed to update status');
    }
  };

  // Dynamic Comparison Feature Handlers
  const handleDynamicFeatureChange = (featureKey, value) => {
    setFormData((prev) => ({
      ...prev,
      dynamic_features: {
        ...(prev.dynamic_features || {}),
        [featureKey]: value,
      },
    }));
  };

  const openCreateFeatureModal = () => {
    setFeatureModal({
      isOpen: true,
      editingId: null,
      label: '',
      type: 'boolean',
      icon: 'Sparkles',
      default_included: false,
      default_value: '',
      applyToCurrentPlan: true,
      saving: false,
    });
  };

  const openEditFeatureModal = (feat) => {
    setFeatureModal({
      isOpen: true,
      editingId: feat._id,
      label: feat.label || '',
      type: feat.type === 'text' ? 'text' : 'boolean',
      icon: feat.icon || 'Sparkles',
      default_included: Boolean(feat.default_included),
      default_value: feat.default_value || '',
      applyToCurrentPlan: false,
      saving: false,
    });
  };

  const handleSaveFeature = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const cleanLabel = featureModal.label.trim();
    if (!cleanLabel) {
      toast.error('Please enter a feature name');
      return;
    }

    try {
      setFeatureModal((prev) => ({ ...prev, saving: true }));
      const token = getAuthToken(session);
      const isEditing = Boolean(featureModal.editingId);
      const url = isEditing
        ? `${API_BASE}/apis/v1/institute-plans/features/${featureModal.editingId}`
        : `${API_BASE}/apis/v1/institute-plans/features`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          label: cleanLabel,
          type: featureModal.type,
          icon: featureModal.icon,
          default_included: Boolean(featureModal.default_included),
          default_value: String(featureModal.default_value || '').trim(),
        }),
      });
      const data = await res.json();

      if (res.ok && data.success && data.data) {
        const savedFeat = data.data;
        if (isEditing) {
          setDynamicFeatures((prev) =>
            prev.map((f) => (f._id === savedFeat._id ? savedFeat : f))
          );
          toast.success(`Feature "${savedFeat.label}" updated!`);
        } else {
          setDynamicFeatures((prev) => [...prev, savedFeat]);
          if (isFormOpen) {
            const initialVal =
              savedFeat.type === 'text'
                ? savedFeat.default_value || ''
                : featureModal.applyToCurrentPlan
                ? true
                : Boolean(savedFeat.default_included);
            handleDynamicFeatureChange(savedFeat.key, initialVal);
          }
          toast.success(`Feature "${savedFeat.label}" created!`);
        }
        setFeatureModal((prev) => ({ ...prev, isOpen: false, saving: false }));
      } else {
        toast.error(data.message || 'Failed to save comparison feature');
        setFeatureModal((prev) => ({ ...prev, saving: false }));
      }
    } catch (err) {
      console.error('Save dynamic feature error:', err);
      toast.error('Network error while saving comparison feature');
      setFeatureModal((prev) => ({ ...prev, saving: false }));
    }
  };

  // Delete plan or dynamic feature
  const handleConfirmDelete = async () => {
    if (!deleteModal.item) return;
    try {
      setDeleteModal((prev) => ({ ...prev, isLoading: true }));
      const token = getAuthToken(session);

      if (deleteModal.itemType === 'feature') {
        const feat = deleteModal.item;
        const res = await fetch(`${API_BASE}/apis/v1/institute-plans/features/${feat._id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        if (res.ok && data.success) {
          toast.success(`Feature "${feat.label}" deleted.`);
          setDynamicFeatures((prev) => prev.filter((f) => f._id !== feat._id));
          setPlans((prev) =>
            prev.map((p) => {
              if (!p.dynamic_features || !(feat.key in p.dynamic_features)) return p;
              const nextDyn = { ...p.dynamic_features };
              delete nextDyn[feat.key];
              return { ...p, dynamic_features: nextDyn };
            })
          );
          if (formData.dynamic_features && feat.key in formData.dynamic_features) {
            setFormData((prev) => {
              const nextDyn = { ...prev.dynamic_features };
              delete nextDyn[feat.key];
              return { ...prev, dynamic_features: nextDyn };
            });
          }
          setDeleteModal({ isOpen: false, item: null, itemType: 'plan', isLoading: false });
        } else {
          toast.error(data.message || 'Failed to delete feature');
          setDeleteModal((prev) => ({ ...prev, isLoading: false }));
        }
        return;
      }

      const res = await fetch(`${API_BASE}/apis/v1/institute-plans/${deleteModal.item._id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Subscription plan deleted successfully.');
        setPlans((prev) => prev.filter((p) => p._id !== deleteModal.item._id));
        setDeleteModal({ isOpen: false, item: null, itemType: 'plan', isLoading: false });
      } else {
        toast.error(data.message || 'Failed to delete plan');
        setDeleteModal((prev) => ({ ...prev, isLoading: false }));
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Failed to delete item');
      setDeleteModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  // Flash Deal Modal Handlers
  const openFlashDealModal = (targetPlan = null) => {
    const paidPlans = plans.filter((p) => Number(p.price) > 0);
    const chosen = targetPlan && Number(targetPlan.price) > 0 ? targetPlan : paidPlans[0] || plans[0];
    if (!chosen) {
      toast.warning('Create a paid plan first before launching a flash deal.');
      return;
    }

    const basePrice = Number(chosen.price) || 0;
    const defaultDiscount = 25;
    const defaultFlashPrice = Math.max(0, Math.round(basePrice * (1 - defaultDiscount / 100)));
    const nowIso = new Date().toISOString().slice(0, 10);
    const weekLater = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    setFlashDealModal({
      isOpen: true,
      planId: chosen._id,
      title: 'Limited Time Admission Offer',
      discount_percent: defaultDiscount,
      flash_price: defaultFlashPrice,
      starts_at: nowIso,
      ends_at: weekLater,
      saving: false,
    });
  };

  const handleFlashDealPlanSelect = (newPlanId) => {
    const chosen = plans.find((p) => p._id === newPlanId);
    const basePrice = Number(chosen?.price) || 0;
    const pct = Number(flashDealModal.discount_percent) || 20;
    setFlashDealModal((prev) => ({
      ...prev,
      planId: newPlanId,
      flash_price: Math.max(0, Math.round(basePrice * (1 - pct / 100))),
    }));
  };

  const handleCreateFlashDeal = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!flashDealModal.planId) {
      toast.error('Please select a target plan');
      return;
    }
    try {
      setFlashDealModal((prev) => ({ ...prev, saving: true }));
      const token = getAuthToken(session);
      const res = await fetch(
        `${API_BASE}/apis/v1/institute-plans/${flashDealModal.planId}/flash-deals`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            title: flashDealModal.title,
            discount_percent: Number(flashDealModal.discount_percent),
            flash_price: Number(flashDealModal.flash_price),
            starts_at: flashDealModal.starts_at || undefined,
            ends_at: flashDealModal.ends_at || undefined,
            is_active: true,
          }),
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Flash deal created and attached to plan!');
        setFlashDealModal((prev) => ({ ...prev, isOpen: false, saving: false }));
        fetchPlans();
      } else {
        toast.error(data.message || 'Failed to create flash deal');
        setFlashDealModal((prev) => ({ ...prev, saving: false }));
      }
    } catch (err) {
      console.error('Create flash deal error:', err);
      toast.error('Network error while creating flash deal');
      setFlashDealModal((prev) => ({ ...prev, saving: false }));
    }
  };

  const handleToggleDealActive = async (planId, deal) => {
    try {
      const token = getAuthToken(session);
      const res = await fetch(
        `${API_BASE}/apis/v1/institute-plans/${planId}/flash-deals/${deal._id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ is_active: deal.is_active === false }),
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setPlans((prev) => prev.map((p) => (p._id === planId ? data.data : p)));
        toast.success('Flash deal updated');
      }
    } catch (err) {
      console.error('Toggle flash deal error:', err);
      toast.error('Failed to update flash deal');
    }
  };

  const handleDeleteDeal = async (planId, dealId) => {
    try {
      const token = getAuthToken(session);
      const res = await fetch(
        `${API_BASE}/apis/v1/institute-plans/${planId}/flash-deals/${dealId}`,
        {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        setPlans((prev) => prev.map((p) => (p._id === planId ? data.data : p)));
        toast.success('Flash deal removed');
      }
    } catch (err) {
      console.error('Delete flash deal error:', err);
      toast.error('Failed to delete flash deal');
    }
  };

  const filteredPlans = plans.filter((plan) => {
    const matchesSearch =
      (plan.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (plan.badge || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (plan.tagline || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || plan.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeTheme = resolvePlanTheme(formData);
  const selectedFlashPlan = plans.find((p) => p._id === flashDealModal.planId);
  const dynamicBooleanFeatures = dynamicFeatures.filter((f) => f.type !== 'text');
  const dynamicTextFeatures = dynamicFeatures.filter((f) => f.type === 'text');

  return (
    <div className="space-y-6 pb-20">
      {/* Header matching Reference Design (INR Rupees) */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Link
              href="/edu-admin/institutes"
              className="hover:text-[#1a56db] flex items-center gap-1 font-semibold"
            >
              <ArrowLeft size={13} />
              <span>Institutes</span>
            </Link>
            <span>/</span>
            <span className="text-[#1a56db] font-semibold">Subscription Plans</span>
          </div>

          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Subscription Plans
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage institute pricing plans in INR (₹), dynamic comparison features, and flash deals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
            onClick={openCreateFeatureModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#1a56db] border border-blue-200 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-2xs cursor-pointer"
          >
            <Sparkles size={14} />
            <span>Add Dynamic Feature</span>
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1a56db] hover:bg-[#1e429f] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus size={15} />
            <span>Create Plan</span>
          </button>
          <button
            type="button"
            onClick={() => openFlashDealModal(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#ff6600] hover:bg-[#e55b00] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer"
          >
            <Zap size={15} className="fill-white" />
            <span>Create Flash Deal</span>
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
            placeholder="Search plans by name or tag..."
            className="w-full pl-9 pr-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:border-[#1a56db] outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-slate-500">Status:</span>
          <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All ({plans.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'active' ? 'bg-emerald-500 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Active ({plans.filter((p) => p.status === 'active').length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'inactive' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Inactive ({plans.filter((p) => p.status === 'inactive').length})
            </button>
          </div>
        </div>
      </div>

      {/* Plans 3-Column Grid */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200">
          <Loader2 size={24} className="animate-spin text-[#1a56db] mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-500">Loading subscription plans...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <Building2 size={36} className="text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            {plans.length === 0 ? 'No Subscription Plans Created Yet' : 'No Plans Found Matching Filters'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Create Indian Rupee (₹) pricing plans for institutes (e.g. Free Plan ₹0, Starter Plan ₹999, Growth Plan ₹2,999) with structured comparison features.
          </p>
          {plans.length === 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1a56db] text-white text-xs font-bold rounded-xl hover:bg-[#1e429f] cursor-pointer"
            >
              <Plus size={14} />
              <span>Create First Plan</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2 items-stretch">
          {filteredPlans.map((plan) => (
            <SubscriptionPlanCard
              key={plan._id}
              plan={plan}
              dynamicFeatures={dynamicFeatures}
              onToggleStatus={handleToggleStatus}
              onEdit={handleOpenEdit}
              onDuplicate={handleDuplicate}
              onDelete={(p) =>
                setDeleteModal({ isOpen: true, item: p, itemType: 'plan', isLoading: false })
              }
              onOpenFlashDeal={openFlashDealModal}
              onToggleDealActive={handleToggleDealActive}
              onDeleteDeal={handleDeleteDeal}
            />
          ))}
        </div>
      )}

      {/* Modal: Create / Edit Subscription Plan */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-6xl w-full shadow-2xl my-auto flex flex-col max-h-[92vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6 pb-4 shrink-0 bg-white">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="text-[#1a56db]" size={20} />
                  <span>{editingPlan ? 'Edit Institute Subscription Plan' : 'Create Institute Subscription Plan'}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure INR (₹) pricing, validity period, and comparison table features with real-time card preview.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100 text-xs font-semibold cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
              {serverMessage && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    serverMessage.type === 'error'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {serverMessage.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
                  <span>{serverMessage.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Plan Configuration */}
                <div className="lg:col-span-7 space-y-4 text-xs">
                  {/* Name & Slug */}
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
                          if (!editingPlan && (!formData.slug || formData.slug === slugify(formData.name))) {
                            handleFieldChange('slug', slugify(e.target.value));
                          }
                        }}
                        placeholder="e.g. Starter Plan, Growth Plan"
                        className={`w-full p-2.5 bg-white border rounded-xl outline-none ${
                          formErrors.name ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-300 focus:border-[#1a56db]'
                        }`}
                      />
                      {formErrors.name && (
                        <p className="text-[11px] text-rose-600 font-semibold">{formErrors.name}</p>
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
                        placeholder="e.g. growth-plan"
                        className={`w-full p-2.5 bg-white border font-mono rounded-xl outline-none ${
                          formErrors.slug ? 'border-rose-500 ring-2 ring-rose-200' : 'border-slate-300 focus:border-[#1a56db]'
                        }`}
                      />
                      {formErrors.slug && (
                        <p className="text-[11px] text-rose-600 font-semibold">{formErrors.slug}</p>
                      )}
                    </div>
                  </div>

                  {/* Tagline & Pricing in INR */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1 sm:col-span-1">
                      <label className="font-semibold text-slate-800">Subtitle / Tagline</label>
                      <input
                        type="text"
                        value={formData.tagline}
                        onChange={(e) => handleFieldChange('tagline', e.target.value)}
                        placeholder="e.g. Most Popular"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#1a56db]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800">
                        Price (₹ INR) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        ref={priceRef}
                        type="number"
                        min="0"
                        value={formData.price}
                        onChange={(e) => handleFieldChange('price', Number(e.target.value))}
                        placeholder="0"
                        className="w-full p-2.5 bg-white border border-slate-300 font-bold rounded-xl outline-none focus:border-[#1a56db]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800">Original MRP (₹ INR)</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.original_price}
                        onChange={(e) => handleFieldChange('original_price', Number(e.target.value))}
                        placeholder="0"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#1a56db]"
                      />
                    </div>
                  </div>

                  {/* Expiration Tenure */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                        <Clock size={14} className="text-[#1a56db]" />
                        <span>Validity &amp; Expiration Tenure</span>
                      </label>
                      <span className="text-[11px] font-semibold text-slate-600">
                        {formData.duration_unit === 'lifetime'
                          ? 'Lifetime / No Expiry'
                          : `Valid for ${formData.validity_days} Days`}
                      </span>
                    </div>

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
                                ? 'bg-[#1a56db] text-white shadow-xs'
                                : 'bg-white hover:bg-slate-200 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="text-[11px] font-medium text-slate-600">Value</label>
                        <input
                          type="number"
                          min="1"
                          disabled={formData.duration_unit === 'lifetime'}
                          value={formData.duration_unit === 'lifetime' ? 1 : formData.duration_value}
                          onChange={(e) =>
                            handleDurationChange(Math.max(1, Number(e.target.value)), formData.duration_unit)
                          }
                          className="w-full mt-0.5 p-2 bg-white border border-slate-300 rounded-xl font-bold outline-none disabled:bg-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600">Unit</label>
                        <select
                          value={formData.duration_unit}
                          onChange={(e) => handleDurationChange(formData.duration_value, e.target.value)}
                          className="w-full mt-0.5 p-2 bg-white border border-slate-300 rounded-xl font-bold outline-none cursor-pointer"
                        >
                          <option value="days">Days</option>
                          <option value="months">Months</option>
                          <option value="years">Years</option>
                          <option value="lifetime">Lifetime</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-slate-600">Label Override</label>
                        <input
                          ref={validityRef}
                          type="text"
                          value={formData.validity}
                          onChange={(e) => handleFieldChange('validity', e.target.value)}
                          placeholder="e.g. 1 Year"
                          className="w-full mt-0.5 p-2 bg-white border border-slate-300 rounded-xl font-semibold outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Badge & Highlight Color */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Tag size={13} className="text-[#1a56db]" />
                        <span>Badge &amp; Highlight Border</span>
                      </label>
                      <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.is_popular}
                          onChange={(e) => handleFieldChange('is_popular', e.target.checked)}
                          className="rounded text-amber-500 focus:ring-amber-400"
                        />
                        <span>Highlight Orange Popular Border</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={formData.badge}
                        onChange={(e) => handleFieldChange('badge', e.target.value)}
                        placeholder="Leave empty or e.g. POPULAR"
                        className="p-2 bg-white border border-slate-300 rounded-xl font-semibold outline-none"
                      />
                      <div className="flex flex-wrap gap-1">
                        {BADGE_PRESETS.map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() => applyBadgePreset(p)}
                            className={`px-2 py-1 text-[10px] font-bold rounded-lg border cursor-pointer ${
                              formData.badge === p.label && activeTheme.id === p.theme
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.values(THEMES).map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => handleFieldChange('color_theme', th.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border cursor-pointer ${
                            activeTheme.id === th.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${th.swatchBg}`} />
                          <span>{th.name.split(' ')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Structured Comparison Table Settings */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Sparkles size={14} className="text-[#1a56db]" />
                        <span>Comparison Table Features (✓ / ✗ / Tier)</span>
                      </label>
                      <button
                        type="button"
                        onClick={openCreateFeatureModal}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-blue-50 text-[#1a56db] border border-blue-200 rounded-lg text-[11px] font-bold transition-colors shadow-2xs cursor-pointer"
                      >
                        <Plus size={12} />
                        <span>Add Dynamic Feature</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        { field: 'show_website_link', label: 'Website Link Display', Icon: Globe },
                        { field: 'show_social_links', label: 'Social Media Links', Icon: Share2 },
                        { field: 'verified_badge', label: 'Verified Badge', Icon: Award },
                        { field: 'show_contact_number', label: 'Direct Phone & Call', Icon: Phone },
                        { field: 'show_whatsapp', label: 'WhatsApp Inquiry Button', Icon: MessageCircle },
                        { field: 'similar_institute_recommendation', label: 'Similar Institute Recommendation', Icon: Sparkles },
                        { field: 'homepage_banner_ads', label: 'Homepage Banner Ads', Icon: Zap },
                        { field: 'top_placement_ads', label: 'Top Placement Ads', Icon: Megaphone },
                        { field: 'sidebar_in_feed_ads', label: 'Sidebar & In-Feed Ads', Icon: LayoutGrid },
                        { field: 'ai_recommendation', label: 'EM AI Recommendation', Icon: Sparkles },
                      ].map(({ field, label, Icon }) => (
                        <label
                          key={field}
                          className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100/70"
                        >
                          <span className="flex items-center gap-2 font-semibold text-slate-700">
                            <Icon size={13} className="text-[#1a56db]" />
                            <span>{label}</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(formData[field])}
                            onChange={(e) => handleFieldChange(field, e.target.checked)}
                            className="rounded text-[#1a56db] focus:ring-[#1a56db]"
                          />
                        </label>
                      ))}

                      {dynamicBooleanFeatures.map((feat) => {
                        const FeatureIcon = FEATURE_ICON_MAP[feat.icon] || Sparkles;
                        const hasExplicit =
                          formData.dynamic_features &&
                          Object.prototype.hasOwnProperty.call(formData.dynamic_features, feat.key);
                        const isChecked = hasExplicit
                          ? Boolean(formData.dynamic_features[feat.key])
                          : Boolean(feat.default_included);

                        return (
                          <div
                            key={feat._id || feat.key}
                            className="flex items-center justify-between gap-2 p-2.5 bg-white border border-blue-200/80 rounded-xl hover:bg-blue-50/30 transition-colors"
                          >
                            <label className="flex-1 flex items-center gap-2 font-semibold text-slate-700 cursor-pointer min-w-0">
                              <FeatureIcon size={13} className="text-[#1a56db] shrink-0" />
                              <span className="truncate">{feat.label}</span>
                            </label>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditFeatureModal(feat)}
                                className="p-1 text-slate-400 hover:text-[#1a56db] rounded cursor-pointer"
                                title="Edit feature"
                              >
                                <Edit2 size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteModal({
                                    isOpen: true,
                                    item: feat,
                                    itemType: 'feature',
                                    isLoading: false,
                                  })
                                }
                                className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                title="Delete feature across all plans"
                              >
                                <Trash2 size={11} />
                              </button>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) =>
                                  handleDynamicFeatureChange(feat.key, e.target.checked)
                                }
                                className="rounded text-[#1a56db] focus:ring-[#1a56db] cursor-pointer ml-0.5"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Tier Dropdowns: Ranking, Listing Approval, Lead Notifications */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Ranking</label>
                        <select
                          value={formData.priority_ranking}
                          onChange={(e) => handleFieldChange('priority_ranking', e.target.value)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-xl font-semibold outline-none"
                        >
                          <option value="standard">Standard</option>
                          <option value="higher">Higher</option>
                          <option value="priority">Priority</option>
                          <option value="featured">Higher (Featured)</option>
                          <option value="top_sponsored">Top Sponsored</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Listing Approval</label>
                        <select
                          value={formData.listing_approval}
                          onChange={(e) => handleFieldChange('listing_approval', e.target.value)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-xl font-semibold outline-none"
                        >
                          <option value="standard">Standard</option>
                          <option value="priority">Priority</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">Lead Notifications</label>
                        <select
                          value={formData.lead_notifications}
                          onChange={(e) => handleFieldChange('lead_notifications', e.target.value)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-xl font-semibold outline-none"
                        >
                          <option value="none">Disabled (✗)</option>
                          <option value="email">Email</option>
                          <option value="email_dashboard">Email &amp; Dashboard</option>
                          <option value="whatsapp_email">WhatsApp &amp; Email</option>
                        </select>
                      </div>
                    </div>

                    {dynamicTextFeatures.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {dynamicTextFeatures.map((feat) => {
                          const hasExplicit =
                            formData.dynamic_features &&
                            Object.prototype.hasOwnProperty.call(formData.dynamic_features, feat.key);
                          const val = hasExplicit
                            ? formData.dynamic_features[feat.key] ?? ''
                            : feat.default_value || '';
                          return (
                            <div key={feat._id || feat.key} className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <label className="font-semibold text-slate-700 truncate">
                                  {feat.label}
                                </label>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditFeatureModal(feat)}
                                    className="p-0.5 text-slate-400 hover:text-[#1a56db] rounded cursor-pointer"
                                    title="Edit feature"
                                  >
                                    <Edit2 size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteModal({
                                        isOpen: true,
                                        item: feat,
                                        itemType: 'feature',
                                        isLoading: false,
                                      })
                                    }
                                    className="p-0.5 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                    title="Delete feature across all plans"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </div>
                              <input
                                type="text"
                                value={val}
                                onChange={(e) =>
                                  handleDynamicFeatureChange(feat.key, e.target.value)
                                }
                                placeholder={
                                  feat.default_value || 'Value (empty or "none" shows ✗)'
                                }
                                className="w-full p-2 bg-white border border-blue-200 rounded-xl font-semibold outline-none focus:border-[#1a56db]"
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Student Leads Quota */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <label className="font-semibold text-slate-700">Student Leads Quota / Month</label>
                        <span className="font-bold text-slate-900">
                          {Number(formData.max_leads) === -1 ? 'Unlimited' : `${formData.max_leads} / mo`}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {LEADS_PRESETS.map((lp) => (
                          <button
                            key={lp.label}
                            type="button"
                            onClick={() => handleFieldChange('max_leads', lp.value)}
                            className={`px-2 py-0.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                              formData.max_leads === lp.value
                                ? 'bg-amber-500 text-white'
                                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {lp.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom Extra Comparison Rows */}
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-700">Custom Comparison Rows (Optional)</span>
                        <button
                          type="button"
                          onClick={addCustomRow}
                          className="text-[#1a56db] hover:underline font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={12} /> Add Row
                        </button>
                      </div>

                      {(formData.comparison_rows || []).map((row, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => updateCustomRow(idx, { label: e.target.value })}
                            placeholder="Feature label e.g. Dedicated Account Manager"
                            className="flex-1 p-2 bg-white border border-slate-200 rounded-xl outline-none"
                          />
                          <select
                            value={row.type || 'boolean'}
                            onChange={(e) => updateCustomRow(idx, { type: e.target.value })}
                            className="p-2 bg-white border border-slate-200 rounded-xl font-semibold outline-none"
                          >
                            <option value="boolean">✓ / ✗</option>
                            <option value="text">Text Value</option>
                          </select>
                          {row.type === 'text' ? (
                            <input
                              type="text"
                              value={row.value || ''}
                              onChange={(e) => updateCustomRow(idx, { value: e.target.value })}
                              placeholder="Value"
                              className="w-24 p-2 bg-white border border-slate-200 rounded-xl outline-none"
                            />
                          ) : (
                            <label className="flex items-center gap-1 px-2 py-1.5 bg-white border border-slate-200 rounded-xl cursor-pointer">
                              <input
                                type="checkbox"
                                checked={row.included !== false}
                                onChange={(e) => updateCustomRow(idx, { included: e.target.checked })}
                              />
                              <span>{row.included !== false ? '✓' : '✗'}</span>
                            </label>
                          )}
                          <button
                            type="button"
                            onClick={() => removeCustomRow(idx)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Button CTA Text, Order & Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800">Checkout CTA Text</label>
                      <input
                        type="text"
                        value={formData.button_text}
                        onChange={(e) => handleFieldChange('button_text', e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800">Display Order</label>
                      <input
                        type="number"
                        value={formData.order}
                        onChange={(e) => handleFieldChange('order', Number(e.target.value))}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-slate-800">Status</label>
                      <select
                        value={formData.status}
                        onChange={(e) => handleFieldChange('status', e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold outline-none"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Real-Time Preview */}
                <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-2">
                  <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200">
                      <span className="font-bold text-slate-700 flex items-center gap-1.5">
                        <Sparkles size={14} className="text-amber-500" />
                        <span>Real-Time Card Preview (INR ₹)</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        /{formData.slug || 'plan-slug'}
                      </span>
                    </div>

                    <SubscriptionPlanCard
                      plan={formData}
                      dynamicFeatures={dynamicFeatures}
                      isPreview={true}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Fixed Modal Footer */}
            <div className="flex items-center justify-end gap-3 p-4 sm:p-5 border-t border-slate-100 shrink-0 bg-white">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePlan}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1a56db] hover:bg-[#1e429f] text-white rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 size={15} className="animate-spin" />}
                <span>{editingPlan ? 'Update Plan' : 'Create & Publish Plan'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Flash Deal */}
      {flashDealModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Zap size={17} className="text-orange-500 fill-orange-500" />
                <span>Create Flash Deal (INR ₹)</span>
              </h3>
              <button
                type="button"
                onClick={() => setFlashDealModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateFlashDeal} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Target Subscription Plan *</label>
                <select
                  value={flashDealModal.planId}
                  onChange={(e) => handleFlashDealPlanSelect(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold outline-none focus:border-orange-500"
                  required
                >
                  {plans.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} — {formatRupees(p.price)} / {formatValidityUnitLabel(p)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Deal Title *</label>
                <input
                  type="text"
                  value={flashDealModal.title}
                  onChange={(e) => setFlashDealModal((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Early Bird Offer, Festive Discount"
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-orange-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Discount (%)</label>
                  <input
                    type="number"
                    min="1"
                    max="95"
                    value={flashDealModal.discount_percent}
                    onChange={(e) => {
                      const pct = Math.min(95, Math.max(0, Number(e.target.value) || 0));
                      const base = Number(selectedFlashPlan?.price) || 0;
                      setFlashDealModal((prev) => ({
                        ...prev,
                        discount_percent: pct,
                        flash_price: Math.max(0, Math.round(base * (1 - pct / 100))),
                      }));
                    }}
                    className="w-full p-2.5 bg-white border border-slate-300 font-bold rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Flash Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={flashDealModal.flash_price}
                    onChange={(e) => {
                      const fp = Math.max(0, Number(e.target.value) || 0);
                      const base = Number(selectedFlashPlan?.price) || 0;
                      const pct =
                        base > fp ? Math.round(((base - fp) / base) * 100) : 0;
                      setFlashDealModal((prev) => ({
                        ...prev,
                        flash_price: fp,
                        discount_percent: pct,
                      }));
                    }}
                    className="w-full p-2.5 bg-white border border-slate-300 font-bold rounded-xl outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Starts Date</label>
                  <input
                    type="date"
                    value={flashDealModal.starts_at}
                    onChange={(e) => setFlashDealModal((prev) => ({ ...prev, starts_at: e.target.value }))}
                    className="w-full p-2 bg-white border border-slate-300 rounded-xl outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Ends Date</label>
                  <input
                    type="date"
                    value={flashDealModal.ends_at}
                    onChange={(e) => setFlashDealModal((prev) => ({ ...prev, ends_at: e.target.value }))}
                    className="w-full p-2 bg-white border border-slate-300 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFlashDealModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={flashDealModal.saving}
                  className="px-5 py-2 bg-[#ff6600] hover:bg-[#e55b00] text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {flashDealModal.saving && <Loader2 size={13} className="animate-spin" />}
                  <span>Launch Flash Deal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Dynamic Comparison Feature */}
      {featureModal.isOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles size={17} className="text-[#1a56db]" />
                <span>
                  {featureModal.editingId
                    ? 'Edit Dynamic Comparison Feature'
                    : 'Create Dynamic Comparison Feature'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setFeatureModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveFeature} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Feature Display Name *</label>
                <input
                  type="text"
                  value={featureModal.label}
                  onChange={(e) => setFeatureModal((prev) => ({ ...prev, label: e.target.value }))}
                  placeholder="e.g. Dedicated Relationship Manager, Video Showcase"
                  className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#1a56db]"
                  required
                />
                <p className="text-[10.5px] text-slate-500">
                  Appears across all subscription plans in the comparison table and plan editor.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Feature Type</label>
                  <select
                    value={featureModal.type}
                    onChange={(e) => setFeatureModal((prev) => ({ ...prev, type: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold outline-none focus:border-[#1a56db]"
                  >
                    <option value="boolean">Checkbox (✓ / ✗)</option>
                    <option value="text">Text / Tier Value</option>
                  </select>
                </div>

                {featureModal.type === 'text' ? (
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Default Text</label>
                    <input
                      type="text"
                      value={featureModal.default_value}
                      onChange={(e) =>
                        setFeatureModal((prev) => ({ ...prev, default_value: e.target.value }))
                      }
                      placeholder="e.g. Standard or none"
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#1a56db]"
                    />
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Default on Existing Plans</label>
                    <select
                      value={featureModal.default_included ? 'yes' : 'no'}
                      onChange={(e) =>
                        setFeatureModal((prev) => ({
                          ...prev,
                          default_included: e.target.value === 'yes',
                        }))
                      }
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold outline-none focus:border-[#1a56db]"
                    >
                      <option value="no">Not Included (✗)</option>
                      <option value="yes">Included (✓)</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Select Pill Icon</label>
                <div className="flex flex-wrap gap-1.5">
                  {FEATURE_ICON_OPTIONS.map((iconName) => {
                    const OptionIcon = FEATURE_ICON_MAP[iconName] || Sparkles;
                    const active = featureModal.icon === iconName;
                    return (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => setFeatureModal((prev) => ({ ...prev, icon: iconName }))}
                        className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-blue-50 border-[#1a56db] text-[#1a56db] ring-2 ring-blue-100'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                        title={iconName}
                      >
                        <OptionIcon size={14} />
                      </button>
                    );
                  })}
                </div>
              </div>

              {!featureModal.editingId && isFormOpen && featureModal.type === 'boolean' && (
                <label className="flex items-center gap-2 p-2.5 bg-blue-50/70 border border-blue-200 rounded-xl cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={featureModal.applyToCurrentPlan}
                    onChange={(e) =>
                      setFeatureModal((prev) => ({
                        ...prev,
                        applyToCurrentPlan: e.target.checked,
                      }))
                    }
                    className="rounded text-[#1a56db] focus:ring-[#1a56db]"
                  />
                  <span>Enable (✓) immediately on this plan being edited</span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFeatureModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={featureModal.saving}
                  className="px-5 py-2 bg-[#1a56db] hover:bg-[#1e429f] text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {featureModal.saving && <Loader2 size={13} className="animate-spin" />}
                  <span>{featureModal.editingId ? 'Save Changes' : 'Create Feature'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() =>
          setDeleteModal({ isOpen: false, item: null, itemType: 'plan', isLoading: false })
        }
        onConfirm={handleConfirmDelete}
        title={
          deleteModal.itemType === 'feature'
            ? 'Delete Comparison Feature?'
            : 'Delete Subscription Plan?'
        }
        itemName={
          deleteModal.itemType === 'feature'
            ? deleteModal.item?.label || ''
            : deleteModal.item?.name || ''
        }
        description={
          deleteModal.itemType === 'feature'
            ? 'This dynamic feature will be removed from all subscription plans and comparison tables.'
            : 'Are you sure you want to permanently delete this subscription plan? Existing listings using this plan will retain their snapshot name.'
        }
        confirmText={deleteModal.itemType === 'feature' ? 'Delete Feature' : 'Delete Plan'}
        isLoading={deleteModal.isLoading}
      />
    </div>
  );
}
