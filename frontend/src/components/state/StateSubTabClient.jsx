'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import GlobalLoader from '@/components/GlobalLoader';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';
import StatePortalShell from './StatePortalShell';
import MobileBottomFilterSheet from './MobileBottomFilterSheet';
import StateMobileViewToggle from './StateMobileViewToggle';
import StateMobileListingCard from './StateMobileListingCard';
import {
  resolveCanonicalStateInfo,
  formatStateDate,
  resolveStateTabData,
} from './statePortalConfig';
import {
  StateTabFeaturedBanner,
  StateTabTopDescription,
  StateTabBottomDescription,
} from './StateTabContentBlocks';
import {
  Search,
  ArrowRight,
  ChevronDown,
  Ticket,
  Award,
  FileText,
  Newspaper,
  BookOpen,
  X,
  Loader2,
  SlidersHorizontal,
} from 'lucide-react';

const TAB_CONFIG = {
  'admit-cards': {
    sectionTitle: (name) => `${name} government Admit Cards exams & Hall Tickets 2026`,
    countSuffix: 'Admit Cards',
    searchPlaceholder: (name) => `Search ${name} admit cards by exam or board...`,
    fallbackHref: '/admit-cards',
    fallbackLabel: 'Browse All India Admit Cards',
    emptyTitle: (name) => `No Admit Cards Found for ${name}`,
    itemDetailPrefix: '/admit-card',
    itemActionText: 'Download Admit Card',
    fallbackImg: '/id-card.png',
    fallbackBadge: 'Admit Card',
    datePrefix: 'Exam Date:',
    fallbackDescription: (title) =>
      `Download official hall ticket, exam city intimation slip, shift timing, and exam day instructions for ${title}.`,
    icon: Ticket,
  },
  results: {
    sectionTitle: (name) => `${name} Exam Results & Merit Lists 2026`,
    countSuffix: 'Results',
    searchPlaceholder: (name) => `Search ${name} results by exam or post...`,
    fallbackHref: '/results',
    fallbackLabel: 'Browse All India Results',
    emptyTitle: (name) => `No Results Published Yet for ${name}`,
    itemDetailPrefix: '/result',
    itemActionText: 'Check Result',
    fallbackImg: '/exam-results.png',
    fallbackBadge: 'Exam Result',
    datePrefix: 'Declared:',
    fallbackDescription: (title) =>
      `Check declared merit list, category-wise cut-off marks, scorecard download link, and selection list for ${title}.`,
    icon: Award,
  },
  articles: {
    sectionTitle: (name) => `${name} Preparation Articles & Guides`,
    countSuffix: 'Articles',
    searchPlaceholder: (name) => `Search ${name} articles and preparation guides...`,
    fallbackHref: '/category/articles',
    fallbackLabel: 'Browse All Articles',
    emptyTitle: (name) => `No Articles Found for ${name}`,
    itemDetailPrefix: '/article',
    itemActionText: 'Read Article',
    fallbackImg: '/articles.png',
    fallbackBadge: 'Study Guide',
    datePrefix: 'Published:',
    fallbackDescription: (title) =>
      `Read complete preparation insights, exam strategy, state GK highlights, and official updates for ${title}.`,
    icon: FileText,
  },
  news: {
    sectionTitle: (name) => `${name} Latest News & Updates 2026`,
    countSuffix: 'News',
    searchPlaceholder: (name) => `Search ${name} news and latest updates...`,
    fallbackHref: '/category/news',
    fallbackLabel: 'Browse All News',
    emptyTitle: (name) => `No News Found for ${name}`,
    itemDetailPrefix: '/article',
    itemActionText: 'Read News',
    fallbackImg: '/articles.png',
    fallbackBadge: 'State News',
    datePrefix: 'Published:',
    fallbackDescription: (title) =>
      `Read the latest official news, government announcements, exam updates, and notifications for ${title}.`,
    icon: Newspaper,
  },
  syllabus: {
    sectionTitle: (name) => `${name} Exam Syllabus & Pattern 2026`,
    countSuffix: 'Syllabuses',
    searchPlaceholder: (name) => `Search ${name} syllabus by post or department...`,
    fallbackHref: '/syllabus',
    fallbackLabel: 'Browse All Exam Syllabuses',
    emptyTitle: (name) => `No Syllabuses Listed Yet for ${name}`,
    itemDetailPrefix: '/syllabus',
    itemActionText: 'View Syllabus',
    fallbackImg: '/syllabus.png',
    fallbackBadge: 'Exam Syllabus',
    datePrefix: 'Updated:',
    fallbackDescription: (title) =>
      `Check detailed subject-wise topics, tier exam pattern, marking scheme, and syllabus PDF for ${title}.`,
    icon: BookOpen,
  },
};

function ListingThumbnail({ media, title, fallbackImg, badgeLabel, href }) {
  const resolvedUrl = getImageUrl(media, '');
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      href={href}
      className="w-full sm:w-52 h-36 border border-slate-200/80 rounded-xl overflow-hidden bg-slate-50 shrink-0 block relative"
    >
      {resolvedUrl && !imgFailed ? (
        <img
          src={resolvedUrl}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-slate-50 via-blue-50/45 to-slate-100 flex flex-col items-center justify-center p-3 gap-2">
          <div className="w-12 h-12 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center p-2">
            <img
              src={fallbackImg}
              alt={badgeLabel}
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#0b63b6]">
            {badgeLabel}
          </span>
        </div>
      )}
    </Link>
  );
}

export default function StateSubTabClient({ slug, tabType = 'admit-cards', initialProfile = null }) {
  const cfg = TAB_CONFIG[tabType] || TAB_CONFIG['admit-cards'];
  const TabIcon = cfg.icon;

  const initialSeedList = useMemo(() => {
    if (!initialProfile) return [];
    if (tabType === 'admit-cards') return initialProfile.admitCards || [];
    if (tabType === 'results') return initialProfile.results || [];
    if (tabType === 'articles') return initialProfile.articles || [];
    if (tabType === 'news') return initialProfile.news || [];
    return initialProfile.syllabuses || [];
  }, [initialProfile, tabType]);

  const [profile, setProfile] = useState(initialProfile);
  const [items, setItems] = useState(initialSeedList);
  const [total, setTotal] = useState(initialSeedList.length);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(initialSeedList.length === 0);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list');
  const hasLoadedOnceRef = useRef(initialSeedList.length > 0);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    fetch(`${API_BASE}/states/public/${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && json.data) {
          setProfile(json.data);
        }
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const buildFetchUrl = (pageNum, queryTerm) => {
    const params = new URLSearchParams({
      state: slug,
      status: 'publish',
      page: String(pageNum),
      limit: '12',
    });
    if (queryTerm) params.set('search', queryTerm);

    if (tabType === 'admit-cards') return `${API_BASE}/admit-cards?${params.toString()}`;
    if (tabType === 'results') return `${API_BASE}/results?${params.toString()}`;
    if (tabType === 'articles') return `${API_BASE}/blogs?${params.toString()}`;
    if (tabType === 'news') {
      params.set('category', 'news');
      return `${API_BASE}/blogs?${params.toString()}`;
    }
    return `${API_BASE}/syllabus?${params.toString()}`;
  };

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    const loadFirstPage = async () => {
      if (!hasLoadedOnceRef.current) {
        setLoading(true);
      } else {
        setIsSearching(true);
      }
      try {
        const res = await fetch(buildFetchUrl(1, activeSearch), { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;

        let list = Array.isArray(json?.data) ? json.data : [];
        let count = Number(json?.total ?? json?.count ?? list.length);

        if (list.length === 0 && (tabType === 'admit-cards' || tabType === 'results')) {
          const fallbackParams = new URLSearchParams({
            type: tabType === 'admit-cards' ? 'admit-card' : 'result',
            state: slug,
            status: 'publish',
            page: '1',
            limit: '12',
          });
          if (activeSearch) fallbackParams.set('search', activeSearch);
          const fbRes = await fetch(`${API_BASE}/blogs?${fallbackParams.toString()}`, {
            cache: 'no-store',
          });
          const fbJson = await fbRes.json();
          if (!cancelled && Array.isArray(fbJson?.data) && fbJson.data.length > 0) {
            list = fbJson.data.map((entry) => ({
              ...entry,
              _resolvedFallbackHref:
                entry.content || entry.tags
                  ? `/article/${entry.slug || entry._id}`
                  : `/job/${entry.slug || entry._id}`,
            }));
            count = Number(fbJson?.total ?? fbJson?.count ?? list.length);
          }
        }

        if (!cancelled) {
          hasLoadedOnceRef.current = true;
          setItems(list);
          setTotal(count);
          setPage(1);
        }
      } catch (err) {
        console.error(`Error loading state ${tabType}:`, err);
        if (!cancelled) {
          setItems([]);
          setTotal(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsSearching(false);
        }
      }
    };

    const timer = setTimeout(loadFirstPage, activeSearch ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, tabType, activeSearch]);

  const handleLoadMore = async () => {
    const nextPage = page + 1;
    try {
      setLoadingMore(true);
      const res = await fetch(buildFetchUrl(nextPage, activeSearch), { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        setItems((prev) => {
          const seen = new Set(prev.map((p) => String(p._id)));
          const additions = json.data.filter((it) => !seen.has(String(it._id)));
          return [...prev, ...additions];
        });
        setPage(nextPage);
      }
    } catch (err) {
      console.error('Load more error:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const stateDoc = useMemo(() => profile?.state || {}, [profile]);
  const contentKey = tabType === 'admit-cards' ? 'admit_cards' : tabType;
  const tabData = useMemo(
    () => resolveStateTabData(stateDoc, contentKey),
    [stateDoc, contentKey]
  );
  const stats = useMemo(() => profile?.stats || {}, [profile]);
  const stateInfo = resolveCanonicalStateInfo(slug, stateDoc);
  const stateName = stateInfo.name;
  const resolvedSlug = stateInfo.slug;

  const getItemDeptLabel = (item) =>
    String(
      item?.conducting_authority ||
        item?.dept ||
        item?.post ||
        item?.exam_name ||
        item?.author?.name ||
        `${stateName} State Board`
    ).trim();

  const deptOptions = useMemo(() => {
    const counts = new Map();
    items.forEach((item) => {
      const label = getItemDeptLabel(item);
      if (label) counts.set(label, (counts.get(label) || 0) + 1);
    });
    const list = [{ id: 'all', label: `All ${cfg.countSuffix}`, count: total }];
    counts.forEach((count, label) => {
      list.push({ id: label, label, count });
    });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, total, stateName, cfg.countSuffix]);

  const effectiveDept = deptOptions.some((o) => o.id === selectedDept) ? selectedDept : 'all';
  const filteredItems = useMemo(() => {
    if (effectiveDept === 'all') return items;
    return items.filter((item) => getItemDeptLabel(item) === effectiveDept);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, effectiveDept, stateName]);

  const singularLabelMap = {
    'admit-cards': 'admit card',
    results: 'result',
    articles: 'article',
    news: 'news',
    syllabus: 'syllabus',
  };
  const pluralLabel = cfg.countSuffix.toLowerCase();
  const singularLabel = singularLabelMap[tabType] || pluralLabel;
  const activeCount = effectiveDept === 'all' ? total : filteredItems.length;
  const countSummaryText =
    effectiveDept === 'all'
      ? `${activeCount} ${activeCount === 1 ? singularLabel : pluralLabel} found for ${stateName}`
      : `${activeCount} ${activeCount === 1 ? singularLabel : pluralLabel} found in ${effectiveDept} for ${stateName}`;

  return (
    <StatePortalShell
      slug={slug}
      activeTab={tabType}
      stateData={stateDoc}
      stats={stats}
      customTitle={tabData.title}
      customSubtitle={tabData.subtitle}
    >
      <StateTabFeaturedBanner
        image={tabData.featured_image}
        alt={tabData.title || `${stateName} ${cfg.countSuffix}`}
      />

      <StateTabTopDescription html={tabData.top_description} />

      {/* Compact Search Bar & Department Filter */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            {isSearching ? (
              <Loader2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#0b63b6] animate-spin" />
            ) : (
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            )}
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setActiveSearch(e.target.value.trim());
              }}
              placeholder={cfg.searchPlaceholder(stateName)}
              className="w-full pl-8 pr-8 py-1.5 sm:py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0b63b6]/20 focus:border-[#0b63b6] transition"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveSearch('');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {deptOptions.length > 2 && (
            <button
              type="button"
              onClick={() => setIsFilterOpen(true)}
              className={`sm:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                effectiveDept !== 'all'
                  ? 'bg-blue-50 border-[#0b63b6] text-[#0b63b6]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal size={13} />
              <span>Filter</span>
              {effectiveDept !== 'all' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#0b63b6]" />
              )}
            </button>
          )}

          <span className="hidden sm:inline-flex items-center justify-center text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-2.5 rounded-xl shrink-0 tabular-nums text-center">
            {countSummaryText}
          </span>
        </div>

        {/* Mobile Compact Result Summary, Active Filter Tag & List/Grid Switcher */}
        <div className="flex sm:hidden items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            <span className="inline-flex items-center font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums truncate">
              {countSummaryText}
            </span>
            {deptOptions.length > 2 && effectiveDept !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedDept('all')}
                className="inline-flex items-center gap-1 text-[#0b63b6] font-bold px-2 py-0.5 rounded-lg bg-blue-50 cursor-pointer shrink-0"
              >
                <span>Clear</span>
                <X size={11} />
              </button>
            )}
          </div>

          <StateMobileViewToggle view={mobileView} onChange={setMobileView} />
        </div>

        {deptOptions.length > 2 && (
          <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 text-xs">
            {deptOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedDept(opt.id)}
                className={`px-3 py-1.5 rounded-full font-semibold transition cursor-pointer whitespace-nowrap ${
                  effectiveDept === opt.id
                    ? 'bg-[#0b63b6] text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {deptOptions.length > 2 && (
        <MobileBottomFilterSheet
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          title="Filter by Department / Board"
          subtitle={`Filter ${stateName} ${cfg.countSuffix.toLowerCase()} by issuing authority`}
          options={deptOptions}
          selectedValue={effectiveDept}
          defaultValue="all"
          onApply={(nextVal) => setSelectedDept(nextVal)}
          itemLabel={cfg.countSuffix}
        />
      )}

      {/* Unified Horizontal Cards: Steady min-height prevents jumps while searching */}
      <div className="min-h-[440px]">
        {loading ? (
          <GlobalLoader
            text={`Loading ${stateName} updates...`}
            subtext="Fetching verified notifications and documents"
            minHeight="min-h-[260px]"
          />
        ) : filteredItems.length > 0 ? (
          <div className={`space-y-4 transition-opacity duration-150 ${isSearching ? 'opacity-60 pointer-events-none' : 'opacity-100'}`}>
            <div
              className={
                mobileView === 'list'
                  ? 'space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-slate-200/80'
                  : 'divide-y divide-slate-200/80'
              }
            >
              {filteredItems.map((item) => {
                const href = item._resolvedFallbackHref || `${cfg.itemDetailPrefix}/${item.slug || item._id}`;
                const deptName =
                  item.conducting_authority ||
                  item.dept ||
                  item.post ||
                  item.exam_name ||
                  item.author?.name ||
                  `${stateName} State Board`;
                const excerpt =
                  stripHtmlToPlainText(
                    item.description || item.content || item.exam_pattern || item.detailed_syllabus || ''
                  ) || cfg.fallbackDescription(item.title);
                const primaryScheduleDate = formatStateDate(
                  tabType === 'admit-cards'
                    ? item.exam_date || item.admit_date || item.exam_rdate || item.createdAt || item.created_at
                    : tabType === 'results'
                      ? item.result_date || item.exam_rdate || item.createdAt || item.created_at
                      : item.updatedAt || item.createdAt || item.created_at
                );
                const metaDate = formatStateDate(item.createdAt || item.created_at);
                const compactCtaMap = {
                  'admit-cards': 'Download',
                  results: 'Result',
                  articles: 'Read',
                  news: 'Read',
                  syllabus: 'View',
                };

                return (
                  <React.Fragment key={item._id}>
                    {mobileView === 'list' && (
                      <div className="sm:hidden">
                        <StateMobileListingCard
                          href={href}
                          media={item.featured_media || item.image}
                          fallbackImg={cfg.fallbackImg}
                          badgeLabel={cfg.fallbackBadge}
                          title={item.title}
                          metaPrimary={deptName}
                          stateName={stateName}
                          datePrefix={cfg.datePrefix}
                          scheduleDate={primaryScheduleDate}
                          ctaLabel={compactCtaMap[tabType] || 'View'}
                        />
                      </div>
                    )}

                    <article
                      className={`py-4 first:pt-1 last:pb-1 ${
                        mobileView === 'list' ? 'hidden sm:flex' : 'flex'
                      } flex-col sm:flex-row gap-4 group`}
                    >
                    <ListingThumbnail
                      media={item.featured_media || item.image}
                      title={item.title}
                      fallbackImg={cfg.fallbackImg}
                      badgeLabel={cfg.fallbackBadge}
                      href={href}
                    />

                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div>
                        <Link href={href} className="block">
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#0b63b6] transition-colors leading-snug">
                            {item.title}
                          </h3>
                        </Link>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-600 font-semibold mt-1">
                          <span className="text-slate-800 font-bold truncate max-w-[260px]">
                            {deptName}
                          </span>
                          <span className="text-slate-300">|</span>
                          <span>{metaDate}</span>
                          <span className="text-slate-300">|</span>
                          <span className="text-[#0b63b6] font-bold">{stateName}</span>
                          {tabType === 'syllabus' && item.total_tiers && (
                            <>
                              <span className="text-slate-300">|</span>
                              <span className="text-amber-700 font-bold">{item.total_tiers}</span>
                            </>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {excerpt}
                        </p>
                      </div>

                      <div className="mt-2.5 text-xs flex items-center justify-between gap-2">
                        <span className="text-slate-700 font-semibold">
                          {cfg.datePrefix}{' '}
                          <strong className="text-slate-950">{primaryScheduleDate}</strong>
                        </span>
                        <Link
                          href={href}
                          className="text-[#0b63b6] hover:text-[#095195] font-bold inline-flex items-center gap-1"
                        >
                          <span>{cfg.itemActionText}</span>
                          <ArrowRight size={12} />
                        </Link>
                      </div>
                    </div>
                    </article>
                  </React.Fragment>
                );
              })}
            </div>

            {items.length < total && (
              <div className="pt-4 border-t border-slate-100 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#0b63b6] rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 transition"
                >
                  <span>{loadingMore ? 'Loading...' : `Load More (${total - items.length} Remaining)`}</span>
                  <ChevronDown size={14} />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center space-y-3 border-t border-slate-100">
            <TabIcon size={32} className="mx-auto text-slate-300" />
            <h3 className="text-sm sm:text-base font-bold text-slate-800">
              {cfg.emptyTitle(stateName)}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {searchInput || effectiveDept !== 'all'
                ? `No records matching your current filter. Reset filters or explore national updates.`
                : `No updates published yet for ${stateName}. Check latest notifications or browse all-India notices.`}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {(searchInput || effectiveDept !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setActiveSearch('');
                    setSelectedDept('all');
                  }}
                  className="px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <Link
                href={`/state/${resolvedSlug}/jobs`}
                className="px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition"
              >
                View {stateName} Jobs
              </Link>
              <Link
                href={cfg.fallbackHref}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition"
              >
                {cfg.fallbackLabel} &rarr;
              </Link>
            </div>
          </div>
        )}
      </div>

      <StateTabBottomDescription html={tabData.bottom_description} />
    </StatePortalShell>
  );
}
