import Advert from '../models/advert.model.js';
import { AD_SLOTS, getAdSlotByKey } from '../config/adSlots.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Public Endpoint: Get all active dynamic ads mapped by slot_key
 * Used by all frontend pages to replace default static ads if active.
 */
export const getPublicAdverts = asyncHandler(async (req, res) => {
  const activeAds = await Advert.find({
    active: true,
    slot_key: { $exists: true, $ne: null },
  })
    .select('-notes')
    .lean();

  const adsBySlot = {};
  for (const ad of activeAds) {
    if (ad.slot_key) {
      adsBySlot[ad.slot_key] = ad;
    }
  }

  res.status(200).json({
    success: true,
    data: adsBySlot,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Admin Endpoint: Get all predefined ad slots with their current configured advert
 */
export const getAllSlotsAndAdverts = asyncHandler(async (req, res) => {
  const savedAds = await Advert.find({}).lean();

  const adsBySlotKey = {};
  const unassignedAds = [];

  for (const ad of savedAds) {
    if (ad.slot_key) {
      adsBySlotKey[ad.slot_key] = ad;
    } else {
      unassignedAds.push(ad);
    }
  }

  let activeCustomCount = 0;
  let totalImpressions = 0;
  let totalClicks = 0;

  const slotsWithAds = AD_SLOTS.map((slot) => {
    const configuredAd = adsBySlotKey[slot.key] || null;
    const isCustomActive = !!(configuredAd && configuredAd.active);

    if (isCustomActive) {
      activeCustomCount++;
    }

    if (configuredAd) {
      totalImpressions += configuredAd.impressions || 0;
      totalClicks += configuredAd.clicks || 0;
    }

    return {
      ...slot,
      advert: configuredAd,
      isConfigured: !!configuredAd,
      isCustomActive,
      status: !configuredAd
        ? 'default'
        : configuredAd.active
          ? 'active'
          : 'paused',
    };
  });

  res.status(200).json({
    success: true,
    data: slotsWithAds,
    unassignedAds,
    stats: {
      totalSlots: AD_SLOTS.length,
      activeCustomAds: activeCustomCount,
      usingDefault: AD_SLOTS.length - activeCustomCount,
      totalImpressions,
      totalClicks,
    },
  });
});

/**
 * Admin Endpoint: Get details for a single slot by key
 */
export const getAdvertBySlotKey = asyncHandler(async (req, res) => {
  const { slotKey } = req.params;
  const slotDef = getAdSlotByKey(slotKey);

  if (!slotDef) {
    throw new ApiError(404, `Ad slot with key '${slotKey}' not found.`);
  }

  const advert = await Advert.findOne({ slot_key: slotKey }).lean();

  res.status(200).json({
    success: true,
    slot: slotDef,
    advert: advert || null,
  });
});

/**
 * Admin Endpoint: Create or Update an Ad for a specific slot_key
 */
export const saveAdvert = asyncHandler(async (req, res) => {
  const {
    slot_key,
    name,
    ad_type = 'banner',
    slides = [],
    rotation_interval = 30,
    image_url,
    target_url,
    hlink,
    title,
    subtitle,
    button_text,
    code,
    active = true,
    open_in_new_tab = true,
    rel = 'sponsored nofollow noopener noreferrer',
    dimensions,
    notes,
    target_states = [],
    apply_to_pages = 'both',
  } = req.body;

  if (!slot_key) {
    throw new ApiError(400, 'slot_key is required to configure an ad space.');
  }

  const slotDef = getAdSlotByKey(slot_key);
  if (!slotDef) {
    throw new ApiError(400, `Unknown ad slot_key: '${slot_key}'.`);
  }

  const finalName = name || `${slotDef.name} Dynamic Ad`;
  const finalDimensions = slotDef.dimensions || dimensions;

  // Sanitize slides array
  const sanitizedSlides = Array.isArray(slides)
    ? slides
      .filter((s) => s && (s.image_url || s.url))
      .map((s) => ({
        image_url: String(s.image_url || s.url || '').trim(),
        target_url: String(s.target_url || s.link || '').trim(),
        alt_text: String(s.alt_text || s.alt || '').trim(),
      }))
    : [];

  // Fallback if single image_url was passed but no slides
  if (sanitizedSlides.length === 0 && image_url && image_url.trim()) {
    sanitizedSlides.push({
      image_url: image_url.trim(),
      target_url: (target_url || hlink || '').trim(),
      alt_text: (title || finalName || '').trim(),
    });
  }

  const finalTarget = sanitizedSlides[0]?.target_url || target_url || hlink || '';
  const finalImage = sanitizedSlides[0]?.image_url || image_url || '';

  // Upsert advert document
  const updatedAd = await Advert.findOneAndUpdate(
    { slot_key },
    {
      $set: {
        slot_key,
        name: finalName,
        ad_type,
        slides: sanitizedSlides,
        rotation_interval: Math.max(5, Number(rotation_interval) || 30),
        location: slotDef.section,
        page_location: slotDef.page,
        dimensions: finalDimensions,
        size: finalDimensions,
        image_url: finalImage,
        target_url: finalTarget,
        hlink: finalTarget,
        title: title || '',
        subtitle: subtitle || '',
        button_text: button_text || '',
        code: code || '',
        active: Boolean(active),
        open_in_new_tab: Boolean(open_in_new_tab),
        rel: rel || 'sponsored nofollow noopener noreferrer',
        notes: notes || '',
        target_states: Array.isArray(target_states) ? target_states.map((s) => String(s).trim().toLowerCase()).filter(Boolean) : [],
        apply_to_pages: ['both', 'jobs_only', 'portal_only'].includes(apply_to_pages) ? apply_to_pages : 'both',
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: `Ad space '${slotDef.name}' successfully updated.`,
    data: updatedAd,
  });
});

/**
 * Admin Endpoint: Toggle active status of an ad by slotKey
 */
export const toggleAdvert = asyncHandler(async (req, res) => {
  const { slotKey } = req.params;

  const ad = await Advert.findOne({ slot_key: slotKey });
  if (!ad) {
    throw new ApiError(404, `No dynamic ad configured for slot '${slotKey}'.`);
  }

  ad.active = !ad.active;
  await ad.save();

  res.status(200).json({
    success: true,
    message: `Ad for '${slotKey}' is now ${ad.active ? 'Active' : 'Paused (using default)'}.`,
    data: ad,
  });
});

/**
 * Admin Endpoint: Reset ad space to default static view
 * Removes custom ad configuration for this slot so it falls back to static default.
 */
export const resetAdvertToDefault = asyncHandler(async (req, res) => {
  const { slotKey } = req.params;

  const result = await Advert.findOneAndDelete({ slot_key: slotKey });

  res.status(200).json({
    success: true,
    message: `Ad slot '${slotKey}' has been reset to its default static view.`,
    removedAd: result,
  });
});

/**
 * Public Endpoint: Track click for a slot
 */
export const trackClick = asyncHandler(async (req, res) => {
  const { slotKey } = req.params;

  await Advert.updateOne(
    { slot_key: slotKey },
    { $inc: { clicks: 1 } }
  ).catch(() => { });

  res.status(200).json({ success: true });
});

/**
 * Public Endpoint: Track impression for a slot
 */
export const trackImpression = asyncHandler(async (req, res) => {
  const { slotKey } = req.params;

  await Advert.updateOne(
    { slot_key: slotKey },
    { $inc: { impressions: 1 } }
  ).catch(() => { });

  res.status(200).json({ success: true });
});
