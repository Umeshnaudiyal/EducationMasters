'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, usePathname, notFound } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LiveTicker from '@/components/LiveTicker';
import {
  Calendar, User, Share2, Copy, Bookmark,
  ExternalLink, Download, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, X,
  Send, MessageSquare, Check, Award, Globe,
  Building, Clock, FileText, HelpCircle, CheckCircle2,
  Share, BookmarkCheck, Mail, Phone, List, Trophy
} from 'lucide-react';
import StateLink, { isPlaceholderString } from '@/components/StateLink';
import DepartmentLink from '@/components/DepartmentLink';
import InternalLinkModal, { isInternalLink } from '@/components/InternalLinkModal';
import {
  isDailyPopupUnlocked,
  syncDailyPopupWithServer,
  markDailyPopupUnlocked,
} from '@/utils/dailyPopupTracker';
import { getImageUrl } from '@/utils/image';
import authorsData from '@/utils/authorsData.json';
import { API_BASE } from '@/utils/api';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';

const findAuthorInCatalog = (identifier) => {
  if (!identifier) return null;
  const cleanId = String(identifier).trim().toLowerCase();
  return (
    authorsData.find((a) => {
      if (!a) return false;
      const aId = (a._id || '').toLowerCase();
      const aSlug = (a.slug || '').toLowerCase();
      const aNice = (a.nicename || '').toLowerCase();
      const aName = (a.name || '').toLowerCase();
      const aEmail = (a.email || '').toLowerCase();
      return (
        aId === cleanId ||
        aSlug === cleanId ||
        aNice === cleanId ||
        aName === cleanId ||
        aEmail === cleanId
      );
    }) || null
  );
};

const formatSocialUrl = (type, val) => {
  if (!val || typeof val !== 'string') return '';
  const clean = val.trim();
  if (!clean) return '';
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;

  switch (type) {
    case 'twitter':
      return `https://twitter.com/${clean.replace(/^@/, '')}`;
    case 'facebook':
      return `https://facebook.com/${clean}`;
    case 'instagram':
      return `https://instagram.com/${clean.replace(/^@/, '')}`;
    case 'linkedin':
      return clean.startsWith('in/') ? `https://linkedin.com/${clean}` : `https://linkedin.com/in/${clean}`;
    case 'youtube':
      return `https://youtube.com/${clean.startsWith('@') ? clean : `@${clean}`}`;
    case 'website':
      return `https://${clean}`;
    default:
      return clean;
  }
};



// Helper for clean, bulletproof date formatting
const formatDate = (dateStr) => {
  if (!dateStr || dateStr === '0000-00-00' || dateStr === '0000-00-00 00:00:00') return '';
  const cleanStr = String(dateStr).trim();
  if (
    !cleanStr ||
    cleanStr.toLowerCase() === 'n/a' ||
    cleanStr.toLowerCase() === 'na' ||
    cleanStr.toLowerCase() === 'null' ||
    cleanStr.toLowerCase() === 'undefined'
  ) {
    return '';
  }
  try {
    const d = new Date(cleanStr);
    if (isNaN(d.getTime())) {
      const lower = cleanStr.toLowerCase();
      if (['as per scheduled', 'check notification', 'n/a', 'na', 'none', 'tbd', 'tba'].includes(lower)) {
        return '';
      }
      return cleanStr;
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  } catch (e) {
    return '';
  }
};

// Helper to check if a table cell value represents real stored data (not N/A, placeholder, or missing)
export const isValidTableValue = (val) => {
  if (val === null || val === undefined) return false;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return !isNaN(val) && val > 0;

  if (React.isValidElement(val)) return true;

  if (typeof val === 'object') {
    if (val.name) return isValidTableValue(val.name);
    if (val.title) return isValidTableValue(val.title);
    return false;
  }

  const str = String(val).replace(/<[^>]*>/g, '').trim();
  if (!str) return false;

  const lower = str.toLowerCase();
  const invalidValues = [
    'n/a',
    'na',
    'n / a',
    'n/ a',
    'none',
    'null',
    'undefined',
    'nil',
    '-',
    '--',
    '---',
    '0',
    '0 years',
    '0 year',
    '0 seats',
    '0 posts',
    '0000-00-00',
    '0000-00-00 00:00:00',
    '#',
    'javascript:void(0)',
    'javascript:;',
    'check notification',
    'check official notification',
    'as per notification',
    'as per scheduled',
    'as per rules',
    'not available',
    'not applicable',
    'not mentioned',
    'not announced',
    'to be notified',
    'to be announced',
    'tba',
    'tbd'
  ];

  if (invalidValues.includes(lower)) return false;
  if (isPlaceholderString(str)) return false;

  return true;
};

// Robust HTML & text sanitizer helper (removes SQL migration artifacts like 'rn', decodes entities)
const cleanHTML = (contentStr) => {
  if (!contentStr) return '';
  let str = String(contentStr);

  str = str
    .replace(/\\r\\n/g, ' ')
    .replace(/\\n/g, ' ')
    .replace(/\\r/g, ' ')
    .replace(/\brn\b/g, ' ')
    .replace(/rn</g, '<')
    .replace(/>rn/g, '>')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&ldquo;|&#8220;/g, '“')
    .replace(/&rdquo;|&#8221;/g, '”')
    .replace(/&lsquo;|&#8216;/g, '‘')
    .replace(/&rsquo;|&#8217;/g, '’');

  return str.trim();
};

// Wrap HTML tables in responsive card/scroll containers so they always fill full width cleanly
const wrapArticleTablesHtml = (htmlStr) => {
  if (!htmlStr || typeof htmlStr !== 'string') return '';
  if (!/<table\b/i.test(htmlStr) || htmlStr.includes('article-table-wrap')) return htmlStr;
  return htmlStr.replace(
    /<table\b[^>]*>[\s\S]*?<\/table>/gi,
    (tableHtml) =>
      `<div class="article-table-wrap"><div class="article-table-scroll">${tableHtml}</div></div>`
  );
};

// Strip tags & decode common entities to produce clean Table of Contents labels
const decodeTocHeadingText = (str = '') =>
  String(str)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/\s+/g, ' ')
    .trim();

// Extract H2 headings and inject unique anchor IDs for blog Table of Contents navigation
const buildBlogTocData = (htmlStr) => {
  if (!htmlStr || typeof htmlStr !== 'string' || !/<h2\b/i.test(htmlStr)) {
    return { html: htmlStr || '', items: [] };
  }

  const items = [];
  const usedIds = new Set();

  const makeUniqueId = (label, idx) => {
    const base =
      String(label || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '') || `section-${idx + 1}`;
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(candidate);
    return candidate;
  };

  const processedHtml = htmlStr.replace(
    /<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi,
    (fullMatch, attrs = '', innerHtml = '') => {
      const label = decodeTocHeadingText(innerHtml);
      if (!label) return fullMatch;

      const existingIdMatch = attrs.match(/\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const rawExisting = existingIdMatch
        ? (existingIdMatch[1] || existingIdMatch[2] || existingIdMatch[3] || '').trim()
        : '';

      let headingId = '';
      if (rawExisting && !usedIds.has(rawExisting)) {
        headingId = rawExisting;
        usedIds.add(headingId);
      } else {
        headingId = makeUniqueId(label, items.length);
      }

      items.push({ id: headingId, title: label, index: items.length + 1 });

      if (existingIdMatch) {
        const updatedAttrs = attrs.replace(
          /\bid\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/i,
          `id="${headingId}"`
        );
        return `<h2${updatedAttrs}>${innerHtml}</h2>`;
      }
      return `<h2${attrs} id="${headingId}">${innerHtml}</h2>`;
    }
  );

  return { html: processedHtml, items };
};

// Helper to normalize and fix external URLs
const formatExternalUrl = (urlStr) => {
  if (!urlStr || typeof urlStr !== 'string') return '';
  let url = urlStr.trim().replace(/,/g, '.');
  if (!url || url === 'null' || url === 'undefined') return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://${url}`;
};

// Parse structured FAQ questions & answers from HTML string or raw content
const parseFaqs = (faqRaw, defaultExamName = '') => {
  if (!faqRaw) return [];
  if (Array.isArray(faqRaw)) return faqRaw;

  const cleaned = cleanHTML(faqRaw);
  if (!cleaned) return [];

  // Match pattern like <li><strong>Q?</strong></li> <p>Answer</p> or <p><strong>Q. Question?</strong></p><p>Answer</p>
  const faqs = [];
  const regex = /<(?:li|p|h[3-6]|div)[^>]*>\s*<strong[^>]*>([^<]+)<\/strong>\s*<\/(?:li|p|h[3-6]|div)>\s*<(?:p|div)[^>]*>(.*?)<\/(?:p|div)>/gi;
  let match;

  while ((match = regex.exec(cleaned)) !== null) {
    let q = match[1].replace(/^[Q0-9.\s]+/, '').trim();
    let a = match[2].replace(/^Answer:\s*/i, '').replace(/<[^>]*>/g, '').trim();
    if (q && a) {
      faqs.push({ question: q, answer: a });
    }
  }

  // If regex parsing didn't find pairs, check if list items exist
  if (faqs.length === 0) {
    const listItems = cleaned.match(/<li[^>]*>(.*?)<\/li>/gi);
    if (listItems && listItems.length > 0) {
      listItems.forEach((item, idx) => {
        const text = item.replace(/<[^>]*>/g, '').trim();
        if (text) {
          faqs.push({
            question: `Question ${idx + 1}`,
            answer: text
          });
        }
      });
    }
  }

  return faqs;
};

// Helper to parse HTML instructions (inst_down or inst_impl) preserving formatting
const parseInstructionItems = (htmlStr) => {
  if (!htmlStr) return [];
  const cleaned = cleanHTML(htmlStr);
  const items = [];

  const liMatches = cleaned.match(/<li[^>]*>([\s\S]*?)<\/li>/gi);
  if (liMatches && liMatches.length > 0) {
    liMatches.forEach((li) => {
      const inner = li.replace(/^<li[^>]*>/i, '').replace(/<\/li>$/i, '').trim();
      if (inner) items.push(inner);
    });
  } else {
    // Split by paragraphs or newlines
    const pMatches = cleaned.match(/<p[^>]*>([\s\S]*?)<\/p>/gi);
    if (pMatches && pMatches.length > 0) {
      pMatches.forEach((p) => {
        const inner = p.replace(/^<p[^>]*>/i, '').replace(/<\/p>$/i, '').trim();
        if (inner) items.push(inner);
      });
    } else {
      const lines = cleaned.split(/\n+/).map(l => l.trim()).filter(Boolean);
      items.push(...lines);
    }
  }

  return items;
};

const formatExamHeading = (examName, suffix) => {
  if (!examName) return suffix;
  const cleanName = examName.trim();
  const cleanSuffix = suffix.trim();
  const regex = new RegExp(`\\b${cleanSuffix.replace(/\s+/g, '\\s*')}\\b`, 'i');
  if (regex.test(cleanName)) {
    return cleanName;
  }
  return `${cleanName} ${cleanSuffix}`;
};

/**
 * Splits a job post's opening narrative intro section from subsequent headings/tables/lists
 * so only the intro paragraphs collapse cleanly behind "Read More".
 */
const splitJobIntroSection = (htmlStr) => {
  const html = String(htmlStr || '').trim();
  if (!html) return { introHtml: '', restHtml: '', canCollapse: false };

  const firstTableIdx = html.search(/<table\b/i);

  let headingSearchStart = 0;
  const leadingHeadingMatch = html.match(
    /^(?:\s|<p>\s*(?:<br\s*\/?>|&nbsp;)*\s*<\/p>)*<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>/i
  );
  if (leadingHeadingMatch) {
    headingSearchStart = leadingHeadingMatch[0].length;
  }

  const afterLeading = html.slice(headingSearchStart);
  const nextHeadingRel = afterLeading.search(/<h[1-6]\b/i);
  const nextHeadingIdx = nextHeadingRel !== -1 ? headingSearchStart + nextHeadingRel : -1;

  const nextListRel = afterLeading.search(/<(?:ul|ol)\b/i);
  const nextListIdx = nextListRel !== -1 ? headingSearchStart + nextListRel : -1;

  const boundaries = [firstTableIdx, nextHeadingIdx, nextListIdx].filter((i) => i >= 0);
  const splitIdx = boundaries.length > 0 ? Math.min(...boundaries) : -1;

  const introHtml = (splitIdx >= 0 ? html.slice(0, splitIdx) : html).trim();
  const restHtml = (splitIdx >= 0 ? html.slice(splitIdx) : '').trim();

  const introPlain = introHtml
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    introHtml,
    restHtml,
    canCollapse: Boolean(introHtml) && introPlain.length > 260,
  };
};

const formatArticleData = (rawInput, type = '', currentPathname = '') => {
  if (!rawInput) return null;
  // Unwrap if payload is wrapped in { data: {...}, type: '...' }
  const raw = (rawInput && typeof rawInput === 'object' && rawInput.data && typeof rawInput.data === 'object' && !rawInput.title && !rawInput.post)
    ? rawInput.data
    : rawInput;
  const inferredType = type || (rawInput && rawInput.type) || (raw && raw.type) || '';
  const path = currentPathname || (typeof window !== 'undefined' ? window.location.pathname : '');
  const isAdmitCard = inferredType === 'admit-card' || path.startsWith('/admit-card') || path.includes('/admit-card/') || raw.admit_card_status !== undefined;
  const isResult = !isAdmitCard && (inferredType === 'result' || path.startsWith('/result') || path.includes('/result/') || raw.result_status !== undefined || (raw.inst_down !== undefined && raw.down_url && !raw.vacancies));
  const isJob = !isAdmitCard && !isResult && (inferredType === 'job' || path.startsWith('/job') || path.includes('/job/') || (raw.vacancies || raw.qualification || raw.posts || raw.app_ends || raw.total_posts));

  let firstCat = raw.categories?.[0] || raw.category;
  let catName = typeof firstCat === 'object' ? (firstCat?.name || firstCat?.slug || '') : String(firstCat || '');
  let catSlug = typeof firstCat === 'object' ? (firstCat?.slug || '') : '';
  if (catName === '[object Object]') catName = '';

  // Extract Department / Board / Agency Name
  const extractDepartment = (rawItem) => {
    if (rawItem.dept && String(rawItem.dept).trim() && !isPlaceholderString(rawItem.dept)) {
      return cleanHTML(rawItem.dept);
    }
    if (rawItem.department) {
      const deptStr = typeof rawItem.department === 'object' ? rawItem.department.name : String(rawItem.department);
      if (deptStr && deptStr.trim() && deptStr !== '[object Object]' && !isPlaceholderString(deptStr)) return cleanHTML(deptStr);
    }
    if (rawItem.board) {
      const boardStr = typeof rawItem.board === 'object' ? rawItem.board.name : String(rawItem.board);
      if (boardStr && boardStr.trim() && boardStr !== '[object Object]' && !isPlaceholderString(boardStr)) return cleanHTML(boardStr);
    }

    const titleStr = (rawItem.title || '').trim();
    const lowerTitle = titleStr.toLowerCase();

    if (lowerTitle.includes('upsc')) return 'UPSC';
    if (lowerTitle.includes('ssc')) return 'SSC';
    if (lowerTitle.includes('aiims')) return 'AIIMS';
    if (lowerTitle.includes('csir')) return 'CSIR';
    if (lowerTitle.includes('iim')) return 'IIM';
    if (lowerTitle.includes('rrb') || lowerTitle.includes('railway')) return 'Railway / RRB';
    if (lowerTitle.includes('tiss')) return 'TISS';
    if (lowerTitle.includes('union bank')) return 'Union Bank';
    if (lowerTitle.includes('bank of baroda') || lowerTitle.includes('bob')) return 'Bank of Baroda';
    if (lowerTitle.includes('sikkim') || lowerTitle.includes('spsc')) return 'SPSC / Sikkim';
    if (lowerTitle.includes('ibps')) return 'IBPS';
    if (lowerTitle.includes('dgqa') || lowerTitle.includes('dgaqa')) return 'DGQA';

    if (catName && typeof catName === 'string' && catName.trim() && !['jobs', 'job', 'articles', 'results', 'admit card', 'uncategorized'].includes(catName.trim().toLowerCase())) {
      return cleanHTML(catName);
    }

    if (isResult) return 'Results';
    if (isAdmitCard) return 'Admit Card';
    if (isJob) return 'Jobs';
    return 'Articles';
  };

  const categoryName = extractDepartment(raw);
  const categorySlug = catSlug || (isResult ? 'results' : isAdmitCard ? 'admit-cards' : isJob ? 'jobs' : 'articles');

  // Extract authentic Author details with rich social profiles and catalogue fallback
  let authorName = 'Vikash Sharma';
  let authorSlug = 'DigitalDeepak';
  let authorImage = 'https://educationmasters.in/assets/img/users/admin_1777271474.png';
  let authorBio = 'Vikash Sharma is an education expert and digital learning strategist with over 10 years of experience in the Indian education ecosystem. As the founder of EducationMasters.in, he is dedicated to helping students and job aspirants stay updated with the latest government exams, results, and career guidance.';
  let authorRole = 'Author';
  let authorNicename = '';
  let authorWebsite = '';
  let authorTwitter = '';
  let authorFacebook = '';
  let authorInstagram = '';
  let authorLinkedin = '';
  let authorYoutube = '';
  let authorEmail = '';
  let authorPhone = '';

  const authorParam = raw.author;
  let catalogMatch = null;

  if (authorParam) {
    if (typeof authorParam === 'object') {
      const rawId = authorParam._id || authorParam.id || '';
      const rawName = (authorParam.name || '').trim();
      const rawNice = (authorParam.nicename || '').trim();
      const rawSlug = (authorParam.slug || '').trim();
      const rawEmail = (authorParam.email || '').trim();

      catalogMatch =
        findAuthorInCatalog(rawId) ||
        findAuthorInCatalog(rawSlug) ||
        findAuthorInCatalog(rawNice) ||
        findAuthorInCatalog(rawName) ||
        findAuthorInCatalog(rawEmail);

      authorSlug = rawNice || rawSlug || rawName || catalogMatch?.slug || catalogMatch?.nicename || 'DigitalDeepak';

      if (rawName.toLowerCase() === 'admin' && rawNice) {
        authorName = rawNice;
      } else if (rawName.length <= 3 && rawNice && rawNice.length > rawName.length) {
        authorName = rawNice;
      } else if (rawName) {
        authorName = rawName;
      } else if (rawNice) {
        authorName = rawNice;
      } else if (catalogMatch?.name) {
        authorName = catalogMatch.name;
      }

      if (authorParam.image) {
        authorImage = getImageUrl(authorParam.image, 'https://educationmasters.in/assets/img/defaults/user.png');
      } else if (catalogMatch?.image) {
        authorImage = getImageUrl(catalogMatch.image, 'https://educationmasters.in/assets/img/defaults/user.png');
      }

      if (authorParam.bio && authorParam.bio.trim()) {
        authorBio = cleanHTML(authorParam.bio);
      } else if (catalogMatch?.bio && catalogMatch.bio.trim()) {
        authorBio = cleanHTML(catalogMatch.bio);
      } else {
        authorBio = `I am ${authorName}, a student and Content Writer at Education Masters, passionate about creating informative, SEO-friendly, and student-focused educational content. I specialize in writing about government jobs, entrance exams, admissions, results, and career guidance to help students make informed academic decisions.`;
      }

      authorRole = authorParam.role || catalogMatch?.role || 'Author';
      authorNicename = rawNice || catalogMatch?.nicename || '';
      authorWebsite = authorParam.website || catalogMatch?.website || '';
      authorTwitter = authorParam.twitter || catalogMatch?.twitter || '';
      authorFacebook = authorParam.facebook || catalogMatch?.facebook || '';
      authorInstagram = authorParam.instagram || catalogMatch?.instagram || '';
      authorLinkedin = authorParam.linkedin || catalogMatch?.linkedin || '';
      authorYoutube = authorParam.youtube || catalogMatch?.youtube || '';
      authorEmail = authorParam.email || catalogMatch?.email || '';
      authorPhone = authorParam.phone || catalogMatch?.phone || '';
    } else if (typeof authorParam === 'string') {
      catalogMatch = findAuthorInCatalog(authorParam);
      if (catalogMatch) {
        authorName = catalogMatch.name || authorParam;
        authorSlug = catalogMatch.slug || catalogMatch.nicename || authorParam;
        authorImage = getImageUrl(catalogMatch.image, 'https://educationmasters.in/assets/img/defaults/user.png');
        authorBio = catalogMatch.bio ? cleanHTML(catalogMatch.bio) : `I am ${authorName}, a student and Content Writer at Education Masters, passionate about creating informative, SEO-friendly, and student-focused educational content.`;
        authorRole = catalogMatch.role || 'Author';
        authorNicename = catalogMatch.nicename || '';
        authorWebsite = catalogMatch.website || '';
        authorTwitter = catalogMatch.twitter || '';
        authorFacebook = catalogMatch.facebook || '';
        authorInstagram = catalogMatch.instagram || '';
        authorLinkedin = catalogMatch.linkedin || '';
        authorYoutube = catalogMatch.youtube || '';
        authorEmail = catalogMatch.email || '';
        authorPhone = catalogMatch.phone || '';
      } else {
        authorName = authorParam;
        authorSlug = authorParam;
      }
    }
  }

  const authorObj = {
    name: authorName,
    slug: authorSlug,
    image: authorImage,
    bio: authorBio,
    role: authorRole,
    nicename: authorNicename,
    website: authorWebsite,
    twitter: authorTwitter,
    facebook: authorFacebook,
    instagram: authorInstagram,
    linkedin: authorLinkedin,
    youtube: authorYoutube,
    email: authorEmail,
    phone: authorPhone,
  };

  const pubDate = formatDate(raw.created_at || raw.createdAt || raw.exam_rdate || raw.result_date) || 'Recent';

  // Dynamic Result / Admit Card Details Object
  const rawExamName = cleanHTML(raw.post || raw.title || '');
  const examNameVal = isAdmitCard
    ? rawExamName.replace(/\s+(result|scorecard)$/i, '').trim()
    : (isResult ? rawExamName.replace(/\s+(admit\s*card|hall\s*ticket)$/i, '').trim() : rawExamName);
  const rawDeptCandidate = raw.dept || (typeof raw.department === 'object' ? raw.department?.name : raw.department);
  const deptNameVal = cleanHTML((rawDeptCandidate && !isPlaceholderString(rawDeptCandidate)) ? rawDeptCandidate : (categoryName || ''));
  const postNameVal = cleanHTML(raw.desig || raw.post || raw.title || '');
  const resultExamDateVal = (raw.exam_date && raw.exam_date !== '0000-00-00')
    ? formatDate(raw.exam_date)
    : ((raw.dates?.exam_date && raw.dates.exam_date !== '0000-00-00') ? formatDate(raw.dates.exam_date) : '');
  const examTimeVal = (raw.exam_time && !isPlaceholderString(raw.exam_time)) ? cleanHTML(raw.exam_time) : '';
  const examModeVal = (raw.exam_mode && !isPlaceholderString(raw.exam_mode)) ? cleanHTML(raw.exam_mode) : '';
  const officialWebVal = formatExternalUrl(raw.site_url || raw.website || raw.official_website || (raw.links?.site_url) || (raw.links?.official_website));
  const downUrlVal = formatExternalUrl(raw.down_url || raw.result_url || raw.links?.down_url || raw.links?.result_url || raw.site_url);

  const defaultStatus = isAdmitCard ? 'Released' : 'Declared / Out';
  const rawStatusCandidate = raw.admit_card_status || raw.admit_status || raw.result_status || raw.exam_status || (!['publish', 'published', 'draft', 'trash', 'trashed'].includes(String(raw.status || '').toLowerCase()) ? raw.status : '');
  const statusVal = cleanHTML(rawStatusCandidate || defaultStatus);

  const descriptionHtml = cleanHTML(raw.description || raw.content || '');
  const instDownRaw = cleanHTML(raw.inst_down || raw.downloadInstructions || '');
  const instImplRaw = cleanHTML(raw.inst_impl || raw.importantInstructions || '');

  // Extract structured FAQs or fallback to legacy FAQ parser
  let rawFaqs = [];
  if (Array.isArray(raw.faqs) && raw.faqs.length > 0) {
    rawFaqs = raw.faqs;
  } else if (typeof raw.faqs === 'string' && raw.faqs.trim().startsWith('[')) {
    try {
      rawFaqs = JSON.parse(raw.faqs);
    } catch (e) {
      rawFaqs = [];
    }
  }

  if (!rawFaqs || rawFaqs.length === 0) {
    const legacyFaqRaw = typeof raw.faq_content === 'string' ? cleanHTML(raw.faq_content) : (typeof raw.faqs === 'string' ? cleanHTML(raw.faqs) : '');
    rawFaqs = parseFaqs(legacyFaqRaw, examNameVal);
  }

  const normalizedFaqs = Array.isArray(rawFaqs)
    ? rawFaqs
      .filter((f) => f && typeof f === 'object' && (f.question || f.answer))
      .map((f) => ({
        question: cleanHTML(f.question || ''),
        answer: cleanHTML(f.answer || ''),
      }))
    : [];

  const parsedInstDown = parseInstructionItems(instDownRaw);
  const parsedInstImpl = parseInstructionItems(instImplRaw);

  const resultDetailsObj = (isResult || isAdmitCard) ? {
    examName: examNameVal,
    deptName: deptNameVal,
    postName: postNameVal,
    examDate: resultExamDateVal,
    examTime: examTimeVal,
    examMode: examModeVal,
    officialWebsite: officialWebVal,
    downUrl: downUrlVal,
    resultStatus: statusVal,
    description: descriptionHtml,
    instDown: instDownRaw,
    instDownItems: parsedInstDown,
    instImpl: instImplRaw,
    instImplItems: parsedInstImpl,
    faqContent: typeof raw.faq_content === 'string' ? cleanHTML(raw.faq_content) : '',
    faqItems: normalizedFaqs
  } : null;

  // Standard Job Details Object
  const rawLocationCandidate = raw.job_location || raw.location || (typeof raw.state === 'object' ? raw.state?.name : raw.state);
  const cleanJobLocation = (rawLocationCandidate && !isPlaceholderString(rawLocationCandidate)) ? cleanHTML(rawLocationCandidate) : 'All India';

  const rawVacancies = raw.posts || raw.total_posts || raw.vacancies;
  const vacanciesVal = (rawVacancies && String(rawVacancies).toLowerCase() !== 'n/a' && String(rawVacancies).trim() !== '0')
    ? cleanHTML(rawVacancies)
    : '';

  const minAgeVal = (raw.min_age && String(raw.min_age).trim() !== '0' && String(raw.min_age).toLowerCase() !== 'n/a')
    ? `${String(raw.min_age).replace(/years?/gi, '').trim()} Years`
    : '';

  const maxAgeVal = (raw.max_age && String(raw.max_age).trim() !== '0' && String(raw.max_age).toLowerCase() !== 'n/a')
    ? `${String(raw.max_age).replace(/years?/gi, '').trim()} Years`
    : '';

  const jobExamDateVal = (raw.exam_date && raw.exam_date !== '0000-00-00')
    ? formatDate(raw.exam_date)
    : ((raw.dates?.exam_date && raw.dates.exam_date !== '0000-00-00') ? formatDate(raw.dates.exam_date) : '');

  const startDateVal = (raw.app_start || raw.dates?.start_date)
    ? formatDate(raw.app_start || raw.dates?.start_date)
    : '';

  const endDateVal = (raw.app_ends || raw.dates?.last_date)
    ? formatDate(raw.app_ends || raw.dates?.last_date)
    : '';

  const releaseDateVal = (raw.released || raw.created_at || raw.createdAt)
    ? formatDate(raw.released || raw.created_at || raw.createdAt)
    : '';

  // Extract Eligibility Criteria
  const rawEligibility = raw.eligibility || raw.qualification || '';
  const eligibilityHtml = cleanHTML(rawEligibility);

  // Extract Application Fee (handles string, application_fee, fees.fee_mode, or fee structure object)
  let rawFeeStr = '';
  if (typeof raw.application_fee === 'string' && raw.application_fee.trim()) {
    rawFeeStr = raw.application_fee.trim();
  } else if (raw.fees) {
    if (typeof raw.fees === 'string') {
      rawFeeStr = raw.fees.trim();
    } else if (typeof raw.fees === 'object') {
      if (typeof raw.fees.fee_mode === 'string' && raw.fees.fee_mode.trim()) {
        rawFeeStr = raw.fees.fee_mode.trim();
      } else if (raw.fees.gen_fee) {
        const parts = [];
        parts.push(`<li><strong>General / OBC / EWS:</strong> ₹${raw.fees.gen_fee}</li>`);
        if (raw.fees.sc_fee !== undefined) {
          parts.push(`<li><strong>SC / ST:</strong> ${raw.fees.sc_fee && raw.fees.sc_fee !== '0' ? `₹${raw.fees.sc_fee}` : 'Exempted / No fee'}</li>`);
        }
        if (raw.fees.ph_fee !== undefined) {
          parts.push(`<li><strong>PwBD / PH:</strong> ${raw.fees.ph_fee && raw.fees.ph_fee !== '0' ? `₹${raw.fees.ph_fee}` : 'Exempted / No fee'}</li>`);
        }
        rawFeeStr = `<ul data-spread="false">${parts.join('')}</ul>`;
      }
    }
  }
  const feeHtml = cleanHTML(rawFeeStr);

  // Extract Salary / Pay Scale (handles salary, pay_scale)
  const rawSalary = (typeof raw.salary === 'string' && raw.salary.trim())
    ? raw.salary.trim()
    : ((typeof raw.pay_scale === 'string' && raw.pay_scale.trim()) ? raw.pay_scale.trim() : '');
  const salaryHtml = cleanHTML(rawSalary);

  const jobDetailsObj = isJob ? {
    postName: cleanHTML(raw.title),
    totalVacancies: vacanciesVal,
    jobLocation: cleanJobLocation,
    qualification: eligibilityHtml || cleanHTML(raw.qualification || ''),
    releaseDate: releaseDateVal,
    startDate: startDateVal,
    endDate: endDateVal,
    examDate: jobExamDateVal,
    minAge: minAgeVal,
    maxAge: maxAgeVal,
    salary: salaryHtml,
    applicationFee: feeHtml,
    eligibility: eligibilityHtml,
    officialLink: formatExternalUrl(raw.noti_link || raw.links?.site_url || raw.site_url),
    applyLink: formatExternalUrl(raw.app_link || raw.links?.down_url || raw.down_url),
    admitCardLink: formatExternalUrl(raw.admitCardNotification?.down_url || raw.links?.admit_url),
    resultLink: formatExternalUrl(raw.resultNotification?.down_url || raw.links?.result_url)
  } : null;

  const metadataObj = raw.metadata ? {
    m_title: cleanHTML(raw.metadata.m_title || raw.title),
    m_desc: cleanHTML(raw.metadata.m_desc || raw.subtitle || ''),
    m_keys: cleanHTML(raw.metadata.m_keys || ''),
    canonical: raw.metadata.canonical || '',
    robots: raw.metadata.robots || 1,
    schema: raw.metadata.schema || ''
  } : null;

  return {
    title: cleanHTML(raw.title || 'Notification Details'),
    subtitle: cleanHTML(raw.subtitle || ''),
    author: authorObj,
    category: categoryName,
    categorySlug: categorySlug,
    date: pubDate,
    lastDate: isJob ? formatDate(raw.app_ends || raw.dates?.last_date) : (isResult ? 'Result Declared' : 'Download Available'),
    image: getImageUrl(raw.featured_media || raw.featured_image || raw.image || raw.banner_image, 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80'),
    content: descriptionHtml,
    eligibility: eligibilityHtml,
    applicationFee: feeHtml,
    salary: salaryHtml,
    state: raw.state,
    dept: raw.dept || deptNameVal,
    department: raw.department,
    isJob,
    isResult,
    isAdmitCard,
    jobDetails: jobDetailsObj,
    resultDetails: resultDetailsObj,
    layoutVersion: Number(raw.layout_version) || 1,
    bodySection1: cleanHTML(raw.body_section_1 || ''),
    bodySection2: cleanHTML(raw.body_section_2 || ''),
    customOverviewRows: Array.isArray(raw.custom_overview_rows)
      ? raw.custom_overview_rows.filter((r) => r && r.label && (r.value || r.url))
      : [],
    ctaLinks: Array.isArray(raw.cta_links)
      ? raw.cta_links.filter((l) => l && l.label && l.url)
      : [],
    mockTestDirectories: Array.isArray(raw.mock_test_directories)
      ? raw.mock_test_directories.filter((m) => m && typeof m === 'object' && m.slug)
      : [],
    faqs: normalizedFaqs,
    metadata: metadataObj,
    status: raw.status || 'publish'
  };
};

function MockTestDirectoriesSlider({ directories = [] }) {
  const sliderRef = useRef(null);
  if (!Array.isArray(directories) || directories.length === 0) return null;

  const scrollSlider = (dir) => {
    if (!sliderRef.current) return;
    sliderRef.current.scrollBy({
      left: dir === 'left' ? -280 : 280,
      behavior: 'smooth',
    });
  };

  return (
    <div className="my-5 bg-[#fefce8] border border-amber-200/40 rounded-lg p-3.5 sm:p-4 shadow-2xs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-100 text-amber-700 border border-amber-200/40 shrink-0">
            <Trophy size={15} />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              Recommended Mock Test Directories
            </h3>
            <p className="text-[11px] text-amber-800/75 truncate">
              Practice chapter tests, PYQs &amp; full-length exam series
            </p>
          </div>
        </div>

        {directories.length > 1 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollSlider('left')}
              aria-label="Scroll left"
              className="p-1.5 rounded-md bg-white border border-amber-200/50 text-slate-600 hover:text-amber-700 hover:border-amber-300/70 transition-colors cursor-pointer"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => scrollSlider('right')}
              aria-label="Scroll right"
              className="p-1.5 rounded-md bg-white border border-amber-200/50 text-slate-600 hover:text-amber-700 hover:border-amber-300/70 transition-colors cursor-pointer"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>

      <div
        ref={sliderRef}
        className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {directories.map((series) => {
          const thumb = series.image || series.emblem;
          const totalTests = series.totalTests || series.total_tests || 0;
          return (
            <Link
              key={series._id || series.slug}
              href={`/mock-test/${series.slug}`}
              className="snap-start shrink-0 w-[235px] sm:w-[205px] bg-white border border-amber-200/45 hover:border-amber-300/80 rounded-lg p-3 flex flex-col justify-between transition-all hover:shadow-xs group"
            >
              <div className="flex items-start gap-2.5">
                {thumb ? (
                  <img
                    src={getImageUrl(thumb)}
                    alt={series.title}
                    className="w-10 h-10 rounded-md object-cover border border-slate-200 shrink-0 bg-slate-50"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-md bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                    <Trophy size={18} />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-[#0b63b6] line-clamp-2 leading-snug">
                    {series.title}
                  </div>
                  {series.examination_name ? (
                    <div className="text-[10.5px] text-slate-500 mt-0.5 truncate">
                      {series.examination_name}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-amber-100 flex items-center justify-between text-[11px]">
                <span className="font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                  {totalTests > 0 ? `${totalTests} Tests` : 'Test Series'}
                </span>
                <span className="font-bold text-[#0b63b6] inline-flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                  Practice <ChevronRight size={12} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const generateFallbackArticle = (articleSlug, currentPathname = '') => {
  const formattedTitle = cleanHTML(articleSlug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' '));

  const isResult = (currentPathname || '').startsWith('/result') || articleSlug.includes('result');

  if (isResult) {
    return {
      title: `${formattedTitle} Result 2026 - Check Merit List & Selection Status`,
      subtitle: '',
      author: {
        name: 'adityapanwarjaat',
        image: 'https://educationmasters.in/assets/img/defaults/user.png',
        bio: 'I am Aditya, a student and Content Writer at Education Masters, passionate about creating informative, SEO-friendly, and student-focused educational content. I specialize in writing about government jobs, entrance exams, admissions, results, and career guidance to help students make informed academic decisions.'
      },
      category: 'Result',
      categorySlug: 'results',
      date: 'Sep 21, 2026',
      lastDate: 'Result Declared',
      image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1200&q=80',
      isResult: true,
      resultDetails: {
        examName: formattedTitle,
        deptName: 'Examination Authority',
        postName: 'Manager, Specialist Officer & Various Posts',
        examDate: 'As per scheduled',
        examTime: 'As per scheduled',
        examMode: 'Offline (OMR Based)',
        officialWebsite: 'https://educationmasters.in',
        downUrl: 'https://educationmasters.in',
        resultStatus: 'Declared / Out',
        description: `<p>The <strong>${formattedTitle} Result 2026</strong> has been announced for candidates who appeared in the examination process. Candidates can check their qualifying status, score card, and merit list through the official portal.</p><p>The result will show the qualifying status of candidates and details about the next stage of selection. Depending on the post, candidates may be shortlisted through Online Examination, Group Discussion or Personal Interview.</p>`,
        instDownItems: [
          'Visit the official recruitment website.',
          'Open the Careers / Recruitment / Result section.',
          `Find "${formattedTitle} Result 2026".`,
          'Click on the result or shortlisted candidates link when released.',
          'Enter your Registration Number and Password/Date of Birth, if login is required.',
          'Submit the details.',
          'Check your result and qualifying status.',
          'Download and save the result PDF or scorecard for future reference.'
        ],
        instImplItems: [
          'Check your name, roll number and qualifying status carefully.',
          'Download a copy of the result for future use.',
          'Check the next selection stage mentioned in the result.',
          'Keep your original documents ready for Document Verification.',
          'Regularly check the official recruitment page for further updates.'
        ],
        faqItems: [
          { question: `When will ${formattedTitle} Result 2026 be released?`, answer: 'The result date has been announced on the official website. Candidates can check their status using the direct link provided above.' },
          { question: `How can I download ${formattedTitle} Result 2026?`, answer: 'Visit the official website, open the result section, enter your login credentials and download your scorecard PDF.' },
          { question: `What happens after the ${formattedTitle} Result 2026?`, answer: 'Qualified candidates will move to the next selection stage applicable to their post, such as Document Verification or Interview.' }
        ]
      }
    };
  }

  return {
    title: 'UPSC Recruitment 2026 for 212 Specialist, Assistant Professor and More Posts',
    subtitle: '',
    author: {
      name: 'Mohit',
      image: 'https://educationmasters.in/assets/img/defaults/user.png',
      bio: 'I am mohit, a student and Content Writer at Education Masters, passionate about creating informative, SEO-friendly, and student-focused educational content. I specialize in writing about government jobs, entrance exams, admissions, results, and career guidance to help students make informed academic and career decisions.'
    },
    category: 'UPSC',
    categorySlug: 'jobs',
    date: 'Sep 13, 2026',
    image: 'https://images.unsplash.com/photo-1541829070764-84a7d30dd3f3?auto=format&fit=crop&w=1200&q=80',
    isJob: true,
    jobDetails: {
      postName: 'UPSC Recruitment 2026 for 212 Specialist, Assistant Professor and More Posts',
      totalVacancies: '212 Vacancies',
      qualification: 'Master Degree, MBBS, MD/MS, B.E/B.Tech or equivalent',
      ageLimit: '18 to 40 Years',
      salary: 'Pay Level 7 to Level 11 + Applicable Allowances',
      applicationFee: 'General/OBC: ₹25 | SC/ST/Female: Exempted',
      endDate: 'October 02, 2026',
      officialLink: 'https://upsc.gov.in',
      applyLink: 'https://upsconline.nic.in'
    },
    eligibility: `<p>The eligibility requirements are different for each post.</p><ul data-spread="false"><li><strong>Assistant Professor – Anatomy:</strong> Candidates need the prescribed recognised postgraduate medical qualification in Anatomy along with the required teaching experience.</li><li><strong>Assistant Professor – General Medicine:</strong> Candidates generally need MBBS and the prescribed postgraduate medical qualification in Medicine/General Medicine or equivalent DNB, along with the required teaching experience.</li><li><strong>Assistant Editor:</strong> Candidates need the prescribed degree/diploma qualification in Journalism/Mass Communication or the alternative qualification mentioned in the notification, along with relevant experience.</li><li><strong>Specialist Grade II:</strong> Candidates need the prescribed medical qualification, relevant postgraduate qualification and required professional experience.</li><li><strong>Assistant Public Prosecutor:</strong> A recognised <strong>Law degree</strong> and the prescribed experience at the Bar are required.</li><li><strong>Public Law Officer/District Litigation Officer/Law Officer:</strong> Candidates need a Law degree and the required legal practice experience.</li><li><strong>Age Limit:</strong> The maximum age varies according to the post, so candidates must check the exact age requirement for their selected vacancy.</li><li>Candidates must also fulfil the applicable nationality, category, experience and document requirements.</li></ul>`,
    applicationFee: `<ul><li><strong>General/OBC/EWS and other applicable candidates:</strong> ₹25</li><li><strong>Women candidates:</strong> No fee</li><li><strong>SC candidates:</strong> No fee</li><li><strong>ST candidates:</strong> No fee</li><li><strong>PwBD candidates:</strong> No fee</li><li>Candidates who are required to pay the fee can make payment through the prescribed online payment method.</li></ul>`,
    salary: `<p>The salary is different for each post according to the 7th Central Pay Commission.</p><ul data-spread="false"><li><strong>Assistant Professor – Anatomy:</strong> Pay Level-11 + applicable NPA.</li><li><strong>Assistant Professor – General Medicine:</strong> Pay Level-11 + applicable NPA.</li><li><strong>Specialist Grade II:</strong> Pay Level-11 + applicable NPA.</li><li><strong>Assistant Editor:</strong> Pay Level-7.</li><li><strong>Assistant Public Prosecutor:</strong> Pay Level-10.</li><li><strong>Public Law Officer/District Litigation Officer/Law Officer:</strong> Pay Level-8.</li><li>Other allowances and benefits will be provided as per applicable government rules.</li></ul>`,
    content: `<p>The <strong>UPSC Recruitment 2026 for 212 Specialist, Assistant Professor and More Posts</strong> has been announced by the Union Public Service Commission (UPSC) under Advertisement No. 11/2026. This recruitment is for candidates with specialised qualifications in medical, legal, journalism and other professional fields. A total of 212 vacancies are available in different Central Government departments and offices.</p>`
  };
};

// Professional Compact Interactive FAQ Accordion
function FaqAccordion({ faqs = [], title = "Commonly asked questions" }) {
  const [openMap, setOpenMap] = useState({});

  if (!faqs || faqs.length === 0) return null;

  const toggle = (idx) => {
    setOpenMap((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const cleanLabel = (text, regex) => {
    if (!text) return '';
    return String(text).replace(regex, '').trim();
  };

  return (
    <div className="my-4 bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-2xs">
      {/* Header */}
      <div className="flex items-center gap-2 pb-2 mb-0.5 border-b border-slate-100">
        <div className="inline-flex items-center justify-center w-5 h-5 rounded bg-gradient-to-br from-amber-400 to-orange-500 text-white font-black text-[9px] shadow-2xs shrink-0 select-none">
          QA
        </div>
        <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
          {title}
        </h2>
      </div>

      {/* Accordion Questions List */}
      <div className="divide-y divide-slate-100">
        {faqs.map((faq, idx) => {
          const isOpen = Boolean(openMap[idx]);
          const questionText = cleanLabel(faq.question, /^(?:Q|Question)\s*[:.\-]\s*/i) || faq.question;
          const answerText = cleanLabel(faq.answer, /^(?:A|Ans|Answer)\s*[:.\-]\s*/i) || faq.answer;

          return (
            <div key={idx} className="transition-colors">
              <button
                type="button"
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
                className="w-full py-2 sm:py-2.5 flex items-center justify-between text-left group cursor-pointer gap-2.5 transition-colors"
              >
                <span className={`text-sm sm:text-base font-bold transition-colors leading-snug ${isOpen ? 'text-blue-600' : 'text-slate-900 group-hover:text-blue-600'}`}>
                  <span className="font-bold mr-1.5">Q:</span>
                  {questionText}
                </span>
                <span className="shrink-0 p-0.5 text-slate-400 group-hover:text-slate-700 transition-colors">
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600' : ''}`}
                  />
                </span>
              </button>

              {isOpen && (
                <div className="pb-2.5 sm:pb-3 pt-0 text-slate-700 text-sm sm:text-base leading-relaxed font-normal animate-in fade-in duration-150">
                  {/<[a-z][\s\S]*>/i.test(answerText) ? (
                    <div className="flex items-start gap-1.5">
                      <span className="font-bold text-slate-900 shrink-0 select-none">Ans:</span>
                      <div
                        className="article-raw-html flex-1 min-w-0 text-slate-700 text-sm sm:text-base leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: answerText }}
                      />
                    </div>
                  ) : (
                    <p className="whitespace-pre-line text-slate-700 text-sm sm:text-base leading-relaxed font-normal">
                      <span className="font-bold text-slate-900 mr-1.5 select-none">Ans:</span>
                      {answerText}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Collapsible Table of Contents strictly for Blog / Article pages (closed by default)
function BlogTableOfContents({ items = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeId, setActiveId] = useState('');

  if (!Array.isArray(items) || items.length === 0) return null;

  const handleSelectHeading = (id) => {
    setActiveId(id);
    if (typeof document === 'undefined') return;
    const targetEl = document.getElementById(id);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      aria-label="Table of Contents"
      className="mb-5 rounded-xl border border-slate-200/90 bg-white shadow-xs overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="blog-toc-panel"
        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 sm:px-4 sm:py-3 text-left transition-colors cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0b63b6]/30 ${isOpen ? 'bg-slate-50/90' : 'bg-slate-50/60 hover:bg-slate-100/70'
          }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-[#0b63b6]/10 text-[#0b63b6] border border-[#0b63b6]/15 flex items-center justify-center shrink-0">
            <List className="w-4 h-4" />
          </span>
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight">
              Table of Contents
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 tabular-nums">
              {items.length} {items.length === 1 ? 'Section' : 'Sections'}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200/90 text-xs font-bold text-[#0b63b6] shadow-2xs shrink-0">
          <span>{isOpen ? 'Hide' : 'Show'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-300 ease-out ${isOpen ? 'rotate-180' : 'rotate-0'
              }`}
          />
        </span>
      </button>

      <div
        id="blog-toc-panel"
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-slate-200/80 bg-white p-2.5 sm:p-3.5">
            <nav aria-label="Article sections">
              <ol className="grid grid-cols-1 gap-1">
                {items.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectHeading(item.id)}
                        className={`group w-full text-left flex items-center gap-2.5 px-2.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-[13px] transition-all duration-150 cursor-pointer ${isActive
                          ? 'bg-blue-50/90 text-[#0b63b6] font-bold border border-blue-200/80 shadow-2xs'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-[#0b63b6] border border-transparent font-medium'
                          }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 rounded-md text-[10.5px] font-bold tabular-nums shrink-0 transition-colors ${isActive
                            ? 'bg-[#0b63b6] text-white'
                            : 'bg-slate-100 text-slate-600 group-hover:bg-[#0b63b6] group-hover:text-white'
                            }`}
                        >
                          {String(item.index).padStart(2, '0')}
                        </span>
                        <span className="flex-1 min-w-0 truncate leading-snug">
                          {item.title}
                        </span>
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 transition-all duration-150 ${isActive
                            ? 'text-[#0b63b6] translate-x-0.5 opacity-100'
                            : 'text-slate-300 group-hover:text-[#0b63b6] group-hover:translate-x-0.5'
                            }`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function SingleArticlePage({ initialData = null }) {
  const params = useParams();
  const pathname = usePathname() || '';
  const slug = params?.slug || '';

  const [article, setArticle] = useState(() => (initialData ? formatArticleData(initialData, initialData.type || '', typeof window !== 'undefined' ? window.location.pathname : '') : null));
  const [expiringJobs, setExpiringJobs] = useState([]);
  const [relatedJobs, setRelatedJobs] = useState([]);
  const [expiringCount, setExpiringCount] = useState(0);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [sidebarTab, setSidebarTab] = useState('expiring'); // 'expiring' or 'mcq'
  const [loading, setLoading] = useState(() => !initialData);
  const [isBannerLoaded, setIsBannerLoaded] = useState(false);
  const [showLeftAd, setShowLeftAd] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isAuthorBioExpanded, setIsAuthorBioExpanded] = useState(false);
  const [expandedJobIntroKey, setExpandedJobIntroKey] = useState(null);
  const [unlockedUrls, setUnlockedUrls] = useState({});
  const [isDailyUnlocked, setIsDailyUnlocked] = useState(false);
  const [internalLinkModal, setInternalLinkModal] = useState({
    isOpen: false,
    targetUrl: '',
    targetWindow: '_self',
  });

  // Sync daily IP/local unlock status on mount
  useEffect(() => {
    if (isDailyPopupUnlocked()) {
      setIsDailyUnlocked(true);
    }
    syncDailyPopupWithServer().then((unlocked) => {
      if (unlocked) setIsDailyUnlocked(true);
    });
  }, []);

  // Popup opens every time when user clicks link; WhatsApp redirect behaviour frequency is handled inside modal
  const isUrlUnlocked = (url) => false;

  // Reset banner loaded status when article image changes
  useEffect(() => {
    setIsBannerLoaded(false);
  }, [article?.image]);

  // Protect raw HTML links from displaying target URL preview on hover before the countdown timer
  useEffect(() => {
    const rawContainers = document.querySelectorAll('.article-raw-html');
    if (!rawContainers || rawContainers.length === 0) return;

    rawContainers.forEach((container) => {
      const links = container.querySelectorAll('a');
      links.forEach((a) => {
        const href = a.getAttribute('href') || a.getAttribute('data-href');
        if (!href || href === '#' || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
          return;
        }

        if (
          href.includes('whatsapp.com/channel') ||
          href.includes('t.me/educationmastersin') ||
          href.includes('api.whatsapp.com/send') ||
          href.includes('facebook.com/educationmastersindia')
        ) {
          return;
        }

        if (isUrlUnlocked(href)) {
          a.setAttribute('href', href);
          a.removeAttribute('data-href');
          a.removeAttribute('role');
          a.removeAttribute('tabindex');
        } else {
          a.setAttribute('data-href', href);
          a.removeAttribute('href');
          a.setAttribute('role', 'button');
          a.setAttribute('tabindex', '0');
          a.style.cursor = 'pointer';
        }
      });
    });
  }, [article?.content, article?.resultDetails, unlockedUrls, isDailyUnlocked]);

  const handleArticleContentClick = (e) => {
    const link = e.target.closest('a') || e.target.closest('[role="button"][data-href]');
    if (!link) return;

    const href = link.getAttribute('data-href') || link.getAttribute('href');
    if (!href || href === '#' || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }

    // Never intercept channel join links, share buttons, top breadcrumbs, or byline author
    if (
      link.closest('nav') ||
      link.closest('.share-buttons') ||
      link.closest('[data-no-interception]') ||
      link.getAttribute('data-no-interception') ||
      href.includes('whatsapp.com/channel') ||
      href.includes('t.me/educationmastersin') ||
      href.includes('api.whatsapp.com/send') ||
      href.includes('facebook.com/educationmastersindia')
    ) {
      return;
    }

    // Check if clicked inside text editor raw HTML, highlights table, overview table, or article body
    const isInsideArticleContent = Boolean(
      link.closest('.article-raw-html') ||
      link.closest('.article-content-body') ||
      link.closest('table') ||
      link.closest('.overflow-x-auto')
    );

    if (isInsideArticleContent) {
      if (isUrlUnlocked(href)) {
        // Link already unlocked today; open link directly
        window.open(href, link.getAttribute('target') || '_blank');
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      setInternalLinkModal({
        isOpen: true,
        targetUrl: href,
        targetWindow: link.getAttribute('target') || '_blank',
      });
    }
  };

  const isJobPage = pathname.startsWith('/job') || article?.isJob;
  const isAdmitCardPage = pathname.startsWith('/admit-card') || article?.isAdmitCard || article?.category?.toLowerCase().includes('admit');
  const isResultPage = (!isAdmitCardPage && (pathname.startsWith('/result') || article?.isResult || article?.category?.toLowerCase().includes('result')));
  const isBlogOnlyPage = Boolean(
    article &&
    !isJobPage &&
    !isAdmitCardPage &&
    !isResultPage &&
    !article.isJob &&
    !article.isAdmitCard &&
    !article.isResult
  );

  const rawArticleContent = article?.content || '';
  const blogTocData = useMemo(
    () =>
      isBlogOnlyPage && rawArticleContent
        ? buildBlogTocData(rawArticleContent)
        : { html: rawArticleContent, items: [] },
    [isBlogOnlyPage, rawArticleContent]
  );

  const fetchSidebarJobs = async () => {
    try {
      setSidebarLoading(true);
      const res = await fetch(`${API_BASE}/jobs/expiring-soon?limit=6`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const formatted = data.data.map((item, idx) => ({
          id: item._id || idx,
          title: cleanHTML(item.title),
          slug: item.slug || `job-${idx}`,
          lastDate: formatDate(item.app_ends || item.dates?.last_date),
          category: 'Jobs',
          image: getImageUrl(item.featured_media, '/logo.webp')
        }));
        setExpiringJobs(formatted);
        setExpiringCount(data.total || data.count || formatted.length);
      } else {
        // When no jobs are expiring in the next 30 days, load real published jobs from database
        const fallbackRes = await fetch(`${API_BASE}/jobs?status=publish&limit=6`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
        });
        const fallbackData = await fallbackRes.json();
        if (fallbackData.success && Array.isArray(fallbackData.data) && fallbackData.data.length > 0) {
          const formatted = fallbackData.data.map((item, idx) => ({
            id: item._id || idx,
            title: cleanHTML(item.title),
            slug: item.slug || `job-${idx}`,
            lastDate: formatDate(item.app_ends || item.dates?.last_date),
            category: 'Jobs',
            image: getImageUrl(item.featured_media, '/logo.webp')
          }));
          setExpiringJobs(formatted);
          setExpiringCount(0); // 0 indicates showing latest jobs
        } else {
          setExpiringJobs([]);
          setExpiringCount(0);
        }
      }
    } catch (err) {
      console.error('Sidebar fetch error:', err);
      try {
        const fallbackRes = await fetch(`${API_BASE}/jobs?status=publish&limit=6`, {
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
        });
        const fallbackData = await fallbackRes.json();
        if (fallbackData.success && Array.isArray(fallbackData.data) && fallbackData.data.length > 0) {
          const formatted = fallbackData.data.map((item, idx) => ({
            id: item._id || idx,
            title: cleanHTML(item.title),
            slug: item.slug || `job-${idx}`,
            lastDate: formatDate(item.app_ends || item.dates?.last_date),
            category: 'Jobs',
            image: getImageUrl(item.featured_media, '/logo.webp')
          }));
          setExpiringJobs(formatted);
          setExpiringCount(0);
        } else {
          setExpiringJobs([]);
        }
      } catch (fbErr) {
        setExpiringJobs([]);
      }
    } finally {
      setSidebarLoading(false);
    }
  };

  const fetchRelatedJobs = async () => {
    try {
      const res = await fetch(`${API_BASE}/jobs?status=publish&limit=6`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', Pragma: 'no-cache' },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const formatted = data.data.map((item, idx) => ({
          id: item._id || idx,
          title: cleanHTML(item.title),
          slug: item.slug || `job-${idx}`,
          lastDate: formatDate(item.app_ends || item.dates?.last_date),
          category: 'Jobs',
          image: getImageUrl(item.featured_media, '/logo.webp')
        }));
        setRelatedJobs(formatted);
      } else {
        setRelatedJobs([]);
      }
    } catch (err) {
      console.error('Related jobs fetch error:', err);
      setRelatedJobs([]);
    }
  };

  const fetchArticleData = async (articleSlug) => {
    setLoading(true);
    try {
      fetchSidebarJobs();
      fetchRelatedJobs();

      // 1. If on /result route, try Result endpoint first
      if (pathname.startsWith('/result')) {
        const resRes = await fetch(`${API_BASE}/results/${articleSlug}`, { cache: 'no-store' });
        const dataRes = await resRes.json();
        if (dataRes.success && dataRes.data) {
          setArticle(formatArticleData(dataRes.data, 'result', pathname));
          setLoading(false);
          return;
        }
      }

      // 2. If on /admit-card route, try Admit Card endpoint first
      if (pathname.startsWith('/admit-card')) {
        const resAC = await fetch(`${API_BASE}/admit-cards/${articleSlug}`, { cache: 'no-store' });
        const dataAC = await resAC.json();
        if (dataAC.success && dataAC.data) {
          setArticle(formatArticleData(dataAC.data, 'admit-card', pathname));
          setLoading(false);
          return;
        }
      }

      // 3. Fallback / Standard: Check /blogs
      const res = await fetch(`${API_BASE}/blogs/${articleSlug}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data) {
        setArticle(formatArticleData(data.data, 'blog', pathname));
        setLoading(false);
        return;
      }

      // 4. Check /jobs
      const resJob = await fetch(`${API_BASE}/jobs/${articleSlug}`, { cache: 'no-store' });
      const dataJob = await resJob.json();
      if (dataJob.success && dataJob.data) {
        setArticle(formatArticleData(dataJob.data, 'job', pathname));
        setLoading(false);
        return;
      }

      // 5. Cross check result if not visited via /result
      if (!pathname.startsWith('/result')) {
        const resRes = await fetch(`${API_BASE}/results/${articleSlug}`, { cache: 'no-store' });
        const dataRes = await resRes.json();
        if (dataRes.success && dataRes.data) {
          setArticle(formatArticleData(dataRes.data, 'result', pathname));
          setLoading(false);
          return;
        }
      }

      // 6. Cross check admit card if not visited via /admit-card
      if (!pathname.startsWith('/admit-card')) {
        const resAC = await fetch(`${API_BASE}/admit-cards/${articleSlug}`, { cache: 'no-store' });
        const dataAC = await resAC.json();
        if (dataAC.success && dataAC.data) {
          setArticle(formatArticleData(dataAC.data, 'admit-card', pathname));
          setLoading(false);
          return;
        }
      }

      // 7. Check /syllabus endpoint
      const resSyl = await fetch(`${API_BASE}/syllabus/${articleSlug}`, { cache: 'no-store' });
      const dataSyl = await resSyl.json();
      if (dataSyl.success && dataSyl.data) {
        setArticle(formatArticleData(dataSyl.data, 'syllabus', pathname));
        setLoading(false);
        return;
      }

      // If not found in any endpoint, trigger notFound
      notFound();
    } catch (err) {
      console.error('Fetch article error:', err);
      notFound();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    if (initialData) {
      const formatted = formatArticleData(initialData, initialData.type || '', pathname);
      setArticle(formatted);
      setLoading(false);
      fetchSidebarJobs();
      fetchRelatedJobs();
    } else if (slug) {
      fetchArticleData(slug);
    } else {
      setLoading(false);
    }
  }, [slug, pathname, initialData]);

  // Dynamically update page Title, Meta Description & Keywords
  useEffect(() => {
    if (article && typeof document !== 'undefined') {
      const rawTitle = article.title || article.metadata?.m_title;
      const statusNormalized = String(article.status || 'publish').toLowerCase().trim();
      const isPublished = ['publish', 'published', 'active'].includes(statusNormalized);

      if (rawTitle) {
        const cleanDocTitle = String(rawTitle)
          .replace(/\s*(?:\||-|—|–)\s*Education\s*Masters\s*$/i, '')
          .trim();
        document.title = isPublished
          ? cleanDocTitle
          : `[PREVIEW] ${cleanDocTitle}`;
      }

      // Handle robots tag for preview pages (strictly noindex, nofollow for pending/drafts)
      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (!isPublished) {
        if (!robotsMeta) {
          robotsMeta = document.createElement('meta');
          robotsMeta.name = 'robots';
          document.head.appendChild(robotsMeta);
        }
        robotsMeta.content = 'noindex, nofollow';
      } else if (robotsMeta && robotsMeta.content === 'noindex, nofollow') {
        robotsMeta.content = 'index, follow';
      }

      if (article.metadata?.m_desc) {
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.name = 'description';
          document.head.appendChild(metaDesc);
        }
        metaDesc.content = article.metadata.m_desc;
      }
      if (article.metadata?.m_keys) {
        let metaKeys = document.querySelector('meta[name="keywords"]');
        if (!metaKeys) {
          metaKeys = document.createElement('meta');
          metaKeys.name = 'keywords';
          document.head.appendChild(metaKeys);
        }
        metaKeys.content = article.metadata.m_keys;
      }
    }
  }, [article]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const [currentUrl, setCurrentUrl] = useState(() => (pathname ? `https://educationmasters.in${pathname}` : 'https://educationmasters.in'));

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentUrl(window.location.href);
    }
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800 font-sans">
      {/* Global CSS overrides for clean HTML rendering */}
      <style>{`
        .article-raw-html {
          width: 100% !important;
          max-width: 100% !important;
          word-break: break-word;
          overflow-wrap: break-word;
        }
        .article-raw-html p:empty,
        .article-raw-html p:has(br:only-child) {
          display: none;
        }
        .article-raw-html strong,
        .article-raw-html b {
          font-weight: 700 !important;
          color: #0f172a !important;
        }
        .article-raw-html .article-table-wrap {
          width: 100% !important;
          margin: 1.35rem 0 1.65rem !important;
          border-radius: 0.75rem !important;
          border: 1px solid rgba(203, 213, 225, 0.95) !important;
          background-color: #ffffff !important;
          overflow: hidden !important;
          box-shadow: 0 1px 3px 0 rgba(15, 23, 42, 0.05) !important;
        }
        .article-raw-html .article-table-scroll {
          width: 100% !important;
          overflow-x: auto !important;
        }
        .article-raw-html figure.table {
          width: 100% !important;
          margin: 1.35rem 0 1.65rem !important;
        }
        .article-raw-html table {
          display: table !important;
          width: 100% !important;
          max-width: 100% !important;
          border-collapse: separate !important;
          border-spacing: 0 !important;
          margin: 1.35rem 0 1.65rem !important;
          font-size: 0.875rem !important;
          border: 1px solid rgba(203, 213, 225, 0.95) !important;
          border-radius: 0.75rem !important;
          background-color: #ffffff !important;
          overflow: hidden !important;
          box-shadow: 0 1px 3px 0 rgba(15, 23, 42, 0.05) !important;
        }
        .article-raw-html .article-table-wrap table {
          border: none !important;
          border-radius: 0 !important;
          border-collapse: collapse !important;
          margin: 0 !important;
          box-shadow: none !important;
        }
        .article-raw-html td {
          padding: 0.72rem 1rem !important;
          font-size: 0.875rem !important;
          color: #1e293b !important;
          font-weight: 500 !important;
          line-height: 1.55 !important;
          text-align: left !important;
          vertical-align: middle !important;
          border: none !important;
          border-bottom: 1px solid #e2e8f0 !important;
          border-right: 1px solid #e2e8f0 !important;
          background-color: #ffffff !important;
          transition: background-color 0.15s ease;
        }
        .article-raw-html tbody tr td:first-child,
        .article-raw-html tr td:first-child {
          font-weight: 600 !important;
          color: #0f172a !important;
        }
        .article-raw-html tbody tr td:last-child,
        .article-raw-html td:last-child {
          border-right: none !important;
        }
        .article-raw-html tbody tr:last-child td,
        .article-raw-html tr:last-child td {
          border-bottom: none !important;
        }
        .article-raw-html tbody tr:nth-child(odd) td {
          background-color: #ffffff !important;
        }
        .article-raw-html tbody tr:nth-child(even) td {
          background-color: rgba(248, 250, 252, 0.78) !important;
        }
        .article-raw-html tbody tr:hover td {
          background-color: rgba(239, 246, 255, 0.45) !important;
        }
        .article-raw-html table thead tr th,
        .article-raw-html table thead tr td,
        .article-raw-html table > tbody > tr:first-child > th,
        .article-raw-html table > tr:first-child > th,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child > td,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tr:first-child > td {
          background-color: #0b63b6 !important;
          color: #ffffff !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.04em !important;
          font-size: 0.75rem !important;
          padding: 0.78rem 1rem !important;
          text-align: left !important;
          vertical-align: middle !important;
          border: none !important;
          border-bottom: 1px solid rgba(203, 213, 225, 0.95) !important;
          border-right: 1px solid rgba(255, 255, 255, 0.22) !important;
          line-height: 1.35 !important;
        }
        .article-raw-html table thead *,
        .article-raw-html table > tbody > tr:first-child > th *,
        .article-raw-html table > tr:first-child > th *,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child *,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tr:first-child * {
          color: #ffffff !important;
          font-weight: 700 !important;
          font-size: 0.75rem !important;
          text-transform: uppercase !important;
          letter-spacing: 0.04em !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        .article-raw-html table thead th:last-child,
        .article-raw-html table thead td:last-child,
        .article-raw-html table > tbody > tr:first-child > th:last-child,
        .article-raw-html table > tr:first-child > th:last-child,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child > td:last-child,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tr:first-child > td:last-child {
          border-right: none !important;
        }
        .article-raw-html table thead tr:hover th,
        .article-raw-html table thead tr:hover td,
        .article-raw-html table > tbody > tr:first-child:hover > th,
        .article-raw-html table > tr:first-child:hover > th,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child:hover > td,
        .article-raw-html table:not(:has(thead)):not(:has(th)) > tr:first-child:hover > td {
          background-color: #0b63b6 !important;
          color: #ffffff !important;
        }
        .article-raw-html table tbody tr:not(:first-child) th {
          background-color: #f8fafc !important;
          color: #0f172a !important;
          font-weight: 600 !important;
          font-size: 0.875rem !important;
          padding: 0.72rem 1rem !important;
          text-align: left !important;
          border: none !important;
          border-bottom: 1px solid #e2e8f0 !important;
          border-right: 1px solid #e2e8f0 !important;
        }
        .article-raw-html table td p,
        .article-raw-html table th p {
          margin: 0 !important;
          padding: 0 !important;
          font-size: inherit !important;
          line-height: inherit !important;
          color: inherit !important;
        }
        .article-raw-html ul {
          list-style-type: disc !important;
          padding-left: 1.4rem !important;
          margin-top: 0.55rem !important;
          margin-bottom: 1.1rem !important;
        }
        .article-raw-html ol {
          list-style-type: decimal !important;
          padding-left: 1.4rem !important;
          margin-top: 0.55rem !important;
          margin-bottom: 1.1rem !important;
        }
        .article-raw-html li {
          margin-bottom: 0.42rem !important;
          line-height: 1.65 !important;
          color: #334155 !important;
        }
        .article-raw-html a {
          color: #2563eb !important;
          text-decoration: underline !important;
          font-weight: 500 !important;
        }
        .article-raw-html blockquote {
          border-left: 3px solid #0b63b6 !important;
          background-color: #f8fafc !important;
          padding: 0.75rem 1rem !important;
          margin: 1.25rem 0 !important;
          border-radius: 0 0.5rem 0.5rem 0 !important;
          color: #334155 !important;
        }
        .article-raw-html h2 {
          font-size: clamp(1.325rem, 2vw, 1.55rem) !important;
          font-weight: 800 !important;
          color: #0f172a !important;
          line-height: 1.32 !important;
          letter-spacing: -0.015em !important;
          margin-top: 2rem !important;
          margin-bottom: 0.9rem !important;
          padding: 0.1rem 0 0.1rem 0.85rem !important;
          border-left: 4px solid #0b63b6 !important;
          scroll-margin-top: 5.5rem !important;
        }
        .article-raw-html h2:first-child {
          margin-top: 0.35rem !important;
        }
        .article-raw-html h3 {
          font-size: clamp(1.1rem, 1.45vw, 1.24rem) !important;
          font-weight: 700 !important;
          color: #0f172a !important;
          line-height: 1.38 !important;
          letter-spacing: -0.01em !important;
          margin-top: 1.5rem !important;
          margin-bottom: 0.6rem !important;
        }
        .article-raw-html h4 {
          font-size: 1.03125rem !important;
          font-weight: 700 !important;
          color: #1e293b !important;
          line-height: 1.42 !important;
          margin-top: 1.15rem !important;
          margin-bottom: 0.45rem !important;
        }
        .article-raw-html h2 *,
        .article-raw-html h3 *,
        .article-raw-html h4 * {
          font-size: inherit !important;
          font-weight: inherit !important;
          color: inherit !important;
          line-height: inherit !important;
        }
        .article-raw-html p {
          width: 100% !important;
          max-width: 100% !important;
          margin-bottom: 0.85rem !important;
          line-height: 1.72 !important;
          color: #334155 !important;
          text-align: justify !important;
          text-justify: inter-word !important;
          hyphens: auto;
          -webkit-hyphens: auto;
        }
        @media (min-width: 640px) {
          .article-raw-html p {
            text-align: left !important;
          }
        }
        .article-raw-html div,
        .article-raw-html span {
          max-width: 100% !important;
        }
        .article-raw-html img {
          max-width: 100% !important;
          height: auto !important;
          display: block !important;
          margin: 1.25rem auto !important;
          border-radius: 0.5rem !important;
          background-color: #f1f5f9;
          min-height: 140px;
        }
      `}</style>

      <Header />

      {/* ================= ADMIN PREVIEW MODE BANNER ================= */}
      {article && !['publish', 'published', 'active'].includes(String(article.status || 'publish').toLowerCase().trim()) && (
        <aside
          aria-label="Admin Preview Mode Banner"
          className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 px-4 py-2.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 border-b border-amber-600 shadow-md sticky top-0 z-50 select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="bg-slate-950 text-amber-300 text-[10px] uppercase font-black px-2 py-0.5 rounded tracking-wider shrink-0 shadow-xs">
              Preview Mode
            </span>
            <span className="truncate">
              This post is currently <strong className="uppercase underline decoration-slate-900/40">{article.status || 'Pending'}</strong>. Only logged-in portal staff can view this preview. It is hidden from the public and excluded from search indexing.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono font-bold bg-slate-950/10 px-2 py-0.5 rounded border border-slate-950/15">
              robots: noindex, nofollow
            </span>
          </div>
        </aside>
      )}

      <LiveTicker />

      {/* Main Page Container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 md:py-6">

        {/* 3-Column Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* ================= LEFT SKYSCRAPER AD CONTAINER ================= */}
          {showLeftAd && (
            <aside className="hidden xl:block xl:col-span-2 sticky top-20 self-start z-10">
              <DynamicAdSlot slotKey="article_left_skyscraper" dimensions="160 x 400" minHeight="400px" className="w-[160px] h-[400px] mx-auto">
                <div className="w-[160px] h-[400px] mx-auto bg-slate-900 text-white rounded overflow-hidden shadow-sm relative group flex flex-col justify-between">
                  <div className="p-2.5 text-center border-b border-slate-800">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">Sponsored Ad</span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between text-center">
                    <p className="text-xs font-semibold leading-snug text-slate-100">
                      Latest Government Exam & Career Updates 2026
                    </p>
                    <div className="w-full flex-1 my-3 bg-gradient-to-b from-blue-950 to-slate-900 rounded flex items-center justify-center border border-blue-900/50 p-2.5">
                      <span className="text-[11px] text-blue-200 font-medium leading-tight">100% Verified Job Alerts & Preparation</span>
                    </div>
                    <a
                      href="https://educationmasters.in"
                      target="_blank"
                      rel="noreferrer"
                      className="block bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 px-2 rounded transition"
                    >
                      Explore Updates
                    </a>
                  </div>
                </div>
              </DynamicAdSlot>
            </aside>
          )}

          {/* ================= CENTER MAIN ARTICLE CONTENT ================= */}
          <section className={`col-span-1 lg:col-span-8 ${showLeftAd ? 'xl:col-span-7' : 'xl:col-span-7'} space-y-4`}>

            {/* Top Breadcrumb Links */}
            <nav className="flex items-center space-x-1.5 text-xs text-slate-500 mb-2 overflow-x-auto whitespace-nowrap scrollbar-none [&::-webkit-scrollbar]:hidden">
              <Link href="/" className="hover:text-blue-600 font-normal">Home</Link>
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              {isJobPage ? (
                <Link href="/jobs" className="hover:text-blue-600 font-normal">Jobs</Link>
              ) : isAdmitCardPage ? (
                <Link href="/admit-cards" className="hover:text-blue-600 font-normal">Admit Cards</Link>
              ) : isResultPage ? (
                <Link href="/results" className="hover:text-blue-600 font-normal">Results</Link>
              ) : article?.categorySlug ? (
                <Link href={`/category/${article.categorySlug}`} className="hover:text-blue-600 font-normal">
                  {article.category || 'Articles'}
                </Link>
              ) : (
                <Link href="/category/articles" className="hover:text-blue-600 font-normal">Articles</Link>
              )}
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="text-slate-600 font-normal truncate max-w-[400px]">
                {article?.title || 'Notification Details'}
              </span>
            </nav>

            {/* Top Ad Banner Space (After Breadcrumbs, Before Article Content - Max 800px Width, 115px Height) */}
            <div className="w-full my-3">
              <DynamicAdSlot
                slotKey="article_top_banner"
                dimensions="800 x 115"
                formatName="Top Banner (After Breadcrumbs)"
                minHeight="115px"
                className="w-full min-h-[115px]"
              >
                {/* Default Native Fallback Banner */}
                <div className="w-full h-[115px] bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl px-4 sm:px-6 flex items-center justify-between gap-4 shadow-sm border border-blue-900/50 hover:border-blue-700/60 transition group overflow-hidden relative">
                  <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 z-10">
                    <div className="w-12 h-12 bg-blue-600 text-white font-bold rounded-xl flex items-center justify-center text-xl shadow-xs shrink-0 group-hover:scale-105 transition-transform">
                      ⚡
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-amber-400 tracking-wider uppercase bg-amber-400/15 px-2 py-0.5 rounded-sm">
                          Sponsored Alert
                        </span>
                        <span className="text-xs text-blue-200 hidden sm:inline font-medium">Top Career Opportunity</span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-white truncate leading-tight mt-1">
                        Prepare for Upcoming Govt &amp; Central Exams 2026
                      </h4>
                      <p className="text-xs text-slate-300 hidden md:block truncate mt-1">
                        Access 1000+ daily mock tests, verified syllabus &amp; immediate cut-off analysis.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/mock-tests"
                    className="shrink-0 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs sm:text-sm font-bold px-4 py-2.5 sm:px-5 sm:py-2.5 rounded-lg shadow-xs transition whitespace-nowrap text-center cursor-pointer z-10"
                  >
                    Free Practice &rarr;
                  </Link>

                  {/* Subtle Background Accent */}
                  <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-600/10 to-transparent pointer-events-none" />
                </div>
              </DynamicAdSlot>
            </div>

            {loading ? (
              <div className="space-y-4 sm:space-y-5 animate-pulse" aria-busy="true" aria-label="Loading article content">
                {/* 1. Title Skeleton */}
                <div className="space-y-2">
                  <div className="h-7 sm:h-8 bg-slate-200/80 rounded-md w-11/12" />
                  <div className="h-7 sm:h-8 bg-slate-200/80 rounded-md w-3/5" />
                </div>

                {/* 2. Byline Meta Skeleton */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 py-1">
                  <div className="h-4 bg-slate-200/70 rounded w-28" />
                  <div className="h-4 bg-slate-200/70 rounded w-20" />
                  <div className="h-4 bg-slate-200/70 rounded w-32" />
                </div>

                {/* 3. Disclaimer Box Skeleton */}
                <div className="hidden sm:block h-14 bg-amber-50/70 border border-amber-200/60 rounded-lg w-full" />

                {/* 4. Featured Banner Image Skeleton (Matches exact banner aspect ratio & height) */}
                <div className="w-full aspect-[16/9] sm:aspect-[21/9] md:aspect-[2/1] max-h-[460px] min-h-[170px] sm:min-h-[260px] md:min-h-[320px] bg-slate-200/80 rounded-xl border border-slate-200" />

                {/* 5. Social Share Bar Skeleton */}
                <div className="h-11 bg-slate-100/90 border border-slate-200/60 rounded-lg w-full flex items-center px-3 gap-2">
                  <div className="h-6 w-16 bg-slate-200 rounded-full" />
                  <div className="h-6 w-20 bg-slate-200 rounded-full" />
                  <div className="h-6 w-20 bg-slate-200 rounded-full" />
                </div>

                {/* 6. Overview Table / Content Skeleton */}
                <div className="space-y-3 pt-2">
                  <div className="h-6 bg-slate-200/80 rounded w-48" />
                  <div className="border border-slate-200 rounded-md p-4 space-y-3 bg-slate-50/50">
                    <div className="h-4 bg-slate-200/70 rounded w-full" />
                    <div className="h-4 bg-slate-200/70 rounded w-5/6" />
                    <div className="h-4 bg-slate-200/70 rounded w-4/6" />
                    <div className="h-4 bg-slate-200/70 rounded w-full" />
                  </div>
                </div>

                {/* 7. Article Body Lines */}
                <div className="space-y-2.5 pt-3">
                  <div className="h-4 bg-slate-200/60 rounded w-full" />
                  <div className="h-4 bg-slate-200/60 rounded w-11/12" />
                  <div className="h-4 bg-slate-200/60 rounded w-full" />
                  <div className="h-4 bg-slate-200/60 rounded w-4/5" />
                  <div className="h-4 bg-slate-200/60 rounded w-full" />
                  <div className="h-4 bg-slate-200/60 rounded w-3/4" />
                </div>
              </div>
            ) : article ? (
              <article className="space-y-3 sm:space-y-4 md:space-y-3" onClick={handleArticleContentClick}>

                {/* 2. Article Main Title */}
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 leading-snug sm:leading-tight" title={article.title}>
                  {article.title}
                </h1>

                {/* 3. Byline Meta: Mobile View (< sm) */}
                <div className="sm:hidden flex flex-col gap-2 py-1 text-xs border-b border-slate-100 pb-2.5">
                  {/* Top Row: Author & Posted Date (Left), Last Date / Deadline Badge (Right) */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-slate-600 min-w-0">
                      <span className="shrink-0 text-slate-400">By</span>
                      <Link
                        href={`/author/${encodeURIComponent(
                          (typeof article.author === 'object'
                            ? article.author.slug || article.author.nicename || article.author.name
                            : article.author) || 'DigitalDeepak'
                        )}`}
                        className="font-bold text-slate-900 hover:text-blue-600 transition truncate max-w-[130px]"
                        title={typeof article.author === 'object' ? article.author.name : article.author}
                      >
                        {typeof article.author === 'object' ? article.author.name : article.author}
                      </Link>
                      <span className="text-slate-300">•</span>
                      <span className="shrink-0 text-slate-500">{article.date}</span>
                    </div>

                    {article.lastDate && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 shrink-0">
                        <Clock className="w-3 h-3 text-rose-500 shrink-0" />
                        <span>{isJobPage ? 'Last Date:' : 'Status:'} {article.lastDate}</span>
                      </span>
                    )}
                  </div>

                  {/* Bottom Row: Department / Category & State Badge */}
                  <div className="flex items-center justify-between gap-2 min-w-0 text-[11.5px]">
                    <div className="flex items-center gap-1 min-w-0 flex-1">
                      <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-slate-400 shrink-0">In</span>
                      {isJobPage ? (
                        <DepartmentLink
                          job={article}
                          showInPrefix={false}
                          className="text-slate-900 font-bold hover:text-blue-600 transition truncate"
                          maxWidth="max-w-[260px]"
                          style={{ maxWidth: '100%' }}
                        />
                      ) : (
                        <span className="inline-flex items-center truncate text-slate-900 font-bold">
                          {isAdmitCardPage ? (
                            <Link href="/admit-cards" className="hover:text-blue-600 transition">
                              Admit Card
                            </Link>
                          ) : isResultPage ? (
                            <Link href="/results" className="hover:text-blue-600 transition">
                              Result
                            </Link>
                          ) : (
                            <Link href={article.categorySlug ? `/category/${article.categorySlug}` : '/category/articles'} className="hover:text-blue-600 transition truncate">
                              {(typeof article.category === 'object' ? article.category.name : article.category) || 'Articles'}
                            </Link>
                          )}
                        </span>
                      )}
                    </div>

                    {article.state && !isPlaceholderString(article.state) && (
                      <span className="shrink-0 text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                        <StateLink state={article.state} dept={article.dept} fallback={article.state} />
                      </span>
                    )}
                  </div>
                </div>

                {/* 3. Byline Meta: Desktop View (>= sm) */}
                <div className="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600 font-normal">
                  <span className="inline-flex items-center">
                    By&nbsp;
                    <Link
                      href={`/author/${encodeURIComponent(
                        (typeof article.author === 'object'
                          ? article.author.slug || article.author.nicename || article.author.name
                          : article.author) || 'DigitalDeepak'
                      )}`}
                      className="font-bold text-slate-900 hover:text-blue-600 hover:underline transition"
                      title={typeof article.author === 'object' ? article.author.name : article.author}
                    >
                      {typeof article.author === 'object' ? article.author.name : article.author}
                    </Link>
                  </span>

                  <span className="text-slate-300 select-none">•</span>

                  {isJobPage ? (
                    <DepartmentLink
                      job={article}
                      showInPrefix={true}
                      prefixText="In "
                      className="text-slate-900 font-bold hover:text-blue-600 hover:underline transition"
                      maxWidth="max-w-[240px] md:max-w-[320px] lg:max-w-[380px]"
                      style={{ maxWidth: '380px' }}
                    />
                  ) : (
                    <span className="inline-flex items-center">
                      In&nbsp;
                      {isAdmitCardPage ? (
                        <Link href="/admit-cards" className="text-slate-900 font-bold hover:text-blue-600 hover:underline transition">
                          Admit Card
                        </Link>
                      ) : isResultPage ? (
                        <Link href="/results" className="text-slate-900 font-bold hover:text-blue-600 hover:underline transition">
                          Result
                        </Link>
                      ) : (
                        <Link href={article.categorySlug ? `/category/${article.categorySlug}` : '/category/articles'} className="text-slate-900 font-bold hover:text-blue-600 hover:underline transition">
                          {(typeof article.category === 'object' ? article.category.name : article.category) || 'Articles'}
                        </Link>
                      )}
                    </span>
                  )}

                  <span className="text-slate-300 select-none">•</span>

                  <span className="inline-flex items-center whitespace-nowrap">
                    Posted:&nbsp;<strong className="font-bold text-slate-900">{article.date}</strong>
                  </span>

                  {article.lastDate && (
                    <>
                      <span className="text-slate-300 select-none">•</span>
                      <span className="inline-flex items-center whitespace-nowrap">
                        {isJobPage ? 'Last Date:' : 'Status:'}&nbsp;<strong className="font-bold text-slate-900">{article.lastDate}</strong>
                      </span>
                    </>
                  )}

                  {article.state && !isPlaceholderString(article.state) && (
                    <>
                      <span className="text-slate-300 select-none">•</span>
                      <span className="inline-flex items-center whitespace-nowrap text-slate-700 font-medium">
                        <StateLink state={article.state} dept={article.dept} fallback={article.state} />
                      </span>
                    </>
                  )}
                </div>

                {/* 4. Official Disclaimer Box (Visible on desktop/tablet, placed at bottom on mobile responsiveness) */}
                {/* <div className="hidden sm:block w-full p-2.5 sm:p-3.5 bg-[#fef9ed] border border-[#f5dfb8] rounded-lg text-xs text-[#8a5314] leading-relaxed">
                  <strong className="font-semibold">Disclaimer:</strong> The content shown on this page related to government jobs, admit cards and results is either sourced from various internet portals or directly from official government websites. We do not claim any affiliation or authority over this content. It is solely for information providing purposes.
                </div> */}

                {/* 5. Featured Banner Image (if available) - Prevent cutting / no object-cover */}
                {article.image && (
                  <div className="w-full my-2 sm:my-3.5 relative overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 shadow-2xs flex items-center justify-center">
                    {/* Background Shimmer Placeholder while downloading */}
                    {!isBannerLoaded && (
                      <div
                        className="w-full aspect-[16/9] bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 animate-pulse pointer-events-none absolute inset-0"
                        aria-hidden="true"
                      />
                    )}
                    <img
                      src={article.image}
                      alt={article.title}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      onLoad={() => setIsBannerLoaded(true)}
                      title={article.title}
                      className="w-full h-auto max-h-[520px] object-contain relative z-10"
                      onError={(e) => {
                        setIsBannerLoaded(true);
                        if (!e.currentTarget.dataset.fallback) {
                          e.currentTarget.dataset.fallback = 'true';
                          e.currentTarget.src = '/logo.webp';
                        } else {
                          e.currentTarget.style.display = 'none';
                        }
                      }}
                    />
                  </div>
                )}

                {/* 6. Professional Social Share Bar (Icons expand on hover to show label) */}
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 py-1.5 sm:py-2.5 border-y border-slate-200/80 my-2 sm:my-3 bg-slate-50/60 px-2.5 sm:px-3 rounded-lg">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mr-1">Share:</span>

                    {/* WhatsApp */}
                    <a
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' ' + currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-8 px-2.5 bg-[#25D366] hover:bg-[#1eb956] text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Share on WhatsApp"
                    >
                      <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.157 4.228 4.228-1.157z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        WhatsApp
                      </span>
                    </a>

                    {/* Telegram */}
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(article.title)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-8 px-2.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Share on Telegram"
                    >
                      <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.942z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Telegram
                      </span>
                    </a>

                    {/* Facebook */}
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-8 px-2.5 bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Share on Facebook"
                    >
                      <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Facebook
                      </span>
                    </a>

                    {/* Twitter / X */}
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title + ' ' + currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-8 px-2.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Share on X / Twitter"
                    >
                      <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Twitter
                      </span>
                    </a>
                  </div>

                  {/* Copy Link Button */}
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="group inline-flex items-center justify-center h-8 px-2.5 bg-white hover:bg-slate-50 border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                    title={copiedLink ? 'Link Copied!' : 'Copy Link'}
                  >
                    {copiedLink ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-600 shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    )}
                    <span
                      className={`overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${copiedLink
                        ? 'max-w-24 opacity-100 ml-1.5 text-emerald-600 font-semibold'
                        : 'max-w-0 opacity-0 group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5'
                        }`}
                    >
                      {copiedLink ? 'Copied!' : 'Copy Link'}
                    </span>
                  </button>
                </div>

                {/* ========================================================================= */}
                {/* 7. DEDICATED RESULT & ADMIT CARD VIEW - MATCHING PRODUCTION SCREENSHOTS */}
                {/* ========================================================================= */}
                {(article.isResult || article.isAdmitCard) && article.resultDetails ? (
                  <div className="space-y-6 pt-2">

                    {/* SECTION 1: ABOUT [EXAM NAME] RESULT */}
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3 border-b border-slate-100 pb-2">
                        About {formatExamHeading(article.resultDetails.examName, article.isResult ? 'Result' : 'Admit Card')}
                      </h2>
                      {article.resultDetails.description ? (
                        <div
                          className="article-raw-html text-slate-700 text-base leading-relaxed space-y-3 font-normal"
                          dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(article.resultDetails.description) }}
                        />
                      ) : (
                        <p className="text-slate-700 text-base leading-relaxed">
                          {article.resultDetails.deptName} will release the {formatExamHeading(article.resultDetails.examName, article.isResult ? 'Result 2026' : 'Admit Card 2026')} for candidates who appeared in the examination process under {article.resultDetails.postName}.
                        </p>
                      )}
                    </div>

                    {/* SECTION 2: OVERVIEW TABLE */}
                    {(() => {
                      const hasOverviewData = (
                        isValidTableValue(article.resultDetails.examName) ||
                        isValidTableValue(article.resultDetails.deptName) ||
                        isValidTableValue(article.resultDetails.postName) ||
                        isValidTableValue(article.resultDetails.resultStatus) ||
                        isValidTableValue(article.resultDetails.examDate) ||
                        isValidTableValue(article.resultDetails.examTime) ||
                        isValidTableValue(article.resultDetails.examMode) ||
                        isValidTableValue(article.resultDetails.officialWebsite)
                      );
                      if (!hasOverviewData) return null;

                      return (
                        <div className="pt-2">
                          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
                            {formatExamHeading(article.resultDetails.examName, article.isResult ? 'Result' : 'Admit Card')} – Overview
                          </h2>
                          <div className="overflow-x-auto border border-slate-200 rounded-md shadow-2xs">
                            <table className="w-full text-xs sm:text-sm text-left border-collapse">
                              <tbody className="divide-y divide-slate-200 bg-white">
                                {isValidTableValue(article.resultDetails.examName) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 w-1/3 sm:w-1/4 border-r border-slate-200">
                                      Name of Exam
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900">
                                      {article.resultDetails.examName}
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.deptName) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      Conducting Department
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900">
                                      {article.resultDetails.deptName}
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.postName) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      Post Name
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900 leading-snug">
                                      {article.resultDetails.postName}
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.resultStatus) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      {article.isAdmitCard ? 'Admit Card Status' : 'Result Status'}
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900">
                                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                        {article.resultDetails.resultStatus}
                                      </span>
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.examDate) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      Exam Date
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900">
                                      {article.resultDetails.examDate}
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.examTime) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      Exam Time
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900">
                                      {article.resultDetails.examTime}
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.examMode) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      Exam Mode
                                    </th>
                                    <td className="p-3.5 font-normal text-slate-900">
                                      {article.resultDetails.examMode}
                                    </td>
                                  </tr>
                                )}
                                {isValidTableValue(article.resultDetails.officialWebsite) && (
                                  <tr className="hover:bg-slate-50 transition">
                                    <th className="p-3.5 bg-[#f0f3fa] font-semibold text-slate-800 border-r border-slate-200">
                                      Official Website
                                    </th>
                                    <td className="p-3.5 font-medium text-blue-600">
                                      {isUrlUnlocked(article.resultDetails.officialWebsite) ? (
                                        <a
                                          href={article.resultDetails.officialWebsite}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 hover:text-blue-900 border border-blue-200/90 rounded-md text-xs sm:text-sm font-semibold transition cursor-pointer shadow-2xs group"
                                        >
                                          <span>Visit Official Website</span>
                                          <ExternalLink className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 text-blue-600" />
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setInternalLinkModal({
                                            isOpen: true,
                                            targetUrl: article.resultDetails.officialWebsite,
                                            targetWindow: '_blank',
                                          })}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 hover:text-blue-900 border border-blue-200/90 rounded-md text-xs sm:text-sm font-semibold transition cursor-pointer shadow-2xs group"
                                        >
                                          <span>Visit Official Website</span>
                                          <ExternalLink className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 text-blue-600" />
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      );
                    })()}

                    {/* SECTION 3: HOW TO VIEW/DOWNLOAD RESULT / ADMIT CARD */}
                    <div className="pt-2 space-y-3">
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 border-b border-slate-100 pb-2">
                        How to {article.isResult ? 'View/Download' : 'Download'} {formatExamHeading(article.resultDetails.examName, article.isResult ? 'Result' : 'Admit Card')}
                      </h2>

                      {/* Clean In-Content Ad Frame */}
                      <DynamicAdSlot slotKey="article_in_content" dimensions="728 x 90" minHeight="90px">
                        <div className="my-4 p-4 sm:p-5 bg-gradient-to-r from-slate-50 to-blue-50/40 border border-slate-200/90 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest bg-blue-100 px-2 py-0.5 rounded">
                              Official Exam Portal
                            </span>
                            <h4 className="text-sm font-bold text-slate-800">
                              {article.isResult ? 'Download Scorecard & Merit List PDF Online' : 'Download Hall Ticket / Admit Card Online'}
                            </h4>
                            <p className="text-xs text-slate-600">
                              Keep your registration number and DOB ready for quick access.
                            </p>
                          </div>
                          {article.resultDetails.downUrl && isUrlUnlocked(article.resultDetails.downUrl) ? (
                            <a
                              href={article.resultDetails.downUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2 rounded shadow-2xs transition"
                            >
                              Learn More →
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setInternalLinkModal({
                                  isOpen: true,
                                  targetUrl: article.resultDetails.downUrl || '#',
                                  targetWindow: '_blank',
                                })
                              }
                              className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2 rounded shadow-2xs transition cursor-pointer"
                            >
                              Learn More →
                            </button>
                          )}
                        </div>
                      </DynamicAdSlot>

                      {/* Steps List */}
                      {article.resultDetails.instDown ? (
                        <div
                          className="article-raw-html text-slate-700 text-sm sm:text-base leading-relaxed space-y-2 font-normal"
                          dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(article.resultDetails.instDown) }}
                        />
                      ) : article.resultDetails.instDownItems && article.resultDetails.instDownItems.length > 0 ? (
                        <ol className="list-decimal pl-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-normal leading-relaxed">
                          {article.resultDetails.instDownItems.map((step, idx) => (
                            <li
                              key={idx}
                              className="pl-1"
                              dangerouslySetInnerHTML={{ __html: step }}
                            />
                          ))}
                        </ol>
                      ) : (
                        <ol className="list-decimal pl-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-normal leading-relaxed">
                          <li className="pl-1">Visit the official {article.resultDetails.deptName || 'recruitment'} website.</li>
                          <li className="pl-1">Open the Careers / Recruitment / {article.isResult ? 'Result' : 'Admit Card'} section.</li>
                          <li className="pl-1">Find &quot;{formatExamHeading(article.resultDetails.examName, article.isResult ? 'Result 2026' : 'Admit Card 2026')}&quot;.</li>
                          <li className="pl-1">Click on the {article.isResult ? 'result or scorecard link when released' : 'admit card download link'}.</li>
                          <li className="pl-1">Enter your Registration Number and Password/Date of Birth, if login is required.</li>
                          <li className="pl-1">Submit the details and view your {article.isResult ? 'result status' : 'admit card'}.</li>
                          <li className="pl-1">Download and take a printout of the {article.isResult ? 'result PDF or scorecard' : 'admit card'} for {article.isResult ? 'future reference' : 'the examination'}.</li>
                        </ol>
                      )}
                    </div>

                    {/* SECTION 4: DIRECT VIEW / DOWNLOAD LINK CALLOUT BANNER - BETWEEN HOW TO VIEW AND DETAILS MENTIONED */}
                    <div className="my-7 p-6 sm:p-8 bg-gradient-to-r from-[#071739] via-[#10346e] to-[#071739] text-white rounded-xl text-center shadow-lg border border-blue-900/50 space-y-3 direct-link-banner" data-editor-content="true">
                      <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                        {article.isResult ? 'Direct View Result Link' : (article.isAdmitCard ? 'Direct Download Admit Card Link' : 'Direct Link')}
                      </h3>
                      <p className="text-xs sm:text-sm text-blue-200/90 max-w-xl mx-auto font-normal">
                        Click the button below to visit the official website and {article.isResult ? 'view/download your result' : (article.isAdmitCard ? 'download your admit card' : 'access the official portal')}
                      </p>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            const target = article.resultDetails.downUrl || article.resultDetails.officialWebsite || '';
                            if (!target) return;
                            if (isUrlUnlocked(target)) {
                              window.open(target, '_blank', 'noopener,noreferrer');
                            } else {
                              setInternalLinkModal({
                                isOpen: true,
                                targetUrl: target,
                                targetWindow: '_blank',
                              });
                            }
                          }}
                          className="inline-block w-full sm:w-auto bg-[#ffc107] hover:bg-[#ffb300] active:scale-95 text-slate-900 font-bold text-sm sm:text-base px-8 py-3 rounded-lg shadow-md hover:shadow-lg transition duration-200 cursor-pointer"
                        >
                          {article.isResult ? 'View Result' : (article.isAdmitCard ? 'Download Admit Card' : 'Click Here')}
                        </button>
                      </div>
                    </div>

                    {/* SECTION 5: DETAILS MENTIONED */}
                    <div className="pt-2 space-y-3">
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 border-b border-slate-100 pb-2">
                        Details Mentioned in {formatExamHeading(article.resultDetails.examName, article.isResult ? 'Result' : 'Admit Card')}
                      </h2>

                      {article.resultDetails.instImpl ? (
                        <div
                          className="article-raw-html text-slate-700 text-sm sm:text-base leading-relaxed space-y-2 font-normal"
                          dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(article.resultDetails.instImpl) }}
                        />
                      ) : article.resultDetails.instImplItems && article.resultDetails.instImplItems.length > 0 ? (
                        <ul className="list-disc pl-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-normal leading-relaxed">
                          {article.resultDetails.instImplItems.map((point, idx) => (
                            <li
                              key={idx}
                              className="pl-1"
                              dangerouslySetInnerHTML={{ __html: point }}
                            />
                          ))}
                        </ul>
                      ) : (
                        <ul className="list-disc pl-5 space-y-2.5 text-sm sm:text-base text-slate-700 font-normal leading-relaxed">
                          {article.isAdmitCard ? (
                            <>
                              <li className="pl-1">Candidate Name, Roll Number, and Registration Number.</li>
                              <li className="pl-1">Exam Date, Reporting Time, and Shift Timing.</li>
                              <li className="pl-1">Examination Center Name and Complete Address.</li>
                              <li className="pl-1">Candidate Photograph and Signature.</li>
                              <li className="pl-1">Important exam day instructions and ID guidelines.</li>
                            </>
                          ) : (
                            <>
                              <li className="pl-1">Check your name, roll number, and qualifying status carefully.</li>
                              <li className="pl-1">Download a copy of the result for future reference.</li>
                              <li className="pl-1">Check the next selection stage mentioned in the result notification.</li>
                              <li className="pl-1">Keep your original documents ready for Document Verification (DV).</li>
                              <li className="pl-1">Regularly check the official recruitment page for further selection rounds.</li>
                            </>
                          )}
                        </ul>
                      )}
                    </div>

                    {/* SECTION 6: FAQS */}
                    <FaqAccordion faqs={article.faqs && article.faqs.length > 0 ? article.faqs : article.resultDetails?.faqItems} />

                  </div>
                ) : (
                  /* ========================================================================= */
                  /* 7. GENERAL / JOB ARTICLE VIEW */
                  /* ========================================================================= */
                  <div className="w-full text-slate-700 text-sm sm:text-base leading-relaxed space-y-4 font-normal">
                    {article.content ? (() => {
                      const jobIntroSplit = isJobPage ? splitJobIntroSection(article.content) : null;
                      const jobIntroKey = slug || pathname || article.title || 'job-intro';
                      const isJobIntroExpanded = expandedJobIntroKey === jobIntroKey;

                      if (isJobPage && jobIntroSplit?.canCollapse) {
                        return (
                          <div className="w-full space-y-4">
                            <div>
                              <div className="relative">
                                <div
                                  className={`article-raw-html w-full text-slate-700 text-sm sm:text-base leading-relaxed transition-all duration-200 ${!isJobIntroExpanded ? 'max-h-[6.5rem] sm:max-h-[7rem] overflow-hidden' : ''
                                    }`}
                                  dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(jobIntroSplit.introHtml) }}
                                />
                                {!isJobIntroExpanded && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white via-white/85 to-transparent"
                                  />
                                )}
                              </div>
                              <div className="mt-1">
                                <button
                                  type="button"
                                  onClick={() => setExpandedJobIntroKey(isJobIntroExpanded ? null : jobIntroKey)}
                                  aria-expanded={isJobIntroExpanded}
                                  className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#0b63b6] hover:text-[#083e75] hover:underline cursor-pointer focus:outline-none transition-colors"
                                >
                                  <span>{isJobIntroExpanded ? 'Read Less' : 'Read More'}</span>
                                  {isJobIntroExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {jobIntroSplit.restHtml && (
                              <div
                                className="article-raw-html w-full text-slate-700 text-sm sm:text-base leading-relaxed space-y-4"
                                dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(jobIntroSplit.restHtml) }}
                              />
                            )}
                          </div>
                        );
                      }

                      return (
                        <div className="w-full space-y-4">
                          {isBlogOnlyPage && blogTocData.items.length > 0 && (
                            <BlogTableOfContents
                              key={slug || pathname || 'blog-toc'}
                              items={blogTocData.items}
                            />
                          )}
                          <div
                            className="article-raw-html w-full text-slate-700 text-sm sm:text-base leading-relaxed space-y-4"
                            dangerouslySetInnerHTML={{
                              __html: wrapArticleTablesHtml(
                                isBlogOnlyPage ? blogTocData.html : article.content
                              ),
                            }}
                          />
                        </div>
                      );
                    })() : null}

                    {/* Job Highlights Table for Job Articles */}
                    {article.isJob && article.jobDetails && (article.layoutVersion >= 2 || !article.content?.includes('<table')) && (
                      (() => {
                        const hasHighlights = (
                          isValidTableValue(article.jobDetails.postName) ||
                          isValidTableValue(article.jobDetails.totalVacancies) ||
                          isValidTableValue(article.state || article.jobDetails.jobLocation) ||
                          isValidTableValue(article.jobDetails.releaseDate || article.date) ||
                          isValidTableValue(article.jobDetails.startDate) ||
                          isValidTableValue(article.jobDetails.endDate) ||
                          isValidTableValue(article.jobDetails.examDate) ||
                          isValidTableValue(article.jobDetails.minAge) ||
                          isValidTableValue(article.jobDetails.maxAge) ||
                          isValidTableValue(article.jobDetails.officialLink) ||
                          isValidTableValue(article.jobDetails.applyLink) ||
                          (article.customOverviewRows && article.customOverviewRows.length > 0)
                        );
                        if (!hasHighlights) return null;

                        return (
                          <div className="my-6 space-y-3">
                            <h2 className="text-xl font-bold text-slate-900 border-b border-slate-200 pb-2">
                              {article.title} Job Highlights:
                            </h2>
                            <div className="overflow-x-auto border border-slate-200 rounded-md">
                              <table className="w-full text-xs sm:text-sm text-left border-collapse">
                                <tbody className="divide-y divide-slate-200 bg-white">
                                  {isValidTableValue(article.jobDetails.postName) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 w-1/3 border-r border-slate-200">Name of Exam</th>
                                      <td className="p-3 font-normal text-slate-900">{article.jobDetails.postName}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.totalVacancies) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">No. of Seats</th>
                                      <td className="p-3 font-normal text-slate-900">{article.jobDetails.totalVacancies}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.state || article.jobDetails.jobLocation) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Job Location</th>
                                      <td className="p-3 font-normal text-slate-900">
                                        <StateLink state={article.state || article.jobDetails.jobLocation} dept={article.dept} fallback={article.jobDetails.jobLocation} />
                                      </td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.releaseDate || article.date) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Notification Release Date</th>
                                      <td className="p-3 font-normal text-slate-900">{article.jobDetails.releaseDate || article.date}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.startDate) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Online Application Start Date</th>
                                      <td className="p-3 font-normal text-slate-900">{article.jobDetails.startDate}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.endDate) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Last Date to Apply</th>
                                      <td className="p-3 font-normal text-slate-900">{article.jobDetails.endDate}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.examDate) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Prelims Exam Date</th>
                                      <td className="p-3 font-normal text-slate-500">{article.jobDetails.examDate}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.minAge) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Minimum age limit</th>
                                      <td className="p-3 font-normal text-slate-500">{article.jobDetails.minAge}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.maxAge) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Maximum age limit</th>
                                      <td className="p-3 font-normal text-slate-500">{article.jobDetails.maxAge}</td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.officialLink) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Notification Release Link</th>
                                      <td className="p-3 font-medium text-blue-600">
                                        {isUrlUnlocked(article.jobDetails.officialLink) ? (
                                          <a
                                            href={article.jobDetails.officialLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="hover:underline"
                                          >
                                            Click here
                                          </a>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setInternalLinkModal({
                                                isOpen: true,
                                                targetUrl: article.jobDetails.officialLink,
                                                targetWindow: '_blank',
                                              })
                                            }
                                            className="text-blue-600 hover:underline font-medium cursor-pointer bg-transparent border-0 p-0 inline text-left"
                                          >
                                            Click here
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  )}
                                  {isValidTableValue(article.jobDetails.applyLink) && (
                                    <tr className="hover:bg-slate-50">
                                      <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">Direct Online Application Link</th>
                                      <td className="p-3 font-medium text-blue-600">
                                        {isUrlUnlocked(article.jobDetails.applyLink) ? (
                                          <a
                                            href={article.jobDetails.applyLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="hover:underline"
                                          >
                                            Apply now
                                          </a>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setInternalLinkModal({
                                                isOpen: true,
                                                targetUrl: article.jobDetails.applyLink,
                                                targetWindow: '_blank',
                                              })
                                            }
                                            className="text-blue-600 hover:underline font-medium cursor-pointer bg-transparent border-0 p-0 inline text-left"
                                          >
                                            Apply now
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  )}
                                  {Array.isArray(article.customOverviewRows) &&
                                    article.customOverviewRows.map((cRow, cIdx) => (
                                      <tr key={`custom-ov-${cIdx}`} className="hover:bg-slate-50">
                                        <th className="p-3 bg-slate-50 font-semibold text-slate-700 border-r border-slate-200">
                                          {cRow.label}
                                        </th>
                                        <td className="p-3 font-normal text-slate-900">
                                          {cRow.url ? (
                                            <a
                                              href={formatExternalUrl(cRow.url)}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="font-medium text-blue-600 hover:underline"
                                            >
                                              {cRow.value || 'Click here'}
                                            </a>
                                          ) : (
                                            cRow.value
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })()
                    )}

                    {/* Dynamic Ad Space directly after Job Highlights / Overview Table (for both New & Earlier Jobs) */}
                    {article.isJob && (
                      <div className="my-5">
                        <DynamicAdSlot slotKey="job_after_highlights" dimensions="728 x 90" minHeight="90px">
                          <div className="w-full min-h-[90px] bg-gradient-to-r from-[#0b2a52] via-[#0b63b6] to-[#0b3c7a] text-white rounded-md p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border border-blue-900/30 shadow-2xs">
                            <div className="space-y-0.5 text-center sm:text-left">
                              <div className="flex items-center justify-center sm:justify-start gap-2">
                                <span className="bg-amber-400 text-slate-950 font-bold text-[10px] px-1.5 py-0.5 rounded">
                                  MOCK TESTS
                                </span>
                                <span className="font-bold text-sm sm:text-base text-white">
                                  Prepare Smarter with All-India Test Series
                                </span>
                              </div>
                              <p className="text-xs text-blue-100">
                                Attempt latest pattern online mock tests &amp; track your All-India rank
                              </p>
                            </div>
                            <Link
                              href="/mock-tests"
                              className="shrink-0 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs px-4 py-2 rounded transition-colors"
                            >
                              Explore Tests →
                            </Link>
                          </div>
                        </DynamicAdSlot>
                      </div>
                    )}

                    {/* Recommended Mock Test Directories Slider (Light Yellow Box, for both New & Earlier Jobs) */}
                    {article.isJob && article.mockTestDirectories?.length > 0 && (
                      <MockTestDirectoriesSlider directories={article.mockTestDirectories} />
                    )}

                    {article.isJob && article.layoutVersion >= 2 ? (
                      /* NEW JOB LAYOUT (3 Editors, No Hardcoded Eligibility/Fees/PayScale Headings) */
                      <div className="space-y-5">
                        {article.bodySection1 ? (
                          <div
                            className="article-raw-html w-full text-slate-700 text-sm sm:text-base leading-relaxed space-y-4 font-normal"
                            dangerouslySetInnerHTML={{
                              __html: wrapArticleTablesHtml(article.bodySection1),
                            }}
                          />
                        ) : null}

                        {Array.isArray(article.ctaLinks) && article.ctaLinks.length > 0 ? (
                          <div className="my-5 space-y-3">
                            {article.ctaLinks.map((lnk, lIdx) => (
                              <a
                                key={`cta-${lIdx}`}
                                href={formatExternalUrl(lnk.url)}
                                target={lnk.open_in_new_tab !== false ? '_blank' : '_self'}
                                rel={lnk.open_in_new_tab !== false ? 'noreferrer noopener' : undefined}
                                className="block w-full text-center bg-[#1665d8] hover:bg-[#1254b5] text-white font-bold text-sm sm:text-base px-5 py-3 rounded-lg shadow-xs transition-colors"
                              >
                                {lnk.label}
                              </a>
                            ))}
                          </div>
                        ) : null}

                        {article.bodySection2 ? (
                          <div
                            className="article-raw-html w-full text-slate-700 text-sm sm:text-base leading-relaxed space-y-4 font-normal"
                            dangerouslySetInnerHTML={{
                              __html: wrapArticleTablesHtml(article.bodySection2),
                            }}
                          />
                        ) : null}
                      </div>
                    ) : (
                      <>
                        {/* Eligibility Criteria Section (Earlier Jobs Only) */}
                        {(() => {
                          const eligContent = article.eligibility || article.jobDetails?.eligibility;
                          if (!eligContent || !String(eligContent).trim() || isPlaceholderString(eligContent)) return null;
                          if (article.content && (article.content.includes(eligContent) || /Eligibility\s*Criteria/i.test(article.content))) return null;

                          const str = String(eligContent).trim();
                          const hasHeading = /<h[1-6][^>]*>\s*Eligibility/i.test(str);

                          return (
                            <div className="my-6 space-y-2">
                              {!hasHeading && (
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                                  Eligibility Criteria:
                                </h2>
                              )}
                              {/<[a-z][\s\S]*>/i.test(str) ? (
                                <div
                                  className="article-raw-html text-slate-700 text-sm sm:text-base leading-relaxed space-y-2 font-normal"
                                  dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(str) }}
                                />
                              ) : (
                                <div className="text-slate-700 text-sm sm:text-base leading-relaxed font-normal whitespace-pre-line">
                                  <p>{str}</p>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Application Fees Section */}
                        {(() => {
                          const feeContent = article.applicationFee || article.jobDetails?.applicationFee;
                          if (!feeContent || !String(feeContent).trim() || isPlaceholderString(feeContent)) return null;
                          if (article.content && (article.content.includes(feeContent) || /Application\s*Fees?/i.test(article.content))) return null;

                          const str = String(feeContent).trim();
                          const hasHeading = /<h[1-6][^>]*>\s*Application\s*Fee/i.test(str);

                          return (
                            <div className="my-6 space-y-2">
                              {!hasHeading && (
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                                  Application Fees:
                                </h2>
                              )}
                              {/<[a-z][\s\S]*>/i.test(str) ? (
                                <div
                                  className="article-raw-html text-slate-700 text-sm sm:text-base leading-relaxed space-y-2 font-normal"
                                  dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(str) }}
                                />
                              ) : (
                                <div className="text-slate-700 text-sm sm:text-base leading-relaxed font-normal whitespace-pre-line">
                                  <p>{str}</p>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {/* Pay Scale Section */}
                        {(() => {
                          const salaryContent = article.salary || article.jobDetails?.salary;
                          if (!salaryContent || !String(salaryContent).trim() || isPlaceholderString(salaryContent)) return null;
                          if (article.content && (article.content.includes(salaryContent) || /(Pay\s*Scale|Salary\s*Structure)/i.test(article.content))) return null;

                          const str = String(salaryContent).trim();
                          const hasHeading = /<h[1-6][^>]*>\s*(Pay\s*Scale|Salary)/i.test(str);

                          return (
                            <div className="my-6 space-y-2">
                              {!hasHeading && (
                                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                                  Pay Scale:
                                </h2>
                              )}
                              {/<[a-z][\s\S]*>/i.test(str) ? (
                                <div
                                  className="article-raw-html text-slate-700 text-sm sm:text-base leading-relaxed space-y-2 font-normal"
                                  dangerouslySetInnerHTML={{ __html: wrapArticleTablesHtml(str) }}
                                />
                              ) : (
                                <div className="text-slate-700 text-sm sm:text-base leading-relaxed font-normal whitespace-pre-line">
                                  <p>{str}</p>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    )}

                    {/* FAQ Accordion for Jobs & Articles */}
                    <FaqAccordion faqs={article.faqs} />
                  </div>
                )}

                {/* 8. Government Jobs & GK Updates Channel Follow Section */}
                <div className="my-6 space-y-4 font-normal pt-2">
                  <p className="font-bold text-slate-900 text-sm sm:text-base">
                    सरकारी नौकरियों, जीके अपडेट्स और करेंट अफेयर्स की ताज़ा जानकारी सबसे पहले पाने के लिए:
                  </p>
                  <div className="space-y-3 text-xs sm:text-sm">
                    <div>
                      <p className="font-bold text-slate-900 text-sm sm:text-base">हमारे WhatsApp चैनल को फॉलो करें:</p>
                      <a
                        href="https://whatsapp.com/channel/0029Vb6sjZz0wajwDXcd5B0U"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#25D366] font-bold text-sm sm:text-base underline hover:opacity-80 break-all inline-block mt-0.5"
                      >
                        https://whatsapp.com/channel/0029Vb6sjZz0wajwDXcd5B0U
                      </a>
                    </div>

                    <div>
                      <p className="font-bold text-slate-900 text-sm sm:text-base">हमारे Telegram चैनल को फॉलो करें:</p>
                      <a
                        href="https://t.me/educationmastersin"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0088cc] font-bold text-sm sm:text-base underline hover:opacity-80 break-all inline-block mt-0.5"
                      >
                        https://t.me/educationmastersin
                      </a>
                    </div>

                    <div>
                      <p className="font-bold text-slate-900 text-sm sm:text-base">हमारे Facebook Page को फॉलो करें:</p>
                      <a
                        href="https://www.facebook.com/educationmastersindia"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#1877F2] font-bold text-sm sm:text-base underline hover:opacity-80 break-all inline-block mt-0.5"
                      >
                        https://www.facebook.com/educationmastersindia
                      </a>
                    </div>
                  </div>
                </div>

                {/* 9. AddressGuru / Free Classified Banner Ad Space */}
                <DynamicAdSlot slotKey="article_bottom_banner" dimensions="728 x 90" minHeight="90px">
                  <div className="my-6 w-full min-h-[90px] bg-gradient-to-r from-slate-900 via-purple-950 to-slate-900 text-white rounded-md p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm border border-purple-900/40">
                    <div className="space-y-1 text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start space-x-2">
                        <span className="bg-amber-400 text-slate-950 font-bold text-[10px] px-2 py-0.5 rounded">FREE</span>
                        <span className="font-bold text-sm sm:text-base tracking-wide text-white">www.addressguru.in</span>
                      </div>
                      <p className="text-xs text-purple-200">
                        FREE CLASSIFIED INDIA • POST FREE AD • LOCAL DIRECTORY
                      </p>
                    </div>
                    <a
                      href="https://addressguru.in"
                      target="_blank"
                      rel="noreferrer"
                      className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs px-5 py-2.5 rounded shadow transition"
                    >
                      POST FREE AD →
                    </a>
                  </div>
                </DynamicAdSlot>

                {/* 10. Share this Post Box with Circular Buttons & Discover More */}
                <div className="my-6 space-y-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Share this Post</h3>
                    <p className="text-xs text-slate-500 font-normal mt-0.5">(इस पोस्ट को अपने दोस्तों के साथ शेयर करना ना भूले)</p>
                  </div>

                  {/* Expandable Social Share Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {/* WhatsApp */}
                    <a
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' ' + currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-[#25D366] hover:bg-[#1eb956] text-white shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="WhatsApp"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.157 4.228 4.228-1.157z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        WhatsApp
                      </span>
                    </a>

                    {/* Telegram */}
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(article.title)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-[#0088cc] hover:bg-[#0077b5] text-white shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Telegram"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.942z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Telegram
                      </span>
                    </a>

                    {/* Facebook */}
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-[#1877F2] hover:bg-[#166fe5] text-white shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Facebook"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Facebook
                      </span>
                    </a>

                    {/* LinkedIn */}
                    <a
                      href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-[#0077b5] hover:bg-[#00669c] text-white shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="LinkedIn"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.262-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        LinkedIn
                      </span>
                    </a>

                    {/* Twitter */}
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title + ' ' + currentUrl)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-slate-900 hover:bg-black text-white shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Twitter / X"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Twitter
                      </span>
                    </a>

                    {/* Reddit */}
                    <a
                      href={`https://reddit.com/submit?url=${encodeURIComponent(currentUrl)}&title=${encodeURIComponent(article.title)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center justify-center h-9 px-2.5 rounded-full bg-[#FF4500] hover:bg-[#e03d00] text-white shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      title="Reddit"
                    >
                      <svg className="w-4 h-4 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24"><path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" /></svg>
                      <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-xs font-semibold transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                        Reddit
                      </span>
                    </a>
                  </div>

                </div>

                {/* 11. Professional Author Box Matching Live Reference Image & Linked Social Profiles */}
                {article.author && !article.content?.includes('class="author') && (
                  <div className="my-8 p-4 sm:p-5 bg-gradient-to-br from-slate-50/95 to-[#f8f9fa] border border-slate-200/90 rounded-xl flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5 shadow-2xs">
                    {/* Left Square Avatar Frame */}
                    <Link
                      href={`/author/${encodeURIComponent(
                        (typeof article.author === 'object'
                          ? article.author.slug || article.author.nicename || article.author.name
                          : article.author) || 'DigitalDeepak'
                      )}`}
                      className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-slate-100 border border-slate-200/90 rounded-xl p-1 shadow-xs overflow-hidden block group hover:border-blue-400 transition-all duration-300"
                      title="View Author Profile"
                    >
                      <img
                        src={typeof article.author === 'object' ? article.author.image : 'https://educationmasters.in/assets/img/defaults/user.png'}
                        alt={typeof article.author === 'object' ? article.author.name : article.author}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fallback) {
                            e.currentTarget.dataset.fallback = 'true';
                            e.currentTarget.src = '/logo.webp';
                          } else {
                            e.currentTarget.style.display = 'none';
                          }
                        }}
                      />
                    </Link>

                    {/* Right Bio Content */}
                    <div className="flex-1 space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <Link
                          href={`/author/${encodeURIComponent(
                            (typeof article.author === 'object'
                              ? article.author.slug || article.author.nicename || article.author.name
                              : article.author) || 'DigitalDeepak'
                          )}`}
                          className="text-lg font-bold text-slate-900 hover:text-blue-600 hover:underline leading-tight transition inline-block"
                        >
                          {typeof article.author === 'object' ? article.author.name : article.author}
                        </Link>
                        {typeof article.author === 'object' && article.author.role && (
                          <span className="bg-orange-50 text-orange-700 border border-orange-200/80 font-bold text-[10px] px-2.5 py-0.5 rounded-full capitalize leading-none">
                            {article.author.role}
                          </span>
                        )}
                        {/* {typeof article.author === 'object' && article.author.nicename && (
                        <span className="text-xs text-slate-400 font-medium">
                          @{article.author.nicename}
                        </span>
                      )} */}
                      </div>

                      {(() => {
                        const authorBioText = typeof article.author === 'object' && article.author.bio
                          ? article.author.bio
                          : 'Content Writer at Education Masters, passionate about creating informative, SEO-friendly, and student-focused educational content covering government jobs, entrance exams, admissions, results, and career guidance.';
                        const isLongBio = authorBioText.length > 140;

                        return (
                          <div>
                            <p
                              className={`text-xs sm:text-sm text-slate-600 font-normal leading-relaxed transition-all duration-200 ${!isAuthorBioExpanded ? 'line-clamp-3' : ''
                                }`}
                              title={authorBioText}
                            >
                              {authorBioText}
                            </p>
                            {isLongBio && (
                              <button
                                type="button"
                                onClick={() => setIsAuthorBioExpanded(!isAuthorBioExpanded)}
                                className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline mt-1 inline-flex items-center gap-0.5 cursor-pointer focus:outline-none transition-colors"
                              >
                                {isAuthorBioExpanded ? 'Read Less' : 'Read More...'}
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* Social Media & Contact Links Row (LinkedIn & Facebook only) */}
                      {typeof article.author === 'object' && (article.author.linkedin || article.author.facebook) && (
                        <div className="flex items-center justify-center sm:justify-start gap-2 pt-1.5 flex-wrap">
                          {article.author.linkedin && (
                            <a
                              href={formatSocialUrl('linkedin', article.author.linkedin)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-7 h-7 rounded-lg bg-white hover:bg-blue-50 text-slate-500 hover:text-blue-700 border border-slate-200 shadow-2xs flex items-center justify-center transition hover:scale-110"
                              title="LinkedIn"
                            >
                              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.262-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                              </svg>
                            </a>
                          )}
                          {article.author.facebook && (
                            <a
                              href={formatSocialUrl('facebook', article.author.facebook)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-7 h-7 rounded-lg bg-white hover:bg-blue-50 text-slate-500 hover:text-blue-600 border border-slate-200 shadow-2xs flex items-center justify-center transition hover:scale-110"
                              title="Facebook"
                            >
                              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                              </svg>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Official Disclaimer Box (Displayed below Author Box) */}
                <div className="w-full my-4 p-3 sm:p-3.5 bg-[#fef9ed] border border-[#f5dfb8] rounded-lg text-xs text-[#8a5314] leading-relaxed">
                  <strong className="font-semibold">Disclaimer:</strong> The content shown on this page related to government jobs, admit cards and results is either sourced from various internet portals or directly from official government websites. We do not claim any affiliation or authority over this content. It is solely for information providing purposes.
                </div>

                {/* 12. Others Category Jobs Grid */}
                <div className="my-8 pt-4 border-t border-slate-200">
                  <h3 className="text-xl font-bold text-slate-900 mb-4">
                    Others Category Jobs
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    {relatedJobs.map((job, idx) => (
                      <Link
                        key={job.id || idx}
                        href={`/job/${job.slug}`}
                        className="group bg-white border border-slate-200 rounded-md overflow-hidden hover:shadow-md transition duration-200 flex flex-col"
                      >
                        <div className="w-full h-28 sm:h-32 bg-slate-100 overflow-hidden relative">
                          <img
                            src={job.image}
                            alt={job.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                            onError={(e) => {
                              if (!e.currentTarget.dataset.fallback) {
                                e.currentTarget.dataset.fallback = 'true';
                                e.currentTarget.src = '/logo.webp';
                              } else {
                                e.currentTarget.style.display = 'none';
                              }
                            }}
                          />
                        </div>
                        <div className="p-2.5 flex-1 flex flex-col justify-between space-y-1">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                            {job.title}
                          </h4>
                          <span className="text-[11px] text-blue-600 font-semibold pt-1">
                            Apply Now →
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

              </article>
            ) : (
              <div className="py-12 text-center text-slate-500">
                <p>Content unavailable or could not be loaded.</p>
                <Link href="/" className="mt-3 inline-block text-sm text-blue-600 font-medium hover:underline">
                  Return to Home
                </Link>
              </div>
            )}
          </section>

          {/* ================= RIGHT SIDEBAR WIDGET MATCHING LIVE JOB PAGE REFERENCE ================= */}
          <aside className="col-span-1 lg:col-span-4 xl:col-span-3 sticky top-20 self-start z-10 space-y-4">

            {/* Top Right Square Ad Space */}
            <SidebarTopSquareAd />

            <div className="bg-[#f8f9fa] border border-slate-200 rounded-lg p-3.5 shadow-2xs">

              {/* Tab Header - 2 Equal 50% Tabs */}
              <div className="flex border-b border-slate-200 -mx-3.5 -mt-3.5 mb-3.5 bg-[#e9ecef]/50 rounded-t-lg overflow-hidden">
                <button
                  onClick={() => setSidebarTab('expiring')}
                  className={`flex-1 py-3 px-2 text-center text-xs sm:text-sm transition ${sidebarTab === 'expiring'
                    ? 'bg-[#e9ecef] text-slate-900 border-r border-slate-200 font-bold'
                    : 'bg-white/60 text-[#2563eb] hover:bg-white border-r border-slate-200 font-semibold'
                    }`}
                >
                  Jobs Expiring Soon
                </button>
                <button
                  onClick={() => setSidebarTab('mcq')}
                  className={`flex-1 py-3 px-2 text-center text-xs sm:text-sm transition ${sidebarTab === 'mcq'
                    ? 'bg-[#e9ecef] text-slate-900 font-bold'
                    : 'bg-white/60 text-[#2563eb] hover:bg-white font-semibold'
                    }`}
                >
                  MCQ Questions
                </button>
              </div>

              {sidebarTab === 'expiring' ? (
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-2 px-0.5">
                    <span className="font-normal text-slate-600">
                      {expiringCount > 0
                        ? `${expiringCount} ${expiringCount === 1 ? 'Job is' : 'Jobs are'} expiring in 30 Days`
                        : '0 Jobs expiring in 30 Days'}
                    </span>
                    <div className="flex items-center space-x-1.5">
                      <Link href="/jobs-expiring-in-30-days" className="text-[#2563eb] font-medium hover:underline">View All</Link>
                      <span className="bg-[#2563eb] text-white text-[11px] font-semibold px-2 py-0.5 rounded flex items-center space-x-1">
                        <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" /></svg>
                        <span>Jobs</span>
                      </span>
                    </div>
                  </div>
                  <hr className="border-slate-200 mb-3.5" />

                  {/* Expiring Jobs List Rows */}
                  {sidebarLoading && expiringJobs.length === 0 ? (
                    <div className="space-y-3 py-1">
                      {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="flex items-start space-x-3 animate-pulse">
                          <div className="w-[95px] h-[65px] rounded bg-slate-200 shrink-0" />
                          <div className="flex-1 space-y-2 py-1">
                            <div className="h-3 bg-slate-200 rounded w-full" />
                            <div className="h-2.5 bg-slate-200 rounded w-2/3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : expiringJobs.length > 0 ? (
                    <div className="space-y-3">
                      {expiringJobs.slice(0, 6).map((job, idx) => (
                        <div key={job.id || idx}>
                          <Link
                            href={`/job/${job.slug}`}
                            className="flex items-start space-x-3 group block transition"
                          >
                            <div className="w-[95px] h-[65px] shrink-0 rounded border border-slate-200 overflow-hidden bg-slate-100">
                              <img
                                src={job.image}
                                alt={job.title}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                                onError={(e) => {
                                  if (!e.currentTarget.dataset.fallback) {
                                    e.currentTarget.dataset.fallback = 'true';
                                    e.currentTarget.src = '/logo.webp';
                                  } else {
                                    e.currentTarget.style.display = 'none';
                                  }
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                              <h4 className="text-xs sm:text-sm font-normal text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                                {job.title}
                              </h4>
                              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                                <span className="text-slate-500 font-normal">
                                  Last Date: <span className="text-slate-600">{job.lastDate}</span>
                                </span>
                                <span className="text-[#2563eb] font-medium">Jobs</span>
                              </div>
                            </div>
                          </Link>
                          {idx < Math.min(expiringJobs.length, 6) - 1 && <hr className="border-slate-200/80 my-3" />}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-500">
                      <p>No active jobs available at this moment.</p>
                    </div>
                  )}
                </div>
              ) : (
                /* MCQ Tab Content */
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-2 px-0.5">
                    <span className="font-normal text-slate-600">Daily Practice Questions</span>
                    <Link href="/mcq-questions" className="text-[#2563eb] font-medium hover:underline">View All</Link>
                  </div>
                  <hr className="border-slate-200 mb-3.5" />

                  <div className="space-y-3 text-xs">
                    <div className="py-2 border-b border-slate-200 space-y-1">
                      <span className="text-[10px] font-semibold text-blue-600 uppercase bg-blue-50 px-1.5 py-0.5 rounded">Indian Polity</span>
                      <p className="font-medium text-slate-800 leading-snug">Who presides over the joint sitting of the Parliament in India?</p>
                    </div>
                    <div className="py-2 border-b border-slate-200 space-y-1">
                      <span className="text-[10px] font-semibold text-amber-600 uppercase bg-amber-50 px-1.5 py-0.5 rounded">Current Affairs</span>
                      <p className="font-medium text-slate-800 leading-snug">Which state government recently launched the Youth Employment Scheme?</p>
                    </div>
                    <div className="py-2 space-y-1">
                      <span className="text-[10px] font-semibold text-emerald-600 uppercase bg-emerald-50 px-1.5 py-0.5 rounded">General Science</span>
                      <p className="font-medium text-slate-800 leading-snug">What is the SI unit of electric current intensity?</p>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Green Channel Join Banner Box matching Live Site */}
            <div className="bg-[#e6f7ef] border border-[#a3e6c5] rounded-lg p-3 text-center space-y-1.5">
              <p className="text-xs font-semibold text-emerald-900">
                सरकारी नौकरियों और GK अपडेट्स के लिए हमारे ग्रुप्स से जुड़ें:
              </p>
              <div className="flex items-center justify-center space-x-2 pt-1">
                <a
                  href="https://whatsapp.com/channel/0029Vb6sjZz0wajwDXcd5B0U"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#25D366] hover:bg-[#20bd5a] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 shadow-2xs transition"
                >
                  <span>WhatsApp</span>
                </a>
                <a
                  href="https://t.me/educationmastersin"
                  target="_blank"
                  rel="noreferrer"
                  className="bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold px-3 py-1.5 rounded flex items-center space-x-1 shadow-2xs transition"
                >
                  <span>Telegram</span>
                </a>
              </div>
            </div>

          </aside>

        </div>
      </main>

      {/* Popup Modal for Internal Links in Text Editor */}
      <InternalLinkModal
        isOpen={internalLinkModal.isOpen}
        onClose={() => setInternalLinkModal((prev) => ({ ...prev, isOpen: false }))}
        targetUrl={internalLinkModal.targetUrl}
        targetWindow={internalLinkModal.targetWindow}
        onComplete={(url) => {
          markDailyPopupUnlocked();
          setIsDailyUnlocked(true);
          if (url) {
            setTimeout(() => {
              setUnlockedUrls((prev) => ({ ...prev, [url]: true }));
            }, 0);
          }
        }}
      />

      <Footer />
    </div>
  );
}
