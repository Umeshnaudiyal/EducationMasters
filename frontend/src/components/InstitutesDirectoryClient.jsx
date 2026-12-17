'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useAuthModal } from '@/context/AuthModalContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import InstituteCategorySelectModal, {
  prefetchInstituteCategories,
} from '@/components/InstituteCategorySelectModal';
import InstituteFilterModal from '@/components/InstituteFilterModal';
import InstituteEnquiryModal from '@/components/InstituteEnquiryModal';
import InstituteLeadModal from '@/components/InstituteLeadModal';
import {
  useInstitutesDirectory,
  DEFAULT_INSTITUTE_FACILITIES,
} from '@/components/InstitutesDirectoryContext';
import { canInstituteShowNumber, sortInstitutesPaidFirst } from '@/utils/institutePlanHelpers';
import {
  Search,
  MapPin,
  Building2,
  BookOpen,
  SlidersHorizontal,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
  Phone,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  School,
  Award,
  Plus,
  LayoutGrid,
  List,
  Star,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { getImageUrl } from '@/utils/image';
import { getApiBaseUrl } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { containElementScroll } from '@/utils/scrollContain';
import {
  slugifySegment,
  buildInstitutesRoute,
  resolveInstitutesSeo,
} from '@/utils/instituteSeo';

const DEFAULT_LIMIT = 20;
const EMPTY_LIST = [];
const EMPTY_MAP = {};
const NOOP = () => { };

const POPULAR_HUBS = [
  { name: 'Dehradun', slug: 'dehradun', state: 'Uttarakhand' },
  { name: 'Delhi', slug: 'delhi', state: 'Delhi' },
  { name: 'Chandigarh', slug: 'chandigarh', state: 'Chandigarh' },
  { name: 'Haldwani', slug: 'haldwani', state: 'Uttarakhand' },
  { name: 'Rishikesh', slug: 'rishikesh', state: 'Uttarakhand' },
  { name: 'Jaipur', slug: 'jaipur', state: 'Rajasthan' },
  { name: 'Lucknow', slug: 'lucknow', state: 'Uttar Pradesh' },
  { name: 'Patna', slug: 'patna', state: 'Bihar' },
  { name: 'Kota', slug: 'kota', state: 'Rajasthan' },
];

const PAYMENT_OPTIONS = [
  'Cash',
  'UPI',
  'Net Banking',
  'Credit Card',
  'Debit Card',
  'Cheque',
  'Installment',
];

const WhatsAppIcon = ({ size = 18, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.572-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.99c-.002 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c-.001 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

function getFacilityIcon(name) {
  if (!name || typeof name !== 'string') return '✓';
  const n = name.toLowerCase();
  if (n.includes('lab') || n.includes('chemistry') || n.includes('physics')) return '🧪';
  if (n.includes('computer')) return '💻';
  if (n.includes('parking') || n.includes('car')) return '🚗';
  if (n.includes('washroom') || n.includes('toilet') || n.includes('restroom')) return '🚻';
  if (n.includes('ac') || n.includes('air') || n.includes('cool')) return '❄️';
  if (n.includes('wifi') || n.includes('wi-fi') || n.includes('internet')) return '📶';
  if (n.includes('library') || n.includes('book') || n.includes('reading')) return '📚';
  if (n.includes('hostel') || n.includes('room') || n.includes('accommodation')) return '🏢';
  if (n.includes('canteen') || n.includes('cafeteria') || n.includes('food') || n.includes('mess')) return '☕';
  if (n.includes('smart') || n.includes('projector')) return '🖥️';
  if (n.includes('security') || n.includes('guard') || n.includes('cctv')) return '🛡️';
  if (n.includes('transport') || n.includes('bus')) return '🚌';
  if (n.includes('sport') || n.includes('playground') || n.includes('gym')) return '⚽';
  if (n.includes('study material') || n.includes('notes')) return '📖';
  return '✓';
}

function usePhoneRevealAction(inst) {
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const [showPhone, setShowPhone] = useState(false);

  const handlePhoneClick = (e) => {
    e.preventDefault();
    if (showPhone) {
      if (inst.phone) window.location.href = `tel:${inst.phone}`;
      return;
    }
    if (session?.user) {
      setShowPhone(true);
      return;
    }
    try {
      const stored = typeof window !== 'undefined' ? localStorage.getItem('em_phone_reveal_count') : '0';
      const count = parseInt(stored || '0', 10);
      if (count >= 2) {
        openAuthModal({
          mode: 'register',
          title: 'Register to View Contact Number',
          subtitle: 'Please create a free account or login to view direct institute phone numbers.',
        });
        return;
      }
      if (typeof window !== 'undefined') {
        localStorage.setItem('em_phone_reveal_count', String(count + 1));
      }
      setShowPhone(true);
    } catch {
      setShowPhone(true);
    }
  };

  return { showPhone, handlePhoneClick };
}

function InstituteListCard({ inst }) {
  const [imgError, setImgError] = useState(false);
  const { showPhone, handlePhoneClick } = usePhoneRevealAction(inst);
  const canShowNumber = canInstituteShowNumber(inst);

  const rawPath = inst.cover || inst.logo;
  const imageSrc = !imgError && rawPath ? getImageUrl(rawPath, null) : null;

  const displayCity =
    inst.city || inst.district?.name || (typeof inst.state === 'object' ? inst.state?.name : '') || 'India';
  const displayState = typeof inst.state === 'object' ? inst.state?.name : inst.state || '';
  const cleanPhone = (inst.whatsapp || inst.phone || '').replace(/[^0-9]/g, '');

  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
      `Hi, I found ${inst.name} on Education Masters and would like more information regarding admission, courses, and fee structure.`
    )}`
    : null;

  return (
    <div className="group p-3.5 sm:p-5 flex flex-col sm:flex-row gap-3.5 sm:gap-5 items-stretch sm:items-center hover:bg-slate-50/70 transition-colors">
      <div className="w-full sm:w-[210px] md:w-[230px] lg:w-[240px] h-44 sm:h-[140px] md:h-[170px] shrink-0 bg-slate-100 rounded-sm border border-slate-200/90 p-0 overflow-hidden group/img relative">
        <Link href={`/institute/${inst.slug || inst._id}`} className="w-full h-full block relative overflow-hidden">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={inst.name || 'Institute'}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center transition-transform duration-300 group-hover/img:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-gradient-to-br from-slate-50 to-slate-100 text-slate-800 text-center select-none border border-dashed border-slate-200">
              <School className="w-7 h-7 text-blue-600 mb-1 opacity-80" />
              <span className="font-bold text-[10px] uppercase tracking-wider text-slate-700 line-clamp-2">
                {inst.name || 'Institute'}
              </span>
            </div>
          )}
        </Link>
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between space-y-1.5 w-full">
        <div>
          <h3 className="font-bold text-slate-900 text-base sm:text-lg leading-snug sm:leading-tight group-hover:text-blue-600 transition-colors line-clamp-2 sm:line-clamp-1">
            <Link href={`/institute/${inst.slug || inst._id}`} title={inst.name}>
              {inst.name}
            </Link>
          </h3>

          <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">
              {inst.address ? `${inst.address}, ` : ''}
              {displayCity}
              {displayState && displayState !== displayCity ? `, ${displayState}` : ''}
            </span>
          </p>

          <div className="mt-1 sm:mt-1.5">
            <span className="inline-flex items-center gap-1.5 border border-green-500/30 text-green-700 text-[11px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
              <span>Edu Verified</span>
            </span>
          </div>

          <p
            className="text-xs sm:text-sm text-slate-600 truncate mt-1 leading-relaxed"
            title={inst.about ? stripHtmlToPlainText(inst.about) : ''}
          >
            {inst.about
              ? stripHtmlToPlainText(inst.about)
              : `${inst.name} offers premier competitive coaching programs with expert faculties, syllabus, and doubt clearance sessions.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-1.5 mt-2 sm:mt-auto">
          {canShowNumber && inst.phone && (
            <button
              type="button"
              onClick={handlePhoneClick}
              className={`inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-initial px-3 sm:px-3.5 py-2 sm:py-1.5 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-2xs cursor-pointer ${showPhone
                ? 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-500 shadow-xs'
                : 'border border-amber-500 text-amber-600 hover:bg-amber-50 bg-white'
                }`}
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">{showPhone ? inst.phone : 'SHOW NUMBER'}</span>
            </button>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Chat on WhatsApp"
              className="p-2 sm:p-1.5 sm:px-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors flex items-center justify-center shadow-2xs cursor-pointer shrink-0"
            >
              <WhatsAppIcon size={18} />
            </a>
          )}

          <Link
            href={`/institute/${inst.slug || inst._id}`}
            className="inline-flex items-center justify-center gap-1 w-full sm:w-auto px-2.5 py-1.5 rounded-xl text-slate-600 hover:text-blue-600 hover:bg-slate-50 text-xs sm:text-sm font-semibold transition-colors sm:ml-auto"
          >
            <span>View Institute</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function InstituteCard({ inst }) {
  const [imgError, setImgError] = useState(false);
  const { showPhone, handlePhoneClick } = usePhoneRevealAction(inst);
  const canShowNumber = canInstituteShowNumber(inst);

  const rawPath = inst.cover || inst.logo;
  const imageSrc = !imgError && rawPath ? getImageUrl(rawPath, null) : null;

  const coursesList = Array.isArray(inst.courses) ? inst.courses : [];
  const facilitiesList = Array.isArray(inst.facilities) ? inst.facilities : [];
  const displayCity =
    inst.city || inst.district?.name || (typeof inst.state === 'object' ? inst.state?.name : '') || 'India';
  const displayState = typeof inst.state === 'object' ? inst.state?.name : inst.state || '';
  const cleanPhone = (inst.whatsapp || inst.phone || '').replace(/[^0-9]/g, '');

  const whatsappUrl = cleanPhone
    ? `https://wa.me/${cleanPhone.startsWith('91') || cleanPhone.length > 10 ? cleanPhone : '91' + cleanPhone}?text=${encodeURIComponent(
      `Hi, I found ${inst.name} on Education Masters and would like more information.`
    )}`
    : null;

  return (
    <div className="group bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md hover:border-blue-400/60 transition-all duration-200 flex flex-col h-full">
      <div className="relative w-full h-40 sm:h-44 bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden shrink-0">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={inst.name || 'Institute'}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-2.5 bg-gradient-to-br from-slate-800 to-slate-900 text-white select-none">
            <School className="w-6 h-6 text-blue-400 mb-1 opacity-80" />
            <span className="font-bold text-xs tracking-wider uppercase text-slate-200 text-center line-clamp-1">
              {inst.name || 'Institute'}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent pointer-events-none" />

        <div className="absolute bottom-1.5 left-1.5 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-md px-2 py-0.5 rounded-full shadow-xs border border-white/60">
          <MapPin className="w-3 h-3 text-blue-600 fill-blue-50 shrink-0" />
          <span className="text-[10px] font-semibold text-slate-800 capitalize line-clamp-1 max-w-[130px]">
            {displayCity}
            {displayState && displayState !== displayCity ? `, ${displayState}` : ''}
          </span>
        </div>

        <div className="absolute top-1.5 right-1.5 z-10">
          <span className="inline-flex items-center gap-0.5 bg-amber-500/95 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-full shadow-xs">
            <CheckCircle2 className="w-2.5 h-2.5" />
            Edu Verified
          </span>
        </div>
      </div>

      <div className="p-3 flex flex-col flex-1">
        <h3 className="font-bold text-slate-900 text-xs sm:text-sm leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors mb-1 min-h-[2.25rem]">
          <Link href={`/institute/${inst.slug || inst._id}`} title={inst.name}>
            {inst.name}
          </Link>
        </h3>

        {inst.address && (
          <p className="text-[11px] text-slate-500 line-clamp-1 mb-2 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{inst.address}</span>
          </p>
        )}

        {coursesList.length > 0 && (
          <div className="mb-2 min-h-[1.5rem]">
            <div className="flex flex-wrap gap-1">
              {coursesList.slice(0, 2).map((c, i) => (
                <span
                  key={c._id || i}
                  className="inline-block bg-blue-50 text-blue-700 border border-blue-200/60 text-[10px] font-medium px-1.5 py-0.5 rounded truncate max-w-[110px]"
                >
                  {c.name || c}
                </span>
              ))}
              {coursesList.length > 2 && (
                <span className="inline-block bg-slate-100 text-slate-600 text-[10px] font-medium px-1 py-0.5 rounded">
                  +{coursesList.length - 2}
                </span>
              )}
            </div>
          </div>
        )}

        {facilitiesList.length > 0 && (
          <div className="mb-2.5 flex items-center gap-1 text-slate-500 text-[10px] truncate min-h-[1.25rem]">
            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
            <span className="truncate">{facilitiesList.slice(0, 2).map((f) => f.name || f).join(', ')}</span>
          </div>
        )}

        <div className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5">
          <Link
            href={`/institute/${inst.slug || inst._id}`}
            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-blue-600 transition-colors shadow-xs"
          >
            <span>View Institute</span>
            <ArrowRight className="w-3 h-3" />
          </Link>

          {canShowNumber && inst.phone && (
            <button
              type="button"
              onClick={handlePhoneClick}
              title={showPhone ? inst.phone : 'Show Number'}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${showPhone
                ? 'bg-amber-500 hover:bg-amber-600 text-white border border-amber-500 shadow-xs'
                : 'border border-amber-300 text-amber-700 hover:bg-amber-50 bg-white'
                }`}
            >
              <Phone className="w-3.5 h-3.5" />
            </button>
          )}

          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Chat on WhatsApp"
              className="p-1.5 rounded-lg border border-emerald-300 text-emerald-600 hover:bg-emerald-50 transition-colors"
            >
              <WhatsAppIcon size={14} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterTriggerPill({ label, count = 0, isOpen = false, icon = null, onToggle, onClear }) {
  const isActive = count > 0 || isOpen;
  return (
    <div
      className={`inline-flex items-center rounded-xl border transition-all ${count > 0
        ? 'bg-orange-50/90 border-orange-400 text-orange-600 shadow-2xs'
        : isOpen
          ? 'bg-white border-orange-400 text-orange-600 ring-2 ring-orange-500/15'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
        }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className={`inline-flex items-center gap-1.5 py-2 text-xs sm:text-sm font-semibold cursor-pointer ${count > 0 ? 'pl-3 pr-1.5' : 'px-3.5'
          }`}
      >
        {icon}
        <span>{label}</span>
        {count > 0 ? (
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] font-bold leading-none">
            {count}
          </span>
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${isActive ? 'rotate-180 text-orange-500' : 'text-slate-400'
              }`}
          />
        )}
      </button>

      {count > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          aria-label={`Clear ${label}`}
          title={`Clear ${label}`}
          className="mr-2 w-5 h-5 rounded-full bg-orange-200/80 hover:bg-orange-300 text-orange-700 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-3 h-3 stroke-[2.5]" />
        </button>
      )}
    </div>
  );
}

export default function InstitutesDirectoryClient({
  initialMode = 'all',
  initialState = null,
  initialCity = null,
  initialCourse = null,
  initialInstitutes = [],
  initialTotal = 0,
  initialTotalPages = 1,
  initialShuffleSeed = '',
  canonicalPath = '/institutes',
  seoData = null,
  bottomSections = [],
  hasInitialServerData = false,
}) {
  const router = useRouter();
  const ctx = useInstitutesDirectory();
  const shuffleSeedRef = useRef(initialShuffleSeed || '');

  useEffect(() => {
    if (initialShuffleSeed) {
      shuffleSeedRef.current = initialShuffleSeed;
    }
  }, [initialShuffleSeed]);

  const coursesList = ctx?.coursesList || EMPTY_LIST;
  const statesList = ctx?.statesList || EMPTY_LIST;
  const citiesList = ctx?.citiesList || EMPTY_LIST;
  const stateCounts = ctx?.stateCounts || EMPTY_MAP;
  const cityCountsList = ctx?.cityCountsList || EMPTY_LIST;
  const allFacilitiesList = ctx?.facilitiesList || DEFAULT_INSTITUTE_FACILITIES;

  const viewMode = ctx?.viewMode ?? 'grid';
  const setViewMode = ctx?.setViewMode ?? NOOP;
  const limit = ctx?.limit ?? DEFAULT_LIMIT;
  const setLimit = ctx?.setLimit ?? NOOP;
  const sortBy = ctx?.sortBy ?? 'latest';
  const setSortBy = ctx?.setSortBy ?? NOOP;
  const searchTerm = ctx?.searchTerm ?? '';
  const setSearchTerm = ctx?.setSearchTerm ?? NOOP;
  const activeSearch = ctx?.activeSearch ?? '';
  const setActiveSearch = ctx?.setActiveSearch ?? NOOP;
  const verifiedOnly = ctx?.verifiedOnly ?? false;
  const setVerifiedOnly = ctx?.setVerifiedOnly ?? NOOP;
  const selectedRating = ctx?.selectedRating ?? '';
  const setSelectedRating = ctx?.setSelectedRating ?? NOOP;
  const selectedFacilities = ctx?.selectedFacilities ?? EMPTY_LIST;
  const setSelectedFacilities = ctx?.setSelectedFacilities ?? NOOP;
  const selectedPaymentModes = ctx?.selectedPaymentModes ?? EMPTY_LIST;
  const setSelectedPaymentModes = ctx?.setSelectedPaymentModes ?? NOOP;
  const clearSecondaryFilters = ctx?.clearSecondaryFilters ?? NOOP;

  const initialStateId = initialState?._id || '';
  const initialCityId = initialCity?._id || '';
  const initialCourseId = initialCourse?._id || '';

  // Route-driven primary selections
  const selectedState = initialMode === 'state' || initialMode === 'state_course' ? initialState?.slug || '' : '';
  const selectedStateLabel = initialMode === 'state' || initialMode === 'state_course' ? initialState?.name || '' : '';
  const selectedCity = initialMode === 'city' || initialMode === 'city_course' ? initialCity?.name || '' : '';
  const selectedCitySlug =
    initialMode === 'city' || initialMode === 'city_course'
      ? initialCity?.slug || slugifySegment(initialCity?.name || '')
      : '';
  const selectedCourse =
    initialMode === 'course' || initialMode === 'state_course' || initialMode === 'city_course'
      ? initialCourse?.slug || ''
      : '';
  const selectedCourseLabel =
    initialMode === 'course' || initialMode === 'state_course' || initialMode === 'city_course'
      ? initialCourse?.name || ''
      : '';

  const cityParentStateInfo = useMemo(() => {
    if (selectedState) {
      return {
        slug: selectedState,
        id: initialState?._id ? String(initialState._id) : '',
        name: initialState?.name || '',
      };
    }
    if (!initialCity) return { slug: '', id: '', name: '' };

    const rawCityState = initialCity.state;
    if (rawCityState && typeof rawCityState === 'object' && rawCityState.slug) {
      return {
        slug: rawCityState.slug,
        id: rawCityState._id ? String(rawCityState._id) : '',
        name: rawCityState.name || '',
      };
    }

    const rawStateRef = String(rawCityState?._id || rawCityState || '').trim();
    if (rawStateRef && statesList.length > 0) {
      const st = statesList.find(
        (s) =>
          String(s._id) === rawStateRef ||
          s.slug === rawStateRef ||
          s.name?.toLowerCase() === rawStateRef.toLowerCase()
      );
      if (st) {
        return {
          slug: st.slug || slugifySegment(st.name),
          id: String(st._id),
          name: st.name || '',
        };
      }
    }

    const cityPool = cityCountsList.length > 0 ? cityCountsList : citiesList;
    const targetSlug = selectedCitySlug || slugifySegment(initialCity.name || '');
    const matchedCity = cityPool.find(
      (c) =>
        (targetSlug && (c.slug === targetSlug || slugifySegment(c.name) === targetSlug)) ||
        (initialCity._id && String(c._id) === String(initialCity._id))
    );
    const matchedSt = matchedCity?.state;
    if (matchedSt && typeof matchedSt === 'object') {
      return {
        slug: matchedSt.slug || slugifySegment(matchedSt.name || ''),
        id: matchedSt._id ? String(matchedSt._id) : '',
        name: matchedSt.name || '',
      };
    }
    if (matchedSt && statesList.length > 0) {
      const st = statesList.find((s) => String(s._id) === String(matchedSt) || s.slug === matchedSt);
      if (st) {
        return {
          slug: st.slug || slugifySegment(st.name),
          id: String(st._id),
          name: st.name || '',
        };
      }
    }
    return { slug: '', id: '', name: '' };
  }, [selectedState, initialState, initialCity, statesList, cityCountsList, citiesList, selectedCitySlug]);

  const scopedCityStateSlug = cityParentStateInfo.slug;
  const scopedCityStateId = cityParentStateInfo.id;
  const scopedCityStateName = cityParentStateInfo.name;

  const resolvedSeo = useMemo(
    () =>
      seoData ||
      resolveInstitutesSeo({
        mode: initialMode,
        state: initialState,
        city: initialCity,
        course: initialCourse,
        canonicalPath,
      }),
    [seoData, initialMode, initialState, initialCity, initialCourse, canonicalPath]
  );

  const [filterModalTab, setFilterModalTab] = useState(null);
  const [filterModalKey, setFilterModalKey] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [clientFetchState, setClientFetchState] = useState(null);

  const [stateFilterSearch, setStateFilterSearch] = useState('');
  const [cityFilterSearch, setCityFilterSearch] = useState('');
  const [showAllFilterCities, setShowAllFilterCities] = useState(false);
  const [isStateOpen, setIsStateOpen] = useState(true);
  const [isCityOpen, setIsCityOpen] = useState(true);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const statesScrollRef = useRef(null);
  const citiesScrollRef = useRef(null);

  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [enquiryTargetInst, setEnquiryTargetInst] = useState(null);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadTargetInst, setLeadTargetInst] = useState(null);

  useEffect(() => {
    if (!isStateOpen) return undefined;
    return containElementScroll(statesScrollRef.current);
  }, [isStateOpen]);

  useEffect(() => {
    if (!isCityOpen) return undefined;
    return containElementScroll(citiesScrollRef.current);
  }, [isCityOpen]);

  const handleOpenEnquiry = (inst) => {
    setLeadTargetInst(inst);
    setLeadModalOpen(true);
  };

  const toggleFilterPanel = (tab) => {
    if (filterModalTab === tab) {
      setFilterModalTab(null);
      return;
    }
    setFilterModalKey((prev) => prev + 1);
    setFilterModalTab(tab);
  };

  const resolveStateSlugValue = useCallback(
    (rawVal) => {
      if (!rawVal) return '';
      const str = String(rawVal).trim();
      const match = statesList.find(
        (s) => s.slug === str || s._id === str || s.name?.toLowerCase() === str.toLowerCase()
      );
      return match?.slug || slugifySegment(str);
    },
    [statesList]
  );

  const resolveCitySlugValue = useCallback(
    (rawVal) => {
      if (!rawVal) return '';
      if (typeof rawVal === 'object' && rawVal !== null) {
        return rawVal.slug || slugifySegment(rawVal.name || '');
      }
      const str = String(rawVal).trim();
      const lower = str.toLowerCase();
      const pool = cityCountsList.length > 0 ? cityCountsList : citiesList;
      const match = pool.find(
        (c) => c.slug === lower || c._id === str || c.name?.toLowerCase() === lower
      );
      return match?.slug || slugifySegment(str);
    },
    [cityCountsList, citiesList]
  );

  const resolveCourseSlugValue = useCallback(
    (rawVal) => {
      if (!rawVal) return '';
      const str = String(rawVal).trim();
      const match = coursesList.find(
        (c) => c.slug === str || c._id === str || c.name?.toLowerCase() === str.toLowerCase()
      );
      return match?.slug || slugifySegment(str);
    },
    [coursesList]
  );

  const navigateDirectory = useCallback(
    ({ stateSlug = '', citySlug = '', courseSlug = '' }) => {
      const targetUrl = buildInstitutesRoute({ stateSlug, citySlug, courseSlug });
      if (targetUrl !== canonicalPath) {
        router.push(targetUrl);
      }
    },
    [canonicalPath, router]
  );

  const displayedStates = useMemo(() => {
    const q = stateFilterSearch.trim().toLowerCase();
    const withCounts = statesList.map((s) => ({
      ...s,
      count: stateCounts[s._id] ?? stateCounts[s.slug] ?? 0,
    }));
    const filtered = q ? withCounts.filter((s) => s.name?.toLowerCase().includes(q)) : withCounts;
    return filtered.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [statesList, stateCounts, stateFilterSearch]);

  const { displayedCities, remainingCitiesCount } = useMemo(() => {
    const q = cityFilterSearch.trim().toLowerCase();
    const sourceList = cityCountsList.length > 0 ? cityCountsList : citiesList;
    let pool = sourceList.map((c) => {
      const scopedCount = scopedCityStateSlug
        ? c.stateCounts?.[scopedCityStateSlug] ??
          (scopedCityStateId ? c.stateCounts?.[scopedCityStateId] : undefined) ??
          0
        : c.count ?? 0;
      return { ...c, displayCount: scopedCount };
    });

    if (scopedCityStateSlug) {
      pool = pool.filter(
        (c) =>
          c.displayCount > 0 ||
          c.state?.slug === scopedCityStateSlug ||
          String(c.state?._id || c.state) === String(scopedCityStateSlug) ||
          (scopedCityStateId && String(c.state?._id || c.state) === scopedCityStateId)
      );
    } else if (!q) {
      const populated = pool.filter((c) => c.displayCount > 0);
      if (populated.length > 0) {
        pool = populated;
      } else {
        const majorOnly = pool.filter((c) => c.is_major);
        if (majorOnly.length > 0) pool = majorOnly;
      }
    }

    if (q) {
      pool = pool.filter((c) => c.name?.toLowerCase().includes(q));
    }

    pool.sort((a, b) => {
      if (b.displayCount !== a.displayCount) return b.displayCount - a.displayCount;
      return (a.name || '').localeCompare(b.name || '');
    });

    if (pool.length === 0 && !scopedCityStateSlug && !q) {
      return {
        displayedCities: POPULAR_HUBS.map((h) => ({ _id: h.name, name: h.name, slug: h.slug, displayCount: 0 })),
        remainingCitiesCount: 0,
      };
    }

    const baseLimit = q ? 60 : 40;
    const sliced = showAllFilterCities ? pool : pool.slice(0, baseLimit);
    return {
      displayedCities: sliced,
      remainingCitiesCount: Math.max(0, pool.length - sliced.length),
    };
  }, [
    cityCountsList,
    citiesList,
    scopedCityStateSlug,
    scopedCityStateId,
    cityFilterSearch,
    showAllFilterCities,
  ]);

  const rightSidebarHubs = useMemo(() => {
    let pool = citiesList.filter((c) => c.is_major);
    if (scopedCityStateSlug) {
      const stateCities = citiesList.filter(
        (c) =>
          c.state?.slug === scopedCityStateSlug ||
          String(c.state?._id || c.state) === String(scopedCityStateSlug) ||
          (scopedCityStateId && String(c.state?._id || c.state) === scopedCityStateId)
      );
      const stateMajors = stateCities.filter((c) => c.is_major);
      pool = stateMajors.length > 0 ? stateMajors : stateCities;
    }
    if (pool.length > 0) {
      return pool.slice(0, 12).map((c) => ({ name: c.name, slug: c.slug || slugifySegment(c.name) }));
    }
    return POPULAR_HUBS;
  }, [citiesList, scopedCityStateSlug, scopedCityStateId]);

  const facilitiesKey = selectedFacilities.join(',');
  const paymentModesKey = selectedPaymentModes.join(',');

  const isDefaultSecondary =
    !activeSearch &&
    !verifiedOnly &&
    !selectedRating &&
    selectedFacilities.length === 0 &&
    selectedPaymentModes.length === 0 &&
    sortBy === 'latest' &&
    limit === DEFAULT_LIMIT;

  const activeQueryKey = [
    canonicalPath,
    limit,
    activeSearch,
    selectedState,
    selectedCitySlug,
    selectedCity,
    selectedCourse,
    initialStateId,
    initialCityId,
    initialCourseId,
    facilitiesKey,
    paymentModesKey,
    verifiedOnly ? '1' : '0',
    selectedRating,
    sortBy,
  ].join('|');

  const fetchInstitutesPage = useCallback(
    async (targetPage = 1) => {
      const apiBase = getApiBaseUrl();
      const query = new URLSearchParams();
      query.set('page', String(targetPage));
      query.set('limit', String(limit));
      query.set('status', 'publish');

      if (activeSearch) query.set('search', activeSearch);
      if (selectedState) query.set('state', initialStateId || selectedState);
      if (selectedCity) query.set('city', selectedCity || selectedCitySlug || initialCityId);
      if (selectedCourse) query.set('course', initialCourseId || selectedCourse);
      if (facilitiesKey) query.set('facility', facilitiesKey);
      if (paymentModesKey) query.set('paymentMode', paymentModesKey);
      if (verifiedOnly) query.set('verified', 'true');
      if (selectedRating) query.set('rating', selectedRating);
      if (sortBy) query.set('sortBy', sortBy);
      if (sortBy === 'latest') {
        query.set('paidFirst', 'true');
        if (targetPage > 1 && shuffleSeedRef.current) {
          query.set('seed', shuffleSeedRef.current);
        }
      }

      const res = await fetch(`${apiBase}/institutes?${query.toString()}`);
      if (!res.ok) return { items: [], total: 0, totalPages: 1 };

      const data = await res.json();
      if (data?.shuffleSeed && targetPage === 1) {
        shuffleSeedRef.current = data.shuffleSeed;
      } else if (data?.shuffleSeed && !shuffleSeedRef.current) {
        shuffleSeedRef.current = data.shuffleSeed;
      }
      let items = data.data || data.institutes || [];

      if (sortBy === 'name_asc') {
        items = [...items].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      } else if (sortBy === 'name_desc') {
        items = [...items].sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      } else if (sortBy === 'rating') {
        items = [...items].sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else if (sortBy === 'latest') {
        items = sortInstitutesPaidFirst(items);
      }

      const total = data.total ?? items.length;
      return {
        items,
        total,
        totalPages: data.pages || Math.ceil(total / limit) || 1,
      };
    },
    [
      limit,
      activeSearch,
      selectedState,
      selectedCity,
      selectedCitySlug,
      selectedCourse,
      initialStateId,
      initialCityId,
      initialCourseId,
      facilitiesKey,
      paymentModesKey,
      verifiedOnly,
      selectedRating,
      sortBy,
    ]
  );

  // Skip network fetch when SSR snapshot matches default filters; otherwise fetch asynchronously
  useEffect(() => {
    if (hasInitialServerData && isDefaultSecondary) return undefined;
    let cancelled = false;

    fetchInstitutesPage(1)
      .then((resData) => {
        if (cancelled) return;
        setClientFetchState({
          queryKey: activeQueryKey,
          items: resData.items,
          total: resData.total,
          totalPages: resData.totalPages,
          page: 1,
        });
      })
      .catch((err) => {
        console.error('Error fetching institutes:', err);
        if (cancelled) return;
        setClientFetchState({
          queryKey: activeQueryKey,
          items: [],
          total: 0,
          totalPages: 1,
          page: 1,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [hasInitialServerData, isDefaultSecondary, activeQueryKey, fetchInstitutesPage]);

  const usingClientSnapshot =
    clientFetchState?.queryKey === activeQueryKey &&
    (!(hasInitialServerData && isDefaultSecondary) || clientFetchState.page > 1);

  const loading = !(hasInitialServerData && isDefaultSecondary) && !usingClientSnapshot;
  const rawInstitutes = usingClientSnapshot ? clientFetchState.items : initialInstitutes;
  const institutes = useMemo(
    () => (sortBy === 'latest' ? sortInstitutesPaidFirst(rawInstitutes) : rawInstitutes),
    [rawInstitutes, sortBy]
  );
  const totalCount = usingClientSnapshot ? clientFetchState.total : initialTotal || 0;
  const totalPages = usingClientSnapshot ? clientFetchState.totalPages : initialTotalPages || 1;
  const page = usingClientSnapshot ? clientFetchState.page : 1;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchTerm);
  };

  const handleApplyModalFilters = (nextFilters) => {
    setVerifiedOnly(Boolean(nextFilters.verifiedOnly));
    setSelectedRating(nextFilters.selectedRating || '');
    setSelectedFacilities(nextFilters.selectedFacilities || []);
    setSelectedPaymentModes(nextFilters.selectedPaymentModes || []);
    setFilterModalTab(null);

    const nextCourseSlug = resolveCourseSlugValue(nextFilters.selectedCourse || '');
    const nextCitySlug = resolveCitySlugValue(nextFilters.selectedCity || '');
    const nextStateSlug = nextCitySlug ? '' : resolveStateSlugValue(nextFilters.selectedState || '');

    navigateDirectory({
      stateSlug: nextStateSlug,
      citySlug: nextCitySlug,
      courseSlug: nextCourseSlug,
    });
  };

  const handleClearFilters = () => {
    clearSecondaryFilters();
    setStateFilterSearch('');
    setCityFilterSearch('');
    if (canonicalPath !== '/institutes') {
      router.push('/institutes');
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || loading || institutes.length >= totalCount || page >= totalPages) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const resData = await fetchInstitutesPage(nextPage);
      const existingIds = new Set(institutes.map((i) => i._id));
      const appended = [
        ...institutes,
        ...resData.items.filter((i) => !existingIds.has(i._id)),
      ];
      setClientFetchState({
        queryKey: activeQueryKey,
        items: appended,
        total: resData.total,
        totalPages: resData.totalPages,
        page: nextPage,
      });
    } catch (err) {
      console.error('Error loading more institutes:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const activeFiltersCount =
    (selectedState ? 1 : 0) +
    (selectedCourse ? 1 : 0) +
    (selectedCity ? 1 : 0) +
    (activeSearch ? 1 : 0) +
    (verifiedOnly ? 1 : 0) +
    (selectedRating ? 1 : 0) +
    selectedFacilities.length +
    selectedPaymentModes.length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />

      <main className="flex-1 pb-16">
        <div className="w-full max-w-[1720px] mx-auto px-3 sm:px-5 lg:px-6 mt-3 sm:mt-4">
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            {/* ================= LEFT SIDEBAR (Unified Directory Filters with SEO Route Links) ================= */}
            <aside className="w-full lg:w-[248px] xl:w-[262px] shrink-0 self-start lg:sticky lg:top-20 z-20">
              <div className="hidden lg:block bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden divide-y divide-slate-100">
                <div className="px-4 py-3 bg-gradient-to-r from-slate-50/90 via-white to-orange-50/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-2xs flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider leading-none">
                          Filters
                        </h2>
                        {activeFiltersCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold">
                            {activeFiltersCount}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 truncate">
                        {activeFiltersCount > 0
                          ? `${activeFiltersCount} active filter${activeFiltersCount > 1 ? 's' : ''}`
                          : 'Filter by location'}
                      </p>
                    </div>
                  </div>

                  {activeFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Reset all filters"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                {/* Section 1: States */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setIsStateOpen(!isStateOpen)}
                      className="flex items-center gap-2 flex-1 text-left cursor-pointer group"
                    >
                      <span className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0">
                        <MapPin className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-bold text-slate-800 group-hover:text-slate-950 transition-colors">
                        States
                      </span>
                      {(selectedState || scopedCityStateSlug) && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      {(selectedState || scopedCityStateSlug) && (
                        <Link
                          href={buildInstitutesRoute({ courseSlug: selectedCourse })}
                          className="text-[10.5px] text-rose-600 hover:text-rose-700 font-semibold px-1.5 py-0.5 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          Clear
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsStateOpen(!isStateOpen)}
                        className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                        aria-label="Toggle states"
                      >
                        {isStateOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {isStateOpen && (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="Search states..."
                          value={stateFilterSearch}
                          onChange={(e) => setStateFilterSearch(e.target.value)}
                          className="w-full text-xs pl-8 pr-7 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-400 focus:bg-white transition"
                        />
                        {stateFilterSearch && (
                          <button
                            type="button"
                            onClick={() => setStateFilterSearch('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <div
                        ref={statesScrollRef}
                        className="max-h-52 overflow-y-auto overscroll-contain filter-scrollbar pr-0.5 space-y-0.5"
                      >
                        {displayedStates.length === 0 ? (
                          <div className="text-xs text-slate-400 py-4 text-center">No states found</div>
                        ) : (
                          displayedStates.map((s) => {
                            const sSlug = s.slug || slugifySegment(s.name);
                            const isSelected = selectedState === sSlug || selectedState === s._id;
                            const isParentStateActive =
                              !selectedState &&
                              scopedCityStateSlug &&
                              (scopedCityStateSlug === sSlug ||
                                (scopedCityStateId && String(s._id) === scopedCityStateId));
                            const nextHref = buildInstitutesRoute({
                              stateSlug: isSelected ? '' : sSlug,
                              courseSlug: selectedCourse,
                            });
                            return (
                              <Link
                                key={s._id}
                                href={nextHref}
                                className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-all flex items-center justify-between gap-2 cursor-pointer ${isSelected
                                  ? 'bg-emerald-50 text-emerald-800 font-bold border border-emerald-200/90 shadow-2xs'
                                  : isParentStateActive
                                    ? 'bg-emerald-50/75 text-emerald-800 font-semibold border border-emerald-200/80'
                                    : 'text-slate-700 border border-transparent hover:bg-slate-50 hover:text-slate-950'
                                  }`}
                              >
                                <span className="truncate font-medium">{s.name}</span>
                                <span
                                  className={`shrink-0 tabular-nums text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${isSelected || isParentStateActive
                                    ? 'bg-emerald-600 text-white'
                                    : s.count > 0
                                      ? 'bg-slate-100 text-slate-600'
                                      : 'text-slate-300'
                                    }`}
                                >
                                  {s.count}
                                </span>
                              </Link>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 2: Cities (with Institute Count per City) */}
                <div className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setIsCityOpen(!isCityOpen)}
                      className="flex items-center gap-2 flex-1 text-left cursor-pointer group min-w-0"
                    >
                      <span className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/70 flex items-center justify-center shrink-0">
                        <Building2 className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-bold text-slate-800 group-hover:text-slate-950 transition-colors shrink-0">
                        Cities
                      </span>
                      {!selectedState && scopedCityStateName && (
                        <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-md truncate max-w-[92px]">
                          {scopedCityStateName}
                        </span>
                      )}
                      {selectedCity && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />}
                    </button>
                    <div className="flex items-center gap-1">
                      {selectedCity && (
                        <Link
                          href={buildInstitutesRoute({
                            stateSlug: scopedCityStateSlug,
                            courseSlug: selectedCourse,
                          })}
                          className="text-[10.5px] text-rose-600 hover:text-rose-700 font-semibold px-1.5 py-0.5 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          Clear
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCityOpen(!isCityOpen)}
                        className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                        aria-label="Toggle cities"
                      >
                        {isCityOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {isCityOpen && (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          placeholder={scopedCityStateSlug ? 'Search cities in state...' : 'Search cities...'}
                          value={cityFilterSearch}
                          onChange={(e) => {
                            setCityFilterSearch(e.target.value);
                            setShowAllFilterCities(false);
                          }}
                          className="w-full text-xs pl-8 pr-7 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/15 focus:border-blue-400 focus:bg-white transition"
                        />
                        {cityFilterSearch && (
                          <button
                            type="button"
                            onClick={() => {
                              setCityFilterSearch('');
                              setShowAllFilterCities(false);
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <div
                        ref={citiesScrollRef}
                        className="max-h-60 overflow-y-auto overscroll-contain filter-scrollbar pr-0.5 space-y-0.5"
                      >
                        {displayedCities.length === 0 ? (
                          <div className="text-xs text-slate-400 py-4 text-center">No matching cities found</div>
                        ) : (
                          <>
                            {displayedCities.map((c) => {
                              const cSlug = c.slug || slugifySegment(c.name);
                              const isSelected =
                                selectedCity.toLowerCase() === String(c.name || '').toLowerCase() ||
                                (selectedCitySlug && selectedCitySlug === cSlug);
                              const nextHref = buildInstitutesRoute({
                                stateSlug: isSelected ? scopedCityStateSlug : '',
                                citySlug: isSelected ? '' : cSlug,
                                courseSlug: selectedCourse,
                              });
                              return (
                                <Link
                                  key={c._id || c.name}
                                  href={nextHref}
                                  className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs transition-all flex items-center justify-between gap-2 cursor-pointer ${isSelected
                                    ? 'bg-blue-50 text-blue-800 font-bold border border-blue-200/90 shadow-2xs'
                                    : 'text-slate-700 border border-transparent hover:bg-slate-50 hover:text-slate-950'
                                    }`}
                                >
                                  <span className="truncate font-medium">{c.name}</span>
                                  <span
                                    className={`shrink-0 tabular-nums text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${isSelected
                                      ? 'bg-blue-600 text-white'
                                      : c.displayCount > 0
                                        ? 'bg-slate-100 text-slate-700'
                                        : 'text-slate-300'
                                      }`}
                                  >
                                    {c.displayCount}
                                  </span>
                                </Link>
                              );
                            })}
                            {remainingCitiesCount > 0 && (
                              <button
                                type="button"
                                onClick={() => setShowAllFilterCities(true)}
                                className="w-full mt-1 py-1.5 px-2.5 rounded-xl bg-blue-50/70 hover:bg-blue-100 text-blue-700 font-semibold text-xs text-center transition-colors cursor-pointer"
                              >
                                Load More ({remainingCitiesCount} remaining)
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </aside>

            {/* ================= CENTER CONTENT ================= */}
            <section className="flex-1 min-w-0 space-y-3.5">
              {/* Top Leaderboard Ad Slot */}
              <div className="flex justify-center w-full">
                <DynamicAdSlot
                  slotKey="institutes_top_leaderboard"
                  dimensions="728 x 90"
                  formatName="Leaderboard / Responsive Banner"
                  compact
                  minHeight="90px"
                  className="max-w-[728px] w-full"
                />
              </div>

              {/* Breadcrumb Navigation */}
              <nav className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                <Link href="/" className="hover:text-blue-600 transition-colors">
                  Home
                </Link>
                <span>/</span>
                <Link href="/institutes" className="hover:text-blue-600 transition-colors">
                  Institutes
                </Link>
                {selectedStateLabel && (
                  <>
                    <span>/</span>
                    <Link
                      href={`/institutes/${selectedState}`}
                      className="text-slate-700 font-medium hover:text-blue-600 transition-colors capitalize"
                    >
                      {selectedStateLabel}
                    </Link>
                  </>
                )}
                {selectedCity && (
                  <>
                    <span>/</span>
                    <Link
                      href={`/institutes/${selectedCitySlug}`}
                      className="text-slate-700 font-medium hover:text-blue-600 transition-colors capitalize"
                    >
                      {selectedCity}
                    </Link>
                  </>
                )}
                {selectedCourseLabel && (
                  <>
                    <span>/</span>
                    <span className="text-slate-700 font-medium">{selectedCourseLabel}</span>
                  </>
                )}
                <span>/</span>
                <span className="text-slate-400 font-medium">{totalCount} business Listings</span>
              </nav>

              {/* Dynamic SEO Heading & Subtitle */}
              <div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {resolvedSeo.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed max-w-4xl">
                  {resolvedSeo.metaDescription}
                </p>
              </div>

              {/* ================= TOP PROPERTY FILTER BAR ================= */}
              <div className={`relative ${filterModalTab === 'mobile' ? 'z-[80]' : 'z-[35]'}`}>
                <div className="relative z-[35] bg-white rounded-2xl border border-slate-200/90 p-2.5 sm:p-3.5 shadow-xs flex flex-wrap items-center gap-2 sm:gap-2.5">
                  <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0 sm:min-w-[200px] md:max-w-[300px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search listings..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 focus:bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/15 focus:border-orange-400 transition placeholder:text-slate-400"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm('');
                          setActiveSearch('');
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </form>

                  {/* Mobile-only Single Filter Icon Trigger */}
                  <button
                    type="button"
                    onClick={() => toggleFilterPanel('mobile')}
                    aria-label="Open filters"
                    className={`md:hidden relative w-10 h-10 shrink-0 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${activeFiltersCount > 0 || filterModalTab === 'mobile'
                      ? 'bg-orange-50 border-orange-400 text-orange-600 shadow-2xs ring-2 ring-orange-500/15'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    {activeFiltersCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center shadow-xs leading-none">
                        {activeFiltersCount}
                      </span>
                    )}
                  </button>

                  {/* Desktop/Tablet Filter Pills & View Switcher */}
                  <div className="hidden md:flex flex-1 flex-wrap items-center gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setVerifiedOnly((prev) => !prev);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${verifiedOnly
                        ? 'bg-orange-50 border-orange-400 text-orange-600 shadow-2xs ring-2 ring-orange-500/15'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                    >
                      <ShieldCheck className={`w-4 h-4 ${verifiedOnly ? 'text-orange-500' : 'text-slate-400'}`} />
                      <span>Edu Verified</span>
                    </button>

                    <FilterTriggerPill
                      label="By Ratings"
                      count={selectedRating ? 1 : 0}
                      isOpen={filterModalTab === 'ratings'}
                      icon={<Star className="w-3.5 h-3.5 text-amber-500" />}
                      onToggle={() => toggleFilterPanel('ratings')}
                      onClear={() => {
                        setSelectedRating('');
                      }}
                    />

                    <FilterTriggerPill
                      label="Courses"
                      count={selectedCourse ? 1 : 0}
                      isOpen={filterModalTab === 'courses'}
                      icon={<BookOpen className="w-3.5 h-3.5 text-orange-500" />}
                      onToggle={() => toggleFilterPanel('courses')}
                      onClear={() =>
                        navigateDirectory({
                          stateSlug: selectedState,
                          citySlug: selectedCitySlug,
                          courseSlug: '',
                        })
                      }
                    />

                    <div className="lg:hidden">
                      <FilterTriggerPill
                        label="State / City"
                        count={(selectedState ? 1 : 0) + (selectedCity ? 1 : 0)}
                        isOpen={filterModalTab === 'location'}
                        icon={<MapPin className="w-3.5 h-3.5 text-blue-500" />}
                        onToggle={() => toggleFilterPanel('location')}
                        onClear={() =>
                          navigateDirectory({
                            stateSlug: '',
                            citySlug: '',
                            courseSlug: selectedCourse,
                          })
                        }
                      />
                    </div>

                    {activeFiltersCount > 0 && (
                      <>
                        <span className="h-5 w-px bg-slate-200 mx-0.5" aria-hidden="true" />
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50 text-rose-600 hover:text-rose-700 text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear all</span>
                        </button>
                      </>
                    )}

                    <div className="ml-auto flex items-center gap-2">
                      <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shrink-0">
                        <button
                          type="button"
                          onClick={() => setViewMode('list')}
                          title="Switch to List View"
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewMode === 'list' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          <List className="w-3.5 h-3.5" />
                          <span>List</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode('grid')}
                          title="Switch to Grid View"
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span>Grid</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {filterModalTab && (
                  <InstituteFilterModal
                    key={filterModalKey}
                    initialTab={filterModalTab}
                    onClose={() => setFilterModalTab(null)}
                    onApply={handleApplyModalFilters}
                    coursesList={coursesList}
                    facilitiesList={allFacilitiesList}
                    statesList={displayedStates}
                    citiesList={cityCountsList.length > 0 ? cityCountsList : citiesList}
                    paymentOptions={PAYMENT_OPTIONS}
                    popularHubs={POPULAR_HUBS}
                    getFacilityIcon={getFacilityIcon}
                    currentFilters={{
                      verifiedOnly,
                      selectedRating,
                      selectedCourse,
                      selectedFacilities,
                      selectedPaymentModes,
                      selectedState: selectedState || scopedCityStateSlug,
                      selectedCity,
                    }}
                  />
                )}
              </div>

              {/* Active Filter Chips & Sort Toolbar */}
              <div className="bg-white rounded-2xl border border-slate-200/90 px-3.5 py-2.5 shadow-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <span className="font-semibold whitespace-nowrap">
                      Showing <strong className="text-slate-900">{totalCount > 0 ? `1–${institutes.length}` : 0}</strong> of{' '}
                      <strong className="text-slate-900">{totalCount}</strong> Institutes
                    </span>
                    {activeFiltersCount > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200/80 text-[11px] font-semibold">
                        {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 shrink-0 ml-auto">
                    <div className="flex items-center gap-1.5">
                      <span className="hidden sm:inline">Per page:</span>
                      <select
                        value={limit}
                        onChange={(e) => {
                          setLimit(Number(e.target.value));
                        }}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value={20}>20</option>
                        <option value={40}>40</option>
                        <option value={60}>60</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="hidden sm:inline">Sort by:</span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                      >
                        <option value="latest">Latest</option>
                        <option value="rating">Highest Rated</option>
                        <option value="name_asc">Name (A - Z)</option>
                        <option value="name_desc">Name (Z - A)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCategoryModal(true)}
                      onMouseEnter={() => prefetchInstituteCategories()}
                      onFocus={() => prefetchInstituteCategories()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-95 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>List Your Institute</span>
                    </button>
                  </div>
                </div>

                {activeFiltersCount > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 flex-wrap text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-slate-400 mr-1">Applied:</span>

                    {[
                      ...(selectedState
                        ? [
                          {
                            key: `state-${selectedState}`,
                            label: `State: ${selectedStateLabel}`,
                            tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                            onRemove: () =>
                              navigateDirectory({
                                stateSlug: '',
                                citySlug: '',
                                courseSlug: selectedCourse,
                              }),
                          },
                        ]
                        : []),
                      ...(selectedCourse
                        ? [
                          {
                            key: `course-${selectedCourse}`,
                            label: `Course: ${selectedCourseLabel}`,
                            tone: 'bg-orange-50 text-orange-800 border-orange-200',
                            onRemove: () =>
                              navigateDirectory({
                                stateSlug: selectedState,
                                citySlug: selectedCitySlug,
                                courseSlug: '',
                              }),
                          },
                        ]
                        : []),
                      ...(selectedCity
                        ? [
                          {
                            key: `city-${selectedCity}`,
                            label: `City: ${selectedCity}`,
                            tone: 'bg-blue-50 text-blue-700 border-blue-200',
                            onRemove: () =>
                              navigateDirectory({
                                stateSlug: scopedCityStateSlug,
                                citySlug: '',
                                courseSlug: selectedCourse,
                              }),
                          },
                        ]
                        : []),
                      ...(verifiedOnly
                        ? [
                          {
                            key: 'verified',
                            label: 'Edu Verified',
                            tone: 'bg-amber-50 text-amber-800 border-amber-300 font-bold',
                            onRemove: () => setVerifiedOnly(false),
                          },
                        ]
                        : []),
                      ...(selectedRating
                        ? [
                          {
                            key: `rating-${selectedRating}`,
                            label: `Rating: ${selectedRating}+ ★`,
                            tone: 'bg-amber-50 text-amber-800 border-amber-300',
                            onRemove: () => setSelectedRating(''),
                          },
                        ]
                        : []),
                      ...selectedFacilities.map((fac) => ({
                        key: `fac-${fac}`,
                        label: `Facility: ${fac}`,
                        tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                        onRemove: () => setSelectedFacilities((prev) => prev.filter((f) => f !== fac)),
                      })),
                      ...selectedPaymentModes.map((mode) => ({
                        key: `pay-${mode}`,
                        label: `Payment: ${mode}`,
                        tone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                        onRemove: () => setSelectedPaymentModes((prev) => prev.filter((m) => m !== mode)),
                      })),
                      ...(activeSearch
                        ? [
                          {
                            key: `search-${activeSearch}`,
                            label: `"${activeSearch}"`,
                            tone: 'bg-slate-100 text-slate-700 border-slate-200',
                            onRemove: () => {
                              setSearchTerm('');
                              setActiveSearch('');
                            },
                          },
                        ]
                        : []),
                    ].map((chip) => (
                      <span
                        key={chip.key}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium leading-none ${chip.tone}`}
                      >
                        <span>{chip.label}</span>
                        <button
                          type="button"
                          onClick={chip.onRemove}
                          aria-label={`Remove ${chip.label}`}
                          className="opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}

                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50/50 hover:bg-rose-50 text-rose-600 hover:text-rose-700 font-semibold leading-none transition-colors cursor-pointer"
                    >
                      Reset all
                    </button>
                  </div>
                )}
              </div>

              {/* Institutes Listing Results */}
              {loading ? (
                viewMode === 'list' ? (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-200 overflow-hidden">
                    {[...Array(5)].map((_, idx) => (
                      <div
                        key={idx}
                        className="p-4 sm:p-5 animate-pulse flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center"
                      >
                        <div className="w-full sm:w-[210px] md:w-[230px] lg:w-[240px] h-36 sm:h-[140px] md:h-[150px] bg-slate-100 rounded-xl border border-slate-200/60 shrink-0" />
                        <div className="flex-1 space-y-3 w-full">
                          <div className="h-5 bg-slate-200 rounded w-1/2" />
                          <div className="h-4 bg-slate-200 rounded w-1/3" />
                          <div className="h-6 bg-slate-200 rounded w-1/4" />
                          <div className="h-4 bg-slate-200 rounded w-3/4" />
                          <div className="h-9 bg-slate-200 rounded w-1/3 mt-2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {[...Array(8)].map((_, idx) => (
                      <div key={idx} className="bg-white rounded-xl border border-slate-200 p-3 animate-pulse space-y-2">
                        <div className="w-full h-40 sm:h-44 bg-slate-200 rounded-lg" />
                        <div className="h-4 bg-slate-200 rounded w-3/4" />
                        <div className="h-3 bg-slate-200 rounded w-1/2" />
                        <div className="h-7 bg-slate-200 rounded mt-3" />
                      </div>
                    ))}
                  </div>
                )
              ) : institutes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
                  <School className="w-14 h-14 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-lg font-bold text-slate-900 mb-1">No Institutes Found</h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mb-4">
                    We couldn&apos;t find any institutes matching your current filters. Try searching for a different keyword or resetting your filters.
                  </p>
                  <button
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors shadow-xs cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear All Filters</span>
                  </button>
                </div>
              ) : viewMode === 'list' ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-200 overflow-hidden">
                  {institutes.map((inst, index) => (
                    <React.Fragment key={inst._id}>
                      <InstituteListCard inst={inst} onEnquire={handleOpenEnquiry} />
                      {index === 2 && institutes.length > 3 && (
                        <div className="p-3 sm:p-4 bg-slate-50/50 flex justify-center">
                          <DynamicAdSlot
                            slotKey="institutes_in_feed"
                            dimensions="728 x 90"
                            formatName="Sponsored Directory / Leaderboard"
                            compact
                            minHeight="90px"
                            className="max-w-[728px] w-full"
                          />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {institutes.map((inst, index) => (
                      <React.Fragment key={inst._id}>
                        <InstituteCard inst={inst} onEnquire={handleOpenEnquiry} />
                        {index === 7 && institutes.length > 8 && (
                          <div className="col-span-full my-2">
                            <div className="flex justify-center w-full">
                              <DynamicAdSlot
                                slotKey="institutes_in_feed"
                                dimensions="728 x 90"
                                formatName="Sponsored Directory / Leaderboard"
                                compact
                                minHeight="90px"
                                className="max-w-[728px] w-full"
                              />
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Load More Button or End of Results Indicator */}
              {!loading && institutes.length > 0 && (
                <div className="pt-6 pb-4 flex flex-col items-center justify-center">
                  {institutes.length < totalCount && page < totalPages ? (
                    <div className="flex flex-col items-center gap-2">
                      <button
                        type="button"
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="inline-flex items-center gap-2 px-8 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-blue-400 text-slate-800 text-xs sm:text-sm font-bold shadow-xs hover:shadow transition-all disabled:opacity-60 cursor-pointer active:scale-95"
                      >
                        {loadingMore ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                            <span>Loading more institutes...</span>
                          </>
                        ) : (
                          <>
                            <span>Load More</span>
                            <ChevronDown className="w-4 h-4 text-slate-500" />
                          </>
                        )}
                      </button>
                      <span className="text-[11px] text-slate-400 font-medium">
                        Showing {institutes.length} of {totalCount} institutes
                      </span>
                    </div>
                  ) : (
                    <div className="text-center py-3 text-xs sm:text-sm text-slate-400 font-medium select-none">
                      No more results
                    </div>
                  )}
                </div>
              )}

              {/* ================= DYNAMIC BOTTOM CONTENT (Editorial, Non-Boxed) ================= */}
              {bottomSections.length > 0 && (
                <div className="pt-8 mt-1  space-y-10">
                  {bottomSections.map((sec) => (
                    <article key={sec.id} className="space-y-4">
                      <div className="space-y-1 ">
                        <div className="flex items-center gap-2">
                          {/* <span className="w-5 h-0.5 bg-orange-500 rounded-full" aria-hidden="true" /> */}
                          {/* <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-orange-600">
                            {sec.kicker}
                          </span> */}
                        </div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
                          {sec.title}
                        </h2>
                        {(sec.duration || sec.fees) && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-slate-600 font-medium">
                            {sec.duration && (
                              <span>
                                Duration: <strong className="text-slate-900">{sec.duration}</strong>
                              </span>
                            )}
                            {sec.fees && (
                              <span>
                                Approx. Fees:{' '}
                                <strong className="text-emerald-700">
                                  {String(sec.fees).startsWith('₹') ? sec.fees : `₹${sec.fees}`}
                                </strong>
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div
                        className="institute-editorial-content overflow-x-auto"
                        dangerouslySetInnerHTML={{ __html: sec.html }}
                      />
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* ================= RIGHT SIDEBAR ================= */}
            <aside className="w-full lg:w-[200px] xl:w-[210px] shrink-0 self-start lg:sticky lg:top-20 space-y-5 z-10">
              <div className="space-y-5">
                <div className="hidden lg:block w-[160px] mx-auto">
                  <DynamicAdSlot
                    slotKey="institutes_skyscraper"
                    dimensions="160 x 600"
                    formatName="Wide Skyscraper"
                    minHeight="600px"
                    className="w-full"
                  />
                </div>

                {/* Popular Coaching Hubs Widget */}
                <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-xs">
                  <h3 className="font-bold text-slate-900 text-xs mb-2.5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Top Coaching Cities
                  </h3>
                  <div className="flex flex-wrap gap-1">
                    {rightSidebarHubs.map((hub) => {
                      const hubSlug = hub.slug || slugifySegment(hub.name);
                      const isSelected =
                        selectedCity.toLowerCase() === hub.name.toLowerCase() ||
                        (selectedCitySlug && selectedCitySlug === hubSlug);
                      const nextHref = buildInstitutesRoute({
                        stateSlug: isSelected ? scopedCityStateSlug : '',
                        citySlug: isSelected ? '' : hubSlug,
                        courseSlug: selectedCourse,
                      });
                      return (
                        <Link
                          key={hub.name}
                          href={nextHref}
                          className={`text-[11px] px-2 py-0.5 rounded border transition-all cursor-pointer ${isSelected
                            ? 'bg-blue-600 text-white font-semibold border-blue-600 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200/80 hover:bg-slate-100'
                            }`}
                        >
                          {hub.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                {/* Trust & Verification Card */}
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50/60 rounded-xl border border-blue-100 p-3.5 shadow-xs">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center mb-2 shadow-xs">
                    <Award className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-slate-900 text-xs mb-1">Verified Institute Listings</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Education Masters verifies academy credentials, direct faculty contact details, and updated course curricula for students.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          <div className="flex justify-center w-full mt-8">
            <DynamicAdSlot
              slotKey="institutes_bottom_billboard"
              dimensions="970 x 250"
              formatName="Billboard / Leaderboard Ad"
              minHeight="250px"
              className="max-w-[970px] w-full"
            />
          </div>
        </div>
      </main>

      <InstituteLeadModal
        isOpen={leadModalOpen}
        onClose={() => {
          setLeadModalOpen(false);
          setLeadTargetInst(null);
        }}
        institute={leadTargetInst}
        onSuccess={() => {
          setEnquiryTargetInst(leadTargetInst);
          setEnquiryModalOpen(true);
        }}
      />

      <InstituteEnquiryModal
        isOpen={enquiryModalOpen}
        onClose={() => {
          setEnquiryModalOpen(false);
          setEnquiryTargetInst(null);
        }}
        institute={enquiryTargetInst}
      />

      <InstituteCategorySelectModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
      />

      <Footer />
    </div>
  );
}

