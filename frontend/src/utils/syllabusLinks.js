/**
 * Utilities for validating and normalizing user-inserted Syllabus download and relatable links.
 */

const INVALID_LINK_VALUES = new Set(['null', 'undefined', 'none', 'n/a', 'na', '-', 'tba']);

/**
 * Normalizes a manually inserted or uploaded link URL; returns empty string when blank or placeholder.
 */
export const normalizeInsertedLink = (raw) => {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '#' || /^javascript:/i.test(trimmed)) return '';
  if (INVALID_LINK_VALUES.has(trimmed.toLowerCase())) return '';

  if (/^https?:\/\//i.test(trimmed) || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return trimmed;
  }

  // Normalize bare hostnames/paths with a valid TLD and no whitespace (e.g. ssc.gov.in/syllabus.pdf)
  if (!/\s/.test(trimmed) && /\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return '';
};

const normalizeHostPathForCompare = (val) => {
  const cleaned = normalizeInsertedLink(val);
  if (!cleaned) return '';
  return cleaned
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '');
};

/**
 * Returns true if the URL points to an uploaded syllabus file or explicit PDF asset.
 */
export const isExplicitSyllabusFileUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  return /\.pdf(?:$|\?)/i.test(url) || url.includes('/uploads/');
};

/**
 * Returns the effective download URL only when a real download link was inserted
 * (ignoring empty placeholders and legacy auto-copied official homepage URLs).
 */
export const getEffectiveSyllabusDownloadUrl = (syllabus) => {
  const box = syllabus?.download_box;
  if (!box || box.enabled === false) return '';

  const candidateUrl = normalizeInsertedLink(box.button_url);
  if (!candidateUrl) return '';

  const officialNorm = normalizeHostPathForCompare(syllabus?.official_website);
  const candidateNorm = normalizeHostPathForCompare(candidateUrl);
  const isAutoCopiedOfficialSite =
    Boolean(officialNorm) &&
    candidateNorm === officialNorm &&
    !String(box.file_size || '').trim() &&
    !isExplicitSyllabusFileUrl(candidateUrl);

  return isAutoCopiedOfficialSite ? '' : candidateUrl;
};

/**
 * Filters relatable links down to rows with a valid inserted URL.
 */
export const getValidRelatableLinks = (links) => {
  if (!Array.isArray(links)) return [];
  return links
    .map((item) => ({
      ...item,
      title: String(item?.title || '').trim(),
      url: normalizeInsertedLink(item?.url),
    }))
    .filter((item) => Boolean(item.url));
};

