'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { X, CheckCircle2, Loader2, ChevronDown, Search, Check } from 'lucide-react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useAuthModal } from '@/context/AuthModalContext';
import { getBackendUrl } from '../utils/api';

const DEFAULT_INTEREST_OPTIONS = [
  'NDA',
  'Police',
  'Group C',
  'State PCS',
  'UPSC',
  'SSC',
  'Bank',
  'Railway',
  'B.Ed.',
];

export default function SubscriberPopup() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { openAuthModal } = useAuthModal();

  const [isOpen, setIsOpen] = useState(false);
  const [departments, setDepartments] = useState(DEFAULT_INTEREST_OPTIONS);
  const [loadingDepartments, setLoadingDepartments] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    email: '',
    interest: '',
  });
  const [agreed, setAgreed] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);

  // Professional Searchable Dropdown States & Floating Positioning
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [interestSearch, setInterestSearch] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState({
    top: 0,
    bottom: 0,
    left: 0,
    width: 0,
    maxHeight: 280,
    openUpwards: true,
  });
  const dropdownRef = useRef(null);
  const dropdownMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  // Calculate coordinates to float outside/above the popup card without covering bottom buttons
  const updateDropdownPosition = useCallback(() => {
    if (!dropdownRef.current) return;
    const rect = dropdownRef.current.getBoundingClientRect();
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;

    // Prefer opening upwards so bottom buttons (Terms checkbox & Subscribe CTA) remain visible
    const openUpwards = spaceAbove >= 200 || spaceAbove >= spaceBelow;
    const availableHeight = openUpwards ? spaceAbove - 16 : spaceBelow - 16;
    const maxHeight = Math.max(180, Math.min(320, availableHeight));

    setDropdownPosition({
      top: rect.bottom + 6,
      bottom: window.innerHeight - rect.top + 6,
      left: rect.left,
      width: rect.width,
      maxHeight,
      openUpwards,
    });
  }, []);

  const toggleDropdown = () => {
    if (!isDropdownOpen) {
      updateDropdownPosition();
      setIsDropdownOpen(true);
    } else {
      setIsDropdownOpen(false);
    }
  };

  // Filter departments by search query
  const filteredDepartments = useMemo(() => {
    if (!interestSearch.trim()) return departments;
    const q = interestSearch.toLowerCase().trim();
    return departments.filter((d) => d.toLowerCase().includes(q));
  }, [departments, interestSearch]);

  const handleSelectInterest = (value) => {
    setFormData((prev) => ({ ...prev, interest: value }));
    setIsDropdownOpen(false);
    setInterestSearch('');
    if (errorMsg) setErrorMsg('');
  };

  // Close floating dropdown on outside click, window resize, or scroll
  useEffect(() => {
    if (!isDropdownOpen) return;

    updateDropdownPosition();

    const handleOutsideClick = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        dropdownMenuRef.current &&
        !dropdownMenuRef.current.contains(e.target)
      ) {
        setIsDropdownOpen(false);
      }
    };

    const handleReposition = () => {
      updateDropdownPosition();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isDropdownOpen, updateDropdownPosition]);

  // Fetch dynamic departments from Backend Jobs Departments API (/apis/v1/departments?all=true)
  useEffect(() => {
    let isMounted = true;
    const fetchDepartments = async () => {
      try {
        setLoadingDepartments(true);
        const baseUrl = getBackendUrl();
        const res = await fetch(`${baseUrl}/apis/v1/departments?all=true`);
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];
          const deptNames = list
            .map((d) => (typeof d === 'string' ? d.trim() : d.name?.trim()))
            .filter((name) => Boolean(name) && name.length > 0);

          if (isMounted && deptNames.length > 0) {
            // Remove duplicates and sort alphabetically
            const uniqueDepts = Array.from(new Set(deptNames)).sort((a, b) =>
              a.localeCompare(b, undefined, { sensitivity: 'base' })
            );
            setDepartments(uniqueDepts);
          }
        }
      } catch (err) {
        console.warn('SubscriberPopup: Could not load departments from API, using defaults:', err.message);
      } finally {
        if (isMounted) setLoadingDepartments(false);
      }
    };

    fetchDepartments();
    return () => {
      isMounted = false;
    };
  }, []);

  // Tracking ref: once shown on the page, it will not re-trigger until the user refreshes
  const hasShownRef = useRef(false);

  // Check if subscriber is already saved permanently
  const checkIsSubscribed = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('em_newsletter_subscribed') === 'true';
  }, []);

  // Close popup handler
  const handleClose = useCallback(() => {
    setIsOpen(false);
    setIsDropdownOpen(false);
    setInterestSearch('');
    setErrorMsg('');
  }, []);

  // "No thanks, Signup Already/Later!" dismiss handler:
  // If not logged in, close this popup and open registration modal; if logged in, just close.
  const handleDismiss = useCallback(() => {
    handleClose();
    const isLoggedIn = status === 'authenticated' || Boolean(session?.user);
    if (!isLoggedIn) {
      openAuthModal({ mode: 'register' });
    }
  }, [handleClose, status, session, openAuthModal]);

  // =========================================================================
  // POPUP TRIGGER: Show after 40% scroll on Homepage
  // Only triggers once per page load; only opens a second time if user refreshes
  // =========================================================================
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    // Only active on home page ('/') and not on admin or login routes
    const isHomePage = pathname === '/';
    if (!isHomePage) return undefined;

    if (checkIsSubscribed() || hasShownRef.current) return undefined;

    const handleScroll = (event) => {
      if (hasShownRef.current || checkIsSubscribed()) return;

      const docEl = document.documentElement;
      const scrollingEl = document.scrollingElement || docEl;
      const docScrollHeight = Math.max(
        scrollingEl?.scrollHeight || 0,
        docEl.scrollHeight || 0,
        document.body?.scrollHeight || 0
      );
      const docScrollable = docScrollHeight - window.innerHeight;
      const docScrollTop =
        window.scrollY || scrollingEl?.scrollTop || docEl.scrollTop || document.body?.scrollTop || 0;

      let ratio = docScrollable > 0 ? docScrollTop / docScrollable : 0;

      // Also support any inner scroll container (e.g. if CSS overflow traps page scrolling)
      const target = event?.target;
      if (
        ratio < 0.4 &&
        target &&
        target !== document &&
        target !== window &&
        typeof target.scrollHeight === 'number' &&
        typeof target.clientHeight === 'number' &&
        target.scrollHeight > target.clientHeight + 50
      ) {
        const targetScrollable = target.scrollHeight - target.clientHeight;
        if (targetScrollable > 0) {
          ratio = Math.max(ratio, target.scrollTop / targetScrollable);
        }
      }

      if (ratio >= 0.4) {
        hasShownRef.current = true;
        setIsOpen(true);
        window.removeEventListener('scroll', handleScroll, true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [pathname, checkIsSubscribed]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isDropdownOpen) {
          setIsDropdownOpen(false);
        } else if (isOpen && !submitting) {
          handleClose();
        }
      }
    };
    if (isOpen || isDropdownOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isDropdownOpen, submitting, handleClose]);

  // Field change handler
  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === 'whatsapp') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg('');
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = formData.name.trim();
    const cleanPhone = formData.whatsapp.trim();
    const cleanEmail = formData.email.trim().toLowerCase();

    // Validations
    if (!cleanName || cleanName.length < 2) {
      setErrorMsg('Please enter your full name (at least 2 letters).');
      return;
    }
    if (!cleanPhone || cleanPhone.length !== 10) {
      setErrorMsg('Please enter a valid 10-digit WhatsApp number.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!cleanEmail || !emailRegex.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!agreed) {
      setErrorMsg('Please accept the Terms & Conditions to subscribe.');
      return;
    }

    setSubmitting(true);

    try {
      const baseUrl = getBackendUrl();
      const res = await fetch(`${baseUrl}/apis/v1/subscribers/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: cleanName,
          whatsapp: cleanPhone,
          phone: cleanPhone,
          email: cleanEmail,
          interest: formData.interest || 'All Updates (GK, Jobs, Exams)',
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSuccess(true);
        try {
          localStorage.setItem('em_newsletter_subscribed', 'true');
          // Ignore private mode storage restrictions
        }
        catch (err) {

        }

        // Auto close after 2.8 seconds
        setTimeout(() => {
          handleClose();
        }, 2800);
      } else {
        setErrorMsg(
          data.message || 'Could not complete subscription. Please verify your details.'
        );
      }
    } catch (err) {
      console.error('Subscription error:', err);
      setErrorMsg('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscriber-modal-title"
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-[2px] animate-in fade-in duration-200"
    >
      {/* Background click overlay */}
      <button
        type="button"
        onClick={submitting ? undefined : handleClose}
        tabIndex={-1}
        className="fixed inset-0 w-full h-full cursor-default bg-transparent border-0 outline-none p-0"
        aria-label="Close modal overlay"
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-[620px] bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col sm:flex-row border border-slate-200/90 animate-in zoom-in-95 duration-200 max-h-[94vh]">
        {/* =================================================================== */}
        {/* LEFT COLUMN: ROCKET BLAST-OFF ARTWORK                               */}
        {/* =================================================================== */}
        <div className="sm:w-[220px] md:w-[240px] bg-[#7eb3ea] relative shrink-0 overflow-hidden flex flex-col items-center justify-end select-none h-28 sm:h-auto min-h-[110px] sm:min-h-[440px]">
          <svg
            viewBox="0 0 240 440"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMax slice"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Background Sky */}
            <rect width="240" height="440" fill="#7eb3ea" />

            {/* Soft Floating Sky Clouds */}
            <path
              d="M15 80C15 72 21.5 65 29.5 65C31.5 65 33.5 65.5 35 66.2C38 59.8 44.5 55.5 52 55.5C62.5 55.5 70.5 63.8 70.5 74C70.5 75 70.4 76 70.2 76.8C73 78 75 80.8 75 84C75 88.5 71.5 92 67 92H22.5C18.4 92 15 88.6 15 84.5V80Z"
              fill="white"
              fillOpacity="0.5"
            />
            <path
              d="M160 135C160 127 166.5 120.5 174.5 120.5C176.5 120.5 178.4 121 180 121.8C183 115.3 189.5 111 197 111C207 111 215 119 215 129C215 130 214.9 130.9 214.7 131.8C217.8 133 220 136 220 139.5C220 144.2 216.2 148 211.5 148H167C163.1 148 160 144.9 160 141V135Z"
              fill="white"
              fillOpacity="0.4"
            />

            {/* ============================================================= */}
            {/* ROCKET THRUST & FLAMES                                         */}
            {/* ============================================================= */}
            {/* Outer Orange Flame Tongue */}
            <path
              d="M108 245C106 265 104 290 120 325C136 290 134 265 132 245Z"
              fill="#ff6200"
            />
            {/* Inner Yellow Core Flame */}
            <path
              d="M112 245C111 260 112 280 120 300C128 280 129 260 128 245Z"
              fill="#facc15"
            />

            {/* ============================================================= */}
            {/* ROCKET BODY & FINS                                             */}
            {/* ============================================================= */}
            {/* Left Stabilizer Wing (Dark Navy) */}
            <path
              d="M104 210C104 210 86 215 78 244C76 250 81 257 88 254C97 251 104 238 104 225V210Z"
              fill="#0f172a"
            />
            {/* Right Stabilizer Wing (Dark Navy) */}
            <path
              d="M136 210C136 210 154 215 162 244C164 250 159 257 152 254C143 251 136 238 136 225V210Z"
              fill="#0f172a"
            />

            {/* Main Rocket White Fuselage */}
            <path
              d="M104 140C104 112 113 90 120 85C127 90 136 112 136 140V234C136 239 131 242 126 242H114C109 242 104 239 104 234V140Z"
              fill="#ffffff"
            />

            {/* Rocket Nose Cone (Vibrant Red) */}
            <path
              d="M104 140C104 112 113 90 120 85C127 90 136 112 136 140C128 143 112 143 104 140Z"
              fill="#ea2424"
            />

            {/* Rocket Engine Nozzle (Dark Slate) */}
            <rect x="112" y="242" width="16" height="5" rx="1" fill="#334155" />

            {/* Porthole Cockpit Window */}
            <circle cx="120" cy="162" r="12" fill="#0f172a" />
            <circle cx="120" cy="162" r="9.5" fill="#0284c7" />
            {/* Glass Glint Highlight */}
            <path
              d="M115 156C117 154 121 154 124 156C122 156 118 158 115 160V156Z"
              fill="#e0f2fe"
            />

            {/* ============================================================= */}
            {/* BILLOWING EXHAUST SMOKE CLOUDS AT BOTTOM (LAYERED)             */}
            {/* ============================================================= */}
            {/* Back Slate Smoke Cloud Bank */}
            <circle cx="35" cy="385" r="48" fill="#cbd5e1" />
            <circle cx="90" cy="360" r="54" fill="#cbd5e1" />
            <circle cx="155" cy="355" r="56" fill="#cbd5e1" />
            <circle cx="210" cy="380" r="50" fill="#cbd5e1" />

            {/* Mid Pale-Gray Smoke Cloud Bank */}
            <circle cx="15" cy="405" r="42" fill="#e2e8f0" />
            <circle cx="65" cy="385" r="48" fill="#f1f5f9" />
            <circle cx="120" cy="375" r="52" fill="#f8fafc" />
            <circle cx="178" cy="385" r="48" fill="#f8fafc" />
            <circle cx="230" cy="405" r="42" fill="#e2e8f0" />

            {/* Front Pure White Smoke Bank */}
            <circle cx="45" cy="415" r="45" fill="#ffffff" />
            <circle cx="98" cy="405" r="48" fill="#ffffff" />
            <circle cx="148" cy="405" r="48" fill="#ffffff" />
            <circle cx="198" cy="415" r="45" fill="#ffffff" />
            <rect x="0" y="415" width="240" height="25" fill="#ffffff" />
          </svg>
        </div>

        {/* =================================================================== */}
        {/* RIGHT COLUMN: SUBSCRIPTION FORM                                    */}
        {/* =================================================================== */}
        <div className="flex-1 p-5 sm:p-7 relative flex flex-col justify-between overflow-y-auto">
          {/* Close Button 'X' */}
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-full transition cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>

          {success ? (
            /* ================= SUCCESS STATE ================= */
            <div className="py-8 px-2 flex flex-col items-center justify-center text-center space-y-3 animate-in fade-in zoom-in-95">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-xs">
                <CheckCircle2 size={32} />
              </div>
              <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                You&rsquo;re Subscribed!
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-sm">
                Thank you, <span className="font-semibold text-slate-900">{formData.name || 'Student'}</span>! You will now receive verified exam alerts, articles, and MCQ updates on your WhatsApp &amp; Email.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm rounded-lg transition shadow-xs cursor-pointer"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : (
            /* ================= SUBSCRIPTION FORM ================= */
            <div>
              {/* Header Titles */}
              <div className="pr-6">
                <h2
                  id="subscriber-modal-title"
                  className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight leading-tight"
                >
                  Subscribe now
                  <span className="block mt-0.5">
                    for <span className="text-[#f25c05]">Latest Updates</span>
                  </span>
                </h2>
                <p className="text-xs sm:text-[13px] text-slate-600 mt-1 mb-3.5 sm:mb-4">
                  Articles, Jobs, MCQ and many more!
                </p>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div className="mb-3 px-3 py-2 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg animate-in fade-in">
                  {errorMsg}
                </div>
              )}

              {/* Input Fields */}
              <form onSubmit={handleSubmit} className="space-y-2.5">
                {/* 1. Name */}
                <div>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                  />
                </div>

                {/* 2. WhatsApp Number */}
                <div>
                  <input
                    type="tel"
                    name="whatsapp"
                    value={formData.whatsapp}
                    onChange={handleChange}
                    placeholder="Enter your WhatsApp no."
                    maxLength={10}
                    className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                  />
                </div>

                {/* 3. Email */}
                <div>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    className="w-full text-xs sm:text-sm bg-white border border-slate-300 rounded-md px-3 py-2 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                  />
                </div>

                {/* 4. Professional Searchable Category / Interest Dropdown */}
                <div ref={dropdownRef} className="relative">
                  {/* Trigger Button */}
                  <button
                    type="button"
                    onClick={toggleDropdown}
                    className={`w-full text-xs sm:text-sm bg-white border rounded-md px-3 py-2 text-left flex items-center justify-between transition shadow-2xs cursor-pointer ${isDropdownOpen
                      ? 'border-blue-500 ring-1 ring-blue-500 text-slate-900'
                      : 'border-slate-300 hover:border-slate-400 text-slate-800'
                      }`}
                    aria-haspopup="listbox"
                    aria-expanded={isDropdownOpen}
                  >
                    <span
                      className={`truncate pr-2 ${formData.interest ? 'font-medium text-slate-900' : 'text-slate-400'
                        }`}
                    >
                      {formData.interest ||
                        (loadingDepartments ? 'Loading interests...' : 'Choose Your Interest...')}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0 ml-1">
                      {formData.interest && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectInterest('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              handleSelectInterest('');
                            }
                          }}
                          className="p-0.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 cursor-pointer"
                          title="Clear selection"
                        >
                          <X size={13} />
                        </span>
                      )}
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-blue-600' : 'text-slate-400'
                          }`}
                      />
                    </div>
                  </button>

                  {/* Dropdown Menu Floating Portal (renders outside popup card, opens upwards above buttons) */}
                  {isDropdownOpen && typeof document !== 'undefined' && createPortal(
                    <div
                      ref={dropdownMenuRef}
                      style={{
                        position: 'fixed',
                        left: `${dropdownPosition.left}px`,
                        width: `${dropdownPosition.width}px`,
                        ...(dropdownPosition.openUpwards
                          ? { bottom: `${dropdownPosition.bottom}px` }
                          : { top: `${dropdownPosition.top}px` }),
                        zIndex: 999999,
                      }}
                      className="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col"
                    >
                      {/* Search Input Bar */}
                      <div className="p-2 border-b border-slate-100 bg-slate-50/90 shrink-0">
                        <div className="relative">
                          <Search
                            size={14}
                            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                          />
                          <input
                            ref={searchInputRef}
                            type="text"
                            value={interestSearch}
                            onChange={(e) => setInterestSearch(e.target.value)}
                            placeholder="Search exam or department..."
                            className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                          />
                          {interestSearch && (
                            <button
                              type="button"
                              onClick={() => setInterestSearch('')}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                              title="Clear search"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>

                        {/* Fast Pick Popular Badges (when search query is empty) */}
                        {!interestSearch && (
                          <div className="pt-2 flex items-center gap-1 flex-wrap">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mr-0.5">
                              Top:
                            </span>
                            {['UPSC', 'SSC', 'Bank', 'Railway', 'Police', 'NDA'].map((popular) => (
                              <button
                                key={popular}
                                type="button"
                                onClick={() => handleSelectInterest(popular)}
                                className={`text-[10.5px] px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${formData.interest === popular
                                  ? 'bg-blue-600 text-white shadow-2xs'
                                  : 'bg-slate-200/80 hover:bg-blue-100 text-slate-700 hover:text-blue-700'
                                  }`}
                              >
                                {popular}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Filtered Scrollable List */}
                      <div
                        style={{ maxHeight: `${Math.max(120, dropdownPosition.maxHeight - 90)}px` }}
                        className="overflow-y-auto divide-y divide-slate-50 py-1"
                      >
                        {filteredDepartments.length === 0 ? (
                          <div className="py-5 px-3 text-center">
                            <p className="text-xs text-slate-500">
                              No departments matching &ldquo;{interestSearch}&rdquo;
                            </p>
                            <button
                              type="button"
                              onClick={() => handleSelectInterest(interestSearch.trim())}
                              className="mt-1.5 text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
                            >
                              Select &ldquo;{interestSearch.trim()}&rdquo; anyway
                            </button>
                          </div>
                        ) : (
                          filteredDepartments.map((dept) => {
                            const isSelected = formData.interest === dept;
                            return (
                              <button
                                key={dept}
                                type="button"
                                onClick={() => handleSelectInterest(dept)}
                                className={`w-full text-left px-3 py-2 text-xs sm:text-[13px] flex items-center justify-between transition cursor-pointer ${isSelected
                                  ? 'bg-blue-50 text-blue-700 font-semibold'
                                  : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                                  }`}
                              >
                                <span className="truncate pr-2">{dept}</span>
                                {isSelected && (
                                  <Check size={14} className="text-blue-600 shrink-0 ml-1" />
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>

                      {/* Footer Info Counter */}
                      <div className="px-3 py-1 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between shrink-0">
                        <span>{filteredDepartments.length} available</span>
                        <span className="font-mono text-[9px] uppercase text-slate-400">
                          Scroll for full list
                        </span>
                      </div>
                    </div>,
                    document.body
                  )}
                </div>

                {/* 5. Terms & Conditions Checkbox */}
                <div className="pt-0.5">
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      className="rounded text-green-600 focus:ring-green-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span>
                      I accept the{' '}
                      <Link
                        href="/terms-of-service"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-blue-600 hover:text-blue-700"
                      >
                        Terms &amp; Conditions
                      </Link>
                    </span>
                  </label>
                </div>

                {/* 6. Green CTA Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 py-2.5 bg-[#22c55e] hover:bg-[#16a34a] active:scale-[0.99] text-white font-bold text-sm sm:text-base rounded-lg shadow-xs hover:shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-white" />
                      <span>Subscribing...</span>
                    </>
                  ) : (
                    <span>Subscribe today!</span>
                  )}
                </button>

                {/* 7. Dismiss Link */}
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="text-xs sm:text-sm text-blue-600 hover:text-blue-800 hover:underline font-normal cursor-pointer"
                  >
                    No thanks, Signup Already/Later!
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
