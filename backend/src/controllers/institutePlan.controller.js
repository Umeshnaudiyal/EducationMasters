import asyncHandler from '../utils/asyncHandler.js';
import ApiResponse from '../utils/apiResponse.js';
import ApiError from '../utils/apiError.js';
import { InstitutePlan, InstitutePlanFeature } from '../models/index.js';
import { slugify } from '../utils/slug.js';

// Helper to compute tenure string and total days accurately
export const computeTenure = (durationValue, durationUnit, customValidity, customDays) => {
  const unit = ['days', 'months', 'years', 'lifetime'].includes(durationUnit)
    ? durationUnit
    : 'years';
  const val = unit === 'lifetime' ? 1 : Number(durationValue) > 0 ? Number(durationValue) : 1;

  let calculatedDays = 365;
  let defaultLabel = `${val} Year${val > 1 ? 's' : ''}`;

  if (unit === 'days') {
    calculatedDays = val;
    defaultLabel = `${val} Day${val > 1 ? 's' : ''}`;
  } else if (unit === 'months') {
    calculatedDays = Math.round(val * 30.4375);
    defaultLabel = `${val} Month${val > 1 ? 's' : ''}`;
  } else if (unit === 'years') {
    calculatedDays = val * 365;
    defaultLabel = `${val} Year${val > 1 ? 's' : ''}`;
  } else if (unit === 'lifetime') {
    calculatedDays = 36500;
    defaultLabel = 'Lifetime';
  }

  const finalDays = customDays !== undefined && Number(customDays) > 0
    ? Number(customDays)
    : calculatedDays;

  const finalValidity = customValidity && customValidity.trim()
    ? customValidity.trim()
    : defaultLabel;

  return {
    duration_value: val,
    duration_unit: unit,
    validity_days: finalDays,
    validity: finalValidity,
  };
};

// GET /apis/v1/institute-plans - Public active plans
export const getPlans = asyncHandler(async (req, res) => {
  const plans = await InstitutePlan.find({ status: { $ne: 'inactive' } })
    .sort({ order: 1, price: 1, createdAt: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, plans, 'Institute listing plans retrieved successfully'));
});

// GET /apis/v1/institute-plans/admin/all - Admin list
export const getAllPlansAdmin = asyncHandler(async (req, res) => {
  const plans = await InstitutePlan.find({})
    .sort({ order: 1, createdAt: -1 })
    .lean();
  res.status(200).json(new ApiResponse(200, plans, 'All institute listing plans retrieved successfully'));
});

// GET /apis/v1/institute-plans/:id - Single plan
export const getPlanById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = await InstitutePlan.findById(id).lean();
  if (!plan) {
    throw new ApiError(404, 'Institute plan not found');
  }
  res.status(200).json(new ApiResponse(200, plan, 'Institute plan retrieved successfully'));
});

const VALID_RANKINGS = ['standard', 'higher', 'featured', 'priority', 'top_sponsored'];
const VALID_LEAD_NOTIFICATIONS = ['none', 'email', 'email_dashboard', 'whatsapp_email'];

const sanitizeComparisonRows = (rows) => {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => r && String(r.label || '').trim())
    .map((r) => ({
      label: String(r.label).trim(),
      type: r.type === 'text' ? 'text' : 'boolean',
      included: r.included !== false,
      value: String(r.value || '').trim(),
    }));
};

const sanitizeDynamicFeatures = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const cleaned = {};
  for (const [k, v] of Object.entries(raw)) {
    const safeKey = String(k || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    if (
      !safeKey ||
      safeKey === '__proto__' ||
      safeKey === 'constructor' ||
      safeKey === 'prototype'
    ) {
      continue;
    }
    if (typeof v === 'boolean') {
      cleaned[safeKey] = v;
    } else if (v !== undefined && v !== null) {
      cleaned[safeKey] = String(v).trim();
    }
  }
  return cleaned;
};

const sanitizeFlashDeals = (deals) => {
  if (!Array.isArray(deals)) return [];
  return deals
    .filter((d) => d && (Number(d.discount_percent) > 0 || Number(d.flash_price) >= 0))
    .map((d) => ({
      title: String(d.title || 'Flash Deal').trim(),
      discount_percent: Math.min(99, Math.max(0, Number(d.discount_percent) || 0)),
      flash_price: Math.max(0, Number(d.flash_price) || 0),
      starts_at: d.starts_at ? new Date(d.starts_at) : new Date(),
      ends_at: d.ends_at ? new Date(d.ends_at) : null,
      is_active: d.is_active !== false,
    }));
};

// POST /apis/v1/institute-plans - Create plan
export const createPlan = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    tagline,
    price,
    original_price,
    currency,
    validity,
    validity_days,
    duration_value,
    duration_unit,
    is_free,
    is_popular,
    badge,
    color_theme,
    tagline_color,
    features,
    max_leads,
    show_contact_number,
    show_whatsapp,
    show_website_link,
    show_social_links,
    verified_badge,
    similar_institute_recommendation,
    homepage_banner_ads,
    top_placement_ads,
    sidebar_in_feed_ads,
    listing_approval,
    lead_notifications,
    ai_recommendation,
    priority_ranking,
    analytics_access,
    custom_cta,
    comparison_rows,
    dynamic_features,
    flash_deals,
    button_text,
    status,
    order,
  } = req.body;

  const errors = {};
  if (!name || !name.trim()) {
    errors.name = 'Plan name is required';
  }

  const cleanSlug = slug ? slugify(slug) : name ? slugify(name) : '';
  if (!cleanSlug) {
    errors.slug = 'Valid plan slug is required';
  }

  if (price === undefined || price === null || isNaN(Number(price))) {
    errors.price = 'Valid price is required (0 for free)';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, Object.values(errors)[0], errors);
  }

  const existing = await InstitutePlan.findOne({ slug: cleanSlug });
  if (existing) {
    throw new ApiError(409, `An institute plan with slug "${cleanSlug}" already exists`, {
      slug: `The slug "${cleanSlug}" is already in use. Please enter a different slug.`,
    });
  }

  const parsedPrice = Math.max(0, Number(price) || 0);
  const parsedOriginalPrice = Math.max(0, Number(original_price) || 0);
  const isFreePlan = is_free !== undefined ? Boolean(is_free) : parsedPrice === 0;

  // Compute expiration tenure
  const tenure = computeTenure(duration_value, duration_unit, validity, validity_days);

  const plan = await InstitutePlan.create({
    name: name.trim(),
    slug: cleanSlug,
    tagline: tagline ? tagline.trim() : '',
    price: parsedPrice,
    original_price: parsedOriginalPrice,
    currency: currency ? String(currency).trim().toUpperCase() : 'INR',
    validity: tenure.validity,
    validity_days: tenure.validity_days,
    duration_value: tenure.duration_value,
    duration_unit: tenure.duration_unit,
    is_free: isFreePlan,
    is_popular: Boolean(is_popular),
    badge: badge ? badge.trim() : (isFreePlan ? '100% FREE' : is_popular ? 'POPULAR' : ''),
    color_theme: color_theme || (badge?.toLowerCase().includes('free') || isFreePlan ? 'emerald' : is_popular ? 'amber' : 'blue'),
    tagline_color: tagline_color || 'theme',
    features: Array.isArray(features) ? features.filter((f) => f && f.trim()) : [],
    max_leads: max_leads !== undefined ? Number(max_leads) : 100,
    show_contact_number: show_contact_number !== undefined ? Boolean(show_contact_number) : true,
    show_whatsapp: show_whatsapp !== undefined ? Boolean(show_whatsapp) : true,
    show_website_link: show_website_link !== undefined ? Boolean(show_website_link) : true,
    show_social_links: Boolean(show_social_links),
    verified_badge: Boolean(verified_badge),
    similar_institute_recommendation: Boolean(similar_institute_recommendation),
    homepage_banner_ads: Boolean(homepage_banner_ads),
    top_placement_ads: Boolean(top_placement_ads),
    sidebar_in_feed_ads: Boolean(sidebar_in_feed_ads),
    listing_approval: listing_approval === 'priority' ? 'priority' : 'standard',
    lead_notifications: VALID_LEAD_NOTIFICATIONS.includes(lead_notifications) ? lead_notifications : 'none',
    ai_recommendation: Boolean(ai_recommendation),
    priority_ranking: VALID_RANKINGS.includes(priority_ranking) ? priority_ranking : 'standard',
    analytics_access: Boolean(analytics_access),
    custom_cta: Boolean(custom_cta),
    comparison_rows: sanitizeComparisonRows(comparison_rows),
    dynamic_features: sanitizeDynamicFeatures(dynamic_features),
    flash_deals: sanitizeFlashDeals(flash_deals),
    button_text: button_text ? button_text.trim() : (isFreePlan ? 'Select Free Listing' : `Select ₹${parsedPrice} Plan`),
    status: status === 'inactive' ? 'inactive' : 'active',
    order: Number(order) || 0,
  });

  res.status(201).json(new ApiResponse(201, plan, 'Institute listing plan created successfully'));
});

// PUT /apis/v1/institute-plans/:id - Update plan
export const updatePlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const plan = await InstitutePlan.findById(id);
  if (!plan) {
    throw new ApiError(404, 'Institute plan not found');
  }

  const {
    name,
    slug,
    tagline,
    price,
    original_price,
    currency,
    validity,
    validity_days,
    duration_value,
    duration_unit,
    is_free,
    is_popular,
    badge,
    color_theme,
    tagline_color,
    features,
    max_leads,
    show_contact_number,
    show_whatsapp,
    show_website_link,
    show_social_links,
    verified_badge,
    similar_institute_recommendation,
    homepage_banner_ads,
    top_placement_ads,
    sidebar_in_feed_ads,
    listing_approval,
    lead_notifications,
    ai_recommendation,
    priority_ranking,
    analytics_access,
    custom_cta,
    comparison_rows,
    dynamic_features,
    flash_deals,
    button_text,
    status,
    order,
  } = req.body;

  const errors = {};
  if (name !== undefined && !name.trim()) {
    errors.name = 'Plan name cannot be empty';
  }

  if (slug !== undefined) {
    const cleanSlug = slugify(slug);
    if (!cleanSlug) {
      errors.slug = 'Valid plan slug is required';
    } else if (cleanSlug !== plan.slug) {
      const existing = await InstitutePlan.findOne({ slug: cleanSlug, _id: { $ne: plan._id } });
      if (existing) {
        errors.slug = `The slug "${cleanSlug}" is already taken by another plan.`;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, Object.values(errors)[0], errors);
  }

  if (name !== undefined) plan.name = name.trim();
  if (slug !== undefined && slug.trim()) plan.slug = slugify(slug);
  if (tagline !== undefined) plan.tagline = tagline.trim();
  if (price !== undefined) {
    plan.price = Math.max(0, Number(price) || 0);
    if (is_free === undefined) {
      plan.is_free = plan.price === 0;
    }
  }
  if (original_price !== undefined) plan.original_price = Math.max(0, Number(original_price) || 0);
  if (currency !== undefined) plan.currency = String(currency).trim().toUpperCase() || 'INR';

  // Update tenure if any tenure field passed
  if (
    duration_value !== undefined ||
    duration_unit !== undefined ||
    validity !== undefined ||
    validity_days !== undefined
  ) {
    const tenure = computeTenure(
      duration_value !== undefined ? duration_value : plan.duration_value,
      duration_unit !== undefined ? duration_unit : plan.duration_unit,
      validity !== undefined ? validity : plan.validity,
      validity_days !== undefined ? validity_days : plan.validity_days
    );
    plan.duration_value = tenure.duration_value;
    plan.duration_unit = tenure.duration_unit;
    plan.validity = tenure.validity;
    plan.validity_days = tenure.validity_days;
  }

  if (is_free !== undefined) plan.is_free = Boolean(is_free);
  if (is_popular !== undefined) plan.is_popular = Boolean(is_popular);
  if (badge !== undefined) plan.badge = badge.trim();
  if (color_theme !== undefined) plan.color_theme = color_theme;
  if (tagline_color !== undefined) plan.tagline_color = tagline_color;
  if (features !== undefined && Array.isArray(features)) {
    plan.features = features.filter((f) => f && f.trim());
  }
  if (max_leads !== undefined) plan.max_leads = Number(max_leads);
  if (show_contact_number !== undefined) plan.show_contact_number = Boolean(show_contact_number);
  if (show_whatsapp !== undefined) plan.show_whatsapp = Boolean(show_whatsapp);
  if (show_website_link !== undefined) plan.show_website_link = Boolean(show_website_link);
  if (show_social_links !== undefined) plan.show_social_links = Boolean(show_social_links);
  if (verified_badge !== undefined) plan.verified_badge = Boolean(verified_badge);
  if (similar_institute_recommendation !== undefined) {
    plan.similar_institute_recommendation = Boolean(similar_institute_recommendation);
  }
  if (homepage_banner_ads !== undefined) plan.homepage_banner_ads = Boolean(homepage_banner_ads);
  if (top_placement_ads !== undefined) plan.top_placement_ads = Boolean(top_placement_ads);
  if (sidebar_in_feed_ads !== undefined) plan.sidebar_in_feed_ads = Boolean(sidebar_in_feed_ads);
  if (listing_approval !== undefined && ['standard', 'priority'].includes(listing_approval)) {
    plan.listing_approval = listing_approval;
  }
  if (lead_notifications !== undefined && VALID_LEAD_NOTIFICATIONS.includes(lead_notifications)) {
    plan.lead_notifications = lead_notifications;
  }
  if (ai_recommendation !== undefined) plan.ai_recommendation = Boolean(ai_recommendation);
  if (priority_ranking !== undefined && VALID_RANKINGS.includes(priority_ranking)) {
    plan.priority_ranking = priority_ranking;
  }
  if (analytics_access !== undefined) plan.analytics_access = Boolean(analytics_access);
  if (custom_cta !== undefined) plan.custom_cta = Boolean(custom_cta);
  if (comparison_rows !== undefined) plan.comparison_rows = sanitizeComparisonRows(comparison_rows);
  if (dynamic_features !== undefined) {
    plan.dynamic_features = sanitizeDynamicFeatures(dynamic_features);
    plan.markModified('dynamic_features');
  }
  if (flash_deals !== undefined) plan.flash_deals = sanitizeFlashDeals(flash_deals);
  if (button_text !== undefined) plan.button_text = button_text.trim();
  if (status !== undefined) plan.status = status;
  if (order !== undefined) plan.order = Number(order);

  await plan.save();
  res.status(200).json(new ApiResponse(200, plan, 'Institute listing plan updated successfully'));
});

// POST /apis/v1/institute-plans/:id/flash-deals - Add flash deal to plan
export const addFlashDeal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, discount_percent, flash_price, starts_at, ends_at, is_active } = req.body;

  const plan = await InstitutePlan.findById(id);
  if (!plan) {
    throw new ApiError(404, 'Institute plan not found');
  }

  const basePrice = Number(plan.price) || 0;
  let computedDiscount = Number(discount_percent);
  let computedFlashPrice = flash_price !== undefined && flash_price !== '' ? Number(flash_price) : NaN;

  if (!isNaN(computedDiscount) && computedDiscount > 0) {
    computedDiscount = Math.min(99, Math.max(1, Math.round(computedDiscount)));
    if (isNaN(computedFlashPrice)) {
      computedFlashPrice = Math.max(0, Math.round(basePrice * (1 - computedDiscount / 100)));
    }
  } else if (!isNaN(computedFlashPrice) && computedFlashPrice >= 0 && basePrice > 0) {
    computedFlashPrice = Math.min(basePrice, Math.max(0, Math.round(computedFlashPrice)));
    computedDiscount = Math.max(0, Math.round(((basePrice - computedFlashPrice) / basePrice) * 100));
  } else {
    throw new ApiError(400, 'Please provide a valid discount percentage or flash deal price (₹)');
  }

  plan.flash_deals.push({
    title: String(title || `${computedDiscount}% Off Flash Deal`).trim(),
    discount_percent: computedDiscount,
    flash_price: computedFlashPrice,
    starts_at: starts_at ? new Date(starts_at) : new Date(),
    ends_at: ends_at ? new Date(ends_at) : null,
    is_active: is_active !== false,
  });

  await plan.save();
  res.status(201).json(new ApiResponse(201, plan, 'Flash deal added to plan successfully'));
});

// PATCH /apis/v1/institute-plans/:id/flash-deals/:dealId - Toggle/update flash deal
export const toggleFlashDeal = asyncHandler(async (req, res) => {
  const { id, dealId } = req.params;
  const plan = await InstitutePlan.findById(id);
  if (!plan) {
    throw new ApiError(404, 'Institute plan not found');
  }

  const deal = plan.flash_deals.id(dealId);
  if (!deal) {
    throw new ApiError(404, 'Flash deal not found');
  }

  deal.is_active = req.body.is_active !== undefined ? Boolean(req.body.is_active) : !deal.is_active;
  await plan.save();
  res.status(200).json(new ApiResponse(200, plan, 'Flash deal status updated'));
});

// DELETE /apis/v1/institute-plans/:id/flash-deals/:dealId - Delete flash deal
export const deleteFlashDeal = asyncHandler(async (req, res) => {
  const { id, dealId } = req.params;
  const plan = await InstitutePlan.findById(id);
  if (!plan) {
    throw new ApiError(404, 'Institute plan not found');
  }

  plan.flash_deals = plan.flash_deals.filter((d) => String(d._id) !== String(dealId));
  await plan.save();
  res.status(200).json(new ApiResponse(200, plan, 'Flash deal removed successfully'));
});

// DELETE /apis/v1/institute-plans/:id - Delete plan
export const deletePlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await InstitutePlan.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, 'Institute plan not found');
  }
  res.status(200).json(new ApiResponse(200, null, 'Institute plan deleted successfully'));
});

const RESERVED_PLAN_KEYS = new Set([
  'name',
  'slug',
  'price',
  'original_price',
  'currency',
  'validity',
  'validity_days',
  'duration_value',
  'duration_unit',
  'is_free',
  'is_popular',
  'badge',
  'color_theme',
  'features',
  'max_leads',
  'show_contact_number',
  'show_whatsapp',
  'show_website_link',
  'show_social_links',
  'verified_badge',
  'similar_institute_recommendation',
  'homepage_banner_ads',
  'top_placement_ads',
  'sidebar_in_feed_ads',
  'listing_approval',
  'lead_notifications',
  'ai_recommendation',
  'priority_ranking',
  'analytics_access',
  'custom_cta',
  'comparison_rows',
  'dynamic_features',
  'flash_deals',
  'status',
  'order',
]);

const normalizeFeatureKey = (input) => {
  let key = slugify(String(input || ''))
    .replace(/-/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .toLowerCase();
  if (!key) return '';
  if (/^\d/.test(key) || RESERVED_PLAN_KEYS.has(key)) {
    key = `feat_${key}`;
  }
  return key;
};

// GET /apis/v1/institute-plans/features - List dynamic comparison features
export const getPlanFeatures = asyncHandler(async (req, res) => {
  const features = await InstitutePlanFeature.find({ is_active: { $ne: false } })
    .sort({ order: 1, createdAt: 1 })
    .lean();
  res.status(200).json(new ApiResponse(200, features, 'Dynamic comparison features retrieved successfully'));
});

// POST /apis/v1/institute-plans/features - Create a dynamic comparison feature
export const createPlanFeature = asyncHandler(async (req, res) => {
  const { label, key, type, default_included, default_value, icon, order } = req.body;

  const cleanLabel = String(label || '').trim();
  if (!cleanLabel) {
    throw new ApiError(400, 'Feature label is required');
  }

  let featureKey = normalizeFeatureKey(key || cleanLabel);
  if (!featureKey) {
    featureKey = `feat_${Date.now()}`;
  }

  const existing = await InstitutePlanFeature.findOne({
    $or: [{ key: featureKey }, { label: { $regex: `^${cleanLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }],
  });
  if (existing) {
    throw new ApiError(409, `Comparison feature "${existing.label}" already exists`);
  }

  const totalExisting = await InstitutePlanFeature.countDocuments();
  const feature = await InstitutePlanFeature.create({
    key: featureKey,
    label: cleanLabel,
    type: type === 'text' ? 'text' : 'boolean',
    default_included: Boolean(default_included),
    default_value: String(default_value || '').trim(),
    icon: String(icon || 'Sparkles').trim() || 'Sparkles',
    is_active: true,
    order: order !== undefined ? Number(order) : totalExisting + 1,
  });

  res.status(201).json(new ApiResponse(201, feature, 'Dynamic comparison feature created successfully'));
});

// PUT /apis/v1/institute-plans/features/:featureId - Update a dynamic comparison feature
export const updatePlanFeature = asyncHandler(async (req, res) => {
  const { featureId } = req.params;
  const { label, type, default_included, default_value, icon, is_active, order } = req.body;

  const feature = await InstitutePlanFeature.findById(featureId);
  if (!feature) {
    throw new ApiError(404, 'Dynamic comparison feature not found');
  }

  if (label !== undefined) {
    const cleanLabel = String(label).trim();
    if (!cleanLabel) throw new ApiError(400, 'Feature label cannot be empty');
    feature.label = cleanLabel;
  }
  if (type !== undefined) feature.type = type === 'text' ? 'text' : 'boolean';
  if (default_included !== undefined) feature.default_included = Boolean(default_included);
  if (default_value !== undefined) feature.default_value = String(default_value).trim();
  if (icon !== undefined) feature.icon = String(icon).trim() || 'Sparkles';
  if (is_active !== undefined) feature.is_active = Boolean(is_active);
  if (order !== undefined) feature.order = Number(order) || 0;

  await feature.save();
  res.status(200).json(new ApiResponse(200, feature, 'Dynamic comparison feature updated successfully'));
});

// DELETE /apis/v1/institute-plans/features/:featureId - Delete a dynamic comparison feature
export const deletePlanFeature = asyncHandler(async (req, res) => {
  const { featureId } = req.params;
  const feature = await InstitutePlanFeature.findByIdAndDelete(featureId);
  if (!feature) {
    throw new ApiError(404, 'Dynamic comparison feature not found');
  }

  if (feature.key) {
    await InstitutePlan.updateMany({}, { $unset: { [`dynamic_features.${feature.key}`]: 1 } });
  }

  res.status(200).json(new ApiResponse(200, null, 'Dynamic comparison feature deleted successfully'));
});

