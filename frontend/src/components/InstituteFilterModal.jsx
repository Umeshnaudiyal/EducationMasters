'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  X,
  Check,
  BookOpen,
  Sparkles,
  Star,
  CreditCard,
  MapPin,
  Building2,
  SlidersHorizontal,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { lockBackgroundWheelWhileOpen } from '@/utils/scrollContain';

const MOBILE_TABS = [
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'states', label: 'States', icon: MapPin },
  { id: 'cities', label: 'Cities', icon: Building2 },
  { id: 'ratings', label: 'Ratings', icon: Star },
  { id: 'verified', label: 'Verified', icon: ShieldCheck },
];

const DESKTOP_ALL_TABS = [
  { id: 'courses', label: 'Courses', icon: BookOpen },
  { id: 'facilities', label: 'Facilities', icon: Sparkles },
  { id: 'ratings', label: 'By Ratings', icon: Star },
  { id: 'payment', label: 'Payment Mode', icon: CreditCard },
  { id: 'location', label: 'States & Cities', icon: MapPin },
];

const RATING_CARDS = [
  { value: '4.5', title: '4.5+ Stars', subtitle: 'Exceptional & Top Rated' },
  { value: '4.0', title: '4.0+ Stars', subtitle: 'Highly Recommended' },
  { value: '3.5', title: '3.5+ Stars', subtitle: 'Well Reviewed Academies' },
  { value: '3.0', title: '3.0+ Stars', subtitle: 'Good Overall Rating' },
  { value: '', title: 'All Ratings', subtitle: 'Show every listing' },
];

/**
 * Selectable option checkbox/radio tile shared across desktop dropdown & mobile bottom sheet
 */
function SelectableOptionTile({
  selected,
  label,
  sublabel = '',
  countBadge = null,
  leading = null,
  singleSelect = false,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
        selected
          ? 'bg-orange-50/85 border-orange-400 text-slate-900 shadow-2xs ring-1 ring-orange-400/20'
          : 'bg-white border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50/70'
      }`}
    >
      <span
        className={`w-4 h-4 ${
          singleSelect ? 'rounded-full' : 'rounded'
        } border flex items-center justify-center shrink-0 transition-colors ${
          selected
            ? 'bg-orange-500 border-orange-500 text-white'
            : 'bg-white border-slate-300 group-hover:border-slate-400'
        }`}
      >
        {selected &&
          (singleSelect ? (
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
          ) : (
            <Check className="w-3 h-3 stroke-[3]" />
          ))}
      </span>

      {leading && <span className="shrink-0 text-sm leading-none">{leading}</span>}

      <div className="min-w-0 flex-1">
        <div
          className={`text-xs sm:text-[13px] truncate ${
            selected ? 'font-semibold text-orange-950' : 'font-medium text-slate-700'
          }`}
        >
          {label}
        </div>
        {sublabel && (
          <div className="text-[10px] text-slate-400 truncate mt-0.5">{sublabel}</div>
        )}
      </div>

      {countBadge !== null && (
        <span
          className={`shrink-0 tabular-nums text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
            selected
              ? 'bg-orange-500 text-white'
              : countBadge > 0
                ? 'bg-slate-100 text-slate-600'
                : 'text-slate-300'
          }`}
        >
          {countBadge}
        </span>
      )}
    </button>
  );
}

/**
 * Reusable search input for long filter lists
 */
function FilterSearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative">
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/15 focus:border-orange-400 transition"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
          aria-label="Clear filter search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

/**
 * Unified Institute Filter Panel:
 * - Desktop ('courses' | 'facilities' | 'ratings' | 'payment' | 'location' | 'all'): anchored below the filter bar with subtle blur.
 * - Mobile ('mobile'): animated slide-up bottom sheet with professional tabs covering all filters.
 */
export default function InstituteFilterModal({
  initialTab = 'courses',
  onClose,
  onApply,
  coursesList = [],
  facilitiesList = [],
  statesList = [],
  citiesList = [],
  paymentOptions = [],
  popularHubs = [],
  getFacilityIcon,
  currentFilters,
}) {
  const isMobileSheet = initialTab === 'mobile';
  const showDesktopTabsBar = !isMobileSheet && (initialTab === 'all' || initialTab === 'location');

  const [activeTab, setActiveTab] = useState(() => {
    if (isMobileSheet) return 'courses';
    return DESKTOP_ALL_TABS.some((t) => t.id === initialTab) ? initialTab : 'courses';
  });

  const [draft, setDraft] = useState(() => ({
    verifiedOnly: Boolean(currentFilters.verifiedOnly),
    selectedRating: currentFilters.selectedRating || '',
    selectedCourse: currentFilters.selectedCourse || '',
    selectedFacilities: Array.isArray(currentFilters.selectedFacilities)
      ? [...currentFilters.selectedFacilities]
      : [],
    selectedPaymentModes: Array.isArray(currentFilters.selectedPaymentModes)
      ? [...currentFilters.selectedPaymentModes]
      : [],
    selectedState: currentFilters.selectedState || '',
    selectedCity: currentFilters.selectedCity || '',
  }));

  const [courseQuery, setCourseQuery] = useState('');
  const [facilityQuery, setFacilityQuery] = useState('');
  const [stateQuery, setStateQuery] = useState('');
  const [cityQuery, setCityQuery] = useState('');

  // Close cleanly on Escape & lock background wheel scroll while open
  useEffect(() => {
    const unlockWheel = lockBackgroundWheelWhileOpen();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlockWheel();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const toggleMultiValue = (key, value) => {
    setDraft((prev) => {
      const list = prev[key] || [];
      const exists = list.some((item) => item.toLowerCase() === value.toLowerCase());
      return {
        ...prev,
        [key]: exists
          ? list.filter((item) => item.toLowerCase() !== value.toLowerCase())
          : [...list, value],
      };
    });
  };

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return q
      ? coursesList.filter((c) => (c.name || '').toLowerCase().includes(q))
      : coursesList;
  }, [coursesList, courseQuery]);

  const filteredFacilities = useMemo(() => {
    const q = facilityQuery.trim().toLowerCase();
    return q
      ? facilitiesList.filter((f) => (f.name || f).toLowerCase().includes(q))
      : facilitiesList;
  }, [facilitiesList, facilityQuery]);

  const filteredStates = useMemo(() => {
    const q = stateQuery.trim().toLowerCase();
    return q
      ? statesList.filter((s) => (s.name || '').toLowerCase().includes(q))
      : statesList;
  }, [statesList, stateQuery]);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    let pool = citiesList.map((c) => ({
      ...c,
      displayCount: draft.selectedState
        ? c.stateCounts?.[draft.selectedState] ?? 0
        : c.count ?? 0,
    }));

    if (draft.selectedState) {
      pool = pool.filter(
        (c) =>
          c.displayCount > 0 ||
          c.state?.slug === draft.selectedState ||
          String(c.state?._id || c.state) === String(draft.selectedState)
      );
    } else if (!q) {
      const populated = pool.filter((c) => c.displayCount > 0);
      if (populated.length > 0) {
        pool = populated;
      } else {
        const majors = pool.filter((c) => c.is_major);
        if (majors.length > 0) pool = majors;
      }
    }

    if (q) {
      pool = pool.filter((c) => (c.name || '').toLowerCase().includes(q));
    }

    pool.sort((a, b) => {
      if (b.displayCount !== a.displayCount) return b.displayCount - a.displayCount;
      return (a.name || '').localeCompare(b.name || '');
    });

    if (pool.length === 0 && !draft.selectedState && !q) {
      return popularHubs.map((h) => ({ _id: h.name, name: h.name, displayCount: 0 }));
    }
    return pool.slice(0, q ? 60 : 45);
  }, [citiesList, draft.selectedState, cityQuery, popularHubs]);

  const getTabCount = (tabId) => {
    if (tabId === 'courses') return draft.selectedCourse ? 1 : 0;
    if (tabId === 'facilities') return draft.selectedFacilities.length;
    if (tabId === 'ratings') return draft.selectedRating ? 1 : 0;
    if (tabId === 'payment') return draft.selectedPaymentModes.length;
    if (tabId === 'states') return draft.selectedState ? 1 : 0;
    if (tabId === 'cities') return draft.selectedCity ? 1 : 0;
    if (tabId === 'location') return (draft.selectedState ? 1 : 0) + (draft.selectedCity ? 1 : 0);
    if (tabId === 'verified') return draft.verifiedOnly ? 1 : 0;
    return 0;
  };

  const totalDraftCount =
    (draft.verifiedOnly ? 1 : 0) +
    (draft.selectedRating ? 1 : 0) +
    (draft.selectedCourse ? 1 : 0) +
    draft.selectedFacilities.length +
    draft.selectedPaymentModes.length +
    (draft.selectedState ? 1 : 0) +
    (draft.selectedCity ? 1 : 0);

  const activeTabCount = getTabCount(activeTab);

  const activeHeading = {
    courses: 'COURSES',
    facilities: 'FACILITIES',
    ratings: 'BY RATINGS',
    payment: 'PAYMENT MODE',
    states: 'STATES',
    cities: 'CITIES',
    verified: 'VERIFICATION',
    location: 'STATES & CITIES',
  }[activeTab];

  const handleClearActiveTab = () => {
    setDraft((prev) => {
      if (activeTab === 'courses') return { ...prev, selectedCourse: '' };
      if (activeTab === 'facilities') return { ...prev, selectedFacilities: [] };
      if (activeTab === 'ratings') return { ...prev, selectedRating: '' };
      if (activeTab === 'payment') return { ...prev, selectedPaymentModes: [] };
      if (activeTab === 'states') return { ...prev, selectedState: '', selectedCity: '' };
      if (activeTab === 'cities') return { ...prev, selectedCity: '' };
      if (activeTab === 'verified') return { ...prev, verifiedOnly: false };
      if (activeTab === 'location') return { ...prev, selectedState: '', selectedCity: '' };
      return prev;
    });
  };

  const handleResetAllDraft = () => {
    setDraft({
      verifiedOnly: false,
      selectedRating: '',
      selectedCourse: '',
      selectedFacilities: [],
      selectedPaymentModes: [],
      selectedState: '',
      selectedCity: '',
    });
    setCourseQuery('');
    setFacilityQuery('');
    setStateQuery('');
    setCityQuery('');
  };

  // Shared section bodies rendered in both mobile bottom sheet and desktop dropdown
  const renderRatingsCards = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
      {RATING_CARDS.map((card) => {
        const isSelected = draft.selectedRating === card.value;
        return (
          <button
            key={card.value || 'all'}
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, selectedRating: card.value }))}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
              isSelected
                ? 'bg-orange-50/85 border-orange-400 ring-1 ring-orange-400/20 shadow-2xs'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
            }`}
          >
            <span
              className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                isSelected ? 'border-orange-500 bg-orange-500' : 'border-slate-300 bg-white'
              }`}
            >
              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-0.5 text-amber-500 mb-0.5">
                {card.value ? (
                  [...Array(5)].map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-3 h-3 ${
                        idx < Math.floor(Number(card.value))
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-amber-300'
                      }`}
                    />
                  ))
                ) : (
                  <Star className="w-3 h-3 text-slate-400" />
                )}
              </div>
              <div className="text-xs font-bold text-slate-900">{card.title}</div>
              <div className="text-[10.5px] text-slate-500">{card.subtitle}</div>
            </div>
          </button>
        );
      })}
    </div>
  );

  const renderCoursesList = (maxHeightClass) => (
    <div className="space-y-2.5">
      {coursesList.length > 9 && (
        <FilterSearchBox
          value={courseQuery}
          onChange={setCourseQuery}
          placeholder={`Search ${coursesList.length} courses...`}
        />
      )}
      <div
        data-filter-scroll="true"
        className={`${maxHeightClass} overflow-y-auto overscroll-contain pr-1 filter-scrollbar`}
      >
        {filteredCourses.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            {coursesList.length === 0
              ? 'No courses are currently enabled in the institute filter.'
              : `No courses match "${courseQuery}"`}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {filteredCourses.map((c) => {
              const val = c.slug || c._id;
              const isSelected =
                draft.selectedCourse === val ||
                draft.selectedCourse === c._id ||
                draft.selectedCourse === c.name;
              return (
                <SelectableOptionTile
                  key={c._id}
                  selected={isSelected}
                  singleSelect
                  label={c.name}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      selectedCourse: isSelected ? '' : val,
                    }))
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  /* ================= MOBILE ANIMATED BOTTOM-TO-TOP TABBED SHEET ================= */
  if (isMobileSheet) {
    return (
      <>
        <div
          className="md:hidden fixed inset-0 z-[70] bg-slate-900/45 backdrop-blur-[3px] touch-none overscroll-none animate-fade-soft"
          onClick={onClose}
          aria-hidden="true"
        />

        <div
          className="md:hidden fixed inset-x-0 bottom-0 z-[75] bg-white rounded-t-3xl shadow-[0_-20px_60px_-15px_rgba(15,23,42,0.3)] border-t border-slate-200 max-h-[88vh] flex flex-col overflow-hidden animate-sheet-up"
          role="dialog"
          aria-modal="true"
          aria-label="Filter Institutes"
        >
          {/* Drag Handle + Header */}
          <div className="pt-2.5 pb-3 px-5 bg-gradient-to-b from-slate-50/90 to-white border-b border-slate-100 shrink-0">
            <div className="w-11 h-1 rounded-full bg-slate-300/90 mx-auto mb-3" />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-xs flex items-center justify-center shrink-0">
                  <SlidersHorizontal className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 leading-none">
                      Filters
                    </h3>
                    {totalDraftCount > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-bold">
                        {totalDraftCount} selected
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 truncate">
                    Refine coaching institutes by course, location &amp; rating
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close filters"
                className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Professional Horizontal Icon Tabs Bar */}
          <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {MOBILE_TABS.map((tab) => {
              const Icon = tab.icon;
              const count = getTabCount(tab.id);
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-white border-orange-400 text-orange-700 shadow-xs ring-2 ring-orange-500/15'
                      : 'bg-white/80 border-slate-200/80 text-slate-600 hover:bg-white'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-500' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold leading-none">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Tab Content Area */}
          <div className="flex-1 min-h-0 flex flex-col p-4 space-y-3 bg-white overflow-hidden">
            {activeTab === 'courses' && renderCoursesList('flex-1 max-h-[52vh]')}

            {activeTab === 'states' && (
              <div className="flex-1 min-h-0 flex flex-col space-y-2.5">
                <FilterSearchBox
                  value={stateQuery}
                  onChange={setStateQuery}
                  placeholder="Search states..."
                />
                <div
                  data-filter-scroll="true"
                  className="flex-1 max-h-[52vh] overflow-y-auto overscroll-contain pr-1 space-y-2 filter-scrollbar"
                >
                  {filteredStates.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">No states found</div>
                  ) : (
                    filteredStates.map((s) => {
                      const sVal = s.slug || s._id;
                      const isSelected = draft.selectedState === sVal;
                      return (
                        <SelectableOptionTile
                          key={s._id}
                          selected={isSelected}
                          singleSelect
                          label={s.name}
                          countBadge={typeof s.count === 'number' ? s.count : null}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              selectedState: isSelected ? '' : sVal,
                              selectedCity: isSelected ? prev.selectedCity : '',
                            }))
                          }
                        />
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === 'cities' && (
              <div className="flex-1 min-h-0 flex flex-col space-y-2.5">
                <FilterSearchBox
                  value={cityQuery}
                  onChange={setCityQuery}
                  placeholder="Search cities..."
                />
                <div
                  data-filter-scroll="true"
                  className="flex-1 max-h-[52vh] overflow-y-auto overscroll-contain pr-1 space-y-2 filter-scrollbar"
                >
                  {filteredCities.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">No matching cities found</div>
                  ) : (
                    filteredCities.map((c) => {
                      const isSelected =
                        draft.selectedCity.toLowerCase() === String(c.name || '').toLowerCase();
                      return (
                        <SelectableOptionTile
                          key={c._id || c.name}
                          selected={isSelected}
                          singleSelect
                          label={c.name}
                          countBadge={c.displayCount}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              selectedCity: isSelected ? '' : c.name,
                            }))
                          }
                        />
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeTab === 'ratings' && (
              <div
                data-filter-scroll="true"
                className="flex-1 overflow-y-auto overscroll-contain pr-1 filter-scrollbar"
              >
                {renderRatingsCards()}
              </div>
            )}

            {activeTab === 'verified' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, verifiedOnly: !prev.verifiedOnly }))
                  }
                  className={`w-full p-4 rounded-2xl border text-left transition-all flex items-start gap-3.5 cursor-pointer ${
                    draft.verifiedOnly
                      ? 'bg-orange-50/90 border-orange-400 ring-1 ring-orange-400/20 shadow-xs'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      draft.verifiedOnly
                        ? 'bg-orange-500 text-white'
                        : 'bg-white border border-slate-200 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900">
                      Edu Verified Institutes Only
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Show only verified coaching academies with authenticated profiles, faculty credentials, and direct contact numbers.
                    </p>
                  </div>
                  <span
                    className={`mt-1 w-10 h-6 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                      draft.verifiedOnly ? 'bg-orange-500 justify-end' : 'bg-slate-300 justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Sticky Mobile Footer */}
          <div className="px-4 py-3.5 bg-white border-t border-slate-200/90 flex items-center gap-3 shrink-0 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={handleResetAllDraft}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
            <button
              type="button"
              onClick={() => onApply(draft)}
              className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs sm:text-sm font-bold shadow-md transition-all active:scale-[0.99] cursor-pointer"
            >
              Apply Filters{totalDraftCount > 0 ? ` (${totalDraftCount})` : ''}
            </button>
          </div>
        </div>
      </>
    );
  }

  /* ================= DESKTOP ANCHORED BROAD DROPDOWN PANEL ================= */
  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-slate-900/12 backdrop-blur-[2px] touch-none overscroll-none animate-fade-soft"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className="absolute left-0 top-full mt-2 z-[35] w-full max-w-[820px] bg-white rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200/90 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
        role="dialog"
        aria-label={activeHeading}
      >
        {showDesktopTabsBar && (
          <div className="px-4 sm:px-5 pt-3 pb-2.5 bg-slate-50/90 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {DESKTOP_ALL_TABS.map((tab) => {
              const Icon = tab.icon;
              const count = getTabCount(tab.id);
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-orange-50 border-orange-400 text-orange-700 shadow-2xs'
                      : 'bg-white border-slate-200/90 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-500' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  {count > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="px-4 sm:px-5 pt-4 pb-2.5 flex items-center justify-between gap-3">
          <h4 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
            {activeHeading}
          </h4>

          {activeTabCount > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] font-bold inline-flex items-center justify-center">
                {activeTabCount}
              </span>
              <span>selected</span>
            </span>
          )}
        </div>

        <div className="px-4 sm:px-5 pb-4 space-y-3">
          {activeTab === 'courses' && renderCoursesList('max-h-[280px]')}

          {activeTab === 'facilities' && (
            <div className="space-y-2.5">
              {facilitiesList.length > 9 && (
                <FilterSearchBox
                  value={facilityQuery}
                  onChange={setFacilityQuery}
                  placeholder="Search facilities..."
                />
              )}
              <div
                data-filter-scroll="true"
                className="max-h-[280px] overflow-y-auto overscroll-contain pr-1 filter-scrollbar"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {filteredFacilities.map((fac) => {
                    const facName = fac.name || fac;
                    const isSelected = draft.selectedFacilities.some(
                      (item) => item.toLowerCase() === facName.toLowerCase()
                    );
                    return (
                      <SelectableOptionTile
                        key={fac._id || facName}
                        selected={isSelected}
                        label={facName}
                        leading={getFacilityIcon ? getFacilityIcon(facName) : null}
                        onClick={() => toggleMultiValue('selectedFacilities', facName)}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ratings' && renderRatingsCards()}

          {activeTab === 'payment' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {paymentOptions.map((mode) => {
                const isSelected = draft.selectedPaymentModes.some(
                  (item) => item.toLowerCase() === mode.toLowerCase()
                );
                return (
                  <SelectableOptionTile
                    key={mode}
                    selected={isSelected}
                    label={mode}
                    onClick={() => toggleMultiValue('selectedPaymentModes', mode)}
                  />
                );
              })}
            </div>
          )}

          {activeTab === 'location' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    States ({statesList.length})
                  </span>
                  {draft.selectedState && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, selectedState: '', selectedCity: '' }))
                      }
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={stateQuery}
                  onChange={(e) => setStateQuery(e.target.value)}
                  placeholder="Search states..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-500"
                />
                <div
                  data-filter-scroll="true"
                  className="max-h-48 overflow-y-auto overscroll-contain space-y-1.5 pr-1 filter-scrollbar"
                >
                  {filteredStates.map((s) => {
                    const sVal = s.slug || s._id;
                    const isSelected = draft.selectedState === sVal;
                    return (
                      <SelectableOptionTile
                        key={s._id}
                        selected={isSelected}
                        singleSelect
                        label={s.name}
                        countBadge={typeof s.count === 'number' ? s.count : null}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            selectedState: isSelected ? '' : sVal,
                            selectedCity: isSelected ? prev.selectedCity : '',
                          }))
                        }
                      />
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-50/70 border border-slate-200/80 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Cities
                  </span>
                  {draft.selectedCity && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, selectedCity: '' }))}
                      className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Search cities..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <div
                  data-filter-scroll="true"
                  className="max-h-48 overflow-y-auto overscroll-contain space-y-1.5 pr-1 filter-scrollbar"
                >
                  {filteredCities.map((c) => {
                    const isSelected =
                      draft.selectedCity.toLowerCase() === String(c.name || '').toLowerCase();
                    return (
                      <SelectableOptionTile
                        key={c._id || c.name}
                        selected={isSelected}
                        singleSelect
                        label={c.name}
                        countBadge={c.displayCount}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            selectedCity: isSelected ? '' : c.name,
                          }))
                        }
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleClearActiveTab}
              className="px-5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => onApply(draft)}
              className="px-6 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow transition-all active:scale-[0.99] cursor-pointer"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
