import { slugify } from '@/utils/slug';
import { getImageUrl } from '@/utils/image';

export const DEFAULT_COURSE_YEAR = '2026';
export const COURSE_YEAR_TOKEN = '{{year}}';

export const COURSE_SECTION_PRESETS = [
  { label: 'Overview', slug: 'overview', description: 'Main course hub overview, highlights & key facts' },
  { label: 'Live Updates', slug: 'live-updates', description: 'Real-time timeline of announcements & breaking alerts' },
  { label: 'Admit Cards', slug: 'admit-cards', description: 'Hall ticket download details, dates & instructions' },
  { label: 'Exam Pattern', slug: 'exam-pattern', description: 'Marking scheme, paper structure, duration & sections' },
  { label: 'Results', slug: 'results', description: 'Merit lists, cut-offs, scorecard & declaration dates' },
  { label: 'Mock Tests', slug: 'mock-tests', description: 'Online practice test series & preparation sets' },
  { label: 'Institutes', slug: 'institutes', description: 'Top coaching & educational institutes offering this course' },
  { label: 'Syllabus', slug: 'syllabus', description: 'Subject-wise syllabus topics & official PDF guide' },
  { label: 'Cut Off', slug: 'cut-off', description: 'Category-wise expected & previous year cut-off marks' },
  { label: 'Eligibility', slug: 'eligibility', description: 'Age limit, educational qualification & attempt criteria' },
  { label: 'Application Form', slug: 'application-form', description: 'Registration dates, fee structure & apply steps' },
  { label: 'Previous Papers', slug: 'previous-papers', description: 'Year-wise previous question paper PDFs' },
];

export const normalizeCourseSlug = (val = '') => slugify(String(val || ''));

export function resolveCourseYearTokens(text, year = DEFAULT_COURSE_YEAR) {
  if (!text || typeof text !== 'string') return text || '';
  const activeYear = /^\d{4}$/.test(String(year || '').trim())
    ? String(year).trim()
    : DEFAULT_COURSE_YEAR;
  const nextYear = String(Number(activeYear) + 1);
  return text
    .replace(/\{\{\s*year\s*\}\}/gi, activeYear)
    .replace(/\{\s*year\s*\}/gi, activeYear)
    .replace(/\{\{\s*nextYear\s*\}\}/gi, nextYear)
    .replace(/\{\s*nextYear\s*\}/gi, nextYear);
}

export function insertTokenAtInput(el, token = COURSE_YEAR_TOKEN, currentVal = '') {
  const base = String(currentVal || '');
  if (!el || typeof el.selectionStart !== 'number') {
    return `${base}${base && !base.endsWith(' ') ? ' ' : ''}${token}`;
  }
  const start = el.selectionStart;
  const end = el.selectionEnd ?? start;
  return `${base.slice(0, start)}${token}${base.slice(end)}`;
}

export function formatCourseDate(dateStr, fallback = 'Updated Recently') {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime())
      ? String(dateStr)
      : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return fallback;
  }
}

export function formatShortCourseDate(dateStr, fallback = 'Open') {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    return Number.isNaN(d.getTime())
      ? String(dateStr)
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return fallback;
  }
}

export const COURSE_TAB_THEME_MAP = {
  overview: {
    iconKey: 'overview',
    icon: 'text-violet-600',
    activeBox: 'bg-violet-50/90 border-violet-400 text-violet-700',
  },
  'live-updates': {
    iconKey: 'live-updates',
    icon: 'text-rose-600',
    activeBox: 'bg-rose-50/90 border-rose-400 text-rose-700',
  },
  'admit-cards': {
    iconKey: 'admit-cards',
    icon: 'text-indigo-600',
    activeBox: 'bg-indigo-50/90 border-indigo-400 text-indigo-700',
  },
  'exam-pattern': {
    iconKey: 'exam-pattern',
    icon: 'text-sky-600',
    activeBox: 'bg-sky-50/90 border-sky-400 text-sky-700',
  },
  results: {
    iconKey: 'results',
    icon: 'text-emerald-600',
    activeBox: 'bg-emerald-50/90 border-emerald-400 text-emerald-700',
  },
  'mock-tests': {
    iconKey: 'mock-tests',
    icon: 'text-orange-500',
    activeBox: 'bg-orange-50/90 border-orange-400 text-orange-700',
  },
  institutes: {
    iconKey: 'institutes',
    icon: 'text-blue-600',
    activeBox: 'bg-blue-50/90 border-blue-400 text-blue-700',
  },
  syllabus: {
    iconKey: 'syllabus',
    icon: 'text-cyan-600',
    activeBox: 'bg-cyan-50/90 border-cyan-400 text-cyan-700',
  },
  'cut-off': {
    iconKey: 'cut-off',
    icon: 'text-amber-600',
    activeBox: 'bg-amber-50/90 border-amber-400 text-amber-700',
  },
  default: {
    iconKey: 'default',
    icon: 'text-teal-600',
    activeBox: 'bg-teal-50/90 border-teal-400 text-teal-700',
  },
};

export function getCourseTabTheme(sectionSlug = '') {
  const s = String(sectionSlug || '').toLowerCase().trim();
  if (COURSE_TAB_THEME_MAP[s]) return COURSE_TAB_THEME_MAP[s];
  if (s === 'live-news') return COURSE_TAB_THEME_MAP['live-updates'];
  if (s === 'pattern') return COURSE_TAB_THEME_MAP['exam-pattern'];
  if (s === 'admit-card') return COURSE_TAB_THEME_MAP['admit-cards'];
  if (s === 'result') return COURSE_TAB_THEME_MAP.results;
  if (s === 'mock-test') return COURSE_TAB_THEME_MAP['mock-tests'];
  if (s === 'institute' || s === 'colleges') return COURSE_TAB_THEME_MAP.institutes;
  return COURSE_TAB_THEME_MAP.default;
}

const NAMED_HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  hellip: '…',
};

export function decodeHtmlEntities(str = '') {
  return String(str || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_HTML_ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim();
}

export function prepareCourseHtmlAndToc(rawHtml = '') {
  if (!rawHtml || typeof rawHtml !== 'string') return { html: '', toc: [] };
  const toc = [];

  // Wrap tables cleanly to inherit State Portal scrollable bordered blue-header styling
  const tableWrapped = rawHtml.replace(
    /<table\b[^>]*>[\s\S]*?<\/table>/gi,
    (tableHtml) =>
      `<div class="state-about-table-wrap"><div class="state-about-table-scroll">${tableHtml}</div></div>`
  );

  // Inject heading anchor IDs, and extract ONLY top-level H2 headings into TOC
  const withIds = tableWrapped.replace(
    /<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi,
    (match, tag, attrs, inner) => {
      const plainText = decodeHtmlEntities(inner.replace(/<[^>]*>/g, ''));
      if (!plainText) return match;
      const base = slugify(plainText) || 'section';
      let id = base;
      let counter = 2;
      while (toc.some((t) => t.id === id)) {
        id = `${base}-${counter++}`;
      }
      if (tag.toLowerCase() === 'h2') {
        toc.push({ id, text: plainText, level: 2 });
      }
      const hasId = /\sid\s*=/.test(attrs);
      const nextAttrs = hasId ? attrs : `${attrs} id="${id}"`;
      return `<${tag}${nextAttrs}>${inner}</${tag}>`;
    }
  );

  return { html: withIds, toc };
}

const AUTHOR_ROLE_LABELS = {
  superadmin: 'Verified Superadmin',
  admin: 'Verified Admin',
  editor: 'Verified Editor',
  author: 'Verified Author',
  writer: 'Verified Writer',
};

const AUTHOR_SOCIAL_FORMATTERS = {
  twitter: (val) => `https://twitter.com/${val.replace(/^@/, '')}`,
  facebook: (val) => `https://facebook.com/${val}`,
  instagram: (val) => `https://instagram.com/${val.replace(/^@/, '')}`,
  linkedin: (val) => (val.startsWith('in/') ? `https://linkedin.com/${val}` : `https://linkedin.com/in/${val}`),
  youtube: (val) => `https://youtube.com/${val.startsWith('@') ? val : `@${val}`}`,
  website: (val) => `https://${val}`,
};

export function formatCourseAuthorSocialUrl(type, val) {
  if (!val || typeof val !== 'string') return '';
  const clean = val.trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  const formatter = AUTHOR_SOCIAL_FORMATTERS[type];
  return formatter ? formatter(clean) : clean;
}

export function getCourseAuthorInitials(name = '') {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'EM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

const isPlaceholderAvatar = (img) => {
  const s = String(img || '').trim().toLowerCase();
  return (
    !s ||
    s.includes('/defaults/user') ||
    s.includes('/defaults/usress') ||
    s.endsWith('placeholder.png')
  );
};

export function resolveCourseAuthorProfile(page, courseName = '') {
  const authorObj = page?.author && typeof page.author === 'object' ? page.author : null;
  const rawName = String(authorObj?.name || '').trim();
  const rawNice = String(authorObj?.nicename || '').trim();

  let name = page?.authorName || 'Editorial Team';
  if (rawName.toLowerCase() === 'admin' && rawNice) {
    name = rawNice;
  } else if (rawName) {
    name = rawName;
  } else if (rawNice) {
    name = rawNice;
  }

  const slugCandidate =
    authorObj?.slug || rawNice || (rawName ? slugify(rawName) : '') || authorObj?._id || '';
  const profileHref = slugCandidate ? `/author/${encodeURIComponent(slugCandidate)}` : '';

  const roleKey = String(authorObj?.role || 'editor').toLowerCase().trim();
  const roleBadgeLabel = AUTHOR_ROLE_LABELS[roleKey] || 'Verified Editor';

  const avatarUrl =
    authorObj?.image && !isPlaceholderAvatar(authorObj.image)
      ? getImageUrl(authorObj.image, '')
      : '';

  const rawBio = authorObj?.bio ? decodeHtmlEntities(String(authorObj.bio).replace(/<[^>]*>/g, ' ')) : '';
  const fallbackSubject = courseName ? `${courseName} recruitment, exam pattern` : 'official recruitment notifications';
  const bio =
    rawBio ||
    `Dedicated education & exam analyst covering ${fallbackSubject}, syllabus updates, admit cards, results, and mock test insights on Education Masters.`;

  const socials = [
    { key: 'linkedin', label: 'LinkedIn', href: formatCourseAuthorSocialUrl('linkedin', authorObj?.linkedin) },
    { key: 'facebook', label: 'Facebook', href: formatCourseAuthorSocialUrl('facebook', authorObj?.facebook) },
    { key: 'instagram', label: 'Instagram', href: formatCourseAuthorSocialUrl('instagram', authorObj?.instagram) },
    { key: 'youtube', label: 'YouTube', href: formatCourseAuthorSocialUrl('youtube', authorObj?.youtube) },
  ].filter((item) => Boolean(item.href));

  return {
    name,
    initials: getCourseAuthorInitials(name),
    nicename: rawNice,
    profileHref,
    avatarUrl,
    roleBadgeLabel,
    bio,
    socials,
  };
}

export const DEFAULT_COURSE_AGE_ELIGIBILITY = {
  enabled: false,
  minAgeYears: '',
  maxAgeYears: '',
  asOfDate: '',
  minDob: '',
  maxDob: '',
  note: '',
  categoryRules: [],
};

const parseAgeFloat = (val) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) && num > 0 && num <= 100 ? Math.round(num * 100) / 100 : null;
};

const toYmd = (val) => {
  const s = typeof val === 'string' ? val.trim() : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
};

export function shiftYmdYears(ymd, deltaYears = 0) {
  if (!toYmd(ymd) || !Number.isFinite(Number(deltaYears))) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y + Number(deltaYears), m - 1, d));
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function normalizeCourseAgeCategoryRules(rulesRaw = []) {
  if (!Array.isArray(rulesRaw)) return [];
  return rulesRaw
    .map((item, idx) => {
      const minNum = parseAgeFloat(item?.minAgeYears);
      const maxNum = parseAgeFloat(item?.maxAgeYears);
      return {
        key: String(item?._id || item?.key || `cat-${idx}`),
        label: typeof item?.label === 'string' ? item.label.trim() : '',
        minAgeYears: minNum !== null ? String(minNum) : '',
        maxAgeYears: maxNum !== null ? String(maxNum) : '',
        minDob: toYmd(item?.minDob),
        maxDob: toYmd(item?.maxDob),
      };
    })
    .filter((r) => Boolean(r.label));
}

export function normalizeCourseAgeEligibility(raw, fallbackDetails = {}) {
  const src =
    raw && typeof raw === 'object'
      ? raw
      : fallbackDetails?.ageEligibility && typeof fallbackDetails.ageEligibility === 'object'
        ? fallbackDetails.ageEligibility
        : null;
  if (!src) return { ...DEFAULT_COURSE_AGE_ELIGIBILITY, categoryRules: [] };

  const minAgeYears = parseAgeFloat(src.minAgeYears);
  const maxAgeYears = parseAgeFloat(src.maxAgeYears);
  const asOfDate = toYmd(src.asOfDate);
  const minDob = toYmd(src.minDob);
  const maxDob = toYmd(src.maxDob);
  const note = typeof src.note === 'string' ? src.note.trim() : '';
  const categoryRules = normalizeCourseAgeCategoryRules(src.categoryRules);
  const hasRules = Boolean(
    minAgeYears !== null ||
      maxAgeYears !== null ||
      minDob ||
      maxDob ||
      categoryRules.some((c) => c.minAgeYears || c.maxAgeYears || c.minDob || c.maxDob)
  );

  return {
    enabled: src.enabled !== undefined ? Boolean(src.enabled) : hasRules,
    minAgeYears: minAgeYears !== null ? String(minAgeYears) : '',
    maxAgeYears: maxAgeYears !== null ? String(maxAgeYears) : '',
    asOfDate,
    minDob,
    maxDob,
    note,
    categoryRules,
  };
}

export function hasActiveCourseAgeEligibility(raw, fallbackDetails = {}) {
  const cfg = normalizeCourseAgeEligibility(raw, fallbackDetails);
  if (!cfg.enabled) return false;
  return Boolean(
    cfg.minAgeYears ||
      cfg.maxAgeYears ||
      cfg.minDob ||
      cfg.maxDob ||
      cfg.categoryRules.some((c) => c.minAgeYears || c.maxAgeYears || c.minDob || c.maxDob)
  );
}

export function getCourseAgeCategoryOptions(rawConfig) {
  const cfg = normalizeCourseAgeEligibility(rawConfig);
  const hasBaseRules = Boolean(cfg.minAgeYears || cfg.maxAgeYears || cfg.minDob || cfg.maxDob);
  const validCategories = cfg.categoryRules.filter(
    (c) => c.label && (c.minAgeYears || c.maxAgeYears || c.minDob || c.maxDob)
  );
  if (validCategories.length === 0) {
    if (!hasBaseRules) return [];
    return ['General / UR', 'OBC', 'SC / ST', 'EWS'].map((label, idx) => ({
      key: `default-cat-${idx}`,
      label,
      minAgeYears: cfg.minAgeYears,
      maxAgeYears: cfg.maxAgeYears,
      minDob: cfg.minDob,
      maxDob: cfg.maxDob,
    }));
  }

  const hasGeneralRow = validCategories.some((c) => /^(general|gen|ur)\b/i.test(c.label));

  const resolvedCategories = validCategories.map((c) => {
    const effMin = c.minAgeYears || cfg.minAgeYears;
    const effMax = c.maxAgeYears || cfg.maxAgeYears;
    const sameMinAsBase = !c.minAgeYears || c.minAgeYears === cfg.minAgeYears;
    const sameMaxAsBase = !c.maxAgeYears || c.maxAgeYears === cfg.maxAgeYears;
    return {
      key: c.key,
      label: c.label,
      minAgeYears: effMin,
      maxAgeYears: effMax,
      minDob: c.minDob || (sameMaxAsBase ? cfg.minDob : ''),
      maxDob: c.maxDob || (sameMinAsBase ? cfg.maxDob : ''),
    };
  });

  if (!hasGeneralRow && hasBaseRules) {
    return [
      {
        key: '__general__',
        label: 'General / UR',
        minAgeYears: cfg.minAgeYears,
        maxAgeYears: cfg.maxAgeYears,
        minDob: cfg.minDob,
        maxDob: cfg.maxDob,
      },
      ...resolvedCategories,
    ];
  }

  return resolvedCategories;
}

export function resolveCourseAgeCriteria(rawConfig, selectedCategoryKey = '') {
  const cfg = normalizeCourseAgeEligibility(rawConfig);
  const categories = getCourseAgeCategoryOptions(cfg);
  if (categories.length === 0) {
    return {
      categoryLabel: '',
      minAgeYears: cfg.minAgeYears,
      maxAgeYears: cfg.maxAgeYears,
      asOfDate: cfg.asOfDate,
      minDob: cfg.minDob,
      maxDob: cfg.maxDob,
      note: cfg.note,
    };
  }
  const active =
    categories.find((c) => c.key === selectedCategoryKey || c.label === selectedCategoryKey) ||
    categories[0];

  return {
    categoryLabel: active.label,
    minAgeYears: active.minAgeYears,
    maxAgeYears: active.maxAgeYears,
    asOfDate: cfg.asOfDate,
    minDob: active.minDob,
    maxDob: active.maxDob,
    note: cfg.note,
  };
}

export function formatAgeYearsText(val) {
  const num = parseAgeFloat(val);
  if (num === null) return '';
  let wholeYears = Math.floor(num);
  let months = Math.round((num - wholeYears) * 12);
  if (months >= 12) {
    wholeYears += 1;
    months = 0;
  }
  return months > 0 ? `${wholeYears} Yrs ${months} Mos` : `${wholeYears} Yrs`;
}

export function formatYmdDisplay(ymd) {
  if (!toYmd(ymd)) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getTodayYmd() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const parseYmdUtc = (ymd) => {
  if (!toYmd(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return { y, m, d, ts: dt.getTime() };
};

const floatYearsToYM = (val) => {
  const num = parseAgeFloat(val);
  if (num === null) return null;
  let years = Math.floor(num);
  let months = Math.round((num - years) * 12);
  if (months >= 12) {
    years += 1;
    months = 0;
  }
  return { years, months };
};

const compareAgeTuple = (age, limitYM) => {
  if (age.years !== limitYM.years) return age.years - limitYM.years;
  if (age.months !== limitYM.months) return age.months - limitYM.months;
  return age.days;
};

export function calculateCourseAgeEligibility({
  dobStr,
  refDateStr,
  config,
  categoryKey = '',
}) {
  const cfg = resolveCourseAgeCriteria(config, categoryKey);
  const dob = parseYmdUtc(dobStr);
  const effectiveRefYmd = toYmd(refDateStr) || cfg.asOfDate || getTodayYmd();
  const ref = parseYmdUtc(effectiveRefYmd);

  if (!dob || !ref) {
    return { valid: false, error: 'Select a valid Date of Birth.' };
  }
  if (dob.ts > ref.ts) {
    return {
      valid: false,
      error: `Date of Birth cannot be after the calculation date (${formatYmdDisplay(effectiveRefYmd)}).`,
    };
  }

  let years = ref.y - dob.y;
  let months = ref.m - dob.m;
  let days = ref.d - dob.d;

  if (days < 0) {
    const prevMonthDays = new Date(Date.UTC(ref.y, ref.m - 1, 0)).getUTCDate();
    days += prevMonthDays;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  const age = { years, months, days };
  const minYM = floatYearsToYM(cfg.minAgeYears);
  const maxYM = floatYearsToYM(cfg.maxAgeYears);
  const minDobObj = parseYmdUtc(cfg.minDob);
  const maxDobObj = parseYmdUtc(cfg.maxDob);

  const reasons = [];

  if (minYM && compareAgeTuple(age, minYM) < 0) {
    reasons.push(`Below minimum required age (${formatAgeYearsText(cfg.minAgeYears)})`);
  }
  if (maxYM && compareAgeTuple(age, maxYM) > 0) {
    reasons.push(`Exceeds maximum age limit (${formatAgeYearsText(cfg.maxAgeYears)})`);
  }
  if (minDobObj && dob.ts < minDobObj.ts) {
    reasons.push(`Must be born on or after ${formatYmdDisplay(cfg.minDob)}`);
  }
  if (maxDobObj && dob.ts > maxDobObj.ts) {
    reasons.push(`Must be born on or before ${formatYmdDisplay(cfg.maxDob)}`);
  }

  const eligible = reasons.length === 0;
  const catScope = cfg.categoryLabel ? ` (${cfg.categoryLabel})` : '';
  return {
    valid: true,
    eligible,
    age,
    categoryLabel: cfg.categoryLabel,
    refDateYmd: effectiveRefYmd,
    refDateLabel: formatYmdDisplay(effectiveRefYmd),
    summaryText: eligible
      ? `Meets age criteria${catScope} as on ${formatYmdDisplay(effectiveRefYmd)}.`
      : reasons.join(' • '),
  };
}



