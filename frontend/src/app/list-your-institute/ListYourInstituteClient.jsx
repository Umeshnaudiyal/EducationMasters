'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdminLoader from '@/components/admin/AdminLoader';
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  CheckCircle2,
  Sparkles,
  Upload,
  UploadCloud,
  Camera,
  Image as ImageIcon,
  ImagePlus,
  X,
  Building2,
  MapPin,
  Calendar,
  FolderTree,
  Globe,
  Video,
  User,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  AlertCircle,
  CreditCard,
  Zap,
  Check,
  TrendingUp,
  Loader2,
  Lock,
  FileText,
  Clock,
  Eye,
  RefreshCw,
  GraduationCap,
  Plus,
  Trash2,
  Award,
  MessageCircle,
  Layers,
  ArrowRight,
  Share2,
  Tag,
  CheckCircle,
  ShieldAlert,
  ChevronDown,
} from 'lucide-react';

// Brand Social Icons (Lucide v1 removed brand icons)
const YoutubeIcon = ({ className = 'w-3.5 h-3.5 text-red-600' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const LinkedinIcon = ({ className = 'w-3.5 h-3.5 text-[#0a66c2]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.66a1.62 1.62 0 1 0 0 3.24 1.62 1.62 0 0 0 0-3.24z" />
  </svg>
);

const InstagramIcon = ({ className = 'w-3.5 h-3.5 text-pink-600' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
  </svg>
);

const FacebookIcon = ({ className = 'w-3.5 h-3.5 text-[#1877f2]' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.89h-2.34V21.9C18.34 21.12 22 16.99 22 12z" />
  </svg>
);

const TwitterXIcon = ({ className = 'w-3.5 h-3.5 text-slate-800' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);
import axios from 'axios';
import { useSession } from 'next-auth/react';
import { useAuthModal } from '@/context/AuthModalContext';
import { BACKEND_URL } from '@/utils/api';
import { getAuthToken } from '@/utils/auth';
import { getImageUrl } from '@/utils/image';
import {
  formatRupees,
  formatValidityUnitLabel,
  getValidityPillInfo,
  getDiscountPercent,
  getActiveFlashDeal,
  buildComparisonRows,
} from '@/utils/institutePlanHelpers';
import InstituteCategorySelectModal, {
  fetchInstituteCategories,
  renderCategoryIcon,
} from '@/components/InstituteCategorySelectModal';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DEFAULT_PAYMENT_MODES = [
  'Cash',
  'UPI / QR (GPay, PhonePe, Paytm)',
  'Net Banking',
  'Credit Card',
  'Debit Card',
  'Cheque',
  'Demand Draft',
  'EMI / Installments',
];

const DEFAULT_FACILITIES_LIST = [
  'Reception Area',
  'Waiting Area',
  'Air Conditioning',
  'Wi-Fi',
  'Printing Facility',
  'Scanning Facility',
  'Power Backup',
  'Security/CCTV',
  'Parking',
  'Washrooms',
  'Good Lighting',
  'Client Meeting Room',
  'Elevator/Lift',
  'Library & Reading Room',
  'Digital Smart Boards',
  'Computer & Coding Lab',
  'Cafeteria & Canteen',
  'Purified Drinking Water',
  'Fire Safety & First Aid',
];

// Complete All Indian States and Union Territories Fallback List
const ALL_INDIAN_STATES = [
  { _id: 'state_andaman', name: 'Andaman and Nicobar Islands' },
  { _id: 'state_andhra', name: 'Andhra Pradesh' },
  { _id: 'state_arunachal', name: 'Arunachal Pradesh' },
  { _id: 'state_assam', name: 'Assam' },
  { _id: 'state_bihar', name: 'Bihar' },
  { _id: 'state_chandigarh', name: 'Chandigarh' },
  { _id: 'state_chhattisgarh', name: 'Chhattisgarh' },
  { _id: 'state_dadra', name: 'Dadra and Nagar Haveli and Daman and Diu' },
  { _id: 'state_delhi', name: 'Delhi' },
  { _id: 'state_goa', name: 'Goa' },
  { _id: 'state_gujarat', name: 'Gujarat' },
  { _id: 'state_haryana', name: 'Haryana' },
  { _id: 'state_himachal', name: 'Himachal Pradesh' },
  { _id: 'state_jammu', name: 'Jammu and Kashmir' },
  { _id: 'state_jharkhand', name: 'Jharkhand' },
  { _id: 'state_karnataka', name: 'Karnataka' },
  { _id: 'state_kerala', name: 'Kerala' },
  { _id: 'state_ladakh', name: 'Ladakh' },
  { _id: 'state_lakshadweep', name: 'Lakshadweep' },
  { _id: 'state_madhya', name: 'Madhya Pradesh' },
  { _id: 'state_maharashtra', name: 'Maharashtra' },
  { _id: 'state_manipur', name: 'Manipur' },
  { _id: 'state_meghalaya', name: 'Meghalaya' },
  { _id: 'state_mizoram', name: 'Mizoram' },
  { _id: 'state_nagaland', name: 'Nagaland' },
  { _id: 'state_odisha', name: 'Odisha' },
  { _id: 'state_puducherry', name: 'Puducherry' },
  { _id: 'state_punjab', name: 'Punjab' },
  { _id: 'state_rajasthan', name: 'Rajasthan' },
  { _id: 'state_sikkim', name: 'Sikkim' },
  { _id: 'state_tamil_nadu', name: 'Tamil Nadu' },
  { _id: 'state_telangana', name: 'Telangana' },
  { _id: 'state_tripura', name: 'Tripura' },
  { _id: 'state_uttar_pradesh', name: 'Uttar Pradesh' },
  { _id: 'state_uttarakhand', name: 'Uttarakhand' },
  { _id: 'state_west_bengal', name: 'West Bengal' },
];

/**
 * Reusable Searchable Dropdown with Search Bar & "Load More" Pagination
 */
function SearchableSelectDropdown({
  label,
  required = false,
  placeholder = '-- Select --',
  searchPlaceholder = 'Search...',
  options = [],
  value = '',
  valueKey = null,
  allowCustom = false,
  customActionLabel = 'Use custom entry',
  onChange,
  error,
  disabled = false,
  fieldRef,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(15);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        try {
          searchInputRef.current?.focus();
        } catch (_) { }
      }, 50);
    }
  }, [isOpen]);

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const q = searchTerm.toLowerCase().trim();
    return options.filter((opt) => {
      const name = String(opt?.name || opt?.label || opt?.title || opt || '').toLowerCase();
      return name.includes(q);
    });
  }, [options, searchTerm]);

  const displayedOptions = useMemo(() => {
    return filteredOptions.slice(0, visibleCount);
  }, [filteredOptions, visibleCount]);

  const getOptionValue = useCallback(
    (opt) => {
      if (opt && typeof opt === 'object' && valueKey && opt[valueKey] !== undefined) {
        return opt[valueKey];
      }
      return opt?._id || opt?.value || opt?.id || opt?.name || opt;
    },
    [valueKey]
  );

  const selectedOption = useMemo(() => {
    const valStr = String(value || '').trim();
    if (!valStr) return undefined;
    return options.find((opt) => {
      const optVal = String(getOptionValue(opt));
      if (optVal === valStr) return true;
      if (opt && typeof opt === 'object' && opt._id && String(opt._id) === valStr) return true;
      if (opt && typeof opt === 'object' && opt.name && opt.name.toLowerCase() === valStr.toLowerCase()) {
        return true;
      }
      return false;
    });
  }, [options, value, getOptionValue]);

  const selectedLabel =
    selectedOption?.name ||
    selectedOption?.label ||
    (typeof selectedOption === 'string' ? selectedOption : '') ||
    (allowCustom && value ? String(value) : '');

  const handleSelect = (opt) => {
    const val = getOptionValue(opt);
    onChange(val, opt);
    setIsOpen(false);
    setSearchTerm('');
    setVisibleCount(15);
  };

  const handleUseCustom = () => {
    const custom = searchTerm.trim();
    if (!custom) return;
    onChange(custom, { name: custom, isCustom: true });
    setIsOpen(false);
    setSearchTerm('');
    setVisibleCount(15);
  };

  const handleLoadMore = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setVisibleCount(filteredOptions.length);
  };

  return (
    <div className="space-y-1 relative" ref={dropdownRef}>
      {label && (
        <label className="font-bold text-slate-700 flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
          <span className="flex items-center">
            {label}
            {required && <span className="text-rose-500 font-bold ml-1">*</span>}
          </span>
          {options.length > 0 && (
            <span className="text-[10px] font-normal text-slate-400">
              {options.length} {options.length === 1 ? 'item' : 'items'}
            </span>
          )}
        </label>
      )}

      <button
        ref={fieldRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
            setVisibleCount(15);
          }
        }}
        className={`w-full p-2.5 rounded-xl outline-none transition-all duration-200 text-left flex items-center justify-between text-xs sm:text-sm cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${error
          ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900'
          : isOpen
            ? 'border-[#2271b1] ring-2 ring-blue-100 bg-white text-slate-900 shadow-sm'
            : 'bg-white border border-slate-300 hover:border-slate-400 text-slate-900'
          }`}
      >
        <span className={`truncate ${!selectedLabel ? 'text-slate-400' : 'font-medium text-slate-900'}`}>
          {selectedLabel || placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#2271b1]' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-slate-100 bg-slate-50/80">
            <div className="relative flex items-center">
              <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setVisibleCount(15);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-blue-100 text-slate-900"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setVisibleCount(15);
                  }}
                  className="absolute right-2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-50 p-1 text-xs sm:text-sm">
            {displayedOptions.length === 0 ? (
              <div className="py-3 text-center text-xs text-slate-400">
                No matching options found
              </div>
            ) : (
              displayedOptions.map((opt) => {
                const optVal = String(getOptionValue(opt));
                const optName = opt?.name || opt?.label || opt?.title || String(opt);
                const optHint = opt?.district?.name || opt?.hint || '';
                const isSelected =
                  String(value) === optVal ||
                  (opt?._id && String(value) === String(opt._id));
                return (
                  <button
                    key={opt?._id || optVal}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between transition-colors cursor-pointer ${isSelected
                      ? 'bg-blue-50 text-[#135e96] font-bold'
                      : 'hover:bg-slate-50 text-slate-800'
                      }`}
                  >
                    <span className="truncate flex items-center gap-2 min-w-0">
                      <span className="truncate">{optName}</span>
                      {opt?.is_major && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold shrink-0">
                          Major
                        </span>
                      )}
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0 ml-2">
                      {optHint && (
                        <span className="text-[10px] text-slate-400 font-normal truncate max-w-[90px]">
                          {optHint}
                        </span>
                      )}
                      {isSelected && <Check size={14} className="text-[#2271b1] shrink-0" />}
                    </span>
                  </button>
                );
              })
            )}

            {allowCustom &&
              searchTerm.trim().length > 0 &&
              !options.some(
                (opt) =>
                  String(opt?.name || opt?.label || opt || '')
                    .trim()
                    .toLowerCase() === searchTerm.trim().toLowerCase()
              ) && (
                <div className="p-1.5 bg-slate-50/70">
                  <button
                    type="button"
                    onClick={handleUseCustom}
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span className="truncate">
                      {customActionLabel}: &quot;{searchTerm.trim()}&quot;
                    </span>
                    <Plus size={13} className="shrink-0 ml-2" />
                  </button>
                </div>
              )}

            {filteredOptions.length > visibleCount && (
              <div className="p-2 border-t border-slate-100 bg-slate-50/50 text-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="w-full py-1.5 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#135e96] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Load More ({filteredOptions.length - visibleCount} remaining)</span>
                  <ChevronDown size={13} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-rose-600 font-bold flex items-center gap-1 mt-1 animate-in fade-in slide-in-from-top-1">
          <AlertCircle size={13} className="shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

// Dynamic Plan Theme Mapping (Mirrors SuperAdmin Institute Listing Plans)
const PLAN_THEMES = {
  emerald: {
    border: 'border-emerald-400 hover:border-emerald-500 bg-white',
    popularBorder: 'border-2 border-emerald-500 ring-4 ring-emerald-100 bg-gradient-to-b from-emerald-500/10 to-white shadow-lg',
    badge: 'bg-emerald-600 text-white',
    pill: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    taglineText: 'text-emerald-800 font-semibold',
    taglineBox: 'bg-emerald-50/90 border border-emerald-200/90 text-emerald-950 font-medium',
    check: 'bg-emerald-100 text-emerald-700',
    button: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  amber: {
    border: 'border-amber-400 hover:border-amber-500 bg-white',
    popularBorder: 'border-2 border-amber-500 ring-4 ring-amber-100 bg-gradient-to-b from-amber-500/10 to-white shadow-lg',
    badge: 'bg-amber-500 text-slate-950',
    pill: 'bg-amber-50 text-amber-900 border border-amber-200',
    taglineText: 'text-amber-800 font-semibold',
    taglineBox: 'bg-amber-50/90 border border-amber-200/90 text-amber-950 font-medium',
    check: 'bg-amber-100 text-amber-700',
    button: 'bg-amber-500 hover:bg-amber-600 text-slate-950',
  },
  purple: {
    border: 'border-purple-400 hover:border-purple-500 bg-white',
    popularBorder: 'border-2 border-purple-500 ring-4 ring-purple-100 bg-gradient-to-b from-purple-500/10 to-white shadow-lg',
    badge: 'bg-purple-600 text-white',
    pill: 'bg-purple-50 text-purple-800 border border-purple-200',
    taglineText: 'text-purple-800 font-semibold',
    taglineBox: 'bg-purple-50/90 border border-purple-200/90 text-purple-950 font-medium',
    check: 'bg-purple-100 text-purple-700',
    button: 'bg-purple-600 hover:bg-purple-700 text-white',
  },
  blue: {
    border: 'border-slate-200 hover:border-[#2271b1] bg-white',
    popularBorder: 'border-2 border-[#2271b1] ring-4 ring-blue-100 bg-gradient-to-b from-blue-500/10 to-white shadow-lg',
    badge: 'bg-blue-600 text-white',
    pill: 'bg-blue-50 text-blue-800 border border-blue-200',
    taglineText: 'text-blue-800 font-semibold',
    taglineBox: 'bg-blue-50/90 border border-blue-200/90 text-blue-950 font-medium',
    check: 'bg-blue-100 text-blue-700',
    button: 'bg-[#2271b1] hover:bg-[#135e96] text-white',
  },
  rose: {
    border: 'border-rose-400 hover:border-rose-500 bg-white',
    popularBorder: 'border-2 border-rose-500 ring-4 ring-rose-100 bg-gradient-to-b from-rose-500/10 to-white shadow-lg',
    badge: 'bg-rose-600 text-white',
    pill: 'bg-rose-50 text-rose-800 border border-rose-200',
    taglineText: 'text-rose-800 font-semibold',
    taglineBox: 'bg-rose-50/90 border border-rose-200/90 text-rose-950 font-medium',
    check: 'bg-rose-100 text-rose-700',
    button: 'bg-rose-600 hover:bg-rose-700 text-white',
  },
  indigo: {
    border: 'border-indigo-400 hover:border-indigo-500 bg-white',
    popularBorder: 'border-2 border-indigo-500 ring-4 ring-indigo-100 bg-gradient-to-b from-indigo-500/10 to-white shadow-lg',
    badge: 'bg-indigo-600 text-white',
    pill: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
    taglineText: 'text-indigo-800 font-semibold',
    taglineBox: 'bg-indigo-50/90 border border-indigo-200/90 text-indigo-950 font-medium',
    check: 'bg-indigo-100 text-indigo-700',
    button: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  teal: {
    border: 'border-teal-400 hover:border-teal-500 bg-white',
    popularBorder: 'border-2 border-teal-500 ring-4 ring-teal-100 bg-gradient-to-b from-teal-500/10 to-white shadow-lg',
    badge: 'bg-teal-600 text-white',
    pill: 'bg-teal-50 text-teal-800 border border-teal-200',
    taglineText: 'text-teal-800 font-semibold',
    taglineBox: 'bg-teal-50/90 border border-teal-200/90 text-teal-950 font-medium',
    check: 'bg-teal-100 text-teal-700',
    button: 'bg-teal-600 hover:bg-teal-700 text-white',
  },
  slate: {
    border: 'border-slate-300 hover:border-slate-500 bg-white',
    popularBorder: 'border-2 border-slate-700 ring-4 ring-slate-200 bg-gradient-to-b from-slate-500/10 to-white shadow-lg',
    badge: 'bg-slate-900 text-white',
    pill: 'bg-slate-100 text-slate-800 border border-slate-200',
    taglineText: 'text-slate-800 font-semibold',
    taglineBox: 'bg-slate-100 border border-slate-200 text-slate-800 font-medium',
    check: 'bg-slate-200 text-slate-700',
    button: 'bg-slate-900 hover:bg-slate-800 text-white',
  },
};

const resolvePlanTheme = (plan) => {
  if (plan?.color_theme && PLAN_THEMES[plan.color_theme]) {
    return PLAN_THEMES[plan.color_theme];
  }
  const badgeStr = (plan?.badge || '').toLowerCase();
  if (badgeStr.includes('free') || plan?.is_free || Number(plan?.price) === 0) {
    return PLAN_THEMES.emerald;
  }
  if (badgeStr.includes('popular') || plan?.is_popular) {
    return PLAN_THEMES.amber;
  }
  if (badgeStr.includes('value')) {
    return PLAN_THEMES.purple;
  }
  if (badgeStr.includes('partner') || badgeStr.includes('sponsor')) {
    return PLAN_THEMES.indigo;
  }
  if (badgeStr.includes('offer') || badgeStr.includes('hot') || badgeStr.includes('limited')) {
    return PLAN_THEMES.rose;
  }
  return PLAN_THEMES.blue;
};

const renderPlanTagline = (tagline, taglineColor, theme) => {
  if (!tagline) return null;
  if (taglineColor === 'theme_text') {
    return <p className={`text-xs leading-relaxed ${theme.taglineText}`}>{tagline}</p>;
  }
  if (taglineColor === 'slate_dark') {
    return <p className="text-xs leading-relaxed text-slate-800 font-semibold">{tagline}</p>;
  }
  if (taglineColor === 'slate_muted') {
    return <p className="text-xs leading-relaxed text-slate-600 font-medium">{tagline}</p>;
  }
  return <div className={`p-2.5 rounded-xl text-xs leading-relaxed ${theme.taglineBox}`}>{tagline}</div>;
};

const slugify = (text) => {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const MAX_UPLOAD_BYTES = 190 * 1024; // Backend enforces 200 KB max upload size

const isStoredImageUrl = (val) => {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (
    !trimmed ||
    trimmed === 'null' ||
    trimmed === 'undefined' ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return false;
  }
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('uploads/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  );
};

const normalizeStoredImageUrl = (val) => {
  if (!isStoredImageUrl(val)) return null;
  const trimmed = val.trim().replace(/^\/?assets\/uploads\//i, '/uploads/');
  return trimmed.startsWith('uploads/') ? `/${trimmed}` : trimmed;
};

const resolveImagePreviewUrl = (val) => {
  if (!val || typeof val !== 'string') return '';
  if (val.startsWith('data:') || val.startsWith('blob:')) return val;
  return getImageUrl(val);
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Failed to read "${file?.name || 'image'}".`));
    reader.readAsDataURL(file);
  });

const canvasToBlob = (canvas, mimeType, quality) =>
  new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });

const compressImageForUpload = async (
  file,
  { maxWidth = 1400, maxHeight = 1050, maxBytes = MAX_UPLOAD_BYTES } = {}
) => {
  if (!file) throw new Error('No image file selected.');

  const lowerType = (file.type || '').toLowerCase();
  if (lowerType === 'image/svg+xml' || lowerType === 'image/gif') {
    if (file.size <= 200 * 1024) return file;
    throw new Error(`"${file.name}" exceeds 200 KB. Please upload a smaller SVG/GIF or use JPG/PNG/WebP.`);
  }

  const webSafeDirect = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (webSafeDirect.includes(lowerType) && file.size <= maxBytes) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = document.createElement('img');
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to process image "${file.name}".`));
      el.src = objectUrl;
    });

    const origW = img.naturalWidth || img.width || maxWidth;
    const origH = img.naturalHeight || img.height || maxHeight;
    let ratio = Math.min(1, maxWidth / origW, maxHeight / origH);
    let targetW = Math.max(1, Math.round(origW * ratio));
    let targetH = Math.max(1, Math.round(origH * ratio));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    const qualitySteps = [0.88, 0.78, 0.66, 0.54, 0.42];
    const mimeCandidates = ['image/webp', 'image/jpeg'];
    let bestBlob = null;
    let bestMime = 'image/webp';

    for (let scalePass = 0; scalePass < 4; scalePass++) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const mime of mimeCandidates) {
        for (const q of qualitySteps) {
          const blob = await canvasToBlob(canvas, mime, q);
          if (!blob) break;
          if (!bestBlob || blob.size < bestBlob.size) {
            bestBlob = blob;
            bestMime = blob.type || mime;
          }
          if (blob.size <= maxBytes) {
            const ext = bestMime === 'image/jpeg' ? 'jpg' : 'webp';
            const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
            return new File([blob], `${baseName}.${ext}`, { type: bestMime });
          }
        }
      }

      targetW = Math.max(160, Math.round(targetW * 0.75));
      targetH = Math.max(160, Math.round(targetH * 0.75));
    }

    if (bestBlob && bestBlob.size <= 200 * 1024) {
      const ext = bestMime === 'image/jpeg' ? 'jpg' : 'webp';
      const baseName = (file.name || 'image').replace(/\.[^.]+$/, '');
      return new File([bestBlob], `${baseName}.${ext}`, { type: bestMime });
    }

    throw new Error(`Could not compress "${file.name}" under 200 KB. Please choose a smaller image.`);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

const uploadInstituteImageFile = async (
  file,
  { maxWidth = 1400, maxHeight = 1050, token = null } = {}
) => {
  const optimizedFile = await compressImageForUpload(file, {
    maxWidth,
    maxHeight,
    maxBytes: MAX_UPLOAD_BYTES,
  });

  const formData = new FormData();
  formData.append('image', optimizedFile);

  const res = await fetch(`${BACKEND_URL}/apis/v1/media/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.data?.file) {
    throw new Error(data?.message || `Failed to upload "${file.name}".`);
  }

  return normalizeStoredImageUrl(data.data.file) || data.data.file;
};

export default function ListYourInstituteClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();
  const { openAuthModal } = useAuthModal();

  // Navigation & Step Management (Strictly 3 Steps)
  const [currentStep, setCurrentStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1);
  const [instituteId, setInstituteId] = useState(null);

  // Loading States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [addingCourseLoading, setAddingCourseLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState({ logo: false, cover: false, gallery: 0 });
  const formRef = useRef(null);
  const uploadSeqRef = useRef({ logo: 0, cover: 0 });
  const logoUploadPromiseRef = useRef(null);
  const coverUploadPromiseRef = useRef(null);
  const galleryUploadPromisesRef = useRef(new Set());
  const resolvedGalleryMapRef = useRef(new Map());

  // Modals
  const [showExitModal, setShowExitModal] = useState(false);
  const [showThankYouModal, setShowThankYouModal] = useState(false);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(
    !searchParams?.get('category') && !searchParams?.get('edit') && !searchParams?.get('id')
  );
  const [userDrafts, setUserDrafts] = useState([]);
  const [createdSlug, setCreatedSlug] = useState('');

  // Duplicate Institute Search & Claim Modal States
  const duplicateDropdownRef = useRef(null);
  const [matchingInstitutes, setMatchingInstitutes] = useState([]);
  const [isSearchingDuplicates, setIsSearchingDuplicates] = useState(false);
  const [showDuplicateDropdown, setShowDuplicateDropdown] = useState(false);
  const [selectedDuplicate, setSelectedDuplicate] = useState(null);
  const [showClaimModal, setShowClaimModal] = useState(false);

  // Toast Notification
  const [toastMsg, setToastMsg] = useState(null);
  const showToast = (message, type = 'success') => {
    setToastMsg({ message, type });
    setTimeout(() => setToastMsg(null), 3800);
  };

  // Field Validation Errors & Refs for Smooth Auto-Scroll & Error Focusing
  const [errors, setErrors] = useState({});
  const fieldRefs = {
    instituteCategory: useRef(null),
    courses: useRef(null),
    name: useRef(null),
    about: useRef(null),
    address: useRef(null),
    establishment_year: useRef(null),
    facilities: useRef(null),
    logo: useRef(null),
    gallery: useRef(null),
    contact_person: useRef(null),
    email: useRef(null),
    phone: useRef(null),
    state: useRef(null),
    district: useRef(null),
    plan: useRef(null),
  };

  // Dynamic Data Lists from Backend
  const [instituteCategories, setInstituteCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [allCourses, setAllCourses] = useState([]);
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [citiesList, setCitiesList] = useState([]);
  const [facilitiesList, setFacilitiesList] = useState([]);
  const [plansList, setPlansList] = useState([]);
  const [dynamicPlanFeatures, setDynamicPlanFeatures] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);

  // Search & Filter States
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [facilitySearchTerm, setFacilitySearchTerm] = useState('');

  // Custom addition inputs
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseDuration, setNewCourseDuration] = useState('');
  const [newCourseFees, setNewCourseFees] = useState('');

  // ─────────────────────────────────────────────────────────────
  // Form State (Complete Institute Model Fields)
  // ─────────────────────────────────────────────────────────────
  const [form, setForm] = useState({
    // Step 1: Institute Information & Academics
    instituteCategory: '', // Primary Category ObjectId or slug
    categoryName: '',
    courses: [], // Array of Course ObjectIds
    name: '',
    slug: '',
    about: '',
    state: '',
    district: '',
    city: '',
    city_ref: '',
    locality: '',
    address: '',
    establishment_year: '',
    gmap: '',
    openingHours: DAYS.reduce((acc, day) => {
      acc[day] = { enabled: true, from: '08:00 AM', to: '08:00 PM', open24h: false };
      return acc;
    }, {}),
    paymentMode: ['Cash', 'UPI / QR (GPay, PhonePe, Paytm)'],

    // Step 2: Media, Facilities, Contact & Social
    logo: null,
    logoPreview: null,
    cover: null,
    coverPreview: null,
    gallery: [],
    galleryPreviews: [],
    facilities: [],
    contact_person: '',
    email: '',
    phone: '',
    whatsapp: '',
    alternate_phone: '',
    website: '',
    video: '',
    socialLinks: {
      facebook: '',
      instagram: '',
      linkedin: '',
      youtube: '',
      twitter: '',
    },

    // Step 3: Membership Plan & Payment
    selectedPlanId: '',
    plan_name: 'Free',
    payment_status: 'unpaid',
  });

  useEffect(() => {
    formRef.current = form;
  }, [form]);

  // Automatically pre-populate Contact Person Name and Email when user is logged in
  useEffect(() => {
    let active = true;
    if (session?.user) {
      const timer = setTimeout(() => {
        if (!active) return;
        setForm((prev) => {
          let changed = false;
          const next = { ...prev };
          if (!next.contact_person && session.user.name) {
            next.contact_person = session.user.name;
            changed = true;
          }
          if (!next.email && session.user.email) {
            next.email = session.user.email;
            changed = true;
          }
          if (!next.phone && (session.user.phone || session.user.mobile)) {
            const raw = String(session.user.phone || session.user.mobile).replace(/\D/g, '').slice(0, 10);
            if (raw.length === 10) {
              next.phone = raw;
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      }, 0);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }
  }, [session?.user]);

  // Load Razorpay Checkout SDK
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.Razorpay) {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  // Fetch Active Membership Plans & Dynamic Comparison Features strictly from API
  const fetchDynamicPlans = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoadingPlans(true);
      const [plansResRaw, featsResRaw] = await Promise.all([
        axios.get(`${BACKEND_URL}/apis/v1/institute-plans`).catch(() => null),
        axios.get(`${BACKEND_URL}/apis/v1/institute-plans/features`).catch(() => null),
      ]);
      let res = plansResRaw;
      if (!res?.data?.data && typeof window !== 'undefined') {
        res = await axios.get('/apis/v1/institute-plans').catch(() => null);
      }
      let featRes = featsResRaw;
      if (!featRes?.data?.data && typeof window !== 'undefined') {
        featRes = await axios.get('/apis/v1/institute-plans/features').catch(() => null);
      }
      const list = res?.data?.data;
      const featList = featRes?.data?.data;
      setPlansList(Array.isArray(list) ? list : []);
      if (Array.isArray(featList)) setDynamicPlanFeatures(featList);
    } catch (err) {
      console.error('Error fetching institute plans:', err);
      if (!silent) setPlansList([]);
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  // Refresh dynamic plans when entering Step 3 so Admin edits appear live
  useEffect(() => {
    if (currentStep === 3) {
      fetchDynamicPlans({ silent: plansList.length > 0 });
    }
  }, [currentStep, fetchDynamicPlans]);

  // Fetch Master Data on Mount
  useEffect(() => {
    const fetchMasterData = async () => {
      try {
        setLoadingInitial(true);
        setLoadingCategories(true);
        setLoadingPlans(true);

        const token = getAuthToken(session);
        const courseHeaders = token ? { Authorization: `Bearer ${token}` } : {};
        const courseParams = editId ? { institute_id: editId } : {};

        const [dynamicCats, courseRes, stateRes, facRes] = await Promise.all([
          fetchInstituteCategories().catch(() => []),
          axios.get(`${BACKEND_URL}/apis/v1/courses/all`, { headers: courseHeaders, params: courseParams }).catch(() => null),
          axios.get(`${BACKEND_URL}/apis/v1/states?all=true`).catch(() => null),
          axios.get(`${BACKEND_URL}/apis/v1/facilities/all`).catch(() => null),
          fetchDynamicPlans(),
        ]);

        setInstituteCategories(dynamicCats);
        setLoadingCategories(false);

        // Check if category or categoryName is passed in URL query parameters
        const queryCat = searchParams?.get('category');
        const queryCatName = searchParams?.get('categoryName');
        let matchedCat = null;
        if (queryCat || queryCatName) {
          matchedCat = dynamicCats.find(
            (c) =>
              String(c._id) === queryCat ||
              c.slug === queryCat ||
              c.slug === queryCatName ||
              (c.name && slugify(c.name) === queryCatName)
          );
        }

        if (matchedCat) {
          setForm((prev) => ({
            ...prev,
            instituteCategory: matchedCat._id,
            categoryName: matchedCat.name,
          }));
        } else {
          // If no category in URL query params, open Category Selection Modal
          setShowCategoryModal(true);
        }

        // Courses
        if (courseRes?.data?.data && Array.isArray(courseRes.data.data)) {
          setAllCourses(courseRes.data.data);
        }

        // States
        if (stateRes?.data?.data && Array.isArray(stateRes.data.data) && stateRes.data.data.length > 0) {
          setStatesList(stateRes.data.data);
        } else {
          setStatesList(ALL_INDIAN_STATES);
        }

        // Facilities
        if (facRes?.data?.data && Array.isArray(facRes.data.data) && facRes.data.data.length > 0) {
          setFacilitiesList(facRes.data.data);
        } else {
          setFacilitiesList(DEFAULT_FACILITIES_LIST.map((f, i) => ({ _id: `fac_${i}`, name: f })));
        }
      } catch (err) {
        console.error('Error loading master data:', err);
        setInstituteCategories([]);
        setLoadingCategories(false);
        setFacilitiesList(DEFAULT_FACILITIES_LIST.map((f, i) => ({ _id: `fac_${i}`, name: f })));
      } finally {
        setLoadingInitial(false);
        setLoadingCategories(false);
      }
    };

    fetchMasterData();
  }, []);

  // Sync URL query params if category changes while already on /list-your-institute
  const queryCategoryParam = searchParams?.get('category') || '';
  const queryCategoryNameParam = searchParams?.get('categoryName') || '';

  useEffect(() => {
    if ((!queryCategoryParam && !queryCategoryNameParam) || instituteCategories.length === 0) {
      return;
    }
    const matchedCat = instituteCategories.find(
      (c) =>
        String(c._id) === queryCategoryParam ||
        c.slug === queryCategoryParam ||
        c.slug === queryCategoryNameParam ||
        (c.name && slugify(c.name) === queryCategoryNameParam)
    );
    if (!matchedCat) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setForm((prev) =>
        String(prev.instituteCategory) === String(matchedCat._id)
          ? prev
          : {
            ...prev,
            instituteCategory: matchedCat._id,
            categoryName: matchedCat.name,
          }
      );
      setShowCategoryModal(false);
    });
    return () => {
      cancelled = true;
    };
  }, [queryCategoryParam, queryCategoryNameParam, instituteCategories]);

  // Fetch Districts & Cities when State changes
  useEffect(() => {
    if (!form.state) {
      setDistrictsList([]);
      setCitiesList([]);
      return;
    }
    const fetchDistrictsAndCities = async () => {
      try {
        const [dRes, cRes] = await Promise.all([
          axios.get(`${BACKEND_URL}/apis/v1/states/${form.state}/districts?all=true`),
          axios.get(`${BACKEND_URL}/apis/v1/cities?all=true&stateId=${form.state}`),
        ]);
        const dData = dRes.data?.data || dRes.data || [];
        const cData = cRes.data?.data || cRes.data || [];
        setDistrictsList(Array.isArray(dData) ? dData : []);
        setCitiesList(Array.isArray(cData) ? cData : []);
      } catch (err) {
        console.error('Failed to load districts/cities:', err);
        setDistrictsList([]);
        setCitiesList([]);
      }
    };
    fetchDistrictsAndCities();
  }, [form.state]);

  const orderedCitiesList = useMemo(() => {
    if (!Array.isArray(citiesList) || citiesList.length === 0) return [];
    if (!form.district) return citiesList;
    return [...citiesList].sort((a, b) => {
      const aMatch = String(a.district?._id || a.district) === String(form.district) ? 1 : 0;
      const bMatch = String(b.district?._id || b.district) === String(form.district) ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [citiesList, form.district]);

  // Restore saved draft or URL param
  const editId = searchParams?.get('id') || searchParams?.get('edit');
  useEffect(() => {
    if (editId) {
      if (sessionStatus === 'loading') return;
      const loadExisting = async () => {
        try {
          const token = getAuthToken(session);
          const res = await axios.get(`${BACKEND_URL}/apis/v1/institutes/${editId}`, {
            headers: {
              'x-bypass-cache': '1',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          });
          if (res.data?.data) {
            restoreDraftToForm(res.data.data);
            showToast(`Restored "${res.data.data.name}" for editing!`);
          }
        } catch (e) {
          console.error(e);
          if (e?.response?.status === 404 && typeof window !== 'undefined') {
            localStorage.removeItem('current_institute_listing_id');
            setInstituteId(null);
            showToast('Saved listing draft was not found. Starting a fresh listing.', 'info');
          }
        }
      };
      loadExisting();
    } else if (typeof window !== 'undefined') {
      // Starting a new listing without ?id=/?edit=: clear any leftover draft ID from previous sessions
      // so saving uses POST instead of PUTting against a deleted or unrelated institute ID.
      localStorage.removeItem('current_institute_listing_id');
    }
  }, [editId, session, sessionStatus]);

  // Handle Institute Name change with auto-slug
  const handleNameChange = (val) => {
    setForm((prev) => ({
      ...prev,
      name: val,
      slug: slugify(val),
    }));
    setErrors((prev) => ({ ...prev, name: undefined }));
  };

  // Debounced duplicate institute search to reduce duplicacy and surface existing listings
  useEffect(() => {
    const trimmed = (form.name || '').trim();
    if (trimmed.length < 2) {
      setMatchingInstitutes([]);
      setShowDuplicateDropdown(false);
      setIsSearchingDuplicates(false);
      return;
    }

    setIsSearchingDuplicates(true);
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(
          `${BACKEND_URL}/apis/v1/institutes?search=${encodeURIComponent(trimmed)}&limit=6`
        );
        const list = res.data?.data || [];
        const hasMatches = Array.isArray(list) && list.length > 0;
        setMatchingInstitutes(Array.isArray(list) ? list : []);
        const isStillInside =
          typeof document !== 'undefined' &&
          duplicateDropdownRef.current?.contains(document.activeElement);
        setShowDuplicateDropdown(hasMatches && isStillInside);
      } catch (err) {
        console.warn('Duplicate institute search error:', err);
        setMatchingInstitutes([]);
      } finally {
        setIsSearchingDuplicates(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [form.name]);

  // Close duplicate suggestions dropdown when clicking or tapping outside or pressing Escape
  useEffect(() => {
    if (!showDuplicateDropdown) return;

    const handleOutsideInteraction = (event) => {
      if (
        duplicateDropdownRef.current &&
        !duplicateDropdownRef.current.contains(event.target)
      ) {
        setShowDuplicateDropdown(false);
      }
    };

    const handleEscapeKey = (event) => {
      if (event.key === 'Escape') {
        setShowDuplicateDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideInteraction);
    document.addEventListener('touchstart', handleOutsideInteraction);
    document.addEventListener('keydown', handleEscapeKey);

    return () => {
      document.removeEventListener('mousedown', handleOutsideInteraction);
      document.removeEventListener('touchstart', handleOutsideInteraction);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [showDuplicateDropdown]);

  const handleSelectDuplicate = (inst) => {
    setSelectedDuplicate(inst);
    setShowDuplicateDropdown(false);
    setShowClaimModal(true);
  };

  // Handle Category Selection (Dynamic from API + URL query params sync)
  const handleSelectCategory = async (catInput, explicitName = '') => {
    let catId = '';
    let catName = '';
    let catSlug = '';

    if (catInput && typeof catInput === 'object') {
      catId = catInput._id;
      catName = catInput.name || explicitName;
      catSlug = catInput.slug || slugify(catName);
    } else {
      catId = String(catInput);
      const found = instituteCategories.find((c) => String(c._id) === catId || c.slug === catId);
      catName = explicitName || found?.name || '';
      catSlug = found?.slug || slugify(catName);
    }

    setForm((prev) => ({
      ...prev,
      instituteCategory: catId,
      categoryName: catName,
    }));
    setErrors((prev) => ({ ...prev, instituteCategory: undefined }));
    setShowCategoryModal(false);

    // Update query params in URL (?category=...&categoryName=...)
    try {
      const params = new URLSearchParams(window.location.search);
      params.set('category', catId);
      if (catSlug) params.set('categoryName', catSlug);
      router.replace(`/list-your-institute?${params.toString()}`, { scroll: false });
    } catch (e) {
      // ignore
    }

    // Dynamically fetch courses for this specific category from API
    try {
      const token = getAuthToken(session);
      const courseHeaders = token ? { Authorization: `Bearer ${token}` } : {};
      const courseParams = {
        category: catId,
        ...(editId ? { institute_id: editId } : {}),
      };
      const res = await axios
        .get(`${BACKEND_URL}/apis/v1/courses/all`, { headers: courseHeaders, params: courseParams })
        .catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setAllCourses((prev) => {
          const existingIds = new Set(prev.map((c) => String(c._id)));
          const toAdd = res.data.data.filter((c) => !existingIds.has(String(c._id)));
          return toAdd.length > 0 ? [...toAdd, ...prev] : prev;
        });
      }
    } catch (err) {
      console.warn('Dynamic category courses fetch failed:', err);
    }
  };

  // Filter Courses based strictly on the selected Institute Category
  // PRIVACY RULE: Custom courses created by a specific user/institute must NOT be visible to others while listing!
  const coursesForCurrentCategory = useMemo(() => {
    if (!form.instituteCategory) return [];

    // Find category object in dynamic instituteCategories list
    const selectedCatObj = instituteCategories.find(
      (c) => String(c._id) === String(form.instituteCategory) || c.slug === form.instituteCategory
    );

    if (!selectedCatObj) return [];

    const currentUserId = session?.user?.id || session?.user?._id;
    const currentNumUserId = session?.user?.user_id || session?.user?.sql_id;

    // Checks whether a course is allowed for the current listing user:
    // - Global master courses (is_custom !== true and no creator) -> Visible to all
    // - Custom courses created by this user or for this institute -> Visible to this user
    // - Custom courses already selected on this form -> Visible to this user
    // - Custom courses created by other users -> HIDDEN from others!
    const isAllowedCourseForUser = (c) => {
      if (!c) return false;
      const cIdStr = String(c._id);
      if (form.courses.includes(c._id) || form.courses.includes(cIdStr)) return true;
      if (!c.is_custom && (c.is_global || (!c.created_by && !c.author && (!c.user_id || c.user_id === 0)))) {
        return true;
      }
      if (currentUserId && c.created_by && String(c.created_by) === String(currentUserId)) return true;
      if (currentUserId && c.author && String(c.author) === String(currentUserId)) return true;
      if (
        currentUserId &&
        Array.isArray(c.created_by_users) &&
        c.created_by_users.some((uid) => String(uid?._id || uid) === String(currentUserId))
      ) {
        return true;
      }
      if (currentNumUserId && c.user_id && Number(c.user_id) === Number(currentNumUserId)) return true;
      if (
        currentNumUserId &&
        Array.isArray(c.user_ids) &&
        c.user_ids.some((numId) => Number(numId) === Number(currentNumUserId))
      ) {
        return true;
      }
      if (editId && c.institute_id && String(c.institute_id) === String(editId)) return true;
      return false;
    };

    const matchedMap = new Map();

    // 1. Check courses explicitly assigned / referenced on this category document
    if (Array.isArray(selectedCatObj.courses) && selectedCatObj.courses.length > 0) {
      selectedCatObj.courses.forEach((c) => {
        if (!c) return;
        const cObj = typeof c === 'object' && c._id ? c : allCourses.find((ac) => String(ac._id) === String(c));
        if (!cObj) return;
        if (!isAllowedCourseForUser(cObj)) return;
        matchedMap.set(String(cObj._id), cObj);
      });
    }

    // 2. Check all courses in DB where category or institute_category points to this category
    const catIdStr = String(selectedCatObj._id);
    const catSlug = selectedCatObj.slug;
    allCourses.forEach((c) => {
      if (!isAllowedCourseForUser(c)) return;
      const cCatId = c.category?._id || c.category || c.institute_category?._id || c.institute_category;
      const cCatSlug = c.category?.slug || c.institute_category?.slug;
      const matchesExtraCat =
        Array.isArray(c.institute_categories) &&
        c.institute_categories.some((ic) => String(ic?._id || ic) === catIdStr || ic?.slug === catSlug);
      if (
        (cCatId && String(cCatId) === catIdStr) ||
        (cCatSlug && cCatSlug === catSlug) ||
        matchesExtraCat
      ) {
        if (!matchedMap.has(String(c._id))) {
          matchedMap.set(String(c._id), c);
        }
      }
    });

    // STRICTLY RETURN ONLY COURSES BELONGING TO THIS CATEGORY AND PERMITTED FOR THIS USER
    return Array.from(matchedMap.values());
  }, [form.instituteCategory, instituteCategories, allCourses, session?.user, form.courses, editId]);

  // Search filtered courses
  const displayedCourses = useMemo(() => {
    if (!courseSearchTerm.trim()) return coursesForCurrentCategory;
    const q = courseSearchTerm.toLowerCase();
    return coursesForCurrentCategory.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        (c.duration && c.duration.toLowerCase().includes(q))
    );
  }, [coursesForCurrentCategory, courseSearchTerm]);

  const hasCourseMetadata = useMemo(
    () => displayedCourses.some((c) => Boolean(c.duration || c.course_duration || c.fees || c.course_fees)),
    [displayedCourses]
  );

  // Search filtered facilities
  const displayedFacilities = useMemo(() => {
    if (!facilitySearchTerm.trim()) return facilitiesList;
    const q = facilitySearchTerm.toLowerCase().trim();
    return facilitiesList.filter((f) => f.name?.toLowerCase().includes(q));
  }, [facilitiesList, facilitySearchTerm]);

  // Selected Category Object Helper
  const selectedCategoryObj = useMemo(() => {
    if (!form.instituteCategory) return null;
    return (
      instituteCategories.find(
        (c) => String(c._id) === String(form.instituteCategory) || c.slug === form.instituteCategory
      ) || null
    );
  }, [form.instituteCategory, instituteCategories]);

  // Toggle Course Selection
  const toggleCourse = (courseId) => {
    setForm((prev) => {
      const exists = prev.courses.includes(courseId);
      const nextCourses = exists
        ? prev.courses.filter((id) => id !== courseId)
        : [...prev.courses, courseId];
      return { ...prev, courses: nextCourses };
    });
    setErrors((prev) => ({ ...prev, courses: undefined }));
  };

  const selectAllCategoryCourses = () => {
    const ids = displayedCourses.map((c) => c._id);
    setForm((prev) => ({
      ...prev,
      courses: Array.from(new Set([...prev.courses, ...ids])),
    }));
    if (ids.length > 0) {
      setErrors((prev) => ({ ...prev, courses: undefined }));
    }
  };

  const clearCategoryCourses = () => {
    const ids = new Set(displayedCourses.map((c) => c._id));
    setForm((prev) => ({
      ...prev,
      courses: prev.courses.filter((id) => !ids.has(id)),
    }));
  };

  // Add custom course inline and assign to current Institute Category
  const handleAddCustomCourse = async (e) => {
    e.preventDefault();
    if (!newCourseName.trim()) {
      showToast('Please enter a course name', 'error');
      return;
    }

    try {
      setAddingCourseLoading(true);
      const token = getAuthToken(session);
      const payload = {
        name: newCourseName.trim(),
        slug: slugify(newCourseName),
        duration: newCourseDuration.trim(),
        course_duration: newCourseDuration.trim(),
        fees: newCourseFees.trim(),
        course_fees: newCourseFees.trim(),
        category: form.instituteCategory || null,
        course_category_id: form.instituteCategory || null,
        institute_category: form.instituteCategory || null,
        is_custom: true,
        institute_id: editId || null,
      };

      const res = await axios.post(`${BACKEND_URL}/apis/v1/courses`, payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.data?.success && res.data?.data) {
        const created = res.data.data;
        const createdIdStr = String(created._id);
        // 1. Add or update in allCourses without creating duplicates
        setAllCourses((prev) => [
          created,
          ...prev.filter((c) => String(c?._id || c) !== createdIdStr),
        ]);
        // 2. Add or update in selected category's courses list in state
        setInstituteCategories((prev) =>
          prev.map((cat) => {
            if (String(cat._id) === String(form.instituteCategory) || cat.slug === form.instituteCategory) {
              const currentCourses = Array.isArray(cat.courses) ? cat.courses : [];
              const alreadyInCat = currentCourses.some(
                (c) => String(c?._id || c) === createdIdStr
              );
              const nextCourses = alreadyInCat
                ? currentCourses.map((c) =>
                    String(c?._id || c) === createdIdStr ? created : c
                  )
                : [created, ...currentCourses];
              return {
                ...cat,
                courses: nextCourses,
                coursesCount: nextCourses.length,
              };
            }
            return cat;
          })
        );
        // 3. Auto-select in form without duplicates
        setForm((prev) => {
          const alreadySelected = prev.courses.some((id) => String(id) === createdIdStr);
          return {
            ...prev,
            courses: alreadySelected ? prev.courses : [...prev.courses, created._id],
          };
        });
        setErrors((prev) => ({ ...prev, courses: undefined }));
        setNewCourseName('');
        setNewCourseDuration('');
        setNewCourseFees('');
        setShowAddCourseModal(false);
        showToast(
          res.data?.reused
            ? `Course "${created.name}" linked & selected for your institute!`
            : `Course "${created.name}" created & selected for your institute!`
        );
      }
    } catch (err) {
      console.error(err);
      showToast(err.response?.data?.message || 'Failed to create course', 'error');
    } finally {
      setAddingCourseLoading(false);
    }
  };

  // Toggle Payment Mode
  const togglePaymentMode = (pm) => {
    setForm((prev) => {
      const exists = prev.paymentMode.includes(pm);
      return {
        ...prev,
        paymentMode: exists ? prev.paymentMode.filter((p) => p !== pm) : [...prev.paymentMode, pm],
      };
    });
  };

  // Toggle Facilities
  const toggleFacility = (facId) => {
    setForm((prev) => {
      const exists = prev.facilities.includes(facId);
      return {
        ...prev,
        facilities: exists ? prev.facilities.filter((f) => f !== facId) : [...prev.facilities, facId],
      };
    });
    setErrors((prev) => ({ ...prev, facilities: undefined }));
  };

  // Working Hours Helper
  const updateDayHours = (day, field, value) => {
    setForm((prev) => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: {
          ...prev.openingHours[day],
          [field]: value,
        },
      },
    }));
  };

  const copyMondayHoursToAll = () => {
    const mondayCfg = form.openingHours['Monday'] || { enabled: true, from: '08:00 AM', to: '08:00 PM', open24h: false };
    const updated = {};
    DAYS.forEach((day) => {
      updated[day] = { ...mondayCfg };
    });
    setForm((prev) => ({ ...prev, openingHours: updated }));
    showToast('Monday working hours copied to all days!');
  };

  // AI Description Generator (instant smart template)
  const handleGenerateAiDescription = () => {
    if (!form.name.trim()) {
      showToast('Please enter your Institute Name first', 'error');
      setErrors((prev) => ({ ...prev, name: 'Institute name required for AI description' }));
      return;
    }

    setIsAiLoading(true);
    setTimeout(() => {
      const catTitle = form.categoryName || 'Premier Educational';
      const cityText = form.city || 'the region';
      const selectedCourseObjs = allCourses.filter((c) => form.courses.includes(c._id));
      const courseNames = selectedCourseObjs.slice(0, 3).map((c) => c.name).join(', ') || 'foundation courses and competitive exam batches';

      const generated = `${form.name.trim()} is a leading ${catTitle} coaching academy in ${cityText}, dedicated to providing top-quality classroom education, result-oriented curricula, and personal faculty mentorship.\n\nOur expert faculty team offers structured batches for ${courseNames}, featuring interactive doubt-solving sessions, regular mock examinations, comprehensive printed study modules, and dedicated performance analytics.\n\nWith verified facilities and a student-centric learning environment, ${form.name.trim()} empowers aspirants to achieve top ranks and academic excellence in their chosen competitive careers.`;

      setForm((prev) => ({ ...prev, about: generated }));
      setErrors((prev) => ({ ...prev, about: undefined }));
      setIsAiLoading(false);
      showToast('AI Institute Description generated successfully!');
    }, 600);
  };

  // Image Upload Handlers (Logo, Cover, Gallery)
  const handleSingleMediaUpload = async (
    file,
    { field, label, maxSizeMb, maxWidth, maxHeight }
  ) => {
    if (!file) return;
    if (file.size > maxSizeMb * 1024 * 1024) {
      showToast(`${label} size should be less than ${maxSizeMb} MB`, 'error');
      return;
    }

    const previewField = `${field}Preview`;
    const seq = ++uploadSeqRef.current[field];
    const promiseRef = field === 'logo' ? logoUploadPromiseRef : coverUploadPromiseRef;

    let instantPreview = '';
    try {
      instantPreview = await readFileAsDataUrl(file);
    } catch (readErr) {
      showToast(readErr.message || `Failed to preview ${label.toLowerCase()}`, 'error');
      return;
    }

    setForm((prev) => ({
      ...prev,
      [field]: file,
      [previewField]: instantPreview,
    }));
    setUploadingMedia((prev) => ({ ...prev, [field]: true }));

    const token = getAuthToken(session);
    const uploadTask = uploadInstituteImageFile(file, { maxWidth, maxHeight, token })
      .then((uploadedUrl) => {
        if (uploadSeqRef.current[field] === seq) {
          setForm((prev) => {
            if (!prev[previewField]) return prev;
            return {
              ...prev,
              [field]: null,
              [previewField]: uploadedUrl,
            };
          });
        }
        return { seq, url: uploadedUrl };
      })
      .catch((err) => {
        if (uploadSeqRef.current[field] === seq) {
          showToast(err?.message || `${label} upload failed. Please try again.`, 'error');
          setForm((prev) => ({
            ...prev,
            [field]: null,
            [previewField]: prev[previewField] === instantPreview ? null : prev[previewField],
          }));
        }
        return null;
      })
      .finally(() => {
        if (uploadSeqRef.current[field] === seq) {
          setUploadingMedia((prev) => ({ ...prev, [field]: false }));
          if (promiseRef.current === uploadTask) {
            promiseRef.current = null;
          }
        }
      });

    promiseRef.current = uploadTask;
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setErrors((prev) => ({ ...prev, logo: undefined }));
    handleSingleMediaUpload(file, {
      field: 'logo',
      label: 'Logo',
      maxSizeMb: 2,
      maxWidth: 800,
      maxHeight: 800,
    });
  };

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    handleSingleMediaUpload(file, {
      field: 'cover',
      label: 'Cover banner',
      maxSizeMb: 5,
      maxWidth: 1600,
      maxHeight: 900,
    });
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setErrors((prev) => ({ ...prev, gallery: undefined }));

    const currentCount = formRef.current?.galleryPreviews?.length ?? form.galleryPreviews.length;
    const remainingSlots = Math.max(0, 6 - currentCount);
    if (remainingSlots === 0) {
      showToast('Maximum 6 campus gallery photos allowed', 'error');
      return;
    }

    const validFiles = files
      .filter((file) => {
        if (file.size > 5 * 1024 * 1024) {
          showToast(`"${file.name}" exceeds 5 MB limit and was skipped`, 'error');
          return false;
        }
        return true;
      })
      .slice(0, remainingSlots);

    if (!validFiles.length) return;

    const token = getAuthToken(session);

    for (const file of validFiles) {
      let instantPreview = '';
      try {
        instantPreview = await readFileAsDataUrl(file);
      } catch (readErr) {
        showToast(readErr.message || `Failed to read "${file.name}"`, 'error');
        continue;
      }

      setForm((prev) => {
        if (prev.galleryPreviews.length >= 6) return prev;
        return {
          ...prev,
          gallery: [...prev.gallery, file],
          galleryPreviews: [...prev.galleryPreviews, instantPreview],
        };
      });
      setUploadingMedia((prev) => ({ ...prev, gallery: prev.gallery + 1 }));

      const uploadTask = uploadInstituteImageFile(file, {
        maxWidth: 1400,
        maxHeight: 1050,
        token,
      })
        .then((uploadedUrl) => {
          resolvedGalleryMapRef.current.set(instantPreview, uploadedUrl);
          setForm((prev) => {
            const idx = prev.galleryPreviews.indexOf(instantPreview);
            if (idx === -1) return prev;
            const nextPreviews = [...prev.galleryPreviews];
            const nextFiles = [...prev.gallery];
            nextPreviews[idx] = uploadedUrl;
            nextFiles[idx] = null;
            return {
              ...prev,
              gallery: nextFiles,
              galleryPreviews: nextPreviews,
            };
          });
          return uploadedUrl;
        })
        .catch((err) => {
          showToast(err?.message || `Failed to upload "${file.name}"`, 'error');
          setForm((prev) => {
            const idx = prev.galleryPreviews.indexOf(instantPreview);
            if (idx === -1) return prev;
            return {
              ...prev,
              gallery: prev.gallery.filter((_, i) => i !== idx),
              galleryPreviews: prev.galleryPreviews.filter((_, i) => i !== idx),
            };
          });
          return null;
        })
        .finally(() => {
          galleryUploadPromisesRef.current.delete(uploadTask);
          setUploadingMedia((prev) => ({
            ...prev,
            gallery: Math.max(0, prev.gallery - 1),
          }));
        });

      galleryUploadPromisesRef.current.add(uploadTask);
    }
  };

  const removeGalleryImage = (idx) => {
    setForm((prev) => {
      const removedPreview = prev.galleryPreviews[idx];
      if (removedPreview) {
        resolvedGalleryMapRef.current.delete(removedPreview);
      }
      const nextPreviews = prev.galleryPreviews.filter((_, i) => i !== idx);
      const nextGallery = prev.gallery.filter((_, i) => i !== idx);
      if (nextPreviews.length === 0) {
        setErrors((e) => ({ ...e, gallery: 'At least one campus gallery photo is required' }));
      }
      return {
        ...prev,
        gallery: nextGallery,
        galleryPreviews: nextPreviews,
      };
    });
  };

  // ─────────────────────────────────────────────────────────────
  // Step Validation & Save
  // ─────────────────────────────────────────────────────────────
  const validateStep = (stepNumber) => {
    const errs = {};

    if (stepNumber === 1) {
      if (!form.instituteCategory) {
        errs.instituteCategory = 'Please select an Institute Category';
      }
      if (!form.courses || form.courses.length === 0) {
        errs.courses = 'Please select at least one course offered by your institute';
      }
      if (!form.name?.trim()) {
        errs.name = 'Business / Institute Name is required';
      } else if (form.name.trim().length > 60) {
        errs.name = 'Business Name must not exceed 60 characters';
      }
      if (!form.address?.trim()) {
        errs.address = 'Business / Campus Address is required';
      } else if (form.address.trim().length > 200) {
        errs.address = 'Business Address must not exceed 200 characters';
      }
      if (form.establishment_year && !/^\d{4}$/.test(form.establishment_year.trim())) {
        errs.establishment_year = 'Establishment Year must be a 4-digit year (e.g. 2018)';
      }
      if (!form.about?.trim()) {
        errs.about = 'Institute description is required';
      } else if (form.about.trim().length > 1500) {
        errs.about = 'Institute description must not exceed 1500 characters';
      }
      if (!form.facilities || form.facilities.length === 0) {
        errs.facilities = 'Please select at least one facility available';
      }
    }

    if (stepNumber === 2) {
      // Compulsory Logo
      if (!form.logo && !form.logoPreview) {
        errs.logo = 'Institute Official Logo is required';
      }
      // Compulsory Gallery (at least 1 image)
      if (
        (!form.galleryPreviews || form.galleryPreviews.length === 0) &&
        (!form.gallery || form.gallery.length === 0)
      ) {
        errs.gallery = 'At least one campus gallery photo is required';
      }
      if (!form.contact_person?.trim()) {
        errs.contact_person = 'Contact Person Name is required';
      } else if (form.contact_person.trim().length > 50) {
        errs.contact_person = 'Contact Person Name must not exceed 50 characters';
      }
      if (!form.email?.trim()) {
        errs.email = 'Official Email Address is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        errs.email = 'Please provide a valid email address';
      }
      const rawDigits = (form.phone || '').replace(/\D/g, '');
      if (!rawDigits) {
        errs.phone = 'Primary Contact Number is required';
      } else if (rawDigits.length !== 10) {
        errs.phone = 'Please provide a valid 10-digit mobile number';
      }
      // Compulsory State in Step 2 Contact Section
      if (!form.state) {
        errs.state = 'Please select a State';
      }
    }

    setErrors(errs);
    const errorKeys = Object.keys(errs);
    if (errorKeys.length > 0) {
      const firstKey = errorKeys[0];
      const targetRef = fieldRefs[firstKey];
      if (targetRef && targetRef.current) {
        targetRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        if (typeof targetRef.current.focus === 'function') {
          try {
            targetRef.current.focus({ preventScroll: true });
          } catch (e) {
            // ignore
          }
        }
      }
      showToast(errs[firstKey], 'error');
      return false;
    }
    return true;
  };

  const resolvePendingMediaForSave = async (token) => {
    const activeLogoUpload = logoUploadPromiseRef.current;
    const activeCoverUpload = coverUploadPromiseRef.current;
    const activeGalleryUploads = Array.from(galleryUploadPromisesRef.current);

    const [logoRes, coverRes] = await Promise.all([
      activeLogoUpload ? activeLogoUpload.catch(() => null) : Promise.resolve(null),
      activeCoverUpload ? activeCoverUpload.catch(() => null) : Promise.resolve(null),
      activeGalleryUploads.length ? Promise.allSettled(activeGalleryUploads) : Promise.resolve([]),
    ]);

    const latestForm = formRef.current || form;

    let logoUrl = normalizeStoredImageUrl(latestForm.logoPreview);
    if (!logoUrl && latestForm.logoPreview) {
      if (logoRes?.url && logoRes.seq === uploadSeqRef.current.logo) {
        logoUrl = normalizeStoredImageUrl(logoRes.url);
      } else if (typeof File !== 'undefined' && latestForm.logo instanceof File) {
        try {
          logoUrl = await uploadInstituteImageFile(latestForm.logo, {
            maxWidth: 800,
            maxHeight: 800,
            token,
          });
        } catch (err) {
          console.error('Deferred logo upload failed:', err);
        }
      }
    }

    let coverUrl = normalizeStoredImageUrl(latestForm.coverPreview);
    if (!coverUrl && latestForm.coverPreview) {
      if (coverRes?.url && coverRes.seq === uploadSeqRef.current.cover) {
        coverUrl = normalizeStoredImageUrl(coverRes.url);
      } else if (typeof File !== 'undefined' && latestForm.cover instanceof File) {
        try {
          coverUrl = await uploadInstituteImageFile(latestForm.cover, {
            maxWidth: 1600,
            maxHeight: 900,
            token,
          });
        } catch (err) {
          console.error('Deferred cover upload failed:', err);
        }
      }
    }

    const previewItems = Array.isArray(latestForm.galleryPreviews) ? latestForm.galleryPreviews : [];
    const fileItems = Array.isArray(latestForm.gallery) ? latestForm.gallery : [];
    const galleryUrls = [];

    for (let i = 0; i < previewItems.length; i++) {
      const previewVal = previewItems[i];
      let resolved =
        normalizeStoredImageUrl(previewVal) ||
        normalizeStoredImageUrl(resolvedGalleryMapRef.current.get(previewVal));

      if (!resolved && typeof File !== 'undefined' && fileItems[i] instanceof File) {
        try {
          resolved = await uploadInstituteImageFile(fileItems[i], {
            maxWidth: 1400,
            maxHeight: 1050,
            token,
          });
        } catch (err) {
          console.error('Deferred gallery image upload failed:', err);
        }
      }

      if (resolved && !galleryUrls.includes(resolved)) {
        galleryUrls.push(resolved);
      }
    }

    return {
      logoUrl: logoUrl || null,
      coverUrl: coverUrl || null,
      galleryUrls,
    };
  };

  // Save Step Data to Backend
  const saveStepData = async (nextStep = null, publishNow = false) => {
    try {
      // Ensure user is authenticated before creating/saving listing
      if (!session?.user) {
        openAuthModal({ mode: 'login' });
        showToast('Please sign in or create an account to list your institute.', 'error');
        setIsSubmitting(false);
        return null;
      }

      setIsSubmitting(true);
      const token = getAuthToken(session);
      const { logoUrl, coverUrl, galleryUrls } = await resolvePendingMediaForSave(token);
      const latestForm = formRef.current || form;

      // Resolve category name
      const catObj = instituteCategories.find((c) => String(c._id) === String(latestForm.instituteCategory));
      const categoryLabel = catObj?.name || latestForm.categoryName || 'Coaching Institute';
      const resolvedDistrictName =
        districtsList.find((d) => String(d._id) === String(latestForm.district))?.name || '';

      const payload = {
        name: latestForm.name.trim(),
        slug: latestForm.slug.trim() || slugify(latestForm.name),
        about: latestForm.about.trim(),
        address: latestForm.address.trim(),
        establishment_year: latestForm.establishment_year ? latestForm.establishment_year.trim() : '',
        city: latestForm.city.trim() || resolvedDistrictName,
        city_ref: latestForm.city_ref || null,
        locality: latestForm.locality?.trim() || '',
        state: latestForm.state || null,
        district: latestForm.district || null,
        gmap: latestForm.gmap?.trim() || '',
        category: categoryLabel,
        institute_category: catObj?._id || null,
        courses: latestForm.courses,
        facilities: latestForm.facilities,
        paymentMode: latestForm.paymentMode,
        openingHours: latestForm.openingHours,
        email: latestForm.email?.trim() || '',
        phone: latestForm.phone?.trim() || '',
        whatsapp: latestForm.whatsapp?.trim() || '',
        alternate_phone: latestForm.alternate_phone?.trim() || '',
        website: latestForm.website?.trim() || '',
        video: latestForm.video?.trim() || '',
        contact_person: latestForm.contact_person?.trim() || '',
        socialLinks: latestForm.socialLinks,
        logo: logoUrl,
        cover: coverUrl,
        gallery: galleryUrls,
        media: galleryUrls,
        status: publishNow ? 'pending' : 'draft',
        approval_status: 'pending',
        payment_status: latestForm.payment_status || 'unpaid',
        plan: latestForm.selectedPlanId || null,
        plan_name: latestForm.plan_name || 'Free',
      };

      const requestHeaders = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      let res;
      if (instituteId) {
        try {
          res = await axios({
            url: `${BACKEND_URL}/apis/v1/institutes/${instituteId}`,
            method: 'PUT',
            data: payload,
            headers: requestHeaders,
          });
        } catch (putErr) {
          if (putErr?.response?.status === 404) {
            // If a previously referenced draft ID was removed from DB, transparently create a new draft
            setInstituteId(null);
            if (typeof window !== 'undefined') {
              localStorage.removeItem('current_institute_listing_id');
            }
            res = await axios({
              url: `${BACKEND_URL}/apis/v1/institutes`,
              method: 'POST',
              data: payload,
              headers: requestHeaders,
            });
          } else {
            throw putErr;
          }
        }
      } else {
        res = await axios({
          url: `${BACKEND_URL}/apis/v1/institutes`,
          method: 'POST',
          data: payload,
          headers: requestHeaders,
        });
      }

      if (res.data?.success && res.data?.data) {
        const saved = res.data.data;
        const newId = saved._id;
        setInstituteId(newId);
        setCreatedSlug(saved.slug);
        if (typeof window !== 'undefined') {
          localStorage.setItem('current_institute_listing_id', newId);
        }

        showToast('Institute listing draft saved successfully!');
        if (nextStep) {
          setCurrentStep(nextStep);
          if (nextStep > maxReachedStep) setMaxReachedStep(nextStep);
        }
        return saved;
      }
      return null;
    } catch (err) {
      console.error('Error saving institute listing:', err);
      showToast(err.response?.data?.message || 'Failed to save listing step', 'error');
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextStep = async (targetStep) => {
    const isValid = validateStep(currentStep);
    if (!isValid) return;

    if (!session?.user) {
      openAuthModal({ mode: 'login' });
      showToast('Please sign in or register to continue listing your institute', 'error');
      return;
    }

    // Auto-populate contact person & email from logged-in session when moving to step 2 if blank
    if (targetStep === 2 && session?.user) {
      setForm((prev) => ({
        ...prev,
        contact_person: prev.contact_person || session.user.name || '',
        email: prev.email || session.user.email || '',
        phone: prev.phone || (session.user.phone ? String(session.user.phone).replace(/\D/g, '').slice(0, 10) : ''),
      }));
    }

    await saveStepData(targetStep);
  };

  // Restore saved draft into state
  const restoreDraftToForm = (draft) => {
    setInstituteId(draft._id);
    setCreatedSlug(draft.slug);
    if (typeof window !== 'undefined') {
      localStorage.setItem('current_institute_listing_id', draft._id);
    }

    const catId = draft.institute_category?._id || draft.institute_category || '';
    if (catId) setShowCategoryModal(false);
    const courseIds = (draft.courses || []).map((c) => (typeof c === 'object' ? c._id : c));
    const facilityIds = (draft.facilities || []).map((f) => (typeof f === 'object' ? f._id : f));

    setForm({
      instituteCategory: catId,
      categoryName: draft.category || '',
      courses: courseIds,
      name: draft.name || '',
      slug: draft.slug || '',
      about: draft.about || '',
      state: draft.state?._id || draft.state || '',
      district: draft.district?._id || draft.district || '',
      city: draft.city || '',
      city_ref: draft.city_ref?._id || draft.city_ref || '',
      locality: draft.locality || '',
      address: draft.address || '',
      establishment_year: draft.establishment_year || '',
      gmap: draft.gmap || '',
      openingHours: draft.openingHours || form.openingHours,
      paymentMode: Array.isArray(draft.paymentMode) && draft.paymentMode.length > 0 ? draft.paymentMode : DEFAULT_PAYMENT_MODES.slice(0, 2),
      logo: null,
      logoPreview: normalizeStoredImageUrl(draft.logo),
      cover: null,
      coverPreview: normalizeStoredImageUrl(draft.cover),
      gallery: [],
      galleryPreviews: (() => {
        const source =
          Array.isArray(draft.media) && draft.media.length > 0
            ? draft.media
            : Array.isArray(draft.gallery)
              ? draft.gallery
              : [];
        return source
          .map((item) => (typeof item === 'string' ? item : item?.url || item?.file || ''))
          .map(normalizeStoredImageUrl)
          .filter(Boolean);
      })(),
      facilities: facilityIds,
      contact_person: draft.contact_person || '',
      email: draft.email || '',
      phone: draft.phone || '',
      whatsapp: draft.whatsapp || '',
      alternate_phone: draft.alternate_phone || '',
      website: draft.website || '',
      video: draft.video || '',
      socialLinks: draft.socialLinks || { facebook: '', instagram: '', linkedin: '', youtube: '', twitter: '' },
      selectedPlanId: draft.plan?._id || draft.plan || '',
      plan_name: draft.plan_name || 'Free',
      payment_status: draft.payment_status || 'unpaid',
    });

    setShowDraftModal(false);
    setMaxReachedStep(3);
    setCurrentStep(1);
  };

  // Fetch Saved Listings of the current user
  const handleCheckSavedListings = async () => {
    try {
      const token = getAuthToken(session);
      const res = await axios.get(`${BACKEND_URL}/apis/v1/institutes/my-listings`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const list = res.data?.data || [];
      setUserDrafts(list);
      setShowDraftModal(true);
    } catch (e) {
      console.error(e);
      showToast('Unable to fetch saved listings right now', 'error');
    }
  };

  // ─────────────────────────────────────────────────────────────
  // Payment & Plan Activation
  // ─────────────────────────────────────────────────────────────
  const handlePublishPlan = async (selectedPlan) => {
    if (!session?.user) {
      openAuthModal({ mode: 'login' });
      showToast('Please sign in or register to publish your institute listing', 'error');
      return;
    }

    const activeDeal = getActiveFlashDeal(selectedPlan);
    const effectivePrice = activeDeal ? activeDeal.effectivePrice : Number(selectedPlan?.price) || 0;
    const isFree = Boolean(selectedPlan?.is_free) || effectivePrice === 0;

    // First save all latest details
    const saved = await saveStepData(null, true);
    const targetId = saved?._id || instituteId;

    if (!targetId) {
      showToast('Please complete Step 1 & 2 before publishing', 'error');
      return;
    }

    if (isFree) {
      // Free / Zero-cost Plan: Activate immediately without payment gateway
      try {
        setIsSubmitting(true);
        const res = await axios.post(`${BACKEND_URL}/apis/v1/institutes/verify-payment`, {
          instituteId: targetId,
          plan: selectedPlan?.slug || 'free',
          planName: selectedPlan?.name || 'Standard Free Listing',
          planId: selectedPlan?._id || null,
        });

        if (res.data?.success) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('current_institute_listing_id');
          }
          setForm((prev) => ({
            ...prev,
            payment_status: 'free',
            plan_name: selectedPlan?.name || 'Standard Free Listing',
            selectedPlanId: selectedPlan?._id || '',
          }));
          setShowThankYouModal(true);
        }
      } catch (err) {
        console.error(err);
        showToast('Failed to activate free listing', 'error');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Paid Plan: Razorpay / Demo Checkout
    const razorpayKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

    const completePayment = async (orderId, paymentId) => {
      try {
        setIsSubmitting(true);
        const verifyRes = await axios.post(`${BACKEND_URL}/apis/v1/institutes/verify-payment`, {
          instituteId: targetId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          plan: selectedPlan.slug || 'pro',
          planName: selectedPlan.name,
          planId: selectedPlan._id,
        });

        if (verifyRes.data?.success) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('current_institute_listing_id');
          }
          setForm((prev) => ({
            ...prev,
            payment_status: `paid-${selectedPlan.slug}`,
            plan_name: selectedPlan.name,
            selectedPlanId: selectedPlan._id,
          }));
          setShowThankYouModal(true);
        }
      } catch (err) {
        console.error(err);
        showToast('Payment verification failed', 'error');
      } finally {
        setIsSubmitting(false);
      }
    };

    if (razorpayKey && razorpayKey.startsWith('rzp_') && typeof window !== 'undefined' && window.Razorpay) {
      const options = {
        key: razorpayKey,
        amount: Math.round(effectivePrice * 100),
        currency: 'INR',
        name: 'Education Masters',
        description: `Institute Membership - ${selectedPlan.name}`,
        image: '/logo.png',
        handler: async function (response) {
          await completePayment(
            response.razorpay_order_id || `order_${Date.now()}`,
            response.razorpay_payment_id || `pay_${Date.now()}`
          );
        },
        prefill: {
          name: form.contact_person || form.name,
          email: form.email,
          contact: form.phone,
        },
        theme: {
          color: '#2271b1',
        },
      };

      try {
        const rzp = new window.Razorpay(options);
        rzp.open();
      } catch (e) {
        console.error('Razorpay SDK error, falling back:', e);
        await completePayment(`order_test_${Date.now()}`, `pay_test_${Date.now()}`);
      }
    } else {
      // Demo / Test Mode Checkout Simulation
      showToast(`Processing ${selectedPlan.name} membership activation...`, 'info');
      setTimeout(async () => {
        await completePayment(`order_demo_${Date.now()}`, `pay_demo_${Date.now()}`);
      }, 1200);
    }
  };

  // Steps configuration (Strictly 3 Steps)
  const stepsList = [
    { num: 1, title: 'Institute & Academics', desc: 'Category, courses, facilities & info' },
    { num: 2, title: 'Media & Contact Details', desc: 'Logo, campus photos, contact & social' },
    { num: 3, title: 'Membership & Publish', desc: 'Choose plan, preview & publish' },
  ];

  if (loadingInitial) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center py-24">
        <AdminLoader
          text="Loading Institute Listing Portal..."
          subtext="Fetching categories, verified courses, and admission plans"
          minHeight="min-h-[300px]"
        />
      </div>
    );
  }

  return (
    <>
      <Header />

      <div className="min-h-screen bg-[#f8fafc] text-slate-800 pb-20 font-sans">
        {/* Floating Toast Notification */}
        {toastMsg && (
          <div
            className={`fixed top-16 left-3 right-3 sm:left-auto sm:right-6 sm:max-w-sm z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-in slide-in-from-top-3 ${toastMsg.type === 'error'
              ? 'bg-rose-600 text-white shadow-rose-500/25'
              : toastMsg.type === 'info'
                ? 'bg-blue-600 text-white shadow-blue-500/25'
                : 'bg-slate-900 text-white shadow-slate-900/30'
              }`}
          >
            {toastMsg.type === 'error' ? (
              <AlertCircle size={17} className="shrink-0" />
            ) : (
              <CheckCircle size={17} className="text-emerald-400 shrink-0" />
            )}
            <span>{toastMsg.message}</span>
          </div>
        )}

        {/* ────────────────── SUB-HEADER BAR ────────────────── */}
        <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                href="/institutes"
                className="inline-flex items-center gap-1 sm:gap-1.5 text-xs font-bold text-slate-700 hover:text-[#2271b1] transition-colors shrink-0"
              >
                <ChevronLeft size={16} />
                <span className="sm:hidden">Back</span>
                <span className="hidden sm:inline">BACK TO INSTITUTES</span>
              </Link>
              <span className="text-slate-300 shrink-0">|</span>
              <div className="flex items-center gap-1.5 min-w-0">
                <Building2 size={16} className="text-[#2271b1] shrink-0" />
                <span className="text-xs sm:text-sm font-black text-slate-900 tracking-tight uppercase truncate">
                  <span className="sm:hidden">List Institute</span>
                  <span className="hidden sm:inline">List Your Coaching Institute</span>
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                  Admissions Portal
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {/* Check Saved Listings Button */}
              <button
                type="button"
                onClick={handleCheckSavedListings}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full border border-blue-200 bg-blue-50/80 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all shadow-2xs cursor-pointer whitespace-nowrap"
              >
                <FileText size={13} className="shrink-0" />
                <span className="sm:hidden">Saved</span>
                <span className="hidden sm:inline">Check Saved Listings</span>
              </button>

              {/* Live Support */}
              {/* <a
                href="tel:+918868051094"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Headphones size={13} className="text-emerald-600" />
                <span className="hidden sm:inline">Admissions Help:</span>
                <span className="font-bold">+91 8868051094</span>
              </a> */}
            </div>
          </div>
        </div>

        {/* ────────────────── 3-STEP CLICKABLE STEPPER ────────────────── */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 pb-2.5 sm:pt-6 sm:pb-4">
          {/* Mobile Compact 3-Step Stepper (hidden on desktop md+) */}
          <div className="md:hidden bg-white rounded-2xl border border-slate-200/90 p-2.5 shadow-xs space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {stepsList.map((st) => {
                const isActive = currentStep === st.num;
                const isCompleted = st.num < maxReachedStep || form.payment_status !== 'unpaid';
                const isAccessible = st.num <= maxReachedStep;
                const mobileShortTitle = st.num === 1 ? 'Institute' : st.num === 2 ? 'Media' : 'Publish';

                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => {
                      if (isAccessible) {
                        setCurrentStep(st.num);
                      } else {
                        showToast(`Please complete and save Step ${maxReachedStep} first`, 'error');
                      }
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-1.5 rounded-xl text-[11px] font-bold transition-all ${isActive
                      ? 'bg-[#2271b1] text-white shadow-xs'
                      : isCompleted
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : isAccessible
                          ? 'bg-slate-100 text-slate-800 cursor-pointer'
                          : 'bg-slate-50 text-slate-400 cursor-not-allowed opacity-60'
                      }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${isActive
                        ? 'bg-white text-[#2271b1]'
                        : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-700 border border-slate-200/80'
                        }`}
                    >
                      {isCompleted ? <Check size={11} className="stroke-[3]" /> : st.num}
                    </span>
                    <span className="truncate">{mobileShortTitle}</span>
                  </button>
                );
              })}
            </div>
            <div className="px-1 flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-bold text-slate-800 truncate">
                Step {currentStep} of 3: {stepsList[currentStep - 1]?.title}
              </span>
              <span className="shrink-0 font-bold text-[#2271b1] ml-2">
                {Math.round((currentStep / 3) * 100)}%
              </span>
            </div>
          </div>

          {/* Desktop 3-Step Horizontal Stepper (unchanged on md+) */}
          <div className="hidden md:block bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs overflow-x-auto no-scrollbar hide-scrollbar [&::-webkit-scrollbar]:hidden">
            <div className="flex min-w-[620px] items-center justify-between gap-3">
              {stepsList.map((st, idx) => {
                const isActive = currentStep === st.num;
                const isCompleted = st.num < maxReachedStep || form.payment_status !== 'unpaid';
                const isAccessible = st.num <= maxReachedStep;

                return (
                  <div key={st.num} className="flex flex-1 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (isAccessible) {
                          setCurrentStep(st.num);
                        } else {
                          showToast(`Please complete and save Step ${maxReachedStep} first`, 'error');
                        }
                      }}
                      className={`group flex items-center gap-3 text-left transition-all ${isActive
                        ? 'scale-105'
                        : isAccessible
                          ? 'opacity-90 hover:opacity-100 cursor-pointer'
                          : 'cursor-not-allowed opacity-45'
                        }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black transition-all shrink-0 shadow-xs ${isActive
                          ? 'bg-[#2271b1] text-white ring-4 ring-blue-100 shadow-md'
                          : isCompleted
                            ? 'bg-emerald-600 text-white'
                            : isAccessible
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-200 text-slate-400'
                          }`}
                      >
                        {isCompleted ? <Check size={18} className="stroke-[3]" /> : st.num}
                      </div>

                      <div className="min-w-0">
                        <div
                          className={`text-xs font-black tracking-tight leading-tight transition-colors truncate ${isActive ? 'text-[#2271b1]' : 'text-slate-900 group-hover:text-[#2271b1]'
                            }`}
                        >
                          Step {st.num}: {st.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
                          {st.desc}
                        </div>
                      </div>
                    </button>

                    {idx < stepsList.length - 1 && (
                      <ChevronRight size={18} className="text-slate-300 shrink-0 mx-1" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ────────────────── MAIN STEP CONTAINER ────────────────── */}
        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-2 sm:mt-4">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-sm p-4 sm:p-10">

            {/* ═══════════════════════════════════════════════════════════ */}
            {/* STEP 1: INSTITUTE INFORMATION & ACADEMICS */}
            {/* ═══════════════════════════════════════════════════════════ */}
            {currentStep === 1 && (
              <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 pb-3.5 sm:pb-4">
                  <h2 className="text-lg sm:text-2xl font-black text-slate-900 flex items-start sm:items-center gap-2">
                    <Building2 className="text-[#2271b1] shrink-0 mt-0.5 sm:mt-0" size={22} />
                    <span>Step 1: Institute Category &amp; Business Information</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Select your institute category, business details, courses offered, campus facilities, and payment modes.
                  </p>
                </div>

                {/* Guest Sign-In Notice Banner */}
                {!session?.user && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Lock size={18} />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-amber-950">
                          Sign In Required to Submit &amp; Manage Your Institute Listing
                        </h4>
                        <p className="text-[11px] sm:text-xs text-amber-800/90 mt-0.5">
                          You may start filling in your details now, but saving drafts and publishing your coaching academy requires an account for verification.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openAuthModal({ mode: 'login' })}
                      className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-black rounded-xl transition shadow-xs cursor-pointer shrink-0 text-center"
                    >
                      Sign In / Register
                    </button>
                  </div>
                )}

                {/* ── 1. SELECTED INSTITUTE CATEGORY BANNER ── */}
                <div
                  ref={fieldRefs.instituteCategory}
                  tabIndex={-1}
                  className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl transition-all duration-200 outline-none ${errors.instituteCategory
                    ? 'bg-rose-50/50 border-2 border-rose-500 ring-4 ring-rose-100 shadow-md'
                    : 'bg-gradient-to-r from-blue-50/80 to-indigo-50/50 border-2 border-blue-200/90 shadow-2xs'
                    }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white border border-blue-200/90 shadow-xs flex items-center justify-center shrink-0 p-2">
                        {renderCategoryIcon(selectedCategoryObj, 24)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-100/80 px-2 py-0.5 rounded-full whitespace-nowrap">
                            Selected Institute Category *
                          </span>
                          {form.instituteCategory && (
                            <span className="text-[11px] font-semibold text-slate-500">
                              ({coursesForCurrentCategory.length} Courses Available)
                            </span>
                          )}
                        </div>
                        <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1 sm:mt-0.5 break-words sm:truncate">
                          {form.categoryName || 'Select Your Institute Category'}
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {selectedCategoryObj?.description || 'Your selected discipline controls the academic courses & batches shown below.'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCategoryModal(true)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 bg-white hover:bg-slate-50 text-[#2271b1] hover:text-[#135e96] border border-blue-300 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RefreshCw size={13} />
                      <span>{form.instituteCategory ? 'Change Category' : 'Choose Category'}</span>
                    </button>
                  </div>

                  {errors.instituteCategory && (
                    <div className="flex items-center gap-2 p-2.5 mt-3 rounded-xl bg-rose-100/80 border border-rose-300 text-rose-800 text-xs font-bold animate-in fade-in">
                      <AlertCircle size={14} className="shrink-0 text-rose-600" />
                      <span>{errors.instituteCategory}</span>
                    </div>
                  )}
                </div>

                {/* ── 3. BUSINESS NAME ── */}
                <div>
                  <div
                    ref={duplicateDropdownRef}
                    onBlur={(e) => {
                      if (!duplicateDropdownRef.current?.contains(e.relatedTarget)) {
                        setShowDuplicateDropdown(false);
                      }
                    }}
                    className="space-y-1 relative"
                  >
                    <div className="flex items-center justify-between">
                      <label className="text-xs sm:text-sm font-bold text-slate-900 flex items-center">
                        <span>Institute Name (Max: 60 Chars)</span>
                        <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                      {isSearchingDuplicates && (
                        <span className="text-[11px] text-[#2271b1] font-semibold flex items-center gap-1 animate-pulse">
                          <RefreshCw size={11} className="animate-spin" />
                          <span>Checking duplicates...</span>
                        </span>
                      )}
                    </div>
                    <input
                      ref={fieldRefs.name}
                      type="text"
                      maxLength={60}
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      onFocus={() => {
                        if (matchingInstitutes.length > 0) setShowDuplicateDropdown(true);
                      }}
                      placeholder="Enter Institute name"
                      className={`w-full px-3.5 py-2.5 rounded-lg text-xs sm:text-sm text-slate-800 transition-all duration-200 outline-none ${errors.name
                        ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900'
                        : 'bg-white border border-slate-300 focus:border-[#2271b1] focus:ring-1 focus:ring-blue-100'
                        }`}
                    />
                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      {errors.name ? (
                        <p className="text-rose-600 font-bold flex items-center gap-1 animate-in fade-in">
                          <AlertCircle size={12} className="shrink-0" /> {errors.name}
                        </p>
                      ) : <span />}
                      <span className={`font-mono ml-auto ${form.name.length >= 60 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                        {form.name.length} / 60
                      </span>
                    </div>

                    {/* Duplicate Institute Autocomplete Dropdown */}
                    {showDuplicateDropdown && matchingInstitutes.length > 0 && (
                      <div
                        onMouseDown={(e) => e.preventDefault()}
                        className="absolute left-0 right-0 top-full mt-1.5 z-40 bg-white rounded-2xl border-2 border-amber-300 shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2"
                      >
                        <div className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200/80 flex items-center justify-between">
                          <div className="flex items-center gap-1.5 text-xs font-black text-amber-950">
                            <ShieldAlert size={14} className="text-amber-600 shrink-0" />
                            <span>Similar Registered Institutes Found ({matchingInstitutes.length})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowDuplicateDropdown(false)}
                            className="text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 p-1">
                          {matchingInstitutes.map((inst) => {
                            const logoUrl = inst.logo ? getImageUrl(inst.logo) : null;
                            const locationStr = [inst.city, inst.state?.name || inst.state].filter(Boolean).join(', ') || 'India';
                            return (
                              <div
                                key={inst._id}
                                onClick={() => handleSelectDuplicate(inst)}
                                className="p-3 hover:bg-amber-50/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 cursor-pointer rounded-xl group"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                                    {logoUrl ? (
                                      <img src={logoUrl} alt={inst.name} className="w-full h-full object-cover" />
                                    ) : (
                                      <Building2 size={20} className="text-slate-400" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-black text-slate-900 group-hover:text-[#2271b1] truncate flex items-center gap-1.5">
                                      <span>{inst.name}</span>
                                      {inst.verified_badge && (
                                        <CheckCircle size={12} className="text-blue-600 fill-blue-50 shrink-0" />
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 flex items-center gap-2 truncate mt-0.5">
                                      <span>{inst.category || 'Coaching'}</span>
                                      <span>·</span>
                                      <span className="flex items-center gap-0.5 text-slate-600">
                                        <MapPin size={10} className="text-rose-500 shrink-0" />
                                        <span>{locationStr}</span>
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 group-hover:bg-amber-600 text-slate-950 text-[11px] font-black shadow-xs transition">
                                  <ShieldCheck size={12} />
                                  <span>Claim Profile</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="p-2.5 bg-slate-50 border-t border-slate-100 text-center">
                          <p className="text-[11px] text-slate-500">
                            Click an existing academy to claim ownership, or continue typing your distinct name.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ── 4. BUSINESS ADDRESS & ESTABLISHMENT YEAR ── */}
                <div className="space-y-4">
                  {/* Business Address */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs sm:text-sm font-bold text-slate-900 flex items-center">
                        <span>Institute Address</span>
                        <span className="text-rose-500 font-bold ml-1">*</span>
                      </label>
                    </div>
                    <textarea
                      ref={fieldRefs.address}
                      rows={2}
                      maxLength={200}
                      value={form.address}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, address: e.target.value }));
                        setErrors((prev) => ({ ...prev, address: undefined }));
                      }}
                      placeholder="Enter address"
                      className={`w-full px-3.5 py-2.5 rounded-lg text-xs sm:text-sm text-slate-800 transition-all duration-200 outline-none resize-none ${errors.address
                        ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900'
                        : 'bg-white border border-slate-300 focus:border-[#2271b1] focus:ring-1 focus:ring-blue-100'
                        }`}
                    />
                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      {errors.address ? (
                        <p className="text-rose-600 font-bold flex items-center gap-1 animate-in fade-in">
                          <AlertCircle size={12} className="shrink-0" /> {errors.address}
                        </p>
                      ) : <span />}
                      <span className={`font-mono ml-auto ${form.address.length >= 200 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                        {form.address.length} / 200
                      </span>
                    </div>
                  </div>

                  {/* Establishment Year */}
                  <div className="space-y-1">
                    <label className="text-xs sm:text-sm font-bold text-slate-900 flex items-center">
                      <span>Establishment Year</span>
                    </label>
                    <input
                      ref={fieldRefs.establishment_year}
                      type="text"
                      maxLength={4}
                      value={form.establishment_year || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setForm((prev) => ({ ...prev, establishment_year: val }));
                        setErrors((prev) => ({ ...prev, establishment_year: undefined }));
                      }}
                      placeholder="yyyy"
                      className={`w-full sm:w-64 px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm text-slate-800 outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-blue-100 ${errors.establishment_year ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30' : ''
                        }`}
                    />
                    {errors.establishment_year && (
                      <p className="text-xs text-rose-600 font-bold mt-1">
                        {errors.establishment_year}
                      </p>
                    )}
                  </div>
                </div>

                {/* ── 5. AD / INSTITUTE DESCRIPTION WITH AI GENERATOR ── */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs sm:text-sm font-bold text-slate-900 flex items-center">
                      <span>Ad / Institute Description</span>
                      <span className="text-rose-500 font-bold ml-1">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateAiDescription}
                      disabled={isAiLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isAiLoading ? <RefreshCw size={12} className="animate-spin" /> : <Sparkles size={12} />}
                      <span>Auto-Generate with AI</span>
                    </button>
                  </div>
                  <textarea
                    ref={fieldRefs.about}
                    rows={4}
                    maxLength={1500}
                    value={form.about}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, about: e.target.value }));
                      setErrors((prev) => ({ ...prev, about: undefined }));
                    }}
                    placeholder="Describe your coaching academy, batch offerings, past results, top faculties, test series schedule, and admission counseling process..."
                    className={`w-full p-3.5 rounded-lg text-xs sm:text-sm text-slate-800 focus:outline-none leading-relaxed transition-all duration-200 ${errors.about
                      ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900'
                      : 'bg-white border border-slate-300 focus:border-[#2271b1] focus:ring-1 focus:ring-blue-100'
                      }`}
                  />
                  <div className="flex items-center justify-between text-[11px] pt-0.5">
                    {errors.about ? (
                      <p className="text-xs text-rose-600 font-bold flex items-center gap-1">
                        <AlertCircle size={13} className="shrink-0" /> {errors.about}
                      </p>
                    ) : <span />}
                    <span className={`font-mono ml-auto ${form.about.length >= 1500 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                      {form.about.length} / 1500
                    </span>
                  </div>
                </div>

                {/* ── 6. WORKING & ADMISSION HOURS ── */}
                <div className="p-4 sm:p-5 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-start sm:items-center gap-2">
                      <Clock size={16} className="text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
                      <div>
                        <h3 className="text-xs font-black text-slate-900">Working &amp; Admission Inquiry Hours</h3>
                        <p className="text-[11px] text-slate-400">Timings when students can visit or contact your admission office.</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={copyMondayHoursToAll}
                      className="text-xs font-bold text-[#2271b1] hover:underline cursor-pointer self-start sm:self-auto"
                    >
                      Copy Monday Hours to All Days
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {DAYS.map((day) => {
                      const cfg = form.openingHours[day] || { enabled: true, from: '08:00 AM', to: '08:00 PM', open24h: false };
                      return (
                        <div key={day} className="p-3 bg-slate-50/70 border border-slate-200 rounded-2xl space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800">{day}</span>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={cfg.enabled}
                                onChange={(e) => updateDayHours(day, 'enabled', e.target.checked)}
                                className="rounded text-[#2271b1] focus:ring-[#2271b1]"
                              />
                              <span className="text-[10px] font-semibold text-slate-600">Open</span>
                            </label>
                          </div>

                          {cfg.enabled && (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1 text-[11px]">
                                <input
                                  type="text"
                                  value={cfg.from}
                                  onChange={(e) => updateDayHours(day, 'from', e.target.value)}
                                  className="w-1/2 p-1 bg-white border border-slate-300 rounded text-center text-[10px]"
                                  placeholder="08:00 AM"
                                />
                                <span className="text-slate-400">to</span>
                                <input
                                  type="text"
                                  value={cfg.to}
                                  onChange={(e) => updateDayHours(day, 'to', e.target.value)}
                                  className="w-1/2 p-1 bg-white border border-slate-300 rounded text-center text-[10px]"
                                  placeholder="08:00 PM"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ── 7. COURSES & BATCHES OFFERED (BELOW WORKING HOURS, BEFORE SERVICE) ── */}
                <div
                  ref={fieldRefs.courses}
                  tabIndex={-1}
                  className={`space-y-3 p-4 sm:p-6 rounded-2xl sm:rounded-3xl transition-all duration-300 outline-none ${errors.courses
                    ? 'bg-rose-50/40 border-2 border-rose-500 ring-4 ring-rose-100 shadow-md'
                    : 'bg-white border border-slate-200 shadow-2xs'
                    }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-2">
                    <div>
                      <label className="text-sm font-black text-slate-900 flex flex-wrap items-center gap-1.5">
                        <GraduationCap size={18} className="text-[#2271b1] shrink-0" />
                        <span>Courses &amp; Batches Offered</span>
                        <span className="text-rose-500 font-bold ml-1">*</span>
                        {form.courses.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-[#135e96]">
                            {form.courses.length} Selected
                          </span>
                        )}
                      </label>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {form.instituteCategory
                          ? `Showing courses relevant to ${form.categoryName || 'selected category'}. Check all that your academy teaches.`
                          : 'Please select an Institute Category to view and select courses.'}
                      </p>
                    </div>

                    {form.instituteCategory && (
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        {/* Course search */}
                        <div className="relative flex-1 sm:flex-none sm:w-56">
                          <input
                            type="text"
                            placeholder="Filter courses..."
                            value={courseSearchTerm}
                            onChange={(e) => setCourseSearchTerm(e.target.value)}
                            className="w-full pl-7 pr-2.5 py-2 sm:py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
                          />
                          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        </div>

                        {/* Add custom course button */}
                        <button
                          type="button"
                          onClick={() => setShowAddCourseModal(true)}
                          className="px-3 py-2 sm:px-2.5 sm:py-1 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-2xs whitespace-nowrap shrink-0"
                        >
                          <Plus size={12} />
                          <span>Add Course</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {errors.courses && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-100/80 border border-rose-300 text-rose-800 text-xs font-bold animate-in fade-in slide-in-from-top-1">
                      <AlertCircle size={15} className="shrink-0 text-rose-600" />
                      <span>{errors.courses}</span>
                    </div>
                  )}

                  {!form.instituteCategory ? (
                    <div className="py-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500 text-xs flex flex-col items-center gap-2">
                      <GraduationCap className="w-8 h-8 text-slate-400" />
                      <span>Please select an Institute Category first to load relevant courses.</span>
                      <button
                        type="button"
                        onClick={() => setShowCategoryModal(true)}
                        className="px-3.5 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer"
                      >
                        Choose Institute Category
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
                        <span>
                          <strong className="text-slate-800 font-bold">{coursesForCurrentCategory.length}</strong>{' '}
                          {coursesForCurrentCategory.length === 1 ? 'course' : 'courses'} available in &ldquo;{form.categoryName}&rdquo;
                        </span>
                        {coursesForCurrentCategory.length > 0 && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={selectAllCategoryCourses}
                              className="text-[#2271b1] hover:underline font-semibold cursor-pointer"
                            >
                              Select All
                            </button>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={clearCategoryCourses}
                              className="text-slate-500 hover:text-rose-600 hover:underline cursor-pointer"
                            >
                              Clear All
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Course Selection Checklist (caps visible height to 4 rows, then scrolls) */}
                      <div
                        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 ${hasCourseMetadata ? 'max-h-[260px]' : 'max-h-[220px] sm:max-h-[192px]'
                          } overflow-y-auto overscroll-contain p-2 pr-1.5 border border-slate-200 rounded-2xl bg-slate-50/50 [scrollbar-width:thin]`}
                      >
                        {coursesForCurrentCategory.length === 0 ? (
                          <div className="col-span-full py-8 text-center bg-white rounded-xl border border-dashed border-slate-200 p-4">
                            <GraduationCap className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                            <p className="text-xs font-bold text-slate-700">
                              No courses currently assigned to &ldquo;{form.categoryName || 'this category'}&rdquo;
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
                              No courses have been linked to this category yet. Click &ldquo;+ Add Course&rdquo; below to create and assign one right now.
                            </p>
                            <button
                              type="button"
                              onClick={() => setShowAddCourseModal(true)}
                              className="mt-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                            >
                              <Plus size={13} />
                              <span>+ Add Course to {form.categoryName || 'Category'}</span>
                            </button>
                          </div>
                        ) : displayedCourses.length === 0 ? (
                          <div className="col-span-full py-6 text-center text-slate-400 text-xs">
                            No courses match &ldquo;{courseSearchTerm}&rdquo; in this category.
                          </div>
                        ) : (
                          displayedCourses.map((c) => {
                            const isChecked = form.courses.includes(c._id);
                            const durationStr = c.duration || c.course_duration;
                            const feesStr = c.fees || c.course_fees;

                            return (
                              <label
                                key={c._id}
                                className={`flex items-start gap-2.5 p-2 rounded-xl cursor-pointer border transition-all ${isChecked
                                  ? 'bg-blue-50/90 border-blue-300 text-blue-950 font-medium'
                                  : 'bg-white border-slate-200 hover:bg-slate-100/60 text-slate-700'
                                  }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => toggleCourse(c._id)}
                                  className="mt-0.5 rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-bold leading-tight truncate">
                                    {c.name}
                                  </div>
                                  {(durationStr || feesStr) && (
                                    <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                                      {durationStr && (
                                        <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-medium truncate">
                                          ⏱ {durationStr}
                                        </span>
                                      )}
                                      {feesStr && (
                                        <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.2 rounded font-semibold truncate">
                                          ₹ {feesStr}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </label>
                            );
                          })
                        )}
                      </div>

                      {/* Selected Course Chips */}
                      {form.courses.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {form.courses.map((cid) => {
                            const courseObj = allCourses.find((c) => c._id === cid);
                            return (
                              <span
                                key={cid}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-100 text-[#135e96] text-[11px] font-semibold"
                              >
                                <span>{courseObj?.name || 'Course'}</span>
                                <button
                                  type="button"
                                  onClick={() => toggleCourse(cid)}
                                  className="text-blue-600 hover:text-rose-600 cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* ── 8. CAMPUS FACILITIES (CIRCULAR ORANGE SELECTION) ── */}
                <div
                  ref={fieldRefs.facilities}
                  tabIndex={-1}
                  className={`p-4 sm:p-5 bg-white rounded-2xl sm:rounded-3xl border transition-all duration-200 shadow-2xs space-y-3.5 outline-none ${errors.facilities
                    ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/20'
                    : 'border-slate-200'
                    }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label className="text-xs sm:text-sm font-bold text-slate-900 flex items-center">
                        <span>Facility</span>
                        <span className="text-rose-500 font-bold ml-1">*</span>
                        {form.facilities.length > 0 && (
                          <span className="ml-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                            {form.facilities.length} Selected
                          </span>
                        )}
                      </label>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Select campus facilities available to students. Displayed on your public institute profile.
                      </p>
                    </div>

                    {facilitiesList.length > 12 && (
                      <div className="relative w-full sm:w-52 shrink-0">
                        <input
                          type="text"
                          placeholder="Filter facilities..."
                          value={facilitySearchTerm}
                          onChange={(e) => setFacilitySearchTerm(e.target.value)}
                          className="w-full pl-7 pr-2.5 py-2 sm:py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
                        />
                        <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      </div>
                    )}
                  </div>

                  {errors.facilities && (
                    <p className="text-xs text-rose-600 font-bold flex items-center gap-1 animate-in fade-in">
                      <AlertCircle size={13} className="shrink-0" /> {errors.facilities}
                    </p>
                  )}

                  {/* Facilities Grid (caps visible height to 4 rows, then scrolls) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 max-h-[210px] sm:max-h-[164px] overflow-y-auto overscroll-contain p-3 pr-2 border border-slate-200 rounded-2xl bg-slate-50/50 [scrollbar-width:thin]">
                    {displayedFacilities.length === 0 ? (
                      <div className="col-span-full py-6 text-center text-slate-400 text-xs">
                        No facilities match &ldquo;{facilitySearchTerm}&rdquo;.
                      </div>
                    ) : (
                      displayedFacilities.map((fac) => {
                        const isChecked = form.facilities.includes(fac._id);
                        return (
                          <label
                            key={fac._id}
                            onClick={() => toggleFacility(fac._id)}
                            className="flex items-center gap-2.5 cursor-pointer select-none group py-0.5"
                          >
                            <div
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-150 ${isChecked
                                ? 'border-[#f58220] bg-[#f58220]'
                                : 'border-[#f58220] bg-white group-hover:border-[#e06d0b]'
                                }`}
                            >
                              {isChecked && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                            <span
                              className={`text-xs sm:text-sm leading-tight transition-colors ${isChecked
                                ? 'font-bold text-slate-900'
                                : 'font-medium text-slate-700 group-hover:text-slate-900'
                                }`}
                            >
                              {fac.name}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* ── 9. PAYMENT MODES ── */}
                <div className="p-4 sm:p-5 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xs space-y-3">
                  <div>
                    <label className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <CreditCard size={14} className="text-[#2271b1] shrink-0" />
                      <span>Payment Modes Accepted for Admissions</span>
                    </label>
                    <p className="text-[11px] text-slate-400">
                      Payment methods your institute accepts from students and parents.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {DEFAULT_PAYMENT_MODES.map((pm) => {
                      const isChecked = form.paymentMode.includes(pm);
                      return (
                        <label
                          key={pm}
                          className={`flex items-center gap-2 p-2.5 sm:p-2 rounded-xl cursor-pointer border transition-colors ${isChecked
                            ? 'bg-blue-50/90 border-[#2271b1] text-[#135e96] font-bold'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePaymentMode(pm)}
                            className="rounded text-[#2271b1] focus:ring-[#2271b1] shrink-0"
                          />
                          <span className="truncate">{pm}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* ── BOTTOM ACTION BUTTONS FOR STEP 1 ── */}
                <div className="flex items-center justify-end gap-3 pt-5 sm:pt-6 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleNextStep(2)}
                    disabled={isSubmitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 sm:py-3 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-md hover:shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting && <RefreshCw size={15} className="animate-spin" />}
                    <span>Proceed to Step 2: Media &amp; Contacts</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════ */}
            {/* STEP 2: CAMPUS MEDIA, CONTACT & SOCIAL */}
            {/* ═══════════════════════════════════════════════════════════ */}
            {currentStep === 2 && (
              <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 pb-3.5 sm:pb-4">
                  <h2 className="text-lg sm:text-2xl font-black text-slate-900 flex items-start sm:items-center gap-2">
                    <Layers className="text-[#2271b1] shrink-0 mt-0.5 sm:mt-0" size={22} />
                    <span>Step 2: Campus Media &amp; Contact Details</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Upload official branding, campus banner &amp; photos, and provide contact details &amp; social links for student inquiries.
                  </p>
                </div>

                {/* ── 1. MEDIA UPLOADS (LOGO, COVER & GALLERY) ── */}
                <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
                  <div className="px-4 sm:px-7 py-3.5 sm:py-4 bg-gradient-to-r from-slate-50 via-blue-50/40 to-white border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start sm:items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#2271b1]/10 text-[#2271b1] flex items-center justify-center shrink-0">
                        <Camera size={20} />
                      </div>
                      <div>
                        <h3 className="text-sm sm:text-base font-black text-slate-900">
                          Campus Branding &amp; Photo Gallery
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-500">
                          High-resolution logo, hero banner, and campus visuals attract more student inquiries.
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-600 shadow-2xs">
                      <ImageIcon size={13} className="text-[#2271b1]" />
                      <span>PNG, JPG or WebP supported</span>
                    </span>
                  </div>

                  <div className="p-4 sm:p-7 space-y-6 sm:space-y-7">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Logo Upload */}
                      <div className="lg:col-span-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs sm:text-sm font-bold text-slate-800 flex items-center">
                            <span>Institute Official Logo</span>
                            <span className="text-rose-500 font-bold ml-1">*</span>
                          </label>
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            1:1 • Max 2 MB
                          </span>
                        </div>

                        <div
                          ref={fieldRefs.logo}
                          className={`min-h-[224px] sm:min-h-[248px] rounded-2xl border-2 border-dashed transition-all p-5 flex flex-col items-center justify-center text-center group ${errors.logo
                            ? 'border-rose-500 bg-rose-50/30 ring-4 ring-rose-100'
                            : 'border-slate-300 bg-slate-50/60 hover:bg-blue-50/30 hover:border-[#2271b1]/70'
                            }`}
                        >
                          {form.logoPreview ? (
                            <>
                              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-white p-1.5 border border-slate-200 shadow-sm overflow-hidden mb-4">
                                <img
                                  src={form.logoPreview}
                                  alt="Institute Logo"
                                  className="w-full h-full object-contain rounded-xl"
                                />
                              </div>
                              <div className="flex items-center justify-center gap-2.5">
                                <label className="px-3.5 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-xl cursor-pointer transition-colors shadow-2xs">
                                  <span>Change Logo</span>
                                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setForm((prev) => ({ ...prev, logo: null, logoPreview: null }));
                                    setErrors((e) => ({ ...e, logo: 'Institute Official Logo is required' }));
                                  }}
                                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-xl cursor-pointer transition-colors border border-rose-200"
                                >
                                  Remove
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center mb-3.5 group-hover:scale-105 transition-transform">
                                <Building2 size={28} className="text-[#2271b1]/80" />
                              </div>
                              <div className="text-xs sm:text-sm font-bold text-slate-800">
                                Upload Official Logo
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1 mb-4">
                                Recommended 400×400px (Square)
                              </p>
                              <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-xl cursor-pointer transition-colors shadow-xs">
                                <Upload size={13} />
                                <span>Browse Logo</span>
                                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                              </label>
                            </>
                          )}
                        </div>
                        {errors.logo && (
                          <p className="text-xs text-rose-600 font-bold flex items-center gap-1 mt-1 animate-in fade-in slide-in-from-top-1">
                            <AlertCircle size={13} className="shrink-0" /> {errors.logo}
                          </p>
                        )}
                      </div>

                      {/* Cover Banner Upload */}
                      <div className="lg:col-span-8 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs sm:text-sm font-bold text-slate-800">
                            Campus Banner / Cover Image
                          </label>
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                            Wide 16:9 • 1200×400px • Max 5 MB
                          </span>
                        </div>

                        <div className="relative min-h-[224px] sm:min-h-[248px] sm:h-[248px] rounded-2xl border-2 border-dashed border-slate-300 overflow-hidden transition-all group">
                          {form.coverPreview ? (
                            <>
                              <img
                                src={form.coverPreview}
                                alt="Campus Cover Banner"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-950/85 via-slate-900/45 to-transparent flex flex-wrap items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                                  <CheckCircle size={14} className="text-emerald-400" />
                                  <span>Cover Banner Active</span>
                                </span>
                                <div className="flex items-center gap-2">
                                  <label className="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-slate-900 text-xs font-bold cursor-pointer shadow-xs transition">
                                    <span>Replace Banner</span>
                                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => setForm((prev) => ({ ...prev, cover: null, coverPreview: null }))}
                                    className="px-3 py-1.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1 shadow-xs transition"
                                  >
                                    <X size={13} />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </div>
                            </>
                          ) : (
                            <label className="w-full h-full flex flex-col items-center justify-center p-6 text-center cursor-pointer bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100/75 hover:from-blue-50/55 hover:to-slate-100 transition-colors">
                              <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center mb-3.5 text-[#2271b1] group-hover:scale-105 transition-transform">
                                <UploadCloud size={28} />
                              </div>
                              <div className="text-xs sm:text-sm font-black text-slate-800">
                                Click to Upload Campus Cover / Hero Banner
                              </div>
                              <p className="text-[11px] sm:text-xs text-slate-500 mt-1 max-w-md">
                                Display building exterior, smart classrooms, or student results banner across the header of your profile.
                              </p>
                              <span className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 group-hover:border-[#2271b1] group-hover:text-[#2271b1] text-slate-700 text-xs font-bold shadow-2xs transition">
                                <Upload size={13} />
                                <span>Select Cover Image</span>
                              </span>
                              <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Campus Gallery Photos */}
                    <div
                      ref={fieldRefs.gallery}
                      className={`pt-6 border-t border-slate-100 space-y-4 rounded-2xl p-2 transition-all ${errors.gallery ? 'bg-rose-50/25 border border-rose-300 ring-2 ring-rose-100' : ''
                        }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <label className="text-xs sm:text-sm font-bold text-slate-800 flex items-center">
                              <span>Campus Gallery Photos</span>
                              <span className="text-rose-500 font-bold ml-1">*</span>
                            </label>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${form.galleryPreviews.length > 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                                }`}
                            >
                              {form.galleryPreviews.length} / 6 Uploaded
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Add photos of classrooms, library, computer lab, counseling desk, or batch sessions (Max 5 MB each).
                          </p>
                          {errors.gallery && (
                            <p className="text-xs text-rose-600 font-bold flex items-center gap-1 mt-1 animate-in fade-in slide-in-from-top-1">
                              <AlertCircle size={13} className="shrink-0" /> {errors.gallery}
                            </p>
                          )}
                        </div>

                        {form.galleryPreviews.length < 6 && (
                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#135e96] text-xs font-bold cursor-pointer transition shadow-2xs">
                            <Plus size={14} />
                            <span>Add Campus Photos</span>
                            <input type="file" accept="image/*" multiple onChange={handleGalleryUpload} className="hidden" />
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                        {form.galleryPreviews.map((img, idx) => (
                          <div
                            key={idx}
                            className="relative h-36 sm:h-40 rounded-2xl border border-slate-200 overflow-hidden shadow-2xs group bg-slate-100"
                          >
                            <img
                              src={resolveImagePreviewUrl(img)}
                              alt={`Campus Gallery ${idx + 1}`}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur-xs text-white text-[10px] font-bold">
                              #{idx + 1}
                            </span>
                            {typeof img === 'string' && img.startsWith('data:') && (
                              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">
                                <Loader2 size={10} className="animate-spin" /> Uploading...
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => removeGalleryImage(idx)}
                              title="Remove photo"
                              className="absolute top-2 right-2 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}

                        {form.galleryPreviews.length < 6 && (
                          <label className="h-36 sm:h-40 rounded-2xl border-2 border-dashed border-[#2271b1]/50 bg-blue-50/35 hover:bg-blue-50/75 hover:border-[#2271b1] flex flex-col items-center justify-center text-center p-3 cursor-pointer transition-all group">
                            <div className="w-10 h-10 rounded-xl bg-white border border-blue-200 shadow-2xs flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                              <ImagePlus size={20} className="text-[#2271b1]" />
                            </div>
                            <span className="text-xs font-bold text-[#135e96]">Add Photos</span>
                            <span className="text-[10px] font-semibold text-blue-600/80 mt-0.5">
                              {6 - form.galleryPreviews.length} slot{6 - form.galleryPreviews.length > 1 ? 's' : ''} left
                            </span>
                            <input type="file" accept="image/*" multiple onChange={handleGalleryUpload} className="hidden" />
                          </label>
                        )}

                        {['Classroom', 'Library / Lab', 'Reception', 'Study Hall', 'Campus View']
                          .slice(0, Math.max(0, 5 - form.galleryPreviews.length))
                          .map((slotLabel) => (
                            <label
                              key={slotLabel}
                              className="hidden sm:flex h-36 sm:h-40 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 hover:bg-blue-50/30 hover:border-[#2271b1]/50 flex-col items-center justify-center text-slate-400 hover:text-[#2271b1] cursor-pointer transition-all p-3 text-center"
                            >
                              <ImageIcon size={20} className="mb-1.5 opacity-60" />
                              <span className="text-[11px] font-semibold leading-tight">{slotLabel}</span>
                              <span className="text-[10px] opacity-70 mt-0.5">Click to upload</span>
                              <input type="file" accept="image/*" multiple onChange={handleGalleryUpload} className="hidden" />
                            </label>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── 2. CONTACT PERSON & OFFICIAL COMMUNICATION ── */}
                <div className="p-4 sm:p-5 bg-slate-50/70 rounded-2xl sm:rounded-3xl border border-slate-200/90 space-y-4">
                  <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <User size={14} className="text-[#2271b1]" />
                    <span>Contact Person &amp; Admission Inquiry Lines</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
                    {/* Contact Person Name */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700 flex items-center">
                          <span>Contact Person Name</span>
                          <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <span className={`text-[11px] font-mono ${form.contact_person.length >= 50 ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                          {form.contact_person.length} / 50
                        </span>
                      </div>
                      <input
                        ref={fieldRefs.contact_person}
                        type="text"
                        maxLength={50}
                        value={form.contact_person}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, contact_person: e.target.value }));
                          setErrors((prev) => ({ ...prev, contact_person: undefined }));
                        }}
                        placeholder="e.g. Dr. Rajesh Sharma"
                        className={`w-full p-2.5 rounded-xl outline-none transition-all duration-200 text-xs sm:text-sm ${errors.contact_person
                          ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900 focus:border-rose-600 focus:ring-rose-200'
                          : 'bg-white border border-slate-300 focus:border-[#2271b1]'
                          }`}
                      />
                      {errors.contact_person && (
                        <p className="text-xs text-rose-600 font-bold flex items-center gap-1 pt-0.5 animate-in fade-in slide-in-from-top-1">
                          <AlertCircle size={13} className="shrink-0" /> {errors.contact_person}
                        </p>
                      )}
                    </div>

                    {/* Official Email Address */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700 flex items-center">
                          <span>Official Email Address</span>
                          <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <span className="text-[11px] text-slate-400 font-medium">Official</span>
                      </div>
                      <input
                        ref={fieldRefs.email}
                        type="email"
                        value={form.email}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, email: e.target.value }));
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="admissions@yourinstitute.com"
                        className={`w-full p-2.5 rounded-xl outline-none transition-all duration-200 text-xs sm:text-sm ${errors.email
                          ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900 focus:border-rose-600 focus:ring-rose-200'
                          : 'bg-white border border-slate-300 focus:border-[#2271b1]'
                          }`}
                      />
                      {errors.email && (
                        <p className="text-xs text-rose-600 font-bold flex items-center gap-1 pt-0.5 animate-in fade-in slide-in-from-top-1">
                          <AlertCircle size={13} className="shrink-0" /> {errors.email}
                        </p>
                      )}
                    </div>

                    {/* Primary Contact / Mobile Number */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700 flex items-center">
                          <span>Primary Contact / Mobile Number</span>
                          <span className="text-rose-500 font-bold ml-1">*</span>
                        </label>
                        <span className={`font-mono text-[11px] ${(form.phone || '').length >= 10 ? 'text-emerald-600 font-bold' : 'text-slate-400'}`}>
                          {(form.phone || '').length} / 10
                        </span>
                      </div>
                      <input
                        ref={fieldRefs.phone}
                        type="tel"
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setForm((prev) => ({ ...prev, phone: val }));
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="e.g. 9876543210"
                        className={`w-full p-2.5 rounded-xl outline-none transition-all duration-200 text-xs sm:text-sm font-mono ${errors.phone
                          ? 'border-2 border-rose-500 ring-4 ring-rose-100 bg-rose-50/30 text-slate-900 focus:border-rose-600 focus:ring-rose-200'
                          : 'bg-white border border-slate-300 focus:border-[#2271b1]'
                          }`}
                      />
                      {errors.phone && (
                        <p className="text-xs text-rose-600 font-bold flex items-center gap-1 pt-0.5 animate-in fade-in slide-in-from-top-1">
                          <AlertCircle size={13} className="shrink-0" /> {errors.phone}
                        </p>
                      )}
                    </div>

                    {/* WhatsApp Number */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700 flex items-center gap-1">
                          <MessageCircle size={13} className="text-emerald-600 shrink-0" />
                          <span>WhatsApp Number for Student Inquiries</span>
                        </label>
                        <span className="text-[11px] text-slate-400 font-normal">Optional</span>
                      </div>
                      <input
                        type="tel"
                        value={form.whatsapp}
                        onChange={(e) => setForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
                        placeholder="+91 9876543210"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-xs sm:text-sm transition-all duration-200"
                      />
                    </div>

                    {/* Secondary / Alternate Phone Number */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700 flex items-center gap-1">
                          <Phone size={13} className="text-slate-500 shrink-0" />
                          <span>Secondary / Alternate Phone Number</span>
                        </label>
                        <span className="text-[11px] text-slate-400 font-normal">Optional</span>
                      </div>
                      <input
                        type="tel"
                        value={form.alternate_phone}
                        onChange={(e) => setForm((prev) => ({ ...prev, alternate_phone: e.target.value }))}
                        placeholder="e.g. 0135-2748392 or secondary mobile"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-xs sm:text-sm transition-all duration-200"
                      />
                    </div>

                    {/* Official Website URL */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700 flex items-center gap-1">
                          <Globe size={13} className="text-blue-600 shrink-0" />
                          <span>Official Website URL</span>
                        </label>
                        <span className="text-[11px] text-slate-400 font-normal">Optional</span>
                      </div>
                      <input
                        type="url"
                        value={form.website}
                        onChange={(e) => setForm((prev) => ({ ...prev, website: e.target.value }))}
                        placeholder="https://www.yourinstitute.com"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-xs sm:text-sm transition-all duration-200"
                      />
                    </div>
                  </div>
                </div>

                {/* ── 3. STATE & CITY SELECTION (IN CONTACT SECTION) ── */}
                <div className="p-4 sm:p-5 bg-slate-50/70 rounded-2xl sm:rounded-3xl border border-slate-200/90 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <MapPin size={16} className="text-rose-600" />
                      <span>State &amp; City Selection</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Select official state &amp; district where your institute campus is located
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
                    {/* State Searchable Dropdown */}
                    <SearchableSelectDropdown
                      label="State"
                      required
                      placeholder="-- Select State --"
                      searchPlaceholder="Search state..."
                      options={statesList}
                      value={form.state}
                      error={errors.state}
                      fieldRef={fieldRefs.state}
                      onChange={(val) => {
                        setForm((prev) => ({
                          ...prev,
                          state: val,
                          district: '',
                          city: '',
                          city_ref: '',
                        }));
                        setErrors((prev) => ({ ...prev, state: undefined }));
                      }}
                    />

                    {/* District Searchable Dropdown */}
                    <SearchableSelectDropdown
                      label="District"
                      placeholder={form.state ? '-- Select District --' : 'Select state first'}
                      searchPlaceholder="Search district..."
                      options={districtsList}
                      value={form.district}
                      error={errors.district}
                      fieldRef={fieldRefs.district}
                      disabled={!form.state}
                      onChange={(val) => {
                        setForm((prev) => ({
                          ...prev,
                          district: val,
                        }));
                        setErrors((prev) => ({ ...prev, district: undefined }));
                      }}
                    />

                    {/* City / Town Searchable Dropdown with Custom Fallback */}
                    <SearchableSelectDropdown
                      label="City / Town"
                      placeholder={form.state ? '-- Select City / Town --' : 'Select state first'}
                      searchPlaceholder="Search city or type custom town..."
                      options={orderedCitiesList}
                      value={form.city}
                      valueKey="name"
                      allowCustom
                      customActionLabel="Use custom city"
                      disabled={!form.state}
                      onChange={(val, opt) => {
                        setForm((prev) => ({
                          ...prev,
                          city: opt?.name || val || '',
                          city_ref: opt?._id || '',
                          district:
                            prev.district ||
                            (opt?.district?._id || opt?.district ? String(opt.district._id || opt.district) : ''),
                        }));
                      }}
                    />

                    {/* Locality / Area Free-Text Input */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm min-h-[20px]">
                        <label className="font-bold text-slate-700">Locality / Area</label>
                        <span className="text-[10px] font-normal text-slate-400">Optional</span>
                      </div>
                      <input
                        type="text"
                        value={form.locality}
                        onChange={(e) => setForm((prev) => ({ ...prev, locality: e.target.value }))}
                        placeholder="e.g. Mukherjee Nagar, Sector 62"
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-xs sm:text-sm transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* ── 3. SOCIAL PROFILES & VIDEO TOUR (OPTIONAL) ── */}
                <div className="p-4 sm:p-5 bg-white rounded-2xl sm:rounded-3xl border border-slate-200 shadow-2xs space-y-4 text-xs">
                  <div>
                    <div className="font-black text-slate-900 flex items-center gap-1.5 text-xs sm:text-sm">
                      <Video size={16} className="text-rose-500" />
                      <span>Campus Video Tour &amp; Social Profile Links</span>
                      <span className="text-[11px] font-semibold text-slate-400 ml-1">(Optional)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Connect your official social media channels to showcase campus life, results, and student reviews.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700 flex items-center gap-1.5">
                      <Video size={13} className="text-rose-500" />
                      <span>YouTube Campus Tour / Intro Video URL</span>
                      <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="url"
                      value={form.video}
                      onChange={(e) => setForm((prev) => ({ ...prev, video: e.target.value }))}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1]"
                    />
                  </div>

                  <div className="space-y-3 pt-1">
                    <label className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Share2 size={13} className="text-[#2271b1]" />
                      <span>Social Media Handles</span>
                      <span className="text-slate-400 font-normal">(All Optional)</span>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* YouTube */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                          <YoutubeIcon />
                          <span>YouTube Channel</span>
                        </label>
                        <input
                          type="url"
                          value={form.socialLinks.youtube}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              socialLinks: { ...prev.socialLinks, youtube: e.target.value },
                            }))
                          }
                          placeholder="https://youtube.com/@yourinstitute"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2271b1]"
                        />
                      </div>

                      {/* LinkedIn */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                          <LinkedinIcon />
                          <span>LinkedIn Profile</span>
                        </label>
                        <input
                          type="url"
                          value={form.socialLinks.linkedin}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              socialLinks: { ...prev.socialLinks, linkedin: e.target.value },
                            }))
                          }
                          placeholder="https://linkedin.com/company/yourinstitute"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2271b1]"
                        />
                      </div>

                      {/* Instagram */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                          <InstagramIcon />
                          <span>Instagram Page</span>
                        </label>
                        <input
                          type="url"
                          value={form.socialLinks.instagram}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              socialLinks: { ...prev.socialLinks, instagram: e.target.value },
                            }))
                          }
                          placeholder="https://instagram.com/yourinstitute"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2271b1]"
                        />
                      </div>

                      {/* Facebook */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                          <FacebookIcon />
                          <span>Facebook Page</span>
                        </label>
                        <input
                          type="url"
                          value={form.socialLinks.facebook}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              socialLinks: { ...prev.socialLinks, facebook: e.target.value },
                            }))
                          }
                          placeholder="https://facebook.com/yourinstitute"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2271b1]"
                        />
                      </div>

                      {/* X / Twitter */}
                      <div className="space-y-1 sm:col-span-2">
                        <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
                          <TwitterXIcon />
                          <span>X (formerly Twitter) Profile</span>
                        </label>
                        <input
                          type="url"
                          value={form.socialLinks.twitter || form.socialLinks.x || ''}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              socialLinks: {
                                ...prev.socialLinks,
                                twitter: e.target.value,
                                x: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://x.com/yourinstitute"
                          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#2271b1]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── BOTTOM ACTIONS FOR STEP 2 ── */}
                {(() => {
                  const hasPendingMediaUpload =
                    uploadingMedia.logo || uploadingMedia.cover || uploadingMedia.gallery > 0;
                  return (
                    <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-5 sm:pt-6 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        <ChevronLeft size={16} />
                        <span>Back to Step 1</span>
                      </button>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 w-full sm:w-auto">
                        {hasPendingMediaUpload && (
                          <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#2271b1]">
                            <Loader2 size={14} className="animate-spin" />
                            Uploading images...
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleNextStep(3)}
                          disabled={isSubmitting}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 sm:py-3 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-2xl text-xs sm:text-sm font-black transition-all shadow-md hover:shadow-lg cursor-pointer disabled:opacity-50"
                        >
                          {isSubmitting && <RefreshCw size={15} className="animate-spin" />}
                          <span>
                            {hasPendingMediaUpload
                              ? 'Finish Upload & Proceed to Step 3'
                              : 'Proceed to Step 3: Choose Plan & Publish'}
                          </span>
                          <ArrowRight size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* ═══════════════════════════════════════════════════════════ */}
            {/* STEP 3: MEMBERSHIP PLAN, LIVE PREVIEW & PUBLISH */}
            {/* ═══════════════════════════════════════════════════════════ */}
            {currentStep === 3 && (
              <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
                <div className="border-b border-slate-100 pb-3.5 sm:pb-4">
                  <h2 className="text-lg sm:text-2xl font-black text-slate-900 flex items-start sm:items-center gap-2">
                    <Award className="text-amber-500 shrink-0 mt-0.5 sm:mt-0" size={22} />
                    <span>Step 3: Select Membership Plan &amp; Publish Your Institute</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Choose a free or verified premium plan to activate your listing. Real-time preview shows how students will see your institute.
                  </p>
                </div>

                {/* ── LIVE DIRECTORY CARD PREVIEW BOX ── */}
                <div className="p-3.5 sm:p-6 bg-slate-50/80 rounded-2xl sm:rounded-3xl border border-slate-200/90 space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 text-xs">
                    <span className="font-black text-slate-800 flex items-center gap-1.5">
                      <Eye size={15} className="text-[#2271b1]" />
                      <span>Live Directory Card Preview</span>
                    </span>
                  </div>

                  {/* Rendered Live Card */}
                  <div className="max-w-2xl mx-auto bg-white rounded-2xl sm:rounded-3xl border-2 border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-slate-200 bg-slate-100 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                        {form.logoPreview ? (
                          <img src={resolveImagePreviewUrl(form.logoPreview)} alt="Logo" className="w-full h-full object-cover" />
                        ) : (
                          <Building2 size={26} className="text-slate-400" />
                        )}
                      </div>

                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                          <span className="text-sm sm:text-lg font-black text-slate-900 break-words sm:truncate">
                            {form.name || 'Your Coaching Institute Name'}
                          </span>
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                            <Award size={10} /> Verified
                          </span>
                        </div>

                        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-blue-700">
                            {form.categoryName || 'Coaching Academy'}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-0.5">
                            <MapPin size={11} className="text-rose-500 shrink-0" />
                            <span>{form.city || form.address || 'City Location'}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Courses Pills */}
                    <div className="space-y-1 pt-1 border-t border-slate-100">
                      <span className="text-[11px] font-bold text-slate-500">Courses Offered:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {form.courses.length === 0 ? (
                          <span className="text-xs text-slate-400 italic">No courses selected yet</span>
                        ) : (
                          form.courses.slice(0, 4).map((cid) => {
                            const cObj = allCourses.find((c) => c._id === cid);
                            return (
                              <span
                                key={cid}
                                className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold"
                              >
                                {cObj?.name || 'Course'}
                              </span>
                            );
                          })
                        )}
                        {form.courses.length > 4 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-200 text-slate-600 text-[10px] font-bold">
                            +{form.courses.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Contact CTA buttons preview */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        className="flex-1 py-2 px-3 bg-[#2271b1] text-white rounded-xl text-xs font-bold text-center select-none shadow-xs"
                      >
                        📞 Contact Admission Office
                      </button>
                      <button
                        type="button"
                        className="flex-1 py-2 px-3 bg-emerald-600 text-white rounded-xl text-xs font-bold text-center select-none shadow-xs"
                      >
                        💬 WhatsApp Inquiry
                      </button>
                    </div>
                  </div>
                </div>

                {/* ── MEMBERSHIP LISTING PLANS (DYNAMIC FROM API) ── */}
                <div ref={fieldRefs.plan} className="space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-lg sm:text-xl font-black text-slate-900">
                        Select Your Institute Listing Plan
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Choose an active membership tier to publish your coaching institute profile.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fetchDynamicPlans()}
                      disabled={loadingPlans}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
                    >
                      <RefreshCw size={13} className={loadingPlans ? 'animate-spin' : ''} />
                      <span>{loadingPlans ? 'Loading Plans...' : 'Refresh Plans'}</span>
                    </button>
                  </div>

                  {loadingPlans && plansList.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="rounded-3xl border-2 border-slate-200 p-6 bg-white animate-pulse space-y-4 min-h-[380px]"
                        >
                          <div className="h-5 w-32 bg-slate-200 rounded-lg" />
                          <div className="h-9 w-28 bg-slate-200 rounded-lg" />
                          <div className="h-12 w-full bg-slate-100 rounded-xl" />
                          <div className="h-24 w-full bg-slate-100 rounded-xl" />
                          <div className="h-10 w-full bg-slate-200 rounded-2xl mt-auto" />
                        </div>
                      ))}
                    </div>
                  ) : plansList.length === 0 ? (
                    <div className="py-12 px-6 text-center bg-slate-50/80 rounded-3xl border-2 border-dashed border-slate-300 space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-xs flex items-center justify-center mx-auto text-slate-400">
                        <Award size={24} />
                      </div>
                      <div className="space-y-1 max-w-md mx-auto">
                        <h4 className="text-sm sm:text-base font-black text-slate-900">
                          No Active Listing Plans Found
                        </h4>
                        <p className="text-xs text-slate-500">
                          Membership plans are managed dynamically from SuperAdmin under Institutes &gt; Pricing &amp; Plans. You can refresh plans or submit directly for standard admin approval.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => fetchDynamicPlans()}
                          disabled={loadingPlans}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer"
                        >
                          <RefreshCw size={14} className={loadingPlans ? 'animate-spin' : ''} />
                          <span>Refresh Plans</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handlePublishPlan({
                              _id: null,
                              name: 'Standard Free Submission',
                              slug: 'free',
                              price: 0,
                              is_free: true,
                            })
                          }
                          disabled={isSubmitting}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-black transition cursor-pointer shadow-sm disabled:opacity-50"
                        >
                          {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                          <span>Submit Listing for Admin Approval</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`grid gap-5 pt-3 items-stretch ${plansList.length === 1
                        ? 'grid-cols-1 max-w-md mx-auto'
                        : plansList.length === 2
                          ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
                          : plansList.length === 4
                            ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4'
                            : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                        }`}
                    >
                      {plansList.map((plan) => {
                        const activeDeal = getActiveFlashDeal(plan);
                        const basePrice = Math.max(0, Number(plan.price) || 0);
                        const effectivePrice = activeDeal ? activeDeal.effectivePrice : basePrice;
                        const strikePrice = activeDeal
                          ? basePrice
                          : Math.max(0, Number(plan.original_price) || 0);
                        const discountPct = getDiscountPercent(effectivePrice, strikePrice);
                        const isFree = Boolean(plan.is_free) || effectivePrice === 0;
                        const isPopular = Boolean(plan.is_popular);
                        const isSelected =
                          Boolean(form.selectedPlanId) &&
                          String(form.selectedPlanId) === String(plan._id);
                        const theme = resolvePlanTheme(plan);
                        const validityInfo = getValidityPillInfo(plan);
                        const validityUnit = formatValidityUnitLabel(plan);
                        const comparisonRows = buildComparisonRows(plan, dynamicPlanFeatures);
                        const topBadge = plan.badge?.trim() || (isPopular ? 'POPULAR' : '');

                        return (
                          <div
                            key={plan._id}
                            className={`rounded-2xl p-6 flex flex-col justify-between relative transition-all duration-200 bg-white ${isPopular || isSelected
                              ? theme.popularBorder
                              : `border shadow-xs ${theme.border}`
                              }`}
                          >
                            {/* Highlight Badge (Centered like Reference UI) */}
                            {topBadge && (
                              <span
                                className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider shadow-xs whitespace-nowrap ${isPopular ? 'bg-[#f58220] text-white' : theme.badge
                                  }`}
                              >
                                {topBadge}
                              </span>
                            )}

                            <div className="space-y-4">
                              {/* Centered Plan Header */}
                              <div className="text-center space-y-2 pb-4 border-b border-slate-100">
                                <div className="flex items-center justify-center gap-2">
                                  <h4 className="text-lg font-extrabold text-slate-900">
                                    {plan.name}
                                  </h4>
                                  {isSelected && (
                                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                      Current
                                    </span>
                                  )}
                                </div>

                                {plan.tagline && (
                                  <p className="text-xs font-medium text-slate-500">
                                    {plan.tagline}
                                  </p>
                                )}

                                {discountPct > 0 && (
                                  <div className="flex items-center justify-center gap-2">
                                    <span className="text-xs font-semibold text-slate-400 line-through">
                                      {formatRupees(strikePrice)}
                                    </span>
                                    <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                                      {discountPct}% OFF
                                    </span>
                                  </div>
                                )}

                                {activeDeal && (
                                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-[10px] font-bold">
                                    <Zap size={11} className="fill-orange-500 text-orange-500" />
                                    <span>{activeDeal.deal.title || 'Flash Deal Active'}</span>
                                  </div>
                                )}

                                <div className="flex items-baseline justify-center gap-1">
                                  <span className="text-3xl font-black text-slate-950">
                                    {formatRupees(effectivePrice)}
                                  </span>
                                  <span className="text-xs font-semibold text-slate-500">
                                    / {validityUnit}
                                  </span>
                                </div>

                                <div className="pt-0.5 flex justify-center">
                                  {validityInfo.isLifetime ? (
                                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                                      Lifetime / No Expiry
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-[11px] font-semibold">
                                      <Clock size={12} />
                                      <span>{validityInfo.label}</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Comparison Table */}
                              <div className="space-y-2">
                                <p className="text-xs font-bold text-slate-800">Comparison table:</p>
                                <div className="space-y-1.5">
                                  {comparisonRows.map((row) => (
                                    <div
                                      key={row.key}
                                      className="flex items-center justify-between gap-3 py-0.5 text-xs"
                                    >
                                      <span className="text-slate-600 font-medium leading-snug">
                                        {row.label}
                                      </span>
                                      <span className="shrink-0 flex items-center">
                                        {row.kind === 'text' ? (
                                          <span className="font-bold text-slate-900">{row.value}</span>
                                        ) : row.included ? (
                                          <Check size={14} className="text-emerald-600 stroke-[2.5]" />
                                        ) : (
                                          <X size={14} className="text-rose-500 stroke-[2.5]" />
                                        )}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Dynamic CTA Button */}
                            <div className="pt-6">
                              <button
                                type="button"
                                onClick={() => handlePublishPlan(plan)}
                                disabled={isSubmitting}
                                className={`w-full py-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm hover:shadow-md disabled:opacity-50 ${theme.button}`}
                              >
                                {isSubmitting && <RefreshCw size={14} className="animate-spin" />}
                                <span>
                                  {activeDeal
                                    ? `Activate Flash Deal (${formatRupees(effectivePrice)})`
                                    : plan.button_text?.trim() ||
                                    (isFree
                                      ? 'Select Free Listing'
                                      : `Select ${formatRupees(effectivePrice)} Plan`)}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* ── BOTTOM ACTIONS FOR STEP 3 ── */}
                <div className="flex items-center justify-between pt-5 sm:pt-6 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                    <span>Back to Step 2</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL: SELECT INSTITUTE CATEGORY POPUP (SHARED COMPONENT) */}
        {/* ───────────────────────────────────────────────────────────── */}
        <InstituteCategorySelectModal
          isOpen={showCategoryModal}
          onClose={() => setShowCategoryModal(false)}
          categories={instituteCategories}
          loading={loadingCategories}
          selectedCategoryId={form.instituteCategory}
          onSelectCategory={handleSelectCategory}
        />

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL: ADD CUSTOM COURSE INLINE (REAL TIME CREATION) */}
        {/* ───────────────────────────────────────────────────────────── */}
        {showAddCourseModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 shadow-2xl space-y-4">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#2271b1] flex items-center justify-center shrink-0">
                    <GraduationCap size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900">
                      Add New Course / Batch Offering
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Create a course directly and link it to{' '}
                      <span className="font-bold text-[#2271b1]">
                        {form.categoryName || 'Active Category'}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddCourseModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleAddCustomCourse} className="space-y-4 text-xs">
                {/* 1. Course Name */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 flex items-center justify-between">
                    <span>Course Name *</span>
                    <span className="text-[10px] text-slate-400 font-normal">Required</span>
                  </label>
                  <input
                    type="text"
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                    placeholder="e.g. UPSC Prelims + Mains Foundation, IIT JEE 2-Year Batch"
                    className="w-full p-3 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] focus:ring-2 focus:ring-blue-100 text-slate-900"
                    required
                    autoFocus
                  />
                </div>

                {/* 2. Course Duration with quick chips */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 flex items-center gap-1">
                      <Clock size={12} className="text-slate-500" />
                      <span>Course Duration</span>
                      <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <span className="text-[10px] text-slate-400">Quick presets:</span>
                  </div>
                  <input
                    type="text"
                    value={newCourseDuration}
                    onChange={(e) => setNewCourseDuration(e.target.value)}
                    placeholder="e.g. 1 Year, 6 Months, 45 Days Crash Course"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {['1 Month', '3 Months', '6 Months', '1 Year', '2 Years', 'Crash Course'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setNewCourseDuration(preset)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition cursor-pointer ${newCourseDuration === preset
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Course Fees with quick chips */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 flex items-center gap-1">
                      <CreditCard size={12} className="text-slate-500" />
                      <span>Course Fees / Structure</span>
                      <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <span className="text-[10px] text-slate-400">Quick presets:</span>
                  </div>
                  <input
                    type="text"
                    value={newCourseFees}
                    onChange={(e) => setNewCourseFees(e.target.value)}
                    placeholder="e.g. ₹45,000, ₹15,000 / Semester, ₹2,500 / Month"
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl outline-none focus:border-[#2271b1] text-slate-900"
                  />
                  <div className="flex flex-wrap gap-1 pt-1">
                    {['₹10,000', '₹25,000', '₹45,000', '₹75,000', '₹1,20,000'].map((feePreset) => (
                      <button
                        key={feePreset}
                        type="button"
                        onClick={() => setNewCourseFees(feePreset)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition cursor-pointer ${newCourseFees === feePreset
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                      >
                        {feePreset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddCourseModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addingCourseLoading}
                    className="px-5 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white font-bold rounded-xl text-xs cursor-pointer transition-colors shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {addingCourseLoading && <RefreshCw size={13} className="animate-spin" />}
                    <span>{addingCourseLoading ? 'Saving...' : 'Add Course & Select'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL: CLAIM EXISTING INSTITUTE PROFILE */}
        {/* ───────────────────────────────────────────────────────────── */}
        {showClaimModal && selectedDuplicate && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-amber-300 max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <ShieldAlert size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Institute Profile Already Exists
                    </h3>
                    <p className="text-xs text-amber-700 font-semibold">
                      Avoid duplicate listings &amp; preserve student reviews
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Matched institute summary card */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                  {selectedDuplicate.logo ? (
                    <img
                      src={getImageUrl(selectedDuplicate.logo)}
                      alt={selectedDuplicate.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Building2 size={28} className="text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-black text-slate-900 truncate">
                    {selectedDuplicate.name}
                  </h4>
                  <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
                    <MapPin size={12} className="text-rose-500 shrink-0" />
                    <span className="truncate">
                      {[selectedDuplicate.address, selectedDuplicate.city, selectedDuplicate.state?.name || selectedDuplicate.state].filter(Boolean).join(', ') || 'India'}
                    </span>
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-[11px] font-semibold text-slate-500">
                    <span className="px-2 py-0.5 rounded-md bg-blue-100 text-[#135e96]">
                      {selectedDuplicate.category || 'Coaching Institute'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-xs text-slate-600 leading-relaxed bg-amber-50/70 p-4 rounded-2xl border border-amber-200">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-600" />
                  Why claim this existing listing instead of creating a duplicate?
                </p>
                <ul className="space-y-1.5 pt-1 text-slate-700">
                  <li className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Instant Lead Routing:</strong> Receive student inquiry calls and WhatsApp chats directly.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Preserve Established Rankings:</strong> Protect existing search presence without splitting reviews.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Full Profile Control:</strong> Update batch timetables, fees, faculties, and photos.</span>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowClaimModal(false);
                    router.push(`/institute/${selectedDuplicate.slug}?claim=true`);
                  }}
                  className="w-full sm:flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                >
                  <ShieldCheck size={16} />
                  <span>Claim Official Ownership ↗</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="w-full sm:w-auto py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                >
                  Keep Distinct Name
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL: CHECK SAVED LISTINGS / DRAFTS */}
        {/* ───────────────────────────────────────────────────────────── */}
        {showDraftModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 max-w-xl w-full max-h-[90vh] flex flex-col p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
                <div className="flex items-center gap-2">
                  <FileText size={18} className="text-[#2271b1]" />
                  <h3 className="text-base font-black text-slate-900">Your Saved Institute Listings</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDraftModal(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto p-1 text-xs">
                {userDrafts.length === 0 ? (
                  <div className="py-8 text-center text-slate-400">
                    No previously saved listings found. Start filling out the form to create your first listing!
                  </div>
                ) : (
                  userDrafts.map((d) => (
                    <div
                      key={d._id}
                      className="p-3.5 bg-slate-50 hover:bg-blue-50/60 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-slate-900 text-xs truncate">
                          {d.name || 'Untitled Institute Draft'}
                        </div>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{d.category || 'Coaching'}</span>
                          <span>•</span>
                          <span>{d.city || 'Location'}</span>
                          <span>•</span>
                          <span
                            className={`font-semibold ${d.status === 'publish' ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                          >
                            {d.status === 'publish' ? 'Published' : 'Draft'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => restoreDraftToForm(d)}
                        className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0 text-center"
                      >
                        Resume Draft
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ───────────────────────────────────────────────────────────── */}
        {/* MODAL: SUBMISSION SUCCESS & PENDING APPROVAL */}
        {/* ───────────────────────────────────────────────────────────── */}
        {showThankYouModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-8 text-center space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-3xl bg-blue-50 text-[#2271b1] mx-auto flex items-center justify-center shadow-md border border-blue-100">
                <Clock size={34} className="stroke-[2.5]" />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                  <Clock size={13} className="text-amber-700" />
                  <span>Status: Pending Editorial Verification</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight pt-1">
                  🎉 Listing Submitted Successfully!
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you for submitting <strong>{form.name}</strong> to EducationMasters. To ensure authentic listings and maintain high quality for students, all newly submitted institutes are reviewed by our verification team before becoming publicly visible.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-left space-y-2">
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold shrink-0">Institute Name:</span>
                  <span className="font-bold text-slate-900 text-right break-words">{form.name}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold shrink-0">Category:</span>
                  <span className="font-bold text-[#2271b1] text-right break-words">{form.categoryName || 'Coaching Academy'}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold shrink-0">Plan Chosen:</span>
                  <span className="font-bold text-emerald-700 text-right">{form.plan_name}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-slate-500 font-semibold shrink-0">Expected Review Time:</span>
                  <span className="font-bold text-slate-800 text-right">Within 6–12 Business Hours</span>
                </div>
              </div>

              <div className="p-3 bg-blue-50/70 rounded-2xl border border-blue-100 text-left text-[11px] text-blue-950 space-y-1">
                <p className="font-black text-blue-900">What happens next?</p>
                <p>1. Our editors review your address, courses, and contact information.</p>
                <p>2. You will receive an approval confirmation email once the review is complete.</p>
                <p>3. Once approved, your institute goes live in directory searches and can receive student inquiries.</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  href={`/institute/${createdSlug || form.slug}`}
                  target="_blank"
                  className="w-full sm:w-auto px-6 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs sm:text-sm font-bold rounded-xl transition-all shadow-md"
                >
                  Preview Profile Draft ↗
                </Link>
                <Link
                  href="/institutes"
                  className="w-full sm:w-auto px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold rounded-xl transition-colors"
                >
                  Explore Directory
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      <Footer />
    </>
  );
}
