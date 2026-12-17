'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Share2,
  Download,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  Clock,
  BookOpen,
  Check,
  CheckCircle2,
  FileText,
  User,
  Building,
  Globe,
  Share,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LiveTicker from '@/components/LiveTicker';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import InternalLinkModal, { isInternalLink } from '@/components/InternalLinkModal';
import { getImageUrl } from '@/utils/image';
import {
  getEffectiveSyllabusDownloadUrl,
  getValidRelatableLinks,
} from '@/utils/syllabusLinks';
import { API_BASE } from '@/utils/api';
import authorsData from '@/utils/authorsData.json';

// Helper to resolve author dynamically from authors catalog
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
    case 'facebook':
      return `https://facebook.com/${clean}`;
    case 'linkedin':
      return clean.startsWith('in/') ? `https://linkedin.com/${clean}` : `https://linkedin.com/in/${clean}`;
    default:
      return clean;
  }
};

// Helper to format dates cleanly
function formatDate(dateStr) {
  if (!dateStr) return 'Recent';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export default function SingleSyllabusClient({ syllabus, recentSyllabuses = [] }) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [sidebarTab, setSidebarTab] = useState('expiring');
  const [expiringJobs, setExpiringJobs] = useState([]);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [isBannerLoaded, setIsBannerLoaded] = useState(false);
  const [isAuthorBioExpanded, setIsAuthorBioExpanded] = useState(false);

  const title = syllabus?.title || 'Examination Syllabus';

  // Synchronize target year: detect year from title (e.g. 2026), fallback to current calendar year
  const titleYearMatch = title.match(/\b(202[4-9])\b/);
  const pageYear = titleYearMatch ? titleYearMatch[1] : String(new Date().getFullYear());

  // Derive a clean exam name:
  // 1. If exam_name contains an outdated year (2020-2025) while title/context is pageYear (2026), synchronize to pageYear
  // 2. Remove redundant "syllabus" mentions for cleaner headings
  const rawExamName = syllabus?.exam_name || syllabus?.post || title;
  const cleanExamName = rawExamName
    .replace(/\b202[0-5]\b/g, pageYear)
    .replace(/\s*syllabus\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const examName = cleanExamName || title;

  // Prefix/postfix for static editor headings (e.g. "SSC CPO 2026 Exam")
  const examPrefix = cleanExamName
    ? (/exam\b/i.test(cleanExamName) ? cleanExamName : `${cleanExamName} Exam`)
    : '';

  const examPatternHeading = cleanExamName
    ? (/exam\b/i.test(cleanExamName)
      ? `${cleanExamName} Pattern & Marking Scheme`
      : `${cleanExamName} Exam Pattern & Marking Scheme`)
    : 'Exam Pattern & Marking Scheme';

  const overviewRows = syllabus?.overview_table?.length > 0 ? syllabus.overview_table : [];
  const faqs = syllabus?.faqs?.length > 0 ? syllabus.faqs : [];
  const relatableLinks = getValidRelatableLinks(syllabus?.relatable_links);
  const downloadBox = syllabus?.download_box || {};
  const downloadTargetUrl = getEffectiveSyllabusDownloadUrl(syllabus);
  const authorityText = String(syllabus?.conducting_authority || syllabus?.dept || '').trim();

  // Resolve Author dynamically from post author object or catalog
  const authorObj =
    typeof syllabus?.author === 'object' && syllabus?.author !== null
      ? syllabus.author
      : typeof syllabus?.editor === 'object' && syllabus?.editor !== null
        ? syllabus.editor
        : null;

  const authorIdentifier =
    authorObj?._id ||
    authorObj?.slug ||
    authorObj?.nicename ||
    authorObj?.email ||
    authorObj?.name ||
    syllabus?.author ||
    syllabus?.user_id;

  const matchedCatalogAuthor = findAuthorInCatalog(authorIdentifier);

  // Derive resolved author properties from real author object, then catalog, then sensible defaults
  const resolvedAuthorName =
    authorObj?.name ||
    matchedCatalogAuthor?.name ||
    syllabus?.author_name ||
    syllabus?.created_by_name ||
    'Education Masters Editorial';

  const resolvedAuthorSlug =
    authorObj?.slug ||
    authorObj?.nicename ||
    matchedCatalogAuthor?.slug ||
    matchedCatalogAuthor?.nicename ||
    (resolvedAuthorName ? resolvedAuthorName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : 'editorial');

  // Format author role cleanly
  const rawRole = authorObj?.role || matchedCatalogAuthor?.role || 'editor';
  const roleDisplayMap = {
    superadmin: 'Senior Administrator & Education Specialist',
    admin: 'Administrator & Education Specialist',
    editor: 'Senior Editor & Content Specialist',
    author: 'Author & Exam Specialist',
    writer: 'Content Writer & Exam Researcher',
  };
  const resolvedAuthorRole =
    roleDisplayMap[String(rawRole).toLowerCase()] ||
    (authorObj?.role_title || authorObj?.designation || matchedCatalogAuthor?.role || 'Education Specialist & Reviewer');

  // Bio: prioritize real user bio, then catalog bio, then personalized bio for this specific author
  const resolvedAuthorBio =
    authorObj?.bio ||
    matchedCatalogAuthor?.bio ||
    `${resolvedAuthorName} is an educational researcher and content specialist at Education Masters, dedicated to providing students and job aspirants with authentic, up-to-date exam syllabuses, pattern analysis, and recruitment insights.`;

  // Image: prioritize real user image, then catalog image, then fallback default
  const rawImage = authorObj?.image || matchedCatalogAuthor?.image;
  const resolvedAuthorImage = rawImage
    ? (rawImage.startsWith('http') || rawImage.startsWith('/') ? rawImage : getImageUrl(rawImage))
    : '/assets/img/defaults/user.png';

  const authorProfile = {
    name: resolvedAuthorName,
    slug: resolvedAuthorSlug,
    role: resolvedAuthorRole,
    bio: resolvedAuthorBio,
    image: resolvedAuthorImage,
    linkedin: authorObj?.linkedin || matchedCatalogAuthor?.linkedin || '',
    facebook: authorObj?.facebook || matchedCatalogAuthor?.facebook || '',
  };

  const featuredImg = syllabus?.featured_media
    ? getImageUrl(syllabus.featured_media)
    : syllabus?.image || '';

  // Fetch expiring jobs for sidebar
  useEffect(() => {
    let isCancelled = false;
    const fetchExpiring = async () => {
      try {
        const res = await fetch(`${API_BASE}/jobs?status=publish&limit=6&sort=app_ends`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!isCancelled && data.success && Array.isArray(data.data)) {
          setExpiringJobs(data.data);
        }
      } catch (e) {
        console.error('Error fetching sidebar jobs:', e);
      } finally {
        if (!isCancelled) setSidebarLoading(false);
      }
    };
    fetchExpiring();
    return () => {
      isCancelled = true;
    };
  }, []);

  const pageUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://educationmasters.in/syllabus/${syllabus?.slug || ''}`;

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const [internalLinkModal, setInternalLinkModal] = useState({
    isOpen: false,
    targetUrl: '',
    targetWindow: '_blank',
  });

  const handleExternalRedirect = (url, target = '_blank') => {
    if (!url) return;
    setInternalLinkModal({
      isOpen: true,
      targetUrl: url,
      targetWindow: target,
    });
  };

  const handleArticleClick = (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href) return;

    if (
      href.startsWith('#') ||
      href.startsWith('javascript:') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.includes('whatsapp.com/channel') ||
      href.includes('t.me/educationmastersin')
    ) {
      return;
    }

    if (!isInternalLink(href)) {
      e.preventDefault();
      e.stopPropagation();
      handleExternalRedirect(href, link.getAttribute('target') || '_blank');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800 font-sans antialiased">
      {/* Global typography and layout overrides */}
      <style>{`
        .syllabus-article-content {
          width: 100% !important;
          max-width: 100% !important;
          word-break: break-word;
          overflow-wrap: break-word;
        }
        .syllabus-article-content strong,
        .syllabus-article-content b {
          font-weight: 700 !important;
          color: #0f172a !important;
        }
        .syllabus-article-content table {
          width: 100% !important;
          max-width: 100% !important;
          display: table !important;
          border-collapse: separate !important;
          border-spacing: 0 !important;
          margin-top: 0.5rem !important;
          margin-bottom: 0.5rem !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 0.75rem !important;
          overflow: hidden !important;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.04) !important;
          font-size: 0.8125rem !important;
        }
        .syllabus-article-content table thead tr,
        .syllabus-article-content table thead th,
        .syllabus-article-content table thead td,
        .syllabus-article-content table th,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child td,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tr:first-child td {
          background-color: #1e1346 !important;
          color: #ffffff !important;
          font-weight: 700 !important;
          font-size: 0.8125rem !important;
          padding: 0.625rem 1rem !important;
          border: none !important;
          border-bottom: 1px solid #2d1b66 !important;
          border-right: 1px solid #2d1b66 !important;
          letter-spacing: 0.025em !important;
          line-height: 1.4 !important;
          vertical-align: middle !important;
          text-align: left !important;
        }
        .syllabus-article-content table thead *,
        .syllabus-article-content table th *,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child *,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tr:first-child * {
          color: #ffffff !important;
          font-weight: 700 !important;
          font-size: 0.8125rem !important;
          line-height: 1.4 !important;
          margin: 0 !important;
          padding: 0 !important;
          text-align: left !important;
        }
        .syllabus-article-content table th,
        .syllabus-article-content table td {
          text-align: left !important;
          vertical-align: middle !important;
        }
        .syllabus-article-content table thead th:last-child,
        .syllabus-article-content table thead td:last-child,
        .syllabus-article-content table th:last-child,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child td:last-child,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tr:first-child td:last-child {
          border-right: none !important;
        }
        /* Prevent ANY background change on hover, click, or active state on the header */
        .syllabus-article-content thead tr:hover,
        .syllabus-article-content thead tr:hover th,
        .syllabus-article-content thead tr:hover td,
        .syllabus-article-content thead tr:active,
        .syllabus-article-content table th:hover,
        .syllabus-article-content table th:active,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child:hover td,
        .syllabus-article-content table:not(:has(thead)):not(:has(th)) > tr:first-child:hover td {
          background-color: #1e1346 !important;
          color: #ffffff !important;
        }
        .syllabus-article-content table tbody tr td,
        .syllabus-article-content table td {
          padding: 0.625rem 1rem !important;
          border: none !important;
          border-bottom: 1px solid #e2e8f0 !important;
          border-right: 1px solid #e2e8f0 !important;
          color: #334155 !important;
          font-size: 0.8125rem !important;
          line-height: 1.45 !important;
          font-weight: 400 !important;
          vertical-align: middle !important;
          text-align: left !important;
          background-color: #ffffff !important;
        }
        .syllabus-article-content table tbody tr td:first-child,
        .syllabus-article-content table td:first-child {
          color: #1e293b !important;
          font-weight: 500 !important;
        }
        .syllabus-article-content table tbody td *,
        .syllabus-article-content table td * {
          font-size: 0.8125rem !important;
          line-height: 1.45 !important;
          margin: 0 !important;
          padding: 0 !important;
          text-align: left !important;
          color: inherit !important;
        }
        .syllabus-article-content table tbody td strong,
        .syllabus-article-content table tbody td b,
        .syllabus-article-content table td strong,
        .syllabus-article-content table td b {
          font-weight: 600 !important;
          color: #0f172a !important;
          font-size: 0.8125rem !important;
        }
        .syllabus-article-content table tbody tr td:last-child,
        .syllabus-article-content table td:last-child {
          border-right: none !important;
        }
        .syllabus-article-content table tbody tr:last-child td,
        .syllabus-article-content table tr:last-child td {
          border-bottom: none !important;
        }
        .syllabus-article-content table tbody tr:nth-child(even) td {
          background-color: #f8fafc !important;
        }
        .syllabus-article-content table tbody tr:nth-child(odd) td {
          background-color: #ffffff !important;
        }
        /* Hover ONLY on body rows, never on header */
        .syllabus-article-content table tbody tr:hover td {
          background-color: #f1f5f9 !important;
        }
        .syllabus-article-content table p,
        .syllabus-article-content table td p,
        .syllabus-article-content table th p {
          margin: 0 !important;
          padding: 0 !important;
          line-height: inherit !important;
        }
        .syllabus-article-content p:empty,
        .syllabus-article-content p:has(br:only-child) {
          display: none !important;
          margin: 0 !important;
        }
        .syllabus-article-content {
          font-size: 1.05rem !important;
          line-height: 1.75 !important;
          color: #1e293b !important;
        }
        .syllabus-article-content ul {
          list-style-type: disc !important;
          padding-left: 1.5rem !important;
          margin-top: 0.5rem !important;
          margin-bottom: 1.25rem !important;
          font-size: 1.05rem !important;
          line-height: 1.75 !important;
          color: #1e293b !important;
        }
        .syllabus-article-content ol {
          list-style-type: decimal !important;
          padding-left: 1.5rem !important;
          margin-top: 0.5rem !important;
          margin-bottom: 1.25rem !important;
          font-size: 1.05rem !important;
          line-height: 1.75 !important;
          color: #1e293b !important;
        }
        .syllabus-article-content li {
          margin-bottom: 0.45rem !important;
          line-height: 1.7 !important;
        }
        .syllabus-article-content a {
          color: #2563eb !important;
          text-decoration: underline !important;
          font-weight: 500 !important;
        }
        .syllabus-article-content h2 {
          font-size: 1.4rem !important;
          font-weight: 700 !important;
          color: #0f172a !important;
          line-height: 1.35 !important;
          letter-spacing: -0.015em !important;
          margin-top: 1.75rem !important;
          margin-bottom: 0.85rem !important;
        }
        .syllabus-article-content h3 {
          font-size: 1.25rem !important;
          font-weight: 600 !important;
          color: #1e293b !important;
          line-height: 1.4 !important;
          margin-top: 1.35rem !important;
          margin-bottom: 0.65rem !important;
        }
        .syllabus-article-content h4 {
          font-size: 1.1rem !important;
          font-weight: 600 !important;
          color: #1e293b !important;
          margin-top: 1.15rem !important;
          margin-bottom: 0.5rem !important;
        }
        .syllabus-article-content strong,
        .syllabus-article-content b {
          font-weight: 600 !important;
          color: #0f172a !important;
        }
        .syllabus-article-content p {
          width: 100% !important;
          max-width: 100% !important;
          margin-bottom: 1.25rem !important;
          line-height: 1.75 !important;
          color: #1e293b !important;
          font-size: 1.05rem !important;
        }
        .syllabus-overview-table {
          margin: 0 !important;
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
        }
        .syllabus-overview-table thead th {
          background-color: #1e1346 !important;
          color: #ffffff !important;
          border: none !important;
          border-bottom: 1px solid #2d1b66 !important;
          border-right: 1px solid #2d1b66 !important;
        }
        .syllabus-overview-table thead th:last-child {
          border-right: none !important;
        }
        .syllabus-overview-table thead th * {
          color: #ffffff !important;
        }
        .syllabus-overview-table td {
          border: none !important;
          border-bottom: 1px solid #e2e8f0 !important;
          border-right: 1px solid #e2e8f0 !important;
        }
        .syllabus-overview-table td:last-child {
          border-right: none !important;
        }
        .syllabus-overview-table tbody tr:last-child td {
          border-bottom: none !important;
        }
      `}</style>

      <Header />
      <LiveTicker />

      {/* Main Page Container (matches SingleArticlePage 1440px max width) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 md:py-6">
        {/* 3-Column Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================= LEFT SKYSCRAPER AD CONTAINER ================= */}
          <aside className="hidden xl:block xl:col-span-2 sticky top-20 self-start z-10">
            <DynamicAdSlot
              slotKey="article_left_skyscraper"
              fallbackSlotKeys={['syllabus_left_skyscraper']}
              dimensions="160 x 400"
              minHeight="400px"
              className="w-[160px] h-[400px] mx-auto"
            >
              <div className="w-[160px] h-[400px] mx-auto bg-slate-900 text-white rounded overflow-hidden shadow-sm relative group flex flex-col justify-between">
                <div className="p-2.5 text-center border-b border-slate-800">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">Sponsored Ad</span>
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between text-center">
                  <p className="text-xs font-semibold leading-snug text-slate-100">
                    Latest Government Exam &amp; Career Updates 2026
                  </p>
                  <div className="w-full flex-1 my-3 bg-gradient-to-b from-blue-950 to-slate-900 rounded flex items-center justify-center border border-blue-900/50 p-2.5">
                    <span className="text-[11px] text-blue-200 font-medium leading-tight">100% Verified Job Alerts &amp; Preparation</span>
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

          {/* ================= CENTER MAIN ARTICLE CONTENT ================= */}
          <section className="col-span-1 lg:col-span-8 xl:col-span-7 space-y-4">
            {/* Top Breadcrumb Navigation */}
            <nav className="flex items-center space-x-1.5 text-xs text-slate-500 mb-2 overflow-x-auto whitespace-nowrap scrollbar-none [&::-webkit-scrollbar]:hidden">
              <Link href="/" className="hover:text-blue-600 font-normal">Home</Link>
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              <Link href="/syllabus" className="hover:text-blue-600 font-normal">Syllabus</Link>
              <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="text-slate-600 font-normal truncate max-w-[400px]">
                {examName}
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
                        <span className="text-xs text-blue-200 hidden sm:inline font-medium">Top Syllabus &amp; Pattern</span>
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
                  <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-600/10 to-transparent pointer-events-none" />
                </div>
              </DynamicAdSlot>
            </div>

            <article onClick={handleArticleClick} className="space-y-3 sm:space-y-4 md:space-y-3">
              {/* Main Title */}
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 leading-snug sm:leading-tight">
                {title}
              </h1>

              {/* Byline Meta: Mobile View (< sm) */}
              <div className="sm:hidden flex flex-col gap-2 py-1 text-xs border-b border-slate-100 pb-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-slate-600 min-w-0">
                    <span className="shrink-0 text-slate-400">By</span>
                    <Link
                      href={`/author/${encodeURIComponent(authorProfile.slug)}`}
                      className="font-bold text-slate-900 hover:text-blue-600 transition truncate max-w-[130px]"
                      title={authorProfile.name}
                    >
                      {authorProfile.name}
                    </Link>
                    <span className="text-slate-300">•</span>
                    <span className="shrink-0 text-slate-500">
                      {formatDate(syllabus?.updated_at || syllabus?.created_at)}
                    </span>
                  </div>

                  {downloadTargetUrl && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>Download Available</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 min-w-0 text-[11.5px]">
                  <div className="flex items-center gap-1 shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-400 shrink-0">In</span>
                    <Link href="/syllabus" className="text-slate-900 font-bold hover:text-blue-600 transition">
                      Syllabus
                    </Link>
                  </div>

                  {authorityText && (
                    <span
                      className="min-w-0 max-w-[65%] text-[10px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200 truncate"
                      title={authorityText}
                    >
                      {authorityText}
                    </span>
                  )}
                </div>
              </div>

              {/* Byline Meta: Desktop View (>= sm) */}
              <div className="hidden sm:flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-600 font-normal border-b border-slate-100 pb-2">
                <div className="flex items-center gap-x-2 min-w-0 flex-1 overflow-hidden">
                  <span className="inline-flex items-center shrink-0 whitespace-nowrap">
                    By&nbsp;
                    <Link
                      href={`/author/${encodeURIComponent(authorProfile.slug)}`}
                      className="font-bold text-slate-900 hover:text-blue-600 hover:underline transition truncate max-w-[160px]"
                      title={authorProfile.name}
                    >
                      {authorProfile.name}
                    </Link>
                  </span>

                  <span className="text-slate-300 select-none shrink-0">•</span>

                  <span className="inline-flex items-center shrink-0 whitespace-nowrap">
                    In&nbsp;
                    <Link href="/syllabus" className="text-slate-900 font-bold hover:text-blue-600 hover:underline transition">
                      Syllabus
                    </Link>
                  </span>

                  <span className="text-slate-300 select-none shrink-0">•</span>

                  <span className="inline-flex items-center shrink-0 whitespace-nowrap">
                    Posted:&nbsp;<strong className="font-bold text-slate-900">{formatDate(syllabus?.updated_at || syllabus?.created_at)}</strong>
                  </span>

                  {authorityText && (
                    <>
                      <span className="text-slate-300 select-none shrink-0">•</span>
                      <span
                        className="min-w-0 flex-1 truncate text-slate-700 font-medium"
                        title={authorityText}
                      >
                        {authorityText}
                      </span>
                    </>
                  )}
                </div>

                {downloadTargetUrl && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Download Available</span>
                  </span>
                )}
              </div>

              {/* Featured Banner Image */}
              {featuredImg && (
                <div className="w-full my-2 sm:my-3.5 relative overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 shadow-2xs flex items-center justify-center">
                  {!isBannerLoaded && (
                    <div
                      className="w-full aspect-[16/9] bg-gradient-to-r from-slate-100 via-slate-200/70 to-slate-100 animate-pulse pointer-events-none absolute inset-0"
                      aria-hidden="true"
                    />
                  )}
                  <img
                    src={featuredImg}
                    alt={title}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    onLoad={() => setIsBannerLoaded(true)}
                    className="w-full h-auto max-h-[520px] object-contain relative z-10"
                    onError={(e) => {
                      setIsBannerLoaded(true);
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}

              {/* Social Share Bar (Matches SingleArticlePage and User Target) */}
              <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 py-1.5 sm:py-2.5 border-y border-slate-200/80 my-2 sm:my-3 bg-slate-50/60 px-2.5 sm:px-3 rounded-lg">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mr-1">Share:</span>

                  {/* WhatsApp */}
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(title + ' ' + pageUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center justify-center h-8 px-2.5 bg-[#25D366] hover:bg-[#1eb956] text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                    title="Share on WhatsApp"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.157 4.228 4.228-1.157z" />
                    </svg>
                    <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                      WhatsApp
                    </span>
                  </a>

                  {/* Telegram */}
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(title)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center justify-center h-8 px-2.5 bg-[#0088cc] hover:bg-[#0077b5] text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                    title="Share on Telegram"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24">
                      <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.942z" />
                    </svg>
                    <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                      Telegram
                    </span>
                  </a>

                  {/* Facebook */}
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center justify-center h-8 px-2.5 bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                    title="Share on Facebook"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-300 ease-out group-hover:max-w-24 group-hover:opacity-100 group-hover:ml-1.5">
                      Facebook
                    </span>
                  </a>

                  {/* Twitter / X */}
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title + ' ' + pageUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center justify-center h-8 px-2.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-full shadow-2xs hover:shadow-md transition-all duration-300 ease-out transform hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                    title="Share on X / Twitter"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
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
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="text-emerald-700 font-semibold ml-1 text-xs">Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform duration-300 group-hover:scale-110" />
                      <span className="ml-1 text-xs">Copy</span>
                    </>
                  )}
                </button>
              </div>

              {/* EDITOR 1: Syllabus Overview & Description */}
              {syllabus?.description && (
                <section className="my-4">
                  <div
                    className="syllabus-article-content prose max-w-none text-slate-800 leading-relaxed font-sans text-[15px] sm:text-base md:text-[17px]"
                    dangerouslySetInnerHTML={{ __html: syllabus.description }}
                  />
                </section>
              )}

              {/* SYLLABUS OVERVIEW TABLE (Navy Purple Header & Visit Website Button) */}
              {overviewRows.length > 0 && (
                <section className="my-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <h2 className="text-xl sm:text-2xl md:text-[1.4rem] font-bold text-slate-900 tracking-tight mb-3">
                      {cleanExamName ? `${cleanExamName} Exam Overview` : 'Exam Overview'}
                    </h2>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
                    <table className="syllabus-overview-table w-full text-left border-collapse m-0">
                      <thead>
                        <tr className="bg-[#1e1346] text-white">
                          <th className="w-2/5 sm:w-1/3 py-2.5 px-4 text-white font-bold text-xs sm:text-sm tracking-wide border-b border-r border-[#2d1b66]">
                            Particular
                          </th>
                          <th className="py-2.5 px-4 text-white font-bold text-xs sm:text-sm tracking-wide border-b border-[#2d1b66]">
                            Exam Details
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {overviewRows.map((row, idx) => {
                          const particularLower = String(row.particular || '').toLowerCase();
                          const isWebsiteRow =
                            row.is_link ||
                            particularLower.includes('official website') ||
                            particularLower.includes('website') ||
                            (row.details &&
                              (row.details.includes('.gov.in') ||
                                row.details.includes('.nic.in') ||
                                row.details.includes('.edu')));

                          const targetUrl =
                            row.link_url ||
                            (row.details?.startsWith('http')
                              ? row.details
                              : row.details
                                ? `https://${row.details}`
                                : '');

                          // Synchronize any outdated year (e.g. 2024, 2025) in row details to current page year (2026)
                          const formattedDetails = String(row.details || '').replace(/\b202[0-5]\b/g, pageYear);
                          const isLastRow = idx === overviewRows.length - 1;

                          return (
                            <tr
                              key={idx}
                              className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}
                            >
                              <td className={`py-2.5 px-4 text-slate-800 font-medium text-xs sm:text-sm border-r border-slate-200 ${isLastRow ? 'border-b-0' : 'border-b'}`}>
                                {row.particular}
                              </td>
                              <td className={`py-2.5 px-4 text-slate-700 text-xs sm:text-sm border-slate-200 ${isLastRow ? 'border-b-0' : 'border-b'}`}>
                                {isWebsiteRow && targetUrl ? (
                                  <button
                                    type="button"
                                    onClick={() => handleExternalRedirect(targetUrl, '_blank')}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold transition cursor-pointer"
                                  >
                                    <span>Visit Website</span>
                                    <ExternalLink className="w-3 h-3 text-blue-600" />
                                  </button>
                                ) : (
                                  <span>{formattedDetails || '—'}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* DIRECT DOWNLOAD SYLLABUS CTA BOX (Only visible when a valid download link is inserted) */}
              {downloadTargetUrl && (
                <section className="my-4">
                  <div className="relative rounded-xl bg-[#1e1346] border border-[#2d1b66] p-5 sm:p-7 text-center text-white shadow-md overflow-hidden group">
                    {/* Subtle top glow */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-16 bg-indigo-500/15 blur-2xl rounded-full pointer-events-none" />

                    <div className="relative z-10 max-w-xl mx-auto space-y-2.5">
                      <h3 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight text-white">
                        {downloadBox.title || 'Direct Download Syllabus'}
                      </h3>
                      <p className="text-slate-300 text-xs sm:text-sm font-normal leading-relaxed">
                        {downloadBox.subtitle ||
                          'Click the button below to visit the official website and download your syllabus.'}
                      </p>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => handleExternalRedirect(downloadTargetUrl, '_blank')}
                          className="inline-flex items-center gap-2 px-6 py-2.5 sm:px-7 sm:py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg shadow transition text-xs sm:text-sm active:scale-95 cursor-pointer"
                        >
                          <Download className="w-4 h-4 text-slate-950 shrink-0" />
                          <span>{downloadBox.button_text || 'Download Syllabus'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* EDITOR 4: Subject-Wise & Unit-Wise Syllabus (Visible First) */}
              {syllabus?.detailed_syllabus && (
                <section className="my-4">
                  <h2 className="text-xl sm:text-2xl md:text-[1.4rem] font-bold text-slate-900 tracking-tight mb-3">
                    {examPrefix ? `${examPrefix} ` : ''}Subject-Wise &amp; Unit-Wise Syllabus
                  </h2>
                  <div
                    className="syllabus-article-content prose max-w-none text-slate-800 leading-relaxed font-sans text-[15px] sm:text-base md:text-[17px]"
                    dangerouslySetInnerHTML={{ __html: syllabus.detailed_syllabus }}
                  />
                </section>
              )}

              {/* EDITOR 2: Exam Pattern & Marking Scheme */}
              {syllabus?.exam_pattern && (
                <section className="my-4">
                  <h2 className="text-xl sm:text-2xl md:text-[1.4rem] font-bold text-slate-900 tracking-tight mb-3">
                    {examPatternHeading}
                  </h2>
                  <div
                    className="syllabus-article-content prose max-w-none text-slate-800 leading-relaxed font-sans text-[15px] sm:text-base md:text-[17px]"
                    dangerouslySetInnerHTML={{ __html: syllabus.exam_pattern }}
                  />
                </section>
              )}

              {/* EDITOR 3: Preparation Tips & Conclusion (Visible after Editor 4 & 2) */}
              {syllabus?.selection_process && (
                <section className="my-4">
                  <h2 className="text-xl sm:text-2xl md:text-[1.4rem] font-bold text-slate-900 tracking-tight mb-3">
                    {examPrefix ? `${examPrefix} ` : ''}Preparation Tips &amp; Conclusion
                  </h2>
                  <div
                    className="syllabus-article-content prose max-w-none text-slate-800 leading-relaxed font-sans text-[15px] sm:text-base md:text-[17px]"
                    dangerouslySetInnerHTML={{ __html: syllabus.selection_process }}
                  />
                </section>
              )}

              {/* RELATABLE LINKS SECTION (Compact List / Rows: 1 link per row sequentially) */}
              {relatableLinks.length > 0 && (
                <section className="my-4">
                  <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <ExternalLink className="w-4 h-4 text-blue-600" />
                    <span>Important Relatable Links</span>
                  </h3>
                  <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 shadow-2xs bg-white">
                    {relatableLinks.map((linkItem, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 sm:px-4 hover:bg-slate-50 transition group"
                      >
                        <span className="text-xs sm:text-sm font-medium text-slate-800 group-hover:text-blue-600 transition truncate pr-3">
                          {linkItem.title || 'Related Link'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (linkItem.url) {
                              if (linkItem.is_external || !isInternalLink(linkItem.url)) {
                                handleExternalRedirect(linkItem.url, linkItem.is_external ? '_blank' : '_self');
                              } else {
                                window.location.href = linkItem.url;
                              }
                            }
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline shrink-0 cursor-pointer"
                        >
                          <span>Visit Link</span>
                          <ChevronRight className="w-3.5 h-3.5 text-blue-600 group-hover:translate-x-0.5 transition" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* FAQS ACCORDION (Compact, clean, professional) */}
              {faqs.length > 0 && (
                <section className="my-4">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mb-3 flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-blue-600" />
                    <span>Frequently Asked Questions</span>
                  </h2>
                  <div className="space-y-2">
                    {faqs.map((faq, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div
                          key={idx}
                          className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-2xs transition"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                            className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 font-semibold text-slate-900 text-xs sm:text-sm hover:bg-slate-50 transition"
                          >
                            <span>{faq.question}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-blue-600' : ''
                                }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="px-4 pb-3.5 pt-1 text-xs sm:text-sm text-slate-600 font-normal leading-relaxed border-t border-slate-100 bg-slate-50/50">
                              <div dangerouslySetInnerHTML={{ __html: faq.answer }} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Official Disclaimer Box */}
              <div className="w-full my-6 p-3 sm:p-3.5 bg-[#fef9ed] border border-[#f5dfb8] rounded-lg text-xs text-[#8a5314] leading-relaxed">
                <strong className="font-semibold">Disclaimer:</strong> The content shown on this page related to government jobs, admit cards, results, and syllabus is either sourced from various internet portals or directly from official government websites. We do not claim any affiliation or authority over this content. It is solely for information providing purposes.
              </div>

              {/* Professional Author Box Matching SingleArticlePage Reference */}
              <div className="my-8 p-4 sm:p-5 bg-gradient-to-br from-slate-50/95 to-[#f8f9fa] border border-slate-200/90 rounded-xl flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5 shadow-2xs">
                {/* Left Square Avatar Frame */}
                <Link
                  href={`/author/${encodeURIComponent(authorProfile.slug)}`}
                  className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-slate-100 border border-slate-200/90 rounded-xl p-1 shadow-xs overflow-hidden block group hover:border-blue-400 transition-all duration-300"
                  title="View Author Profile"
                >
                  <img
                    src={authorProfile.image}
                    alt={authorProfile.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.src = '/assets/img/defaults/user.png';
                    }}
                  />
                </Link>

                {/* Right Bio Content */}
                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <Link
                      href={`/author/${encodeURIComponent(authorProfile.slug)}`}
                      className="text-lg font-bold text-slate-900 hover:text-blue-600 hover:underline leading-tight transition inline-block"
                    >
                      {authorProfile.name}
                    </Link>
                    <span className="bg-orange-50 text-orange-700 border border-orange-200/80 font-bold text-[10px] px-2.5 py-0.5 rounded-full capitalize leading-none">
                      {authorProfile.role}
                    </span>
                  </div>

                  <div>
                    <p
                      className={`text-xs sm:text-sm text-slate-600 font-normal leading-relaxed transition-all duration-200 ${!isAuthorBioExpanded ? 'line-clamp-3' : ''
                        }`}
                    >
                      {authorProfile.bio}
                    </p>
                    {authorProfile.bio.length > 140 && (
                      <button
                        type="button"
                        onClick={() => setIsAuthorBioExpanded(!isAuthorBioExpanded)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline mt-1 inline-flex items-center gap-0.5 cursor-pointer focus:outline-none transition-colors"
                      >
                        {isAuthorBioExpanded ? 'Read Less' : 'Read More...'}
                      </button>
                    )}
                  </div>

                  {/* Social Media Row (LinkedIn & Facebook) */}
                  {(authorProfile.linkedin || authorProfile.facebook) && (
                    <div className="flex items-center justify-center sm:justify-start gap-2 pt-1.5 flex-wrap">
                      {authorProfile.linkedin && (
                        <a
                          href={formatSocialUrl('linkedin', authorProfile.linkedin)}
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
                      {authorProfile.facebook && (
                        <a
                          href={formatSocialUrl('facebook', authorProfile.facebook)}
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

              {/* Relatable Subjects & Syllabuses Grid at Bottom (Matches Others Category Jobs) */}
              {recentSyllabuses.length > 0 && (
                <div className="my-8 pt-4 border-t border-slate-200">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-4">
                    Related Exam Syllabuses
                  </h3>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                    {recentSyllabuses.slice(0, 6).map((item, idx) => (
                      <Link
                        key={item._id || idx}
                        href={`/syllabus/${item.slug}`}
                        className="group bg-white border border-slate-200 rounded-md overflow-hidden hover:shadow-md transition duration-200 flex flex-col"
                      >
                        <div className="w-full h-28 sm:h-32 bg-slate-100 overflow-hidden relative flex items-center justify-center">
                          {item.featured_media || item.image ? (
                            <img
                              src={getImageUrl(item.featured_media) || item.image}
                              alt={item.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 group-hover:bg-blue-600 group-hover:text-white transition">
                              <BookOpen className="w-6 h-6" />
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between">
                          <h4 className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-blue-600 line-clamp-2 leading-snug">
                            {item.title}
                          </h4>
                          <span className="text-[11px] text-slate-400 mt-1 block">
                            {item.exam_name || item.dept || 'Exam Syllabus'}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </article>
          </section>

          {/* ================= RIGHT SIDEBAR ================= */}
          <aside className="col-span-1 lg:col-span-4 xl:col-span-3 sticky top-20 self-start z-10 space-y-4">
            {/* Top Right Square Ad Space */}
            <SidebarTopSquareAd />

            {/* Sidebar Tab Widget: Jobs Expiring Soon / Recent Syllabuses */}
            <div className="bg-[#f8f9fa] border border-slate-200 rounded-xl p-3.5 shadow-2xs">
              <div className="flex border-b border-slate-200 -mx-3.5 -mt-3.5 mb-3.5 bg-[#e9ecef]/50 rounded-t-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSidebarTab('expiring')}
                  className={`flex-1 py-3 px-2 text-center text-xs sm:text-sm transition cursor-pointer ${sidebarTab === 'expiring'
                    ? 'bg-[#e9ecef] text-slate-900 border-r border-slate-200 font-bold'
                    : 'bg-white/60 text-[#2563eb] hover:bg-white border-r border-slate-200 font-semibold'
                    }`}
                >
                  Jobs Expiring Soon
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('syllabus')}
                  className={`flex-1 py-3 px-2 text-center text-xs sm:text-sm transition cursor-pointer ${sidebarTab === 'syllabus'
                    ? 'bg-[#e9ecef] text-slate-900 font-bold'
                    : 'bg-white/60 text-[#2563eb] hover:bg-white font-semibold'
                    }`}
                >
                  Recent Syllabuses
                </button>
              </div>

              {sidebarTab === 'expiring' ? (
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-2 px-0.5">
                    <span className="font-normal text-slate-600">
                      {expiringJobs.length > 0 ? `${expiringJobs.length} Jobs expiring soon` : 'Jobs expiring soon'}
                    </span>
                    <Link
                      href="/jobs-expiring-in-30-days"
                      className="text-[#2563eb] font-medium hover:underline text-xs"
                    >
                      View All
                    </Link>
                  </div>
                  <hr className="border-slate-200 mb-3.5" />

                  {sidebarLoading ? (
                    <div className="space-y-3 py-1">
                      {[1, 2, 3].map((n) => (
                        <div key={n} className="flex items-start space-x-3 animate-pulse">
                          <div className="w-[80px] h-[55px] rounded bg-slate-200 shrink-0" />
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
                        <Link
                          key={job._id || idx}
                          href={`/job/${job.slug}`}
                          className="flex items-start space-x-3 group block transition"
                        >
                          <div className="w-[85px] h-[58px] shrink-0 rounded border border-slate-200 overflow-hidden bg-slate-100">
                            <img
                              src={getImageUrl(job.featured_media) || job.image || '/assets/img/defaults/logo_full.png'}
                              alt={job.title}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                              onError={(e) => {
                                e.currentTarget.src = '/assets/img/defaults/logo_full.png';
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs sm:text-sm font-medium text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                              {job.title}
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Apply ends: {formatDate(job.app_ends)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 py-3 text-center">No expiring jobs found.</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-2 px-0.5">
                    <span className="font-normal text-slate-600">Latest Exam Syllabuses</span>
                    <Link href="/syllabus" className="text-[#2563eb] font-medium hover:underline text-xs">
                      View All
                    </Link>
                  </div>
                  <hr className="border-slate-200 mb-3.5" />

                  {recentSyllabuses.length > 0 ? (
                    recentSyllabuses.slice(0, 6).map((item, idx) => (
                      <Link
                        key={item._id || idx}
                        href={`/syllabus/${item.slug}`}
                        className="flex items-start space-x-3 group block transition"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white transition">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs sm:text-sm font-medium text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                            {item.title}
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            {item.exam_name || item.dept || 'Exam Syllabus'}
                          </span>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 py-3 text-center">No other syllabuses found.</p>
                  )}
                </div>
              )}
            </div>

            {/* Quick Links Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Popular Exam Preparation</span>
              </h4>
              <div className="flex flex-wrap gap-2 text-xs">
                {['SSC CGL', 'UPSC CSE', 'RRB NTPC', 'IBPS PO', 'SBI Clerk', 'CTET', 'NDA Exam'].map((tag) => (
                  <Link
                    key={tag}
                    href={`/syllabus?search=${encodeURIComponent(tag)}`}
                    className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-600 rounded-md text-slate-700 transition"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <InternalLinkModal
        isOpen={internalLinkModal.isOpen}
        onClose={() => setInternalLinkModal((prev) => ({ ...prev, isOpen: false }))}
        targetUrl={internalLinkModal.targetUrl}
        targetWindow={internalLinkModal.targetWindow}
        onComplete={(url) => {
          if (url && typeof window !== 'undefined') {
            window.open(url, internalLinkModal.targetWindow || '_blank');
          }
        }}
      />

      <Footer />
    </div>
  );
}
