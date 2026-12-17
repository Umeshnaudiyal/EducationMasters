/**
 * Shared helpers for Institute Subscription Plans, Rupees formatting,
 * Comparison Table rows, Flash Deals, and Paid/Free status detection.
 */

export function formatRupees(amount) {
  const num = Math.max(0, Number(amount) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatValidityUnitLabel(plan) {
  const raw = String(plan?.validity || '').trim();
  if (!raw) return '1 Year';
  if (/^1\s*year$/i.test(raw)) return 'Year';
  return raw;
}

export function getValidityPillInfo(plan) {
  const unit = String(plan?.duration_unit || '').toLowerCase();
  const days = Number(plan?.validity_days) || 365;
  const labelStr = String(plan?.validity || '').toLowerCase();

  if (unit === 'lifetime' || days >= 36500 || labelStr.includes('lifetime')) {
    return { isLifetime: true, label: 'Lifetime / No Expiry' };
  }

  return {
    isLifetime: false,
    label: `Valid for ${days} Days`,
  };
}

export function getDiscountPercent(price, originalPrice) {
  const p = Math.max(0, Number(price) || 0);
  const orig = Math.max(0, Number(originalPrice) || 0);
  if (orig <= p || orig === 0) return 0;
  return Math.round(((orig - p) / orig) * 100);
}

export function getActiveFlashDeal(plan) {
  const deals = Array.isArray(plan?.flash_deals) ? plan.flash_deals : [];
  const now = Date.now();

  const activeDeals = deals.filter((deal) => {
    if (!deal || deal.is_active === false) return false;
    if (deal.starts_at && new Date(deal.starts_at).getTime() > now) return false;
    if (deal.ends_at && new Date(deal.ends_at).getTime() < now) return false;
    return true;
  });

  if (activeDeals.length === 0) return null;

  const basePrice = Math.max(0, Number(plan?.price) || 0);
  let best = null;

  activeDeals.forEach((deal) => {
    const dealPrice =
      deal.flash_price !== undefined && deal.flash_price !== null
        ? Math.max(0, Number(deal.flash_price))
        : Math.max(0, Math.round(basePrice * (1 - (Number(deal.discount_percent) || 0) / 100)));

    if (!best || dealPrice < best.effectivePrice) {
      best = {
        deal,
        effectivePrice: dealPrice,
        discountPercent:
          Number(deal.discount_percent) ||
          (basePrice > dealPrice ? Math.round(((basePrice - dealPrice) / basePrice) * 100) : 0),
      };
    }
  });

  return best;
}

export function formatRankingLabel(rank) {
  const r = String(rank || 'standard').toLowerCase();
  if (r === 'priority') return 'Priority';
  if (r === 'top_sponsored') return 'Top Sponsored';
  if (r === 'higher') return 'Higher';
  if (r === 'featured') return 'Higher';
  return 'Standard';
}

export function formatLeadNotificationLabel(mode) {
  const m = String(mode || 'none').toLowerCase();
  if (m === 'email') return 'Email';
  if (m === 'email_dashboard') return 'Email & Dashboard';
  if (m === 'whatsapp_email') return 'WhatsApp & Email';
  return '';
}

export function buildComparisonRows(plan, dynamicFeatures = []) {
  const notifLabel = formatLeadNotificationLabel(plan?.lead_notifications);
  const maxLeads = plan?.max_leads;
  const leadsValue =
    Number(maxLeads) === -1
      ? 'Unlimited'
      : `${Number(maxLeads ?? 50).toLocaleString('en-IN')} / mo`;

  const coreRows = [
    {
      key: 'website',
      label: 'Website Link Display',
      kind: 'boolean',
      included: Boolean(plan?.show_website_link),
    },
    {
      key: 'social',
      label: 'Social Media Links',
      kind: 'boolean',
      included: Boolean(plan?.show_social_links),
    },
    {
      key: 'verified',
      label: 'Verified Badge',
      kind: 'boolean',
      included: Boolean(plan?.verified_badge),
    },
    {
      key: 'phone',
      label: 'Direct Phone & Call',
      kind: 'boolean',
      included: Boolean(plan?.show_contact_number),
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp Inquiry Button',
      kind: 'boolean',
      included: Boolean(plan?.show_whatsapp),
    },
    {
      key: 'ranking',
      label: 'Ranking',
      kind: 'text',
      value: formatRankingLabel(plan?.priority_ranking),
    },
    {
      key: 'similar',
      label: 'Similar Institute Recommendation',
      kind: 'boolean',
      included: Boolean(plan?.similar_institute_recommendation),
    },
    {
      key: 'banner',
      label: 'Homepage Banner Ads',
      kind: 'boolean',
      included: Boolean(plan?.homepage_banner_ads),
    },
    {
      key: 'top_placement_ads',
      label: 'Top Placement Ads',
      kind: 'boolean',
      included: Boolean(plan?.top_placement_ads),
    },
    {
      key: 'sidebar_in_feed_ads',
      label: 'Sidebar & In-Feed Ads',
      kind: 'boolean',
      included: Boolean(plan?.sidebar_in_feed_ads),
    },
    {
      key: 'approval',
      label: 'Listing Approval',
      kind: 'text',
      value: plan?.listing_approval === 'priority' ? 'Priority' : 'Standard',
    },
    {
      key: 'notifications',
      label: 'Lead Notifications',
      kind: notifLabel ? 'text' : 'boolean',
      value: notifLabel,
      included: Boolean(notifLabel),
    },
    {
      key: 'ai',
      label: 'EM AI Recommendation',
      kind: 'boolean',
      included: Boolean(plan?.ai_recommendation),
    },
    {
      key: 'leads',
      label: 'Student Leads Quota',
      kind: 'text',
      value: leadsValue,
    },
  ];

  const dynamicRows = Array.isArray(dynamicFeatures)
    ? dynamicFeatures
        .filter((feat) => feat && feat.key && feat.label && feat.is_active !== false)
        .map((feat) => {
          const dynMap = plan?.dynamic_features;
          const hasExplicit =
            dynMap &&
            typeof dynMap === 'object' &&
            Object.prototype.hasOwnProperty.call(dynMap, feat.key);
          const rawVal = hasExplicit ? dynMap[feat.key] : undefined;

          if (feat.type === 'text') {
            const resolved = String(
              rawVal !== undefined && rawVal !== null ? rawVal : feat.default_value || ''
            ).trim();
            const isDisabled = !resolved || /^(none|false|off|disabled)$/i.test(resolved);
            return isDisabled
              ? {
                  key: `dyn_${feat.key}`,
                  label: feat.label,
                  kind: 'boolean',
                  included: false,
                }
              : {
                  key: `dyn_${feat.key}`,
                  label: feat.label,
                  kind: 'text',
                  value: resolved,
                };
          }

          const included =
            hasExplicit && typeof rawVal === 'boolean'
              ? rawVal
              : hasExplicit && rawVal !== undefined
              ? String(rawVal).toLowerCase() === 'true'
              : Boolean(feat.default_included);

          return {
            key: `dyn_${feat.key}`,
            label: feat.label,
            kind: 'boolean',
            included,
          };
        })
    : [];

  const customRows = Array.isArray(plan?.comparison_rows)
    ? plan.comparison_rows
        .filter((r) => r && String(r.label || '').trim())
        .map((r, i) => ({
          key: `custom_${i}`,
          label: String(r.label).trim(),
          kind: r.type === 'text' ? 'text' : 'boolean',
          included: r.included !== false,
          value: String(r.value || '').trim(),
        }))
    : [];

  return [...coreRows, ...dynamicRows, ...customRows];
}

export function isInstitutePaid(inst) {
  if (!inst) return false;
  // If explicitly flagged as free
  if (inst.is_free === true) return false;

  const status = String(inst.payment_status || '').trim().toLowerCase();
  const planObj = inst.plan && typeof inst.plan === 'object' ? inst.plan : null;
  const planName = String(inst.plan_name || planObj?.name || '').trim().toLowerCase();

  // If plan is explicitly free or plan_name is Free
  if (planObj?.is_free === true) return false;
  if (planName === 'free' || planName === 'free plan' || planName === 'standard free') return false;

  // Unpaid, free, expired, paid-free
  if (!status || status === 'unpaid' || status === 'free' || status === 'paid-free' || status === 'expired') {
    return false;
  }

  // Active or paid status
  if (status === 'paid' || status === 'active' || status.startsWith('paid-')) {
    return true;
  }

  // If populated plan has price > 0 and plan is active
  if (planObj && Number(planObj.price) > 0 && planObj.is_free === false) {
    if (status !== 'unpaid' && status !== 'free') {
      return true;
    }
  }

  // If marked as featured or sponsored with non-free status
  if (inst.is_featured && status !== 'unpaid' && status !== 'free') {
    return true;
  }

  return false;
}

export function getInstitutePriorityWeight(inst) {
  if (!isInstitutePaid(inst)) return 0;
  const rank = String(inst?.plan?.priority_ranking || '').trim().toLowerCase();
  if (rank === 'top_sponsored') return 5;
  if (rank === 'priority') return 4;
  if (rank === 'featured') return 3;
  if (rank === 'higher') return 2;
  return 1;
}

export function sortInstitutesPaidFirst(items = []) {
  if (!Array.isArray(items) || items.length <= 1) return items || [];
  return [...items].sort((a, b) => {
    const wDiff = getInstitutePriorityWeight(b) - getInstitutePriorityWeight(a);
    if (wDiff !== 0) return wDiff;
    return 0;
  });
}

/**
 * Direct Phone / Show Number is strictly reserved for paid institutes.
 * Free institutes cannot display phone numbers or Show Number buttons.
 */
export function canInstituteShowNumber(inst) {
  if (!inst) return false;
  if (!inst.phone) return false;
  if (!isInstitutePaid(inst)) return false;
  if (inst.plan && typeof inst.plan === 'object' && inst.plan.show_contact_number === false) {
    return false;
  }
  return true;
}

export function getInstitutePlanDisplay(inst) {
  const paid = isInstitutePaid(inst);
  const rawPlanName = inst?.plan?.name || inst?.plan_name || '';
  const price = Number(inst?.plan?.price || 0);

  if (paid) {
    return {
      paid: true,
      label: rawPlanName && !/^free$/i.test(rawPlanName) ? rawPlanName : 'Paid Plan',
      price,
      validity: inst?.plan?.validity || '',
    };
  }

  const label =
    rawPlanName && !/^free(\s*plan)?$/i.test(rawPlanName.trim())
      ? `${rawPlanName} (Unpaid)`
      : 'Free Plan';

  return {
    paid: false,
    label,
    price: 0,
    validity: inst?.plan?.validity || '',
  };
}

