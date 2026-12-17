'use client';

import React, { useState, useEffect, use, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AdPlaceholder from '@/components/AdPlaceholder';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import { useSession } from 'next-auth/react';
import { useAuthModal } from '@/context/AuthModalContext';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import InstituteLeadModal from '@/components/InstituteLeadModal';
import {
  Phone,
  MapPin,
  Star,
  Share2,
  ExternalLink,
  CheckCircle2,
  Wifi,
  Zap,
  Camera,
  Utensils,
  Dumbbell,
  Snowflake,
  Shirt,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  BookOpen,
  Tv,
  Car,
  Flame,
  Droplets,
  Wind,
  BedDouble,
  Coffee,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Banknote,
  Building2,
  Smartphone,
  Clock,
  Globe,
  Mail,
  User,
  X,
  Calendar,
  Sparkles,
  School,
  ArrowRight,
  Award,
  MessageSquare,
  MessageSquarePlus,
  Video,
  ChevronLeft,
  ChevronRight,
  Images,
  Trash2,
  RefreshCw,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Download,
  Check,
} from 'lucide-react';
import { getImageUrl } from '@/utils/image';
import { getApiBaseUrl } from '@/utils/api';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import { isInstitutePaid, canInstituteShowNumber } from '@/utils/institutePlanHelpers';

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const convertTo24Hour = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const match = timeStr.trim().match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const modifier = match[3] ? match[3].toUpperCase() : null;
  if (modifier === 'PM' && hours < 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
};

const WhatsAppIcon = ({ size = 18, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.572-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.99c-.002 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c-.001 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

const getDaySchedule = (hoursObj, day) => {
  if (!hoursObj) return { enabled: true, time: "08:30 AM – 08:30 PM" };
  const dayData = hoursObj[day];
  if (typeof dayData === "string") {
    return { enabled: !dayData.toLowerCase().includes("closed"), time: dayData };
  }
  if (dayData && typeof dayData === "object") {
    if (dayData.enabled === false) return { enabled: false, time: "Closed" };
    if (dayData.open24h) return { enabled: true, time: "Open 24 Hours" };
    if (dayData.from && dayData.to) return { enabled: true, time: `${dayData.from} – ${dayData.to}` };
  }
  return { enabled: true, time: "08:30 AM – 08:30 PM" };
};

/* ================= BUSINESS HOURS TOGGLE ================= */
const BusinessHoursToggle = ({ openingHours }) => {
  const [isOpen, setIsOpen] = useState(false);
  const timeoutRef = useRef(null);
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todaySchedule = getDaySchedule(openingHours, todayName);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 200);
  };

  return (
    <div
      className="relative block w-full text-left"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center justify-between gap-2 text-xs md:text-sm font-semibold text-gray-800 hover:text-blue-600 hover:bg-slate-50 hover:border-blue-400 transition-all py-2 px-3 bg-white border border-gray-300 rounded-md cursor-pointer shadow-2xs w-full"
      >
        <span className="flex items-center gap-1.5">
          <Clock size={15} className="text-gray-600 flex-shrink-0" />
          <span className="font-bold text-gray-900">Operating Hours:</span>
          <span className={todaySchedule.enabled ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
            {todaySchedule.enabled ? "Open" : "Closed"}
          </span>
        </span>
        {isOpen ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-2xl p-3 z-50 text-xs space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="font-bold text-gray-900 border-b border-gray-100 pb-1 flex justify-between items-center">
            <span>Weekly Schedule</span>
            <span className="text-[10px] text-gray-400 font-normal">Today: {todayName}</span>
          </div>
          <div className="space-y-1 pt-1">
            {DAYS.map((day) => {
              const sched = getDaySchedule(openingHours, day);
              const isToday = day === todayName;
              return (
                <div
                  key={day}
                  className={`flex justify-between items-center py-1.5 px-2 rounded-md transition-colors duration-150 ${isToday
                    ? "bg-emerald-50 text-emerald-950 font-bold hover:bg-emerald-100/80"
                    : "text-gray-700 hover:bg-slate-100 hover:text-gray-950"
                    }`}
                >
                  <span className="flex items-center gap-1.5">
                    {isToday && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />}
                    {day}
                  </span>
                  <span className={sched.enabled ? (isToday ? "text-emerald-700 font-bold" : "text-gray-900 font-medium") : "text-rose-500 font-semibold"}>
                    {sched.time}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* ================= QUICK INFORMATION CARD ================= */
const QuickInformationCard = ({ institute }) => {
  const displayCity = institute?.city || institute?.district?.name || 'India';
  const displayState = typeof institute?.state === 'object' ? institute?.state?.name : institute?.state || '';

  return (
    <div className="bg-white border border-gray-200 rounded-md shadow-xs relative z-30">
      <div className="bg-stone-800 text-white font-bold text-xs uppercase tracking-wider py-2.5 px-4 text-center rounded-t-md">
        Quick Information
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs md:text-sm">
          <span className="font-bold text-gray-900">Category:</span>
          <span className="text-orange-600 font-extrabold uppercase">{institute?.category || 'Coaching & Training'}</span>
        </div>
        <div className="flex items-center gap-2 text-xs md:text-sm">
          <span className="font-bold text-gray-900">Location:</span>
          <span className="text-gray-800 font-semibold">
            {displayCity}{displayState ? `, ${displayState}` : ''}
          </span>
        </div>
        {/* {institute?.email && (
          <div className="flex items-center gap-2 text-xs md:text-sm">
            <span className="font-bold text-gray-900">Official Email:</span>
            <span className="text-blue-600 font-medium truncate">{institute.email}</span>
          </div>
        )} */}
        <div>
          <BusinessHoursToggle openingHours={institute?.openingHours} />
        </div>
      </div>
    </div>
  );
};

/* ================= EXTERNAL REDIRECT CONFIRMATION MODAL ================= */
const WebsiteRedirectModal = ({ url, isOpen, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-xl max-w-md w-full p-5 shadow-2xl border border-gray-200 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
          <ExternalLink size={24} />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-gray-900">External Website Redirection</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Are you sure you want to redirect to the official website? You will be navigated away from Education Masters:
          </p>
          <p className="text-xs font-mono font-semibold text-blue-600 break-all bg-gray-50 p-2.5 rounded-lg border border-gray-200 mt-1">
            {url}
          </p>
        </div>
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
          >
            Proceed to Site <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </div>
  );
};

/* ================= PROFESSIONAL ENQUIRE MODAL POPUP ================= */
const EnquireModalPopup = ({
  isOpen,
  onClose,
  instituteName,
  formData,
  handleInputChange,
  formsubmithandler,
  errors,
  submitting,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in zoom-in-95 duration-150">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-200 space-y-6 relative text-left">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X size={20} />
        </button>

        <div className="pr-6">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 mb-2">
            <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            <span>Direct Admissions 2026–27</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-gray-900 leading-snug">
            Reserve Your Seat
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-blue-600 line-clamp-2 mt-0.5" title={instituteName}>
            {instituteName}
          </p>
          <p className="text-xs md:text-sm text-gray-500 mt-1 leading-relaxed">
            Get direct callback, batch timings, and fee structures from official institute staff.
          </p>
        </div>

        <form className="space-y-4 sm:space-y-5" onSubmit={formsubmithandler}>
          <div>
            <div className="relative">
              <User
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                onChange={handleInputChange}
                value={formData.name}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-xs md:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition shadow-2xs"
              />
            </div>
            {errors.name && (
              <p className="text-xs text-rose-500 font-semibold mt-1">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <div className="relative">
              <Mail
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                onChange={handleInputChange}
                value={formData.email}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-xs md:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition shadow-2xs"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-500 font-semibold mt-1">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <div className="relative">
              <Phone
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />
              <input
                type="tel"
                name="phone"
                placeholder="WhatsApp / Mobile Number"
                onChange={handleInputChange}
                value={formData.phone}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl text-xs md:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition shadow-2xs"
              />
            </div>
            {errors.phone && (
              <p className="text-xs text-rose-500 font-semibold mt-1">
                {errors.phone}
              </p>
            )}
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer leading-relaxed">
              <input
                type="checkbox"
                name="recaptcha"
                checked={formData.recaptcha}
                onChange={handleInputChange}
                className="mt-0.5 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer flex-shrink-0"
              />
              <span>
                I agree to be contacted via call, WhatsApp, or email regarding admissions &amp; syllabus details.
              </span>
            </label>
            {errors.recaptcha && (
              <p className="text-xs text-rose-500 font-semibold mt-1">
                {errors.recaptcha}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs md:text-sm py-3.5 rounded-xl transition-all shadow-md active:scale-[0.99] cursor-pointer"
          >
            {submitting ? "Submitting..." : "Request Call Back"}
          </button>
        </form>
      </div>
    </div>
  );
};

/* ================= SECTION HELPERS ================= */
const SectionHeader = ({ title }) => (
  <div className="flex items-center gap-3 mt-4 mb-3">
    <h2 className="text-lg font-semibold text-slate-900 uppercase tracking-wide whitespace-nowrap">
      {title}
    </h2>
    <div className="h-[1px] bg-gray-200 flex-1" />
  </div>
);

const Section = ({ title, children }) => (
  <div className="py-1">
    <SectionHeader title={title} />
    {children}
  </div>
);

const facilityIconMap = {
  wifi: Wifi,
  internet: Wifi,
  power: Zap,
  electricity: Zap,
  cctv: Camera,
  camera: Camera,
  security: Shield,
  guard: Shield,
  canteen: Utensils,
  mess: Utensils,
  food: Utensils,
  gym: Dumbbell,
  ac: Snowflake,
  "air conditioner": Snowflake,
  cooler: Wind,
  study: BookOpen,
  library: BookOpen,
  mock: Award,
  test: Award,
  transport: Car,
  parking: Car,
  water: Droplets,
  purifier: Droplets,
  tea: Coffee,
  projector: Tv,
};

const getFacilityIcon = (name = "") => {
  const lower = name.toLowerCase();
  for (const [key, IconComponent] of Object.entries(facilityIconMap)) {
    if (lower.includes(key)) {
      return <IconComponent size={19} className="text-slate-900 flex-shrink-0" />;
    }
  }
  return <CheckCircle2 size={19} className="text-slate-900 flex-shrink-0" />;
};

/* ================= LIST COMPONENTS ================= */
const ServicesList = ({ items = [], instituteName = "Institute" }) => {
  const list = items?.length
    ? items
    : [
      "Comprehensive Study Material & Notes",
      "Weekly Mock Tests & Performance Analysis",
      "One-on-One Doubt Clearing Sessions",
      "Experienced & Certified Faculty Guidance",
      "Career Counseling & Interview Preparation",
      "Flexible Morning & Evening Batches"
    ];
  return (
    <div className="space-y-2">
      <p className="text-sm md:text-base text-slate-900">
        {instituteName} provides the following services:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-8 pt-0.5">
        {list.map((item, i) => (
          <div key={i} className="flex items-center gap-3">
            <CheckCircle2 size={17} className="text-emerald-600 flex-shrink-0" />
            <span className="text-sm md:text-base text-slate-900">
              {typeof item === 'object' ? item.name || item.title : item}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const FacilitiesList = ({ items = [], instituteName = "Institute" }) => {
  const list = items?.length
    ? items
    : [
      "Wi-Fi Campus",
      "AC Classrooms",
      "24 Hour Electricity",
      "Water Purifier",
      "Study Room & Library",
      "Mock Test Facility"
    ];
  return (
    <div className="space-y-2">
      <p className="text-sm md:text-base text-slate-900">
        {instituteName} provides the following facilities:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-8 pt-0.5">
        {list.map((item, i) => {
          const name = typeof item === 'object' ? item.name : item;
          return (
            <div key={i} className="flex items-center gap-2.5">
              {getFacilityIcon(name)}
              <span className="text-sm md:text-base text-slate-900">{name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PaymentModesList = ({ modes = [], instituteName = "Institute" }) => {
  const defaultModes = modes?.length
    ? modes
    : ["Credit Card", "Cash", "Net Banking", "Debit Card", "UPI / QR Code"];
  const getPaymentIcon = (name = "") => {
    const lower = name.toLowerCase();
    if (lower.includes("cash")) return <Banknote size={19} className="text-slate-900 flex-shrink-0" />;
    if (lower.includes("net") || lower.includes("bank")) return <Building2 size={19} className="text-slate-900 flex-shrink-0" />;
    if (lower.includes("upi") || lower.includes("qr")) return <Smartphone size={19} className="text-slate-900 flex-shrink-0" />;
    return <CreditCard size={19} className="text-slate-900 flex-shrink-0" />;
  };

  return (
    <div className="space-y-2">
      <p className="text-sm md:text-base text-slate-900">
        {instituteName} accepts the following payment methods:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-8 pt-0.5">
        {defaultModes.map((mode, i) => (
          <div key={i} className="flex items-center gap-2.5">
            {getPaymentIcon(mode)}
            <span className="text-sm md:text-base text-slate-900">{mode}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const CoursesList = ({ courses = [], instituteName = "Institute" }) => {
  if (!courses || !courses.length) return null;
  return (
    <div className="space-y-2">
      <p className="text-sm md:text-base text-slate-900">
        {instituteName} offers the following specialized courses &amp; batches:
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        {courses.map((course, i) => {
          const durationStr = course.duration || course.course_duration;
          const feesStr = course.fees || course.course_fees;

          return (
            <div
              key={course._id || i}
              className="flex items-center justify-between p-2.5 rounded-xl border border-gray-200 bg-gray-50/60 hover:bg-blue-50/70 hover:border-blue-200 transition-colors"
            >
              <div className="space-y-0.5 min-w-0 pr-2">
                <div className="flex items-center gap-2 min-w-0">
                  <BookOpen size={16} className="text-blue-600 flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                    {course.name}
                  </span>
                </div>
                {(durationStr || feesStr) && (
                  <div className="flex items-center gap-2 pl-6 text-[11px] text-slate-500">
                    {durationStr && (
                      <span className="inline-flex items-center gap-0.5 text-slate-600 font-medium">
                        <Clock size={11} className="text-amber-600" />
                        <span>{durationStr}</span>
                      </span>
                    )}
                    {durationStr && feesStr && <span className="text-slate-300">·</span>}
                    {feesStr && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                        <span>{feesStr.startsWith('₹') ? feesStr : `₹${feesStr}`}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100 flex-shrink-0 uppercase self-center">
                Batch Open
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ================= ABOUT INSTITUTE SECTION (COMPACT WITH LOAD MORE) ================= */
const AboutInstituteSection = ({ aboutHtml, fallbackText, instituteName = "Institute" }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const contentRef = useRef(null);

  const rawText = (aboutHtml || fallbackText || "").replace(/<[^>]*>/g, "").trim();
  const isLikelyLong = rawText.length > 220;

  useEffect(() => {
    if (contentRef.current) {
      setIsOverflowing(contentRef.current.scrollHeight > 115);
    }
  }, [aboutHtml, fallbackText]);

  const showToggle = isOverflowing || isLikelyLong;

  return (
    <Section title="About Institute">
      <div className="relative">
        <div
          ref={contentRef}
          className={`text-sm sm:text-md text-gray-600 sm:text-gray-700 leading-relaxed text-left transition-all duration-300 ${!isExpanded && showToggle ? "max-h-[200px] overflow-hidden" : ""
            }`}
        >
          {aboutHtml ? (
            <div
              className="space-y-2 [&>p]:mb-2 [&>p:last-child]:mb-0 [&>ul]:list-disc [&>ul]:pl-5 [&>ol]:list-decimal [&>ol]:pl-5"
              dangerouslySetInnerHTML={{ __html: aboutHtml }}
            />
          ) : (
            <p>
              {fallbackText ||
                `${instituteName} is one of the premier coaching academies dedicated to providing top-quality education, structured test series, and comprehensive guidance for students aiming for competitive examinations.`}
            </p>
          )}
        </div>

        {/* Gradient fade overlay when collapsed */}
        {!isExpanded && showToggle && (
          <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white via-white/85 to-transparent pointer-events-none" />
        )}
      </div>

      {showToggle && (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700 bg-blue-50/70 hover:bg-blue-100/70 px-3 py-1.5 rounded-md transition-colors cursor-pointer select-none"
          >
            <span>{isExpanded ? "Show Less" : "Load More"}</span>
            <ChevronDown
              size={13}
              className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      )}
    </Section>
  );
};

/* ================= VIDEO TOUR SECTION ================= */
function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const str = String(url).trim();
  if (str.includes('/embed/')) return str;
  const match = str.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  if (match && match[1]) {
    return `https://www.youtube.com/embed/${match[1]}`;
  }
  return null;
}

const VideoTourSection = ({ videoUrl, instituteName = "Institute" }) => {
  if (!videoUrl) return null;
  const embedUrl = getYouTubeEmbedUrl(videoUrl);
  return (
    <Section title="Campus Video Tour">
      <div className="space-y-2.5">
        <p className="text-sm md:text-base text-slate-900">
          Watch virtual campus tour and classroom facilities of {instituteName}:
        </p>
        {embedUrl ? (
          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-gray-200 shadow-xs bg-slate-950">
            <iframe
              src={embedUrl}
              title={`${instituteName} Video Tour`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Video className="text-blue-600" size={20} />
              <span className="text-sm font-semibold text-gray-800">Campus Video Tour Available</span>
            </div>
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition shadow-2xs"
            >
              Watch Video <ExternalLink size={13} />
            </a>
          </div>
        )}
      </div>
    </Section>
  );
};

/* ================= INSTITUTE HIGHLIGHTS / GALLERY MOSAIC ================= */
const InstituteGalleryMosaic = ({ images = [], instituteName = "Institute", onOpenLightbox }) => {
  if (!images || images.length === 0) return null;

  const heightCls = "h-[320px] sm:h-[400px] md:h-[440px] lg:h-[460px]";

  // Single Image Mode: generous 100% cover display without borders
  if (images.length === 1) {
    return (
      <div
        onClick={() => onOpenLightbox(0)}
        className={`w-full rounded-sm overflow-hidden relative hidden sm:block ${heightCls} bg-slate-900 group cursor-pointer`}
      >
        <img
          src={images[0]}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-500"
          alt={instituteName}
        />
      </div>
    );
  }

  // 2 Images Split
  if (images.length === 2) {
    return (
      <div className="w-full hidden sm:block overflow-hidden">
        <div className={`grid grid-cols-2 grid-rows-[minmax(0,1fr)] gap-2 md:gap-2.5 ${heightCls} overflow-hidden`}>
          {images.map((src, idx) => (
            <div
              key={idx}
              onClick={() => onOpenLightbox(idx)}
              className="relative min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
            >
              <img
                src={src}
                alt={`${instituteName} photo ${idx + 1}`}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3 Images Layout
  if (images.length === 3) {
    return (
      <div className="w-full hidden sm:block overflow-hidden">
        <div className={`grid grid-cols-12 grid-rows-[minmax(0,1fr)] gap-2 md:gap-2.5 ${heightCls} overflow-hidden`}>
          <div
            onClick={() => onOpenLightbox(0)}
            className="relative col-span-7 min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
          >
            <img
              src={images[0]}
              alt={`${instituteName} main`}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="col-span-5 grid grid-rows-2 gap-2 md:gap-2.5 min-h-0 h-full overflow-hidden">
            {images.slice(1, 3).map((src, idx) => (
              <div
                key={idx}
                onClick={() => onOpenLightbox(idx + 1)}
                className="relative min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
              >
                <img
                  src={src}
                  alt={`${instituteName} photo ${idx + 2}`}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4 Images Layout
  if (images.length === 4) {
    return (
      <div className="w-full hidden sm:block overflow-hidden">
        <div className={`grid grid-cols-12 grid-rows-[minmax(0,1fr)] gap-2 md:gap-2.5 ${heightCls} overflow-hidden`}>
          <div
            onClick={() => onOpenLightbox(0)}
            className="relative col-span-7 min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
          >
            <img
              src={images[0]}
              alt={`${instituteName} main`}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="col-span-5 grid grid-cols-2 grid-rows-2 gap-2 md:gap-2.5 min-h-0 h-full overflow-hidden">
            <div
              onClick={() => onOpenLightbox(1)}
              className="relative min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
            >
              <img src={images[1]} alt={`${instituteName} photo 2`} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div
              onClick={() => onOpenLightbox(2)}
              className="relative min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
            >
              <img src={images[2]} alt={`${instituteName} photo 3`} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
            <div
              onClick={() => onOpenLightbox(3)}
              className="relative col-span-2 min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
            >
              <img src={images[3]} alt={`${instituteName} photo 4`} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 5 or More Images (Matches Dev Bhoomi / College Highlights mosaic reference)
  return (
    <div className="w-full hidden sm:block overflow-hidden">
      <div className={`grid grid-cols-12 grid-rows-[minmax(0,1fr)] gap-2 md:gap-2.5 ${heightCls} overflow-hidden`}>
        {/* Left Column: 1 Large Featured Image (~58% width) */}
        <div
          onClick={() => onOpenLightbox(0)}
          className="relative col-span-7 min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
        >
          <img
            src={images[0]}
            alt={`${instituteName} main`}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </div>

        {/* Right Column: 4 images in 2x2 grid (~42% width) */}
        <div className="col-span-5 grid grid-cols-2 grid-rows-2 gap-2 md:gap-2.5 min-h-0 h-full overflow-hidden">
          {images.slice(1, 5).map((imgUrl, idx) => {
            const actualIdx = idx + 1;
            const isFourthSlot = idx === 3;
            const total = images.length;
            const remaining = total - 5;
            const showOverlay = isFourthSlot && total > 5;

            return (
              <div
                key={actualIdx}
                onClick={() => onOpenLightbox(actualIdx)}
                className="relative min-h-0 h-full rounded-sm overflow-hidden bg-slate-900 cursor-pointer group"
              >
                <img
                  src={imgUrl}
                  alt={`${instituteName} photo ${actualIdx + 1}`}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                {showOverlay && (
                  <div className="absolute inset-0 bg-slate-950/65 group-hover:bg-slate-950/75 backdrop-blur-[1px] transition-colors flex flex-col items-center justify-center text-white select-none">
                    <span className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight drop-shadow-md">
                      +{remaining + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold tracking-wide drop-shadow-md mt-0.5">
                      Images
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ================= CAMPUS PHOTO GALLERY ================= */
const CampusGallerySection = ({ media = [], instituteName = "Institute", onOpenPhoto }) => {
  const [activePhoto, setActivePhoto] = useState(null);
  if (!media || !media.length) return null;

  const photos = media
    .map((m) => (typeof m === 'object' && m ? (m.file || m.url || m.path || m.img_url) : m))
    .filter(Boolean);
  if (!photos.length) return null;

  return (
    <Section title="Campus Infrastructure & Gallery">
      <div className="space-y-2.5">
        <p className="text-sm md:text-base text-slate-900">
          Explore verified campus infrastructure, classrooms, and study areas at {instituteName}:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
          {photos.map((photo, idx) => {
            const src = getImageUrl(photo);
            return (
              <div
                key={idx}
                onClick={() => {
                  if (onOpenPhoto) {
                    onOpenPhoto(src);
                  } else {
                    setActivePhoto(src);
                  }
                }}
                className="group relative h-28 sm:h-32 rounded-sm overflow-hidden bg-slate-100 cursor-pointer shadow-2xs hover:shadow-md transition-all"
              >
                <img
                  src={src}
                  alt={`${instituteName} Campus photo ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                  <Camera size={20} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Fallback Lightbox Modal if onOpenPhoto not provided */}
        {!onOpenPhoto && activePhoto && (
          <div
            className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={() => setActivePhoto(null)}
          >
            <div
              className="relative max-w-3xl w-full max-h-[85vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                className="absolute -top-10 right-0 text-white hover:text-gray-300 p-2 cursor-pointer"
                aria-label="Close photo preview"
              >
                <X size={24} />
              </button>
              <img
                src={activePhoto}
                alt="Campus View"
                className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl border border-white/20"
              />
            </div>
          </div>
        )}
      </div>
    </Section>
  );
};

/* ================= FULL-SCREEN GALLERY LIGHTBOX MODAL ================= */
const GalleryLightboxModal = ({
  isOpen,
  images = [],
  currentIndex = 0,
  institute = {},
  instituteName = "Institute",
  averageRating = null,
  reviewTotal = 0,
  onClose,
  onNext,
  onPrev,
  onSelectIndex,
  onEnquire,
  onOpenReview,
  onShare,
}) => {
  const containerRef = useRef(null);
  const thumbnailsRef = useRef(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });
  const [isSlideshow, setIsSlideshow] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showInfoMobile, setShowInfoMobile] = useState(false);

  // Reset zoom & pan when index changes, auto-scroll thumbnail into view
  useEffect(() => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
    if (thumbnailsRef.current) {
      const activeThumb = thumbnailsRef.current.querySelector(`[data-index="${currentIndex}"]`);
      if (activeThumb) {
        activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [currentIndex]);

  // Slideshow auto-advance
  useEffect(() => {
    if (!isSlideshow || !isOpen || images.length <= 1) return;
    const interval = setInterval(() => {
      onNext();
    }, 3500);
    return () => clearInterval(interval);
  }, [isSlideshow, isOpen, images.length, onNext]);

  // Fullscreen sync
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Keyboard navigation & shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setIsSlideshow((prev) => !prev);
      } else if (e.key === '+' || e.key === '=') {
        setZoomLevel((prev) => Math.min(prev + 0.5, 3));
      } else if (e.key === '-' || e.key === '_') {
        setZoomLevel((prev) => {
          const next = Math.max(prev - 0.5, 1);
          if (next === 1) setPanOffset({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === '0') {
        setZoomLevel(1);
        setPanOffset({ x: 0, y: 0 });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen || !images.length) return null;
  const currentSrc = images[currentIndex] || images[0];

  // Zoom handlers
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.5, 3));
  const handleZoomOut = () => {
    setZoomLevel((prev) => {
      const next = Math.max(prev - 0.5, 1);
      if (next === 1) setPanOffset({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetZoom = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };
  const handleDoubleClick = () => {
    if (zoomLevel > 1) {
      handleResetZoom();
    } else {
      setZoomLevel(2);
    }
  };

  // Drag handlers when zoomed
  const handleMouseDown = (e) => {
    if (zoomLevel <= 1) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...panOffset };
  };
  const handleMouseMove = (e) => {
    if (!isDragging || zoomLevel <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPanOffset({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };
  const handleMouseUp = () => setIsDragging(false);

  // Fullscreen toggle
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen?.().catch(() => { });
    } else {
      document.exitFullscreen?.().catch(() => { });
    }
  };

  // Download image
  const handleDownload = async (e) => {
    e?.stopPropagation?.();
    try {
      const res = await fetch(currentSrc);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(institute?.name || instituteName || 'campus').replace(/\s+/g, '-').toLowerCase()}-photo-${currentIndex + 1}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch {
      window.open(currentSrc, '_blank');
    }
  };

  // Share handler
  const handleModalShare = (e) => {
    e?.stopPropagation?.();
    if (typeof window !== 'undefined') {
      if (navigator.share) {
        navigator.share({
          title: institute?.name || instituteName,
          text: `Check out campus photos of ${institute?.name || instituteName} on Education Masters!`,
          url: window.location.href,
        }).catch(() => { });
      } else {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    }
  };

  // Format Address safely handling objects or strings
  const addrStr = typeof institute?.address === 'string' ? institute.address.trim() : '';
  const cityStr = typeof institute?.city === 'object' && institute?.city !== null
    ? (institute.city.name || '')
    : (typeof institute?.city === 'string' ? institute.city.trim() : '');
  const stateStr = typeof institute?.state === 'object' && institute?.state !== null
    ? (institute.state.name || '')
    : (typeof institute?.state === 'string' ? institute.state.trim() : '');

  const addressParts = [];
  if (addrStr) addressParts.push(addrStr);
  if (cityStr && (!addrStr || !addrStr.toLowerCase().includes(cityStr.toLowerCase()))) {
    addressParts.push(cityStr);
  }
  if (stateStr && (!addrStr || !addrStr.toLowerCase().includes(stateStr.toLowerCase()))) {
    addressParts.push(stateStr);
  }
  const fullAddress = addressParts.join(', ');

  const ratingVal = typeof averageRating === 'number' && averageRating > 0
    ? averageRating
    : (institute?.rating || 4.8);
  const reviewsCountVal = reviewTotal || institute?.reviewCount || institute?.reviewsCount || (Array.isArray(institute?.reviews) ? institute.reviews.length : 0);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[99999] bg-slate-950/95 backdrop-blur-md flex flex-col lg:flex-row overflow-hidden select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Ambient Blurred Background Glow (Cinematic lighting from photo) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <img
          src={currentSrc}
          alt="Ambient Glow"
          className="w-full h-full object-cover blur-3xl opacity-20 scale-125 transition-all duration-700 ease-out"
        />
        <div className="absolute inset-0 bg-radial-to-t from-slate-950 via-slate-950/80 to-slate-950/95" />
      </div>

      {/* Main Left Stage (Photo Viewport + Controls + Thumbnails) */}
      <div
        className="relative flex-1 flex flex-col justify-between h-full min-w-0 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Floating Top Control Bar */}
        <div className="w-full flex items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3.5 z-30">
          {/* Left: Counter Pill + Slideshow Toggle */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/10 text-white text-xs sm:text-sm font-semibold shadow-lg">
              <Camera size={14} className="text-blue-400" />
              <span>
                {currentIndex + 1} <span className="text-white/40">/</span> {images.length}
              </span>
            </div>

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setIsSlideshow((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all shadow-lg cursor-pointer ${isSlideshow
                  ? 'bg-blue-600 text-white shadow-blue-500/30 ring-2 ring-blue-400/50'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 backdrop-blur-md border border-white/10'
                  }`}
                title={isSlideshow ? 'Pause Slideshow (Space)' : 'Play Slideshow (Space)'}
              >
                {isSlideshow ? (
                  <>
                    <Pause size={13} className="fill-white" />
                    <span className="hidden sm:inline">Playing</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
                  </>
                ) : (
                  <>
                    <Play size={13} className="fill-current" />
                    <span className="hidden sm:inline">Slideshow</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Right: Zoom controls, Fullscreen, Download, Mobile Info Toggle, Close */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Zoom Controls Pill */}
            <div className="hidden sm:flex items-center bg-slate-900/80 backdrop-blur-md border border-white/10 rounded-full px-1 py-0.5 shadow-lg">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoomLevel <= 1}
                className="p-1.5 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:text-slate-300 transition-colors cursor-pointer"
                title="Zoom Out (-)"
              >
                <ZoomOut size={15} />
              </button>
              <span className="text-[11px] font-mono font-semibold text-slate-300 px-1.5 min-w-[38px] text-center">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoomLevel >= 3}
                className="p-1.5 text-slate-300 hover:text-white disabled:opacity-30 disabled:hover:text-slate-300 transition-colors cursor-pointer"
                title="Zoom In (+)"
              >
                <ZoomIn size={15} />
              </button>
              {zoomLevel > 1 && (
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="p-1.5 text-blue-400 hover:text-blue-300 transition-colors cursor-pointer border-l border-white/10 ml-0.5"
                  title="Reset Zoom (0)"
                >
                  <RotateCcw size={13} />
                </button>
              )}
            </div>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="hidden sm:flex w-9 h-9 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white items-center justify-center backdrop-blur-md border border-white/10 transition-colors shadow-lg cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen (F)'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            {/* Download Photo */}
            <button
              type="button"
              onClick={handleDownload}
              className="w-9 h-9 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white flex items-center justify-center backdrop-blur-md border border-white/10 transition-colors shadow-lg cursor-pointer"
              title="Download Photo"
            >
              <Download size={16} />
            </button>

            {/* Mobile Info Toggle */}
            <button
              type="button"
              onClick={() => setShowInfoMobile((prev) => !prev)}
              className="lg:hidden w-9 h-9 rounded-full bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white flex items-center justify-center backdrop-blur-md border border-white/10 transition-colors shadow-lg cursor-pointer"
              title="Toggle Institute Details"
            >
              <Sparkles size={16} className={showInfoMobile ? 'text-amber-400' : ''} />
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shadow-lg cursor-pointer ml-1"
              title="Close (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Center Viewport Stage with Prev / Next */}
        <div
          className="relative flex-1 w-full flex items-center justify-center overflow-hidden px-2 sm:px-8 select-none"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDoubleClick={handleDoubleClick}
          style={{ cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default' }}
        >
          {/* Previous Arrow */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={onPrev}
              className="absolute left-2 sm:left-4 z-30 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-slate-900/80 hover:bg-slate-900/95 text-white flex items-center justify-center backdrop-blur-md border border-white/20 shadow-2xl transition-all hover:scale-110 active:scale-95 cursor-pointer"
              aria-label="Previous photo (Arrow Left)"
            >
              <ChevronLeft size={26} />
            </button>
          )}

          {/* Interactive Image Container */}
          <div
            className="relative max-w-full max-h-full flex items-center justify-center transition-transform duration-200 ease-out"
            style={{
              transform: `scale(${zoomLevel}) translate(${panOffset.x / zoomLevel}px, ${panOffset.y / zoomLevel}px)`,
            }}
          >
            <img
              src={currentSrc}
              alt={`${institute?.name || instituteName} photo ${currentIndex + 1}`}
              className="max-w-full max-h-[64vh] sm:max-h-[72vh] lg:max-h-[78vh] object-contain rounded-xl sm:rounded-2xl shadow-2xl border border-white/10 transition-opacity duration-300"
              draggable={false}
            />
          </div>

          {/* Next Arrow */}
          {images.length > 1 && (
            <button
              type="button"
              onClick={onNext}
              className="absolute right-2 sm:right-4 z-30 w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-slate-900/80 hover:bg-slate-900/95 text-white flex items-center justify-center backdrop-blur-md border border-white/20 shadow-2xl transition-all hover:scale-110 active:scale-95 cursor-pointer"
              aria-label="Next photo (Arrow Right)"
            >
              <ChevronRight size={26} />
            </button>
          )}
        </div>

        {/* Bottom Thumbnail Strip */}
        {images.length > 1 && (
          <div className="w-full px-3 py-2.5 sm:px-6 sm:py-3 z-30">
            <div
              ref={thumbnailsRef}
              className="max-w-4xl mx-auto flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1"
            >
              {images.map((src, idx) => (
                <button
                  key={idx}
                  data-index={idx}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  className={`relative shrink-0 w-14 h-11 sm:w-18 sm:h-13 rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer ${currentIndex === idx
                    ? 'border-blue-500 ring-2 ring-blue-500/50 scale-105 shadow-lg shadow-blue-500/30 opacity-100'
                    : 'border-transparent opacity-50 hover:opacity-85 hover:scale-102'
                    }`}
                  title={`Photo ${idx + 1}`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {currentIndex === idx && (
                    <div className="absolute inset-0 bg-blue-500/10 pointer-events-none" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Frosted Sidebar (Institute Info & Actions) */}
      <div
        className={`w-full lg:w-[380px] xl:w-[420px] shrink-0 bg-slate-900/95 lg:bg-slate-900/85 backdrop-blur-2xl border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col justify-between p-5 sm:p-6 text-white z-30 overflow-y-auto max-h-[50vh] lg:max-h-full transition-all duration-300 ${showInfoMobile ? 'block' : 'hidden lg:flex'
          }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Info Section */}
        <div className="space-y-4">
          {/* Top Row: Badge & Desktop Close */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-xs">
              <Sparkles size={13} className="text-amber-400" />
              <span>Official Campus Gallery</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="hidden lg:flex w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center transition-colors cursor-pointer"
              title="Close (Esc)"
            >
              <X size={18} />
            </button>
          </div>

          {/* Institute Title */}
          <div>
            <h3 className="text-lg sm:text-xl lg:text-2xl font-black text-white leading-tight tracking-tight">
              {institute?.name || instituteName}
            </h3>

            {/* Formatted Location Address */}
            {fullAddress && (
              <div className="flex items-start gap-2 text-xs sm:text-sm text-slate-300 leading-relaxed mt-2.5">
                <MapPin size={15} className="text-amber-400 shrink-0 mt-0.5" />
                <span className="line-clamp-2">{fullAddress}</span>
              </div>
            )}
          </div>

          {/* Quick Badges: Rating & Verification */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
              <Star size={13} className="fill-amber-400 text-amber-400" />
              <span>{ratingVal.toFixed(1)}</span>
              <span className="text-amber-300/70 font-normal">
                ({reviewsCountVal} reviews)
              </span>
            </div>

            {(institute?.category || institute?.type) && (
              <span className="px-2.5 py-1 rounded-md bg-white/10 text-slate-300 text-xs font-medium">
                {institute.category || institute.type}
              </span>
            )}

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <CheckCircle2 size={12} className="text-emerald-400" />
              <span>Verified Campus</span>
            </span>
          </div>

          {/* Photos Stats Card */}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                Total Photos
              </span>
              <span className="text-xl font-extrabold text-white mt-0.5 block">
                {images.length}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">
                Active Image
              </span>
              <span className="text-xl font-extrabold text-amber-300 mt-0.5 block">
                {currentIndex + 1} of {images.length}
              </span>
            </div>
          </div>

          {/* Authentic Campus Facilities Card */}
          {/* <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200/90 leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-blue-300 mb-1">
              <ShieldCheck size={14} className="text-blue-400" />
              <span>Authentic Campus Photos</span>
            </div>
            <span>
              Verified photo gallery of classrooms, campus libraries, computer labs, and educational facilities at {institute?.name || instituteName}.
            </span>
          </div> */}

          {/* Quick Keyboard Shortcuts (Desktop only) */}
          <div className="hidden lg:block pt-1 text-[11px] text-slate-400 space-y-1">
            <div className="flex items-center justify-between">
              <span>Navigate photos</span>
              <span className="font-mono text-slate-300 bg-white/10 px-1.5 py-0.5 rounded text-[10px]">← / →</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Auto slideshow</span>
              <span className="font-mono text-slate-300 bg-white/10 px-1.5 py-0.5 rounded text-[10px]">Space</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Zoom in / out</span>
              <span className="font-mono text-slate-300 bg-white/10 px-1.5 py-0.5 rounded text-[10px]">+ / - / Double-Click</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Close viewer</span>
              <span className="font-mono text-slate-300 bg-white/10 px-1.5 py-0.5 rounded text-[10px]">Esc</span>
            </div>
          </div>
        </div>

        {/* Bottom Action Area */}
        <div className="pt-4 mt-4 border-t border-white/10 space-y-2.5">
          {/* Primary CTA: Enquire for Admissions */}
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onEnquire?.();
            }}
            className="w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-sm"
          >
            <Sparkles size={16} />
            <span>Enquire for Admissions</span>
          </button>

          {/* Secondary Buttons Row: Rate Us & Share */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onOpenReview?.();
              }}
              className="w-full bg-white/5 hover:bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Star size={14} className="fill-amber-400 text-amber-400" />
              <span>Rate Us</span>
            </button>

            <button
              type="button"
              onClick={handleModalShare}
              className="w-full bg-white/5 hover:bg-blue-500/10 border border-blue-500/30 text-blue-300 font-semibold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-emerald-400" />
                  <span className="text-emerald-300">Copied!</span>
                </>
              ) : (
                <>
                  <Share2 size={14} className="text-blue-400" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= LOCATION & DIRECTIONS ================= */
function getMapEmbedUrl(gmap) {
  if (!gmap) return null;
  const str = String(gmap).trim();
  if (str.startsWith('!1m') || str.startsWith('pb=!1m')) {
    const pb = str.startsWith('pb=') ? str : `pb=${str}`;
    return `https://www.google.com/maps/embed?${pb}`;
  }
  if (str.includes('/embed') || str.includes('google.com/maps/embed')) {
    return str;
  }
  return null;
}

const MapLocationSection = ({ gmap, address, instituteName = "Institute" }) => {
  if (!gmap) return null;
  const embedUrl = getMapEmbedUrl(gmap);
  const openUrl = embedUrl
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${instituteName} ${address || ''}`)}`
    : (gmap.startsWith('http') ? gmap : `https://${gmap}`);

  return (
    <Section title="Location & Map Directions">
      <div className="space-y-2.5">
        <p className="text-sm md:text-base text-slate-900">
          Find {instituteName} on Google Maps:
        </p>
        {embedUrl ? (
          <div className="space-y-2">
            <div className="relative w-full h-[280px] sm:h-[320px] rounded-xl overflow-hidden border border-gray-200 shadow-xs bg-slate-100">
              <iframe
                src={embedUrl}
                title={`${instituteName} Google Map`}
                className="w-full h-full border-0"
                loading="lazy"
                allowFullScreen
              />
            </div>
            <div className="flex justify-end">
              <a
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-semibold"
              >
                <span>Open in Google Maps / Get Directions</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-gray-200 bg-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <MapPin className="text-rose-500 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-xs font-bold text-gray-900">{instituteName}</p>
                <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                  {address || 'Official Campus Location Available'}
                </p>
              </div>
            </div>
            <a
              href={openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-2xs whitespace-nowrap cursor-pointer"
            >
              <span>Open in Google Maps</span>
              <ExternalLink size={13} />
            </a>
          </div>
        )}
      </div>
    </Section>
  );
};

/* ================= BOTTOM SECTIONS ================= */
function formatPostDate(dateStr) {
  if (!dateStr) return 'Aug 08, 2026';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'Aug 08, 2026';
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  } catch {
    return 'Aug 08, 2026';
  }
}

function getPostCategory(post) {
  if (post.category && typeof post.category === 'string') return post.category;
  if (post.category && typeof post.category === 'object' && post.category.name) return post.category.name;
  const t = (post.title || '').toLowerCase();
  if (t.includes('railway') || t.includes('rrb') || t.includes('scr') || t.includes('apprentice') || t.includes('je')) return 'Railway';
  if (t.includes('defence') || t.includes('army') || t.includes('airforce') || t.includes('navy')) return 'Defence';
  if (t.includes('ssc') || t.includes('cgl') || t.includes('chsl')) return 'SSC';
  if (t.includes('upsc') || t.includes('ias')) return 'UPSC';
  return 'Article';
}

const RecentPostsSection = ({ posts = [], limit = 5 }) => {
  if (!posts || !posts.length) return null;
  const displayPosts = posts.slice(0, limit);

  return (
    <div className="mt-8">
      <div className="mb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-[#1a4a6b] tracking-tight pb-1 inline-block">
          Recent Posts
        </h2>
        <div className="h-0.5 w-full bg-gray-200 mt-1" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3.5">
        {displayPosts.map((post, idx) => {
          const postImage = post.image || post.featured_image || post.thumbnail;
          const imageSrc = postImage ? getImageUrl(postImage, '/logo.webp') : null;
          const cat = getPostCategory(post);
          const dateFormatted = formatPostDate(post.createdAt || post.date);

          return (
            <div
              key={post._id || idx}
              className="flex items-center gap-3.5 pb-3 border-b border-gray-200/90 group"
            >
              <Link
                href={`/${post.slug || ''}`}
                className="w-20 h-14 rounded-md overflow-hidden bg-slate-100 flex-shrink-0 border border-gray-200 relative block"
              >
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-800 text-white">
                    <GraduationCap className="w-5 h-5 text-blue-400" />
                  </div>
                )}
              </Link>

              <div className="flex-1 min-w-0 space-y-1">
                <Link
                  href={`/${post.slug || ''}`}
                  className="text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-blue-600 line-clamp-2 leading-snug transition-colors"
                >
                  {post.title}
                </Link>

                <div className="flex items-center justify-between text-[11px] text-gray-500 pt-0.5">
                  <span className="flex items-center gap-1 text-gray-500">
                    <Calendar size={12} className="text-gray-400 flex-shrink-0" />
                    <span>{dateFormatted}</span>
                  </span>

                  <span className="font-medium text-gray-500 hover:text-gray-700">
                    {cat}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const UsefulInformationSection = () => {
  return (
    <div className="bg-white rounded-xl border border-gray-200/90 shadow-xs p-4 sm:p-5">
      <div className="pb-2.5 mb-3 border-b border-gray-100">
        <h3 className="text-base sm:text-lg font-bold text-[#1a4a6b] tracking-tight">
          Useful Information
        </h3>
        <div className="h-0.5 w-full bg-gray-200 mt-1" />
      </div>

      <div className="bg-gray-50/60 rounded-lg border border-gray-200/80 p-3.5 sm:p-4">
        <ul className="list-disc pl-4 space-y-2 text-xs sm:text-[13px] text-gray-700 leading-relaxed font-normal">
          <li>Avoid any scams while paying directly in advance</li>
          <li>Make payment via Western Union etc at your own risk.</li>
          <li>You can accept and make payments from outside the country at your own risk.</li>
          <li>Education Masters is not responsible for any transaction or payments, shipping guarantee, seller or buyer protections.</li>
        </ul>
      </div>
    </div>
  );
};

/* ================= INSTITUTE FAQS SECTION (ACCORDION) ================= */
const InstituteFaqSection = ({ faqs = [], instituteName = "Institute" }) => {
  const [openIndexes, setOpenIndexes] = useState([0]); // First FAQ open by default

  const toggleFaq = (idx) => {
    setOpenIndexes((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const validFaqs = (Array.isArray(faqs) ? faqs : []).filter(
    (f) => f && (f.question?.trim() || f.answer?.trim())
  );

  if (validFaqs.length === 0) return null;

  return (
    <Section title="Frequently Asked Questions (FAQs)">
      <div className="space-y-3">
        <p className="text-xs text-slate-500">
          Find answers to commonly asked questions about courses, admissions, faculty, and fees at <strong className="text-slate-700">{instituteName}</strong>.
        </p>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
          {validFaqs.map((faq, idx) => {
            const isOpen = openIndexes.includes(idx);
            return (
              <div key={idx} className="transition-colors">
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full py-3 px-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  aria-expanded={isOpen}
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-blue-700 transition-colors flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-blue-200">
                      Q{idx + 1}
                    </span>
                    <span>{faq.question}</span>
                  </span>
                  <span className={`p-1 rounded-full text-slate-400 group-hover:text-slate-700 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-blue-600' : ''}`}>
                    <ChevronDown size={15} />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed bg-slate-50/40 border-t border-slate-100 animate-in fade-in duration-150">
                    <div className="pl-7 whitespace-pre-line">
                      {faq.answer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
};

/* ================= MAIN SINGLE INSTITUTE PAGE COMPONENT ================= */
export default function SingleInstituteClient({
  slug: propSlug,
  params,
  initialInstitute = null,
  initialSimilarInstitutes = [],
  initialRecentPosts = [],
  initialReviews = null,
}) {
  const unwrappedParams = params ? use(params) : null;
  const slug = propSlug || unwrappedParams?.slug;
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();

  const [institute, setInstitute] = useState(initialInstitute || null);
  const [similarInstitutes, setSimilarInstitutes] = useState(initialSimilarInstitutes || []);
  const [recentPosts, setRecentPosts] = useState(initialRecentPosts || []);
  const [loading, setLoading] = useState(!initialInstitute);
  const [error, setError] = useState(false);

  // Interaction states
  const [shownumber, setshownumber] = useState(false);
  const [showEnquirePopup, setShowEnquirePopup] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showWebsiteConfirm, setShowWebsiteConfirm] = useState(false);
  const [selectedWebsiteUrl, setSelectedWebsiteUrl] = useState("");
  const [showThankYou, setShowThankYou] = useState(false);
  const [copied, setCopied] = useState(false);

  // Claim Institute Ownership states
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimForm, setClaimForm] = useState({
    name: '',
    email: '',
    phone: '',
    designation: '',
    proofNote: '',
  });
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claimError, setClaimError] = useState('');

  // Auto-open claim popup if arrived with ?claim=true
  useEffect(() => {
    if (searchParams?.get('claim') === 'true') {
      setShowClaimModal(true);
    }
  }, [searchParams]);

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!claimForm.name.trim() || !claimForm.email.trim() || !claimForm.phone.trim()) {
      setClaimError('Please provide your name, official email, and contact number.');
      return;
    }
    try {
      setClaimSubmitting(true);
      setClaimError('');
      const apiBase = getApiBaseUrl();
      const res = await fetch(`${apiBase}/institutes/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instituteId: institute?._id,
          instituteSlug: slug,
          ...claimForm,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setClaimSuccess(true);
      } else {
        setClaimError(data.message || 'Failed to submit ownership claim.');
      }
    } catch (err) {
      console.error(err);
      setClaimError('An unexpected error occurred. Please try again.');
    } finally {
      setClaimSubmitting(false);
    }
  };

  // Lightbox state for multi-image photo gallery
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Real review state - persists in backend with pagination (3 at a time)
  const [reviewsList, setReviewsList] = useState(initialReviews?.data || []);
  const [reviewTotal, setReviewTotal] = useState(initialReviews?.total || 0);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewHasMore, setReviewHasMore] = useState(Boolean(initialReviews?.hasMore));
  const [reviewAvgRating, setReviewAvgRating] = useState(initialReviews?.averageRating ?? null);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);

  const [newReview, setNewReview] = useState({
    name: "",
    email: "",
    rating: 5,
    comment: "",
  });

  // Clear any legacy/stale enquiry flags so Thank You modal never opens automatically on page load
  useEffect(() => {
    try {
      sessionStorage.removeItem('em_institute_enquiry_thankyou');
    } catch (e) { }
  }, []);

  // Pre-fill user details if logged in
  useEffect(() => {
    if (session?.user) {
      setNewReview((prev) => ({
        ...prev,
        name: session.user.name || prev.name || '',
        email: session.user.email || prev.email || '',
      }));
    }
  }, [session]);

  // Enquiry form states
  const INITIAL_FORM = {
    name: "",
    email: "",
    phone: "",
    recaptcha: false,
  };
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Load institute data, reviews & recent posts (if not passed from SSR)
  useEffect(() => {
    if (initialInstitute) return;
    async function loadInstituteData() {
      setLoading(true);
      setError(false);
      try {
        const apiBase = getApiBaseUrl();
        const token = getAuthToken(session);
        const headers = {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
        const res = await fetch(`${apiBase}/institutes/${slug}`, { headers });
        if (res.ok) {
          const json = await res.json();
          const inst = json.data || json;
          setInstitute(inst);
          loadReviews(inst._id || slug);

          // Fetch similar institutes
          if (inst?.state?._id || inst?.state) {
            const stateId = typeof inst.state === 'object' ? inst.state._id || inst.state.slug : inst.state;
            const simRes = await fetch(`${apiBase}/institutes?state=${stateId}&status=publish&limit=4`);
            if (simRes.ok) {
              const simJson = await simRes.json();
              const items = (simJson.data || simJson.institutes || []).filter(
                (item) => item._id !== inst._id && item.slug !== inst.slug
              );
              setSimilarInstitutes(items.slice(0, 3));
            }
          }
        } else {
          setError(true);
        }
      } catch (err) {
        console.error("Failed to load institute:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    async function loadRecentPosts() {
      try {
        const apiBase = getApiBaseUrl();
        const res = await fetch(`${apiBase}/blogs?status=publish&limit=10`);
        if (res.ok) {
          const json = await res.json();
          const posts = json.data || json.blogs || [];
          setRecentPosts(posts.filter(p => p.title && !p.title.includes('test')));
        }
      } catch (err) {
        console.error("Failed to load recent posts:", err);
      }
    }

    loadInstituteData();
    loadRecentPosts();
  }, [slug, session, initialInstitute]);

  // Load reviews from backend API (3 at a time)
  async function loadReviews(targetId) {
    if (!targetId) return;
    try {
      setLoadingReviews(true);
      const apiBase = getApiBaseUrl();
      const res = await fetch(`${apiBase}/institutes/${targetId}/reviews?page=1&limit=3`);
      if (res.ok) {
        const json = await res.json();
        setReviewsList(json.data || []);
        setReviewTotal(json.total || 0);
        setReviewPage(1);
        setReviewHasMore(Boolean(json.hasMore));
        if (json.averageRating !== undefined && json.averageRating !== null) {
          setReviewAvgRating(json.averageRating);
        }
      }
    } catch (err) {
      console.error("Failed to load reviews:", err);
    } finally {
      setLoadingReviews(false);
    }
  }

  // Dynamically enforce robots noindex, nofollow for unapproved / pending institute preview, and SEO title/description for published
  useEffect(() => {
    if (institute && typeof document !== 'undefined') {
      const statusNorm = String(institute.status || 'publish').toLowerCase().trim();
      const isPub = ['publish', 'published', 'active'].includes(statusNorm);
      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (!isPub) {
        if (!robotsMeta) {
          robotsMeta = document.createElement('meta');
          robotsMeta.name = 'robots';
          document.head.appendChild(robotsMeta);
        }
        robotsMeta.content = 'noindex, nofollow';
        document.title = `[PREVIEW] ${institute.name || 'Institute Profile'}`;
      } else {
        if (robotsMeta && robotsMeta.content === 'noindex, nofollow') {
          robotsMeta.content = 'index, follow';
        }
        document.title = `${institute.name || 'Institute Profile'} - Courses, Fees, Reviews & Admissions`;

        // Update meta description
        let metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.name = 'description';
          document.head.appendChild(metaDesc);
        }
        const cleanAbout = stripHtmlToPlainText(institute.about || institute.description || '');
        const summaryDesc = cleanAbout.length > 20
          ? (cleanAbout.length > 155 ? cleanAbout.substring(0, 152) + '...' : cleanAbout)
          : `Explore ${institute.name}. Check courses, fee structure, student reviews, ratings, contact number, and admission details on Education Masters.`;
        metaDesc.setAttribute('content', summaryDesc);

        // Update canonical link
        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
          canonical = document.createElement('link');
          canonical.rel = 'canonical';
          document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', `https://educationmasters.in/institute/${slug}`);
      }
    }
  }, [institute, slug]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name || formData.name.length < 3) newErrors.name = "Enter valid name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "Enter valid email";
    if (!/^[6-9]\d{9}$/.test(formData.phone)) newErrors.phone = "Enter valid 10-digit mobile number";
    if (!formData.recaptcha) newErrors.recaptcha = "Consent required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const formsubmithandler = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      setSubmitting(true);
      await new Promise(r => setTimeout(r, 600));
      setFormData(INITIAL_FORM);
      setShowEnquirePopup(false);
      setShowThankYou(true);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadMoreReviews = async () => {
    if (loadingMoreReviews || !reviewHasMore) return;
    try {
      setLoadingMoreReviews(true);
      const apiBase = getApiBaseUrl();
      const nextPage = reviewPage + 1;
      const targetId = institute?._id || slug;
      const res = await fetch(`${apiBase}/institutes/${targetId}/reviews?page=${nextPage}&limit=3`);
      if (res.ok) {
        const json = await res.json();
        const incoming = json.data || [];
        setReviewsList((prev) => [...prev, ...incoming]);
        setReviewPage(nextPage);
        setReviewHasMore(Boolean(json.hasMore));
        if (json.total !== undefined) setReviewTotal(json.total);
      }
    } catch (err) {
      console.error("Failed to load more reviews:", err);
    } finally {
      setLoadingMoreReviews(false);
    }
  };

  const [showLeadModal, setShowLeadModal] = useState(false);

  const handleEnquireClick = () => {
    setShowLeadModal(true);
  };

  const handleOpenReviewModal = () => {
    if (!session?.user) {
      openAuthModal({ mode: 'login' });
      return;
    }
    setShowReview(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!session?.user) {
      setShowReview(false);
      openAuthModal({ mode: 'login' });
      toast.warning("Please log in with your account to submit a review.");
      return;
    }

    const reviewerName = (newReview.name?.trim()) || (session.user.name || 'Verified Student').trim();
    if (!reviewerName) {
      toast.error("Please enter your name.");
      return;
    }
    if (!newReview.comment.trim()) {
      toast.error("Please enter your review feedback.");
      return;
    }

    try {
      setSubmittingReview(true);
      const apiBase = getApiBaseUrl();
      const token = getAuthToken(session);
      const targetId = institute?._id || slug;

      // Email is strictly locked to authenticated user's email
      const payload = {
        name: reviewerName,
        email: session.user.email,
        rating: Number(newReview.rating) || 5,
        comment: newReview.comment.trim(),
      };

      const res = await fetch(`${apiBase}/institutes/${targetId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        setShowReview(false);
        openAuthModal({ mode: 'login' });
        toast.warning("Please log in to submit your review.");
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to submit review');
      }

      const createdReview = json.data;
      setReviewsList((prev) => [createdReview, ...prev.filter((r) => (r._id || r.id) !== createdReview._id)]);
      setReviewTotal((prev) => prev + 1);

      // Recalculate average rating
      setReviewsList((current) => {
        const totalScore = current.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
        const avg = current.length > 0 ? totalScore / current.length : 5;
        setReviewAvgRating(Number(avg.toFixed(1)));
        return current;
      });

      setNewReview({
        name: session?.user?.name || '',
        email: session?.user?.email || '',
        rating: 5,
        comment: '',
      });
      setShowReview(false);
      toast.success("Thank you! Your review has been submitted successfully.");
    } catch (err) {
      console.error("Review submission error:", err);
      toast.error(err.message || "Failed to submit review. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!confirm("Are you sure you want to delete this review?")) return;
    try {
      setDeletingReviewId(reviewId);
      const apiBase = getApiBaseUrl();
      const token = getAuthToken(session);
      const res = await fetch(`${apiBase}/institute-reviews/${reviewId}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (res.ok) {
        setReviewsList((prev) => prev.filter((r) => (r._id || r.id) !== reviewId));
        setReviewTotal((prev) => Math.max(0, prev - 1));
        toast.success("Review deleted successfully.");
      } else {
        const json = await res.json();
        toast.error(json.message || "Could not delete review");
      }
    } catch (err) {
      console.error("Delete review error:", err);
      toast.error("Failed to delete review");
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handleVisitWebsiteClick = (e) => {
    e.preventDefault();
    const url = institute?.website || "https://educationmasters.in";
    const targetUrl = url.startsWith("http") ? url : `https://${url}`;
    setSelectedWebsiteUrl(targetUrl);
    setShowWebsiteConfirm(true);
  };

  const handleShareClick = () => {
    if (typeof window !== "undefined") {
      if (navigator.share) {
        navigator.share({
          title: institute?.name || "Institute Profile",
          url: window.location.href,
        }).catch(() => { });
      } else {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  const RatingStars = ({ rating = 5 }) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={14}
          className={rating >= i ? "fill-amber-400 text-amber-400" : "text-gray-300"}
        />
      ))}
    </div>
  );

  // Collect all gallery images: cover first, followed by media items, fallback to logo
  const allGalleryImages = useMemo(() => {
    if (!institute) return [];
    const list = [];
    if (institute.cover) {
      const src = getImageUrl(institute.cover);
      if (src && !list.includes(src)) list.push(src);
    }
    if (Array.isArray(institute.media) && institute.media.length > 0) {
      institute.media.forEach((item) => {
        const raw = typeof item === 'object' && item ? (item.file || item.url || item.path || item.img_url) : item;
        if (raw) {
          const src = getImageUrl(raw);
          if (src && !list.includes(src)) list.push(src);
        }
      });
    }
    if (list.length === 0 && institute.logo) {
      const src = getImageUrl(institute.logo);
      if (src && !list.includes(src)) list.push(src);
    }
    return list;
  }, [institute]);

  const openLightbox = (index = 0) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const nextLightbox = (e) => {
    e?.stopPropagation?.();
    setLightboxIndex((prev) => (prev + 1) % (allGalleryImages.length || 1));
  };
  const prevLightbox = (e) => {
    e?.stopPropagation?.();
    setLightboxIndex((prev) => (prev - 1 + (allGalleryImages.length || 1)) % (allGalleryImages.length || 1));
  };

  useEffect(() => {
    if (lightboxIndex === null || !allGalleryImages.length) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextLightbox();
      if (e.key === 'ArrowLeft') prevLightbox();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [lightboxIndex, allGalleryImages.length]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F7] flex flex-col">
        <Header />
        <main className="flex-1 max-w-[1240px] w-full mx-auto p-4 py-8">
          <div className="bg-white rounded-md border border-gray-200 p-6 animate-pulse space-y-4">
            <div className="h-32 bg-slate-200 rounded-md" />
            <div className="h-6 bg-slate-200 rounded w-1/3" />
            <div className="h-4 bg-slate-200 rounded w-1/2" />
            <div className="h-48 bg-slate-200 rounded mt-6" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !institute) {
    return (
      <div className="min-h-screen bg-[#F8F7F7] flex flex-col">
        <Header />
        <main className="flex-1 max-w-[1240px] w-full mx-auto p-4 py-16 text-center">
          <div className="bg-white rounded-md border border-gray-200 p-12 max-w-lg mx-auto shadow-xs">
            <School className="w-16 h-16 text-slate-300 mx-auto mb-3" />
            <h1 className="text-xl font-bold text-slate-900 mb-2">Institute Not Found</h1>
            <p className="text-sm text-slate-500 mb-6">
              The institute profile you are looking for may have been moved or is currently unavailable.
            </p>
            <Link
              href="/institutes"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-md text-sm font-semibold hover:bg-blue-700 transition"
            >
              Browse All Institutes
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const rawPath = institute.cover || institute.logo;
  const imageSrc = getImageUrl(rawPath, null);
  const displayCity = institute.city || institute.district?.name || 'India';
  const displayState = typeof institute.state === 'object' ? institute.state?.name : institute.state || '';
  const rawPhone = institute.phone || "";
  const cleanPhone = rawPhone.replace(/\D/g, "");
  const canShowNumber = canInstituteShowNumber(institute);

  // Real review calculations (no static dummy values)
  const hasReviews = reviewTotal > 0 || reviewsList.length > 0;
  const averageRating = reviewAvgRating !== null
    ? reviewAvgRating
    : hasReviews && reviewsList.length > 0
      ? (reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / reviewsList.length)
      : null;

  // ================= COMPREHENSIVE STRUCTURED DATA SCHEMAS (ORGANIZATION, RATING, FAQ, BREADCRUMB) =================
  const instituteSchemas = useMemo(() => {
    if (!institute) return null;

    const SITE_URL = 'https://educationmasters.in';
    const canonicalUrl = `${SITE_URL}/institute/${slug}`;
    const logoUrl = institute.logo ? getImageUrl(institute.logo) : (institute.cover ? getImageUrl(institute.cover) : `${SITE_URL}/logo.png`);
    const primaryImg = imageSrc || logoUrl;

    // 1. Organizational Schema (EducationalOrganization + LocalBusiness for Google Local Pack & SERP Knowledge Panel)
    const orgSchema = {
      '@type': ['EducationalOrganization', 'LocalBusiness'],
      '@id': `${canonicalUrl}#organization`,
      name: institute.name,
      url: canonicalUrl,
      logo: logoUrl,
      image: allGalleryImages.length > 0 ? allGalleryImages : [primaryImg],
      description: stripHtmlToPlainText(
        institute.about ||
        institute.description ||
        `${institute.name} is a premier educational coaching and training institute located in ${displayCity}, ${displayState}, offering professional courses, test series, and competitive exam preparation.`
      ),
      telephone: rawPhone || undefined,
      email: institute.email || undefined,
      address: {
        '@type': 'PostalAddress',
        streetAddress: institute.address || undefined,
        addressLocality: displayCity,
        addressRegion: displayState,
        addressCountry: 'IN',
        postalCode: institute.pincode || undefined,
      },
      priceRange: '₹₹',
      currenciesAccepted: 'INR',
      paymentAccepted: Array.isArray(institute.paymentMode) && institute.paymentMode.length > 0
        ? institute.paymentMode.join(', ')
        : 'Cash, UPI, Debit Card, Credit Card, Net Banking',
    };

    // Social Links & Official Website (sameAs)
    const sameAsList = [];
    if (institute.website && typeof institute.website === 'string' && institute.website.startsWith('http')) {
      sameAsList.push(institute.website);
    }
    if (institute.socialLinks && typeof institute.socialLinks === 'object') {
      Object.values(institute.socialLinks).forEach((link) => {
        if (typeof link === 'string' && link.startsWith('http') && !sameAsList.includes(link)) {
          sameAsList.push(link);
        }
      });
    }
    if (sameAsList.length > 0) {
      orgSchema.sameAs = sameAsList;
    }

    // Operating Hours Specification
    const hoursSpec = [];
    if (institute.openingHours && typeof institute.openingHours === 'object') {
      DAYS.forEach((day) => {
        const sched = getDaySchedule(institute.openingHours, day);
        if (sched.enabled && sched.time) {
          if (sched.time.toLowerCase().includes('24 hour')) {
            hoursSpec.push({
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: day,
              opens: '00:00',
              closes: '23:59',
            });
          } else if (sched.time.includes('–') || sched.time.includes('-')) {
            const parts = sched.time.split(/[–-]/).map((p) => p.trim());
            if (parts.length === 2) {
              const open24 = convertTo24Hour(parts[0]) || '08:30';
              const close24 = convertTo24Hour(parts[1]) || '20:30';
              hoursSpec.push({
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: day,
                opens: open24,
                closes: close24,
              });
            }
          }
        }
      });
    }
    if (hoursSpec.length > 0) {
      orgSchema.openingHoursSpecification = hoursSpec;
    }

    // Course Catalog (hasOfferCatalog)
    if (Array.isArray(institute.courses) && institute.courses.length > 0) {
      orgSchema.hasOfferCatalog = {
        '@type': 'OfferCatalog',
        name: 'Coaching Programs & Courses',
        itemListElement: institute.courses.slice(0, 20).map((c) => {
          const cName = typeof c === 'object' && c ? c.name : String(c);
          return {
            '@type': 'Course',
            name: cName,
            description: typeof c === 'object' && c?.description
              ? stripHtmlToPlainText(c.description)
              : `${cName} coaching and classroom preparation program at ${institute.name}`,
            provider: {
              '@type': 'EducationalOrganization',
              name: institute.name,
              sameAs: canonicalUrl,
            },
          };
        }),
      };
    }

    // 2. Rating & Review Schema (AggregateRating + Individual Student Reviews)
    const effectiveReviewCount = Math.max(
      Number(reviewTotal) || 0,
      reviewsList.length,
      Number(institute.reviews_count) || 0
    );

    const effectiveAvgRating = Number(
      averageRating !== null && averageRating !== undefined
        ? averageRating
        : institute.rating || 5
    );

    if (effectiveReviewCount > 0) {
      orgSchema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: effectiveAvgRating.toFixed(1),
        bestRating: '5',
        worstRating: '1',
        ratingCount: effectiveReviewCount,
        reviewCount: effectiveReviewCount,
      };

      if (reviewsList.length > 0) {
        orgSchema.review = reviewsList.slice(0, 10).map((r) => ({
          '@type': 'Review',
          author: {
            '@type': 'Person',
            name: r.name || 'Verified Student',
          },
          datePublished: r.createdAt
            ? new Date(r.createdAt).toISOString().split('T')[0]
            : new Date().toISOString().split('T')[0],
          reviewRating: {
            '@type': 'Rating',
            ratingValue: String(r.rating || 5),
            bestRating: '5',
            worstRating: '1',
          },
          reviewBody: r.comment || r.content || `Great coaching institute with experienced faculty at ${institute.name}.`,
        }));
      }
    }

    // 3. FAQ Schema (FAQPage with custom institute FAQs or intelligent fallback questions)
    const customFaqs = (Array.isArray(institute.faqs) ? institute.faqs : []).filter(
      (f) => f && (f.question?.trim() || f.answer?.trim())
    );

    const allFaqs = customFaqs.length > 0 ? customFaqs : [
      {
        question: `What courses are offered by ${institute.name}?`,
        answer: Array.isArray(institute.courses) && institute.courses.length > 0
          ? `${institute.name} offers specialized coaching and training programs for ${institute.courses.map((c) => (typeof c === 'object' ? c.name : c)).slice(0, 6).join(', ')} with experienced faculty, mock tests, and comprehensive study notes.`
          : `${institute.name} provides coaching classes, test series, and study batches for competitive exams and skill training in ${displayCity}.`,
      },
      {
        question: `Where is ${institute.name} located?`,
        answer: `${institute.name} is located at ${institute.address ? `${institute.address}, ` : ''}${displayCity}, ${displayState}, India.`,
      },
      {
        question: `How can I contact ${institute.name} for admission inquiries?`,
        answer: `You can contact ${institute.name} by calling ${rawPhone || 'the admissions contact number'}, sending an email to ${institute.email || 'info@educationmasters.in'}, or by submitting the online enquiry form on Education Masters.`,
      },
      {
        question: `What are the operating hours of ${institute.name}?`,
        answer: `Operating hours for ${institute.name} are typically Monday to Saturday from 08:30 AM to 08:30 PM.`,
      },
      {
        question: `Does ${institute.name} offer demo classes or study materials?`,
        answer: `Yes, ${institute.name} provides demo counseling sessions for prospective students along with well-structured study notes, doubt sessions, and periodic practice mock tests.`,
      },
    ];

    const faqSchema = {
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: allFaqs.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.answer,
        },
      })),
    };

    // 4. BreadcrumbList Schema
    const breadcrumbSchema = {
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Institutes',
          item: `${SITE_URL}/institutes`,
        },
        ...(displayState
          ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: `${displayState} Institutes`,
              item: `${SITE_URL}/institutes?state=${encodeURIComponent(displayState)}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: institute.name,
              item: canonicalUrl,
            },
          ]
          : [
            {
              '@type': 'ListItem',
              position: 3,
              name: institute.name,
              item: canonicalUrl,
            },
          ]),
      ],
    };

    return {
      '@context': 'https://schema.org',
      '@graph': [
        orgSchema,
        faqSchema,
        breadcrumbSchema,
      ],
    };
  }, [institute, reviewsList, reviewTotal, averageRating, slug, imageSrc, displayCity, displayState, allGalleryImages, rawPhone]);

  return (
    <>
      {/* ================= STRUCTURED DATA SCHEMAS (ORGANIZATIONAL, RATING, FAQ & BREADCRUMB) ================= */}
      {instituteSchemas && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(instituteSchemas) }}
        />
      )}

      <Header />

      {/* ================= ADMIN PREVIEW MODE BANNER ================= */}
      {institute && !['publish', 'published', 'active'].includes(String(institute.status || 'publish').toLowerCase().trim()) && (
        <aside
          aria-label="Admin Preview Mode Banner"
          className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-slate-950 px-4 py-2.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-3 border-b border-amber-600 shadow-md sticky top-0 z-50 select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="bg-slate-950 text-amber-300 text-[10px] uppercase font-black px-2 py-0.5 rounded tracking-wider shrink-0 shadow-xs">
              Preview Mode
            </span>
            <span className="truncate">
              This Institute profile is currently <strong className="uppercase underline decoration-slate-900/40">{institute.status || 'Pending'}</strong>. Only logged-in portal staff can view this preview. It is hidden from the public and excluded from search indexing.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono font-bold bg-slate-950/10 px-2 py-0.5 rounded border border-slate-950/15">
              robots: noindex, nofollow
            </span>
          </div>
        </aside>
      )}

      <div className="bg-[#F8F7F7] min-h-screen pt-0 pb-6">
        <div className="max-w-[1240px] mx-auto bg-white rounded-md border border-gray-200 shadow-xs p-3 md:p-4 overflow-x-hidden">

          {/* ================= FULL-WIDTH TOP HEADER BANNER ================= */}
          <div className="-mx-3 -mt-3 md:-mx-4 md:-mt-4 mb-3 p-[6px] bg-white overflow-hidden rounded-t-md border-b border-gray-200 w-[calc(100%+24px)] md:w-[calc(100%+32px)]">
            <DynamicAdSlot
              slotKey="institute_profile_top_leaderboard"
              dimensions="728 x 90"
              formatName="Institute Profile Leaderboard Banner"
              minHeight="90px"
              className="max-w-[728px] mx-auto w-full"
            />
          </div>

          {/* ================= BREADCRUMBS ================= */}
          <div className="mb-3 flex items-center gap-1.5 text-xs text-gray-500 font-medium">
            <Link href="/" className="hover:text-blue-600">Home</Link>
            <span>/</span>
            <Link href="/institutes" className="hover:text-blue-600">Institutes</Link>
            <span>/</span>
            <span className="text-gray-900 font-bold line-clamp-1">{institute.name}</span>
          </div>

          {/* ================= DESKTOP HOSTEL-STYLE HEADER ================= */}
          <div className="hidden lg:flex gap-4 items-start pb-4 border-b border-gray-200 mb-5">
            {/* Institute Thumbnail Logo / Cover */}
            <div className="w-48 h-36 rounded-sm bg-slate-100 overflow-hidden flex-shrink-0 relative">
              {imageSrc ? (
                <img
                  src={imageSrc}
                  className="w-full h-full object-cover"
                  alt={institute.name}
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-3 bg-slate-800 text-white select-none">
                  <School className="w-8 h-8 text-blue-400 mb-1" />
                  <span className="text-xs font-bold uppercase text-center line-clamp-1">
                    {institute.name}
                  </span>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-semibold text-gray-900 leading-tight">
                  {institute.name}
                </h1>
                <span className="bg-indigo-50 text-indigo-700 text-[11px] font-semibold px-2 py-0.5 rounded-sm border border-indigo-100 uppercase">
                  {institute.category || 'Coaching Institute'}
                </span>
                <span className="bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2 py-0.5 rounded-sm border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 size={13} className="text-emerald-600" />
                  Verified
                </span>
              </div>

              {/* Real Rating or Write Review CTA */}
              <div className="flex items-center gap-2">
                {hasReviews ? (
                  <div className="flex items-center gap-2">
                    <span className="text-white text-xs px-2 py-0.5 rounded-sm font-bold bg-emerald-600">
                      {averageRating.toFixed(1)} ★
                    </span>
                    <RatingStars rating={averageRating} />
                    <span className="text-xs text-gray-600 font-medium">
                      ({reviewsList.length} {reviewsList.length === 1 ? 'Review' : 'Reviews'})
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenReviewModal}
                    className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-semibold cursor-pointer py-0.5"
                  >
                    <Star size={13} className="text-amber-400 fill-amber-400" />
                    <span>Be the first to rate &amp; review</span>
                  </button>
                )}
              </div>

              {/* Address */}
              <div className="flex flex-wrap items-center gap-3 text-xs md:text-sm text-gray-700 font-medium">
                <div className="flex items-center gap-1 text-gray-600">
                  <MapPin size={14} className="text-rose-500 flex-shrink-0" />
                  <span>{institute.address || `${displayCity}, ${displayState}`}</span>
                </div>
              </div>

              {/* Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {/* Contact Action: Show Number ONLY for paid institutes; Enquire Now for free institutes */}
                {canShowNumber ? (
                  Boolean(rawPhone) && (
                    shownumber ? (
                      <a
                        href={`tel:${cleanPhone}`}
                        title="Click to Call"
                        className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-xs md:text-sm font-semibold rounded-md shadow-xs flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Phone size={16} />
                        <span>{institute.phone}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setshownumber(true)}
                        className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-xs md:text-sm font-bold rounded-md shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Phone size={16} />
                        <span>Show Number</span>
                      </button>
                    )
                  )
                ) : (
                  <button
                    type="button"
                    onClick={handleEnquireClick}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs md:text-sm font-bold rounded-md shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <MessageSquare size={16} />
                    <span>Enquire Now</span>
                  </button>
                )}

                {/* WhatsApp button */}
                <button
                  type="button"
                  onClick={() => {
                    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                      `Hi, I am inquiring about courses at ${institute.name}`
                    )}`;
                    window.open(waUrl, "_blank");
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs md:text-sm font-semibold rounded-md shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <WhatsAppIcon size={16} /> WhatsApp
                </button>

                {/* Share button */}
                <button
                  type="button"
                  className="bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 px-4 py-2 text-xs md:text-sm font-semibold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                  onClick={handleShareClick}
                >
                  <Share2 size={16} className="text-gray-600" />
                  {copied ? "Link Copied!" : "Share"}
                </button>

                {/* Write Review button */}
                <button
                  type="button"
                  onClick={handleOpenReviewModal}
                  className="bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 px-4 py-2 text-xs md:text-sm font-bold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Star size={16} className="text-amber-500 fill-amber-400" /> Write Review
                </button>

                {/* Claim Ownership Button */}
                <button
                  type="button"
                  onClick={() => {
                    setClaimSuccess(false);
                    setClaimError('');
                    setShowClaimModal(true);
                  }}
                  className="bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 px-3.5 py-2 text-xs md:text-sm font-bold rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ml-auto"
                >
                  <ShieldCheck size={16} className="text-amber-600" />
                  <span>Claim Profile</span>
                </button>
              </div>
            </div>
          </div>

          {/* ================= MOBILE HOSTEL-STYLE HEADER ================= */}
          <section className="lg:hidden mb-5 pb-4 border-b border-gray-200">
            <div className="space-y-3">
              <div
                onClick={() => (allGalleryImages.length > 0 ? openLightbox(0) : null)}
                className="relative h-[280px] sm:h-[340px] rounded-sm overflow-hidden bg-slate-900 shadow-xs cursor-pointer group"
              >
                {(allGalleryImages.length > 0 || imageSrc) ? (
                  <>
                    <img
                      src={allGalleryImages[0] || imageSrc}
                      alt={institute.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {allGalleryImages.length > 1 && (
                      <div className="absolute bottom-3 right-3 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-semibold text-white shadow-lg border border-white/20 flex items-center gap-1.5 pointer-events-none">
                        <Camera size={13} className="text-blue-300" />
                        <span>1 / {allGalleryImages.length} Photos</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800 text-white">
                    <School className="w-12 h-12 text-blue-400 mb-2" />
                    <span className="text-sm font-bold">{institute.name}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <h2 className="text-lg font-semibold text-gray-900 leading-snug">
                  {institute.name}
                </h2>

                <div className="flex items-start gap-1.5 text-xs text-gray-600 font-medium">
                  <MapPin size={14} className="text-rose-500 flex-shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{institute.address || `${displayCity}, ${displayState}`}</span>
                </div>

                <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-gray-900 pt-0.5">
                  <span className="bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-sm text-[11px] border border-indigo-100 uppercase">
                    {institute.category || 'Coaching Institute'}
                  </span>

                  {hasReviews ? (
                    <div className="flex items-center gap-1.5">
                      <span className="bg-emerald-600 text-white font-bold px-1.5 py-0.5 rounded-sm text-[11px]">
                        {averageRating.toFixed(1)} ★
                      </span>
                      <span className="text-gray-600 font-medium text-xs">
                        {reviewsList.length} {reviewsList.length === 1 ? 'Review' : 'Reviews'}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenReviewModal}
                      className="text-blue-600 font-semibold text-xs hover:underline"
                    >
                      Leave first review
                    </button>
                  )}
                </div>

                {/* Operating Hours dropdown */}
                <div className="pt-1">
                  <BusinessHoursToggle openingHours={institute.openingHours} />
                </div>

                {/* Mobile Action Buttons (Show Number / Enquire Now, WhatsApp, Website) */}
                <div className="flex items-center gap-2 pt-3">
                  {canShowNumber ? (
                    shownumber ? (
                      <a
                        href={`tel:${cleanPhone}`}
                        className="flex-1 bg-orange-500 text-white font-extrabold text-xs h-10 rounded-md flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                      >
                        <Phone size={15} /> {institute.phone}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setshownumber(true)}
                        className="flex-1 border border-orange-500 text-orange-600 hover:bg-orange-50 font-extrabold text-xs h-10 rounded-md flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                      >
                        <Phone size={15} /> SHOW NUMBER
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleEnquireClick}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs h-10 rounded-md flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                    >
                      <MessageSquare size={15} /> ENQUIRE NOW
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                        `Hi, I am inquiring about courses at ${institute.name}`
                      )}`;
                      window.open(waUrl, "_blank");
                    }}
                    className="flex-1 border border-emerald-500 text-emerald-600 hover:bg-emerald-50 font-extrabold text-xs h-10 rounded-md flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <WhatsAppIcon size={16} /> WHATSAPP
                  </button>
                </div>

                {/* Mobile Claim Institute Banner */}
                <div className="pt-2 flex items-center justify-between text-xs border-t border-gray-100">
                  <span className="text-gray-500 text-[11px]">Are you the director or manager?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setClaimSuccess(false);
                      setClaimError('');
                      setShowClaimModal(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[11px] cursor-pointer transition-colors"
                  >
                    <ShieldCheck size={13} className="text-amber-600" />
                    <span>Claim Profile</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ================= MULTI-IMAGE FULL-WIDTH MOSAIC (> 1 images) ================= */}
          {allGalleryImages.length > 1 && (
            <div className="mb-6 hidden sm:block w-full overflow-hidden">
              <InstituteGalleryMosaic
                images={allGalleryImages}
                instituteName={institute.name}
                onOpenLightbox={openLightbox}
              />
            </div>
          )}

          {/* ================= MAIN 2-COLUMN GRID ================= */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">

            {/* ================= LEFT COLUMN ================= */}
            <div className="lg:col-span-8 min-w-0 space-y-4">

              {/* Single Image Banner (Left Column so Quick Information card comes to the top on right) */}
              {allGalleryImages.length === 1 && (
                <div
                  onClick={() => openLightbox(0)}
                  className="w-full rounded-sm overflow-hidden relative hidden sm:block h-[340px] sm:h-[400px] md:h-[440px] lg:h-[460px] bg-slate-900 group cursor-pointer"
                >
                  <img
                    src={allGalleryImages[0]}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-500"
                    alt={institute.name}
                  />
                </div>
              )}

              {/* ABOUT INSTITUTE */}
              <AboutInstituteSection
                aboutHtml={institute.about}
                fallbackText={`${institute.name} is one of the premier coaching academies in ${displayCity}, dedicated to providing top-quality education, structured test series, and comprehensive guidance for students aiming for competitive examinations.`}
                instituteName={institute.name}
              />

              {/* COURSES OFFERED */}
              {institute.courses && institute.courses.length > 0 && (
                <Section title="Courses Offered">
                  <CoursesList courses={institute.courses} instituteName={institute.name} />
                </Section>
              )}

              {/* FACILITIES */}
              <Section title="Facilities">
                <FacilitiesList items={institute.facilities} instituteName={institute.name} />
              </Section>

              {/* PAYMENT MODES */}
              <Section title="Payment Modes">
                <PaymentModesList modes={institute.paymentMode} instituteName={institute.name} />
              </Section>

              {/* CAMPUS VIDEO TOUR */}
              {Boolean(institute.video) && (
                <VideoTourSection videoUrl={institute.video} instituteName={institute.name} />
              )}

              {/* STUDENT REVIEWS & RATINGS (BOXED) */}
              <div className="mt-5 mb-2 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
                <div className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-slate-50 via-white to-amber-50/35 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-500 border border-amber-200/80 flex items-center justify-center shrink-0">
                      <Star size={16} className="fill-amber-400" />
                    </span>
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-wide truncate">
                      Student Reviews &amp; Ratings
                    </h2>
                  </div>

                  {hasReviews && reviewsList.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full border border-amber-200/80 shrink-0">
                      <Star size={11} className="fill-amber-400 text-amber-500" />
                      <span>{(averageRating || 5.0).toFixed(1)}</span>
                      <span className="text-amber-300">•</span>
                      <span>
                        {reviewTotal || reviewsList.length} {(reviewTotal || reviewsList.length) === 1 ? 'Review' : 'Reviews'}
                      </span>
                    </span>
                  )}
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {hasReviews && reviewsList.length > 0 ? (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-amber-50/75 via-amber-50/35 to-white border border-amber-200/80 rounded-xl p-4">
                        <div className="flex items-center gap-3.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-none">
                              {(averageRating || 5.0).toFixed(1)}
                            </span>
                            <span className="text-xs font-semibold text-slate-400">/ 5</span>
                          </div>
                          <span className="hidden sm:block h-8 w-px bg-amber-200/80" aria-hidden="true" />
                          <div>
                            <RatingStars rating={averageRating || 5} />
                            <p className="text-xs text-slate-600 font-medium mt-1">
                              Based on {reviewTotal || reviewsList.length} verified student review{(reviewTotal || reviewsList.length) === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleOpenReviewModal}
                          className="inline-flex items-center justify-center gap-1.5 bg-[#0b63b6] hover:bg-[#094e91] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl transition-colors shadow-xs cursor-pointer shrink-0"
                        >
                          <Star size={14} className="fill-white" />
                          <span>Write a Review</span>
                        </button>
                      </div>

                      {/* Reviews Container Box */}
                      <div className="bg-slate-50/70 border border-slate-200/75 rounded-xl p-3 sm:p-3.5">
                        <div className="space-y-3 max-h-[460px] overflow-y-auto pr-0.5">
                          {reviewsList.map((rev, revIdx) => {
                            const revId = rev._id || rev.id;
                            const isAuthor =
                              session?.user &&
                              rev.user &&
                              ((typeof rev.user === 'object' ? rev.user._id : rev.user) === session.user._id ||
                                rev.email === session.user.email);
                            const isStaff = ['superadmin', 'admin', 'editor', 'moderator'].includes(
                              (session?.user?.role || '').toLowerCase()
                            );
                            const canDelete = isAuthor || isStaff;

                            return (
                              <div
                                key={revId || `review-${revIdx}`}
                                className="bg-white hover:border-blue-200/90 border border-slate-200/90 rounded-xl p-4 space-y-2.5 transition-all shadow-2xs group"
                              >
                                <div className="flex items-start justify-between gap-2.5">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0b63b6] to-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                                      {(rev.name || 'S')[0].toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-bold text-xs sm:text-sm text-slate-900 truncate">{rev.name}</span>
                                        {rev.is_verified && (
                                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full border border-emerald-200">
                                            <CheckCircle2 size={10} className="text-emerald-600" />
                                            Verified
                                          </span>
                                        )}
                                      </div>
                                      <span className="text-[11px] text-slate-400 block mt-0.5">
                                        {rev.createdAt
                                          ? new Date(rev.createdAt).toLocaleDateString('en-IN', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                          })
                                          : rev.date || 'Recently'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <div className="inline-flex items-center bg-amber-50/90 border border-amber-200/70 px-2 py-1 rounded-full">
                                      <RatingStars rating={rev.rating} />
                                    </div>
                                    {canDelete && (
                                      <button
                                        type="button"
                                        disabled={deletingReviewId === revId}
                                        onClick={() => handleDeleteReview(revId)}
                                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all cursor-pointer"
                                        title="Delete review"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-0.5 border-t border-slate-100 break-words">
                                  {rev.comment}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Load More Reviews Button */}
                      {reviewHasMore && (
                        <button
                          type="button"
                          disabled={loadingMoreReviews}
                          onClick={handleLoadMoreReviews}
                          className="w-full py-2.5 px-3 border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          {loadingMoreReviews ? (
                            <>
                              <RefreshCw size={13} className="animate-spin text-blue-600" />
                              <span>Loading more reviews...</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown size={14} />
                              <span>Load More Reviews ({reviewsList.length} of {reviewTotal})</span>
                            </>
                          )}
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="bg-slate-50/80 border border-slate-200/80 rounded-xl p-6 text-center space-y-3">
                      <div className="w-11 h-11 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-500 shadow-2xs">
                        <Star size={21} className="fill-amber-400" />
                      </div>
                      <div className="max-w-md mx-auto">
                        <h4 className="text-sm font-bold text-slate-900">No Reviews Submitted Yet</h4>
                        <p className="text-xs text-slate-500 leading-relaxed mt-1">
                          Have you attended classes or mock tests at <span className="font-semibold text-slate-700">{institute.name}</span>? Share your experience to guide other students and aspirants.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenReviewModal}
                        className="inline-flex items-center justify-center gap-1.5 bg-[#0b63b6] hover:bg-[#094e91] text-white font-bold text-xs sm:text-sm py-2.5 px-6 rounded-xl transition-colors shadow-xs cursor-pointer"
                      >
                        <Star size={14} className="fill-white" />
                        <span>Write First Review</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* LOCATION & DIRECTIONS */}
              {/* {Boolean(institute.gmap) && (
                <MapLocationSection
                  gmap={institute.gmap}
                  address={institute.address}
                  instituteName={institute.name}
                />
              )} */}

              {/* FREQUENTLY ASKED QUESTIONS (FAQS) */}
              {Boolean(institute.faqs && Array.isArray(institute.faqs) && institute.faqs.length > 0) && (
                <InstituteFaqSection faqs={institute.faqs} instituteName={institute.name} />
              )}

              {/* RECENT POSTS SECTION (LEFT COLUMN - ONLY 5 POSTS) */}
              {/* <RecentPostsSection posts={recentPosts} limit={5} /> */}

            </div>

            {/* ================= RIGHT COLUMN ================= */}
            <div className="lg:col-span-4 min-w-0 space-y-4">

              {/* QUICK INFORMATION CARD */}
              <QuickInformationCard institute={institute} />


              {/* USEFUL INFORMATION CARD (RIGHT COLUMN) */}
              <UsefulInformationSection />

              {/* SIMILAR INSTITUTES CARD */}
              {similarInstitutes.length > 0 && (
                <div className="bg-white rounded-md border border-gray-200 shadow-xs p-3.5 space-y-3">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900 uppercase tracking-wider">
                      <School size={16} className="text-blue-600" />
                      <span>Similar Institutes</span>
                    </div>
                    <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">
                      {similarInstitutes.length} Centers
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {similarInstitutes.map((sim) => (
                      <Link
                        key={sim._id}
                        href={`/institute/${sim.slug || sim._id}`}
                        className="flex items-center gap-3 p-2 rounded-md border border-gray-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all group"
                      >
                        <div className="w-12 h-12 rounded-md bg-slate-100 overflow-hidden flex-shrink-0 border border-gray-200">
                          <img
                            src={getImageUrl(sim.cover || sim.logo, '/logo.webp')}
                            alt={sim.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-gray-900 group-hover:text-blue-600 line-clamp-1">
                            {sim.name}
                          </h4>
                          <p className="text-[11px] text-gray-500 truncate flex items-center gap-1 mt-0.5">
                            <MapPin size={11} className="text-rose-500" />
                            <span>{sim.city || displayCity}</span>
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* WHITE-THEMED SPONSORED AD CARD */}
              {/* <div
                onClick={() => setShowEnquirePopup(true)}
                className="hidden lg:flex bg-white rounded-md border border-gray-200 shadow-xs p-5 sm:p-6 cursor-pointer hover:border-blue-300 hover:shadow-md transition group min-h-[300px] flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-700 uppercase tracking-wider">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse" />
                      <span>Sponsored Advisory</span>
                    </div>
                    <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-100">
                      Admissions 2026–27
                    </span>
                  </div>

                  <div className="text-center py-2 space-y-2.5">
                    <div className="h-12 w-12 mx-auto rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-2xs group-hover:scale-110 transition-transform">
                      <GraduationCap size={24} />
                    </div>
                    <h4 className="text-sm sm:text-base font-extrabold text-gray-900 leading-snug">
                      Looking for Top Coaching Hubs &amp; Batches?
                    </h4>
                    <p className="text-xs text-gray-500 font-medium leading-relaxed px-1">
                      Get 100% Free Counseling &amp; Verified Course Guidance from Education Masters Experts.
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[10px] font-bold text-gray-600">
                      <span className="bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Verified Academies</span>
                      <span className="bg-gray-100 px-2 py-0.5 rounded border border-gray-200">Free Consultation</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs py-2.5 rounded-md shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>ENQUIRE NOW</span>
                  <ExternalLink size={14} />
                </button>
              </div> */}

            </div>
          </div>

        </div>
      </div>

      <Footer />

      {/* ================= MODALS ================= */}
      {/* External Website Redirect Modal */}
      <WebsiteRedirectModal
        url={selectedWebsiteUrl}
        isOpen={showWebsiteConfirm}
        onClose={() => setShowWebsiteConfirm(false)}
      />



      {/* Write Review Modal */}
      {showReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4 relative">
            <button
              onClick={() => setShowReview(false)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full cursor-pointer"
            >
              <X size={18} />
            </button>

            {!session?.user ? (
              /* A user cannot review without login */
              <div className="text-center py-2 space-y-4">
                <div className="w-14 h-14 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto text-blue-600 shadow-2xs">
                  <ShieldCheck size={28} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-gray-900">
                    Sign In Required to Review
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed max-w-sm mx-auto">
                    To maintain genuine, authentic feedback and prevent spam, student reviews can only be posted by verified registered users.
                  </p>
                </div>

                <div className="bg-blue-50/70 border border-blue-200/80 rounded-xl p-3 text-left flex items-start gap-2.5">
                  <Sparkles size={16} className="text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-blue-900 leading-relaxed">
                    Once signed in, your review will be published with an official <span className="font-semibold text-emerald-700">Verified Student</span> badge for <strong className="text-blue-950">{institute.name}</strong>.
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowReview(false);
                      openAuthModal({ mode: 'login' });
                    }}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Login to Write Review</span>
                    <ArrowRight size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowReview(false);
                      openAuthModal({ mode: 'register' });
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2 px-4 rounded-xl transition-colors cursor-pointer"
                  >
                    Don't have an account? Register Now
                  </button>
                </div>
              </div>
            ) : (
              /* Authenticated review form */
              <>
                <h3 className="text-base font-bold text-gray-900">
                  Write a Review for {institute.name}
                </h3>

                <form onSubmit={handleReviewSubmit} className="space-y-3.5 pt-1">
                  {/* Authenticated user identity card - Email is LOCKED and cannot be changed here */}
                  <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <ShieldCheck size={14} className="text-emerald-600" />
                        Reviewer Account
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                        <CheckCircle2 size={11} className="text-emerald-600" />
                        Verified Student
                      </span>
                    </div>

                    {/* Name & Locked Email fields */}
                    <div className="space-y-2 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Your Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Your name"
                          value={newReview.name}
                          onChange={(e) => setNewReview((prev) => ({ ...prev, name: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          required
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-semibold text-slate-600">
                            Account Email <span className="text-[10px] font-normal text-slate-400">(Verified &amp; Locked)</span>
                          </label>
                          <span className="text-[10px] text-slate-400 font-medium flex items-center gap-0.5">
                            <Lock size={10} /> Locked
                          </span>
                        </div>
                        <div className="w-full px-3 py-2 bg-slate-100/90 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 flex items-center justify-between gap-2 select-all">
                          <span className="truncate">{session.user.email}</span>
                          {/* <span className="text-[10px] bg-slate-200 text-slate-600 font-sans font-semibold px-1.5 py-0.5 rounded shrink-0">
                            Read Only
                          </span> */}
                        </div>
                      </div>
                    </div>

                    {/* Email change trigger: opens the login popup */}
                    <div className="pt-1.5 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-200/80">
                      <span>Want to post with another email?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowReview(false);
                          openAuthModal({ mode: 'login' });
                        }}
                        className="text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer flex items-center gap-1 text-[11px]"
                      >
                        <span>Switch Account</span>
                        <ArrowRight size={11} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Your Rating <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setNewReview((prev) => ({ ...prev, rating: num }))}
                            className="p-1 cursor-pointer transition-transform hover:scale-110"
                          >
                            <Star
                              size={24}
                              className={
                                newReview.rating >= num
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-gray-300 hover:text-amber-200'
                              }
                            />
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        {newReview.rating === 5
                          ? '5.0 - Excellent'
                          : newReview.rating === 4
                            ? '4.0 - Very Good'
                            : newReview.rating === 3
                              ? '3.0 - Good'
                              : newReview.rating === 2
                                ? '2.0 - Fair'
                                : '1.0 - Poor'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Review Details <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Share your experience regarding classes, faculty, notes, doubt clearing, and campus infrastructure..."
                      value={newReview.comment}
                      onChange={(e) => setNewReview((prev) => ({ ...prev, comment: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs py-2.5 rounded-lg shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {submittingReview ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" />
                        <span>Submitting Review...</span>
                      </>
                    ) : (
                      <span>Submit Student Review</span>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Direct Admission Lead Modal */}
      <InstituteLeadModal
        isOpen={showLeadModal}
        onClose={() => setShowLeadModal(false)}
        institute={institute}
        onSuccess={() => setShowThankYou(true)}
      />

      {/* Thank You Modal */}
      {showThankYou && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in zoom-in-95 duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 text-center space-y-5 shadow-2xl border border-gray-200 relative">
            <button
              type="button"
              onClick={() => setShowThankYou(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            <div className="w-16 h-16 bg-gradient-to-tr from-emerald-500 to-teal-400 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
              <CheckCircle2 size={32} />
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
                <span>Enquiry Registered</span>
              </div>
              <h3 className="text-xl font-black text-slate-900 leading-tight">
                Thank You for Registering!
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-blue-600 line-clamp-1" title={institute.name}>
                {institute.name}
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              Your registration is complete and your direct admission enquiry has been recorded for{' '}
              <span className="font-bold text-slate-900">{institute.name}</span>. An official admission counselor will get in touch with you shortly with batch schedules and fee structures.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                <Phone size={12} className="text-blue-600" /> Direct Callback
              </span>
              <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                <ShieldCheck size={12} className="text-emerald-600" /> Verified Institute
              </span>
              <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                <Sparkles size={12} className="text-amber-500" /> 100% Free
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowThankYou(false)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm py-3 rounded-xl transition shadow-sm hover:shadow cursor-pointer"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      )}

      {/* ================= CLAIM INSTITUTE OWNERSHIP MODAL ================= */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-gray-200 space-y-4 relative text-left">
            <button
              type="button"
              onClick={() => setShowClaimModal(false)}
              className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-gray-700 rounded-full cursor-pointer"
            >
              <X size={18} />
            </button>

            {claimSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 size={30} className="stroke-[2.5]" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-black text-slate-900">
                    Ownership Claim Submitted!
                  </h3>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                    Thank you, <strong>{claimForm.name}</strong>. Your verification claim for <strong>{institute.name}</strong> has been logged. Our administrative team will verify your credentials and send portal access to <strong>{claimForm.email}</strong> within 24 hours.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowClaimModal(false);
                    setClaimSuccess(false);
                  }}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition cursor-pointer shadow-xs"
                >
                  Done &amp; Return to Profile
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900">
                      Claim Ownership of {institute.name}
                    </h3>
                    <p className="text-xs text-amber-700 font-semibold">
                      Official institute director &amp; manager verification
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 text-xs text-amber-950 leading-relaxed">
                  Are you the owner, founder, director, or authorized manager of this coaching institute? Verify your credentials below to access admission lead inquiries, update course fees, and edit faculty.
                </div>

                {claimError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                    {claimError}
                  </div>
                )}

                <form onSubmit={handleClaimSubmit} className="space-y-3 pt-1 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Dr. Rajesh Sharma"
                        value={claimForm.name}
                        onChange={(e) => setClaimForm(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl outline-none focus:border-blue-600 text-slate-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Designation / Role *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Director, Branch Head"
                        value={claimForm.designation}
                        onChange={(e) => setClaimForm(prev => ({ ...prev, designation: e.target.value }))}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl outline-none focus:border-blue-600 text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Official Mobile Number *</label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 9811223344"
                        value={claimForm.phone}
                        onChange={(e) => setClaimForm(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl outline-none focus:border-blue-600 text-slate-900"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Official Email Address *</label>
                      <input
                        type="email"
                        required
                        placeholder="e.g. director@apexacademy.in"
                        value={claimForm.email}
                        onChange={(e) => setClaimForm(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl outline-none focus:border-blue-600 text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Verification Note / Proof of Ownership (Optional)</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. I am the founder of this coaching institute and require admin portal access..."
                      value={claimForm.proofNote}
                      onChange={(e) => setClaimForm(prev => ({ ...prev, proofNote: e.target.value }))}
                      className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl outline-none focus:border-blue-600 resize-none text-slate-900"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowClaimModal(false)}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={claimSubmitting}
                      className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs cursor-pointer transition shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {claimSubmitting && <span className="animate-spin">⏳</span>}
                      <span>{claimSubmitting ? 'Submitting Claim...' : 'Submit Ownership Claim ↗'}</span>
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Photo Gallery Lightbox Modal */}
      <GalleryLightboxModal
        isOpen={lightboxIndex !== null}
        images={allGalleryImages}
        currentIndex={lightboxIndex || 0}
        institute={institute}
        instituteName={institute.name}
        averageRating={averageRating}
        reviewTotal={reviewTotal}
        onClose={closeLightbox}
        onNext={nextLightbox}
        onPrev={prevLightbox}
        onSelectIndex={(idx) => setLightboxIndex(idx)}
        onEnquire={handleEnquireClick}
        onOpenReview={handleOpenReviewModal}
        onShare={handleShareClick}
      />
    </>
  );
}
