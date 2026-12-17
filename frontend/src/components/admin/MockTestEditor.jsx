'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowLeft,
  Settings,
  BookOpen,
  Search,
  Filter,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  FileSpreadsheet,
  Layers,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Sparkles,
  HelpCircle,
  FileCheck,
} from 'lucide-react';
import JoditEditorWrapper from './JoditEditorWrapper';
import MockTestSectionalQuestionBank from './MockTestSectionalQuestionBank';
import MockTestExcelImportModal from './MockTestExcelImportModal';
import { getAuthToken, clearAuthToken } from '@/utils/auth';
import { slugify } from '@/utils/slug';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

const API_BASE = BACKEND_URL;

function SearchableFilterSelect({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Search...',
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const selectedOption = options.find((o) => String(o.value) === String(value)) || options[0];

  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const q = searchTerm.toLowerCase().trim();
    return options.filter((o) => (o.label || '').toLowerCase().includes(q));
  }, [options, searchTerm]);

  return (
    <div className="relative" ref={containerRef}>
      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">{label}</label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
            setSearchTerm('');
          }
        }}
        className={`w-full p-1.5 text-xs bg-white border border-slate-300 rounded text-slate-700 flex items-center justify-between gap-1 text-left outline-none transition-colors ${
          disabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : 'hover:border-slate-400 focus:border-[#2271b1]'
        } ${value && value !== 'all' ? 'border-blue-400 bg-blue-50/20 font-medium' : ''}`}
      >
        <span className="truncate flex-1">
          {selectedOption ? selectedOption.label : `All ${label}s`}
        </span>
        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {value && value !== 'all' && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange('all');
              }}
              className="hover:text-red-500 p-0.5 rounded"
              title="Clear selection"
            >
              <X size={12} />
            </span>
          )}
          <ChevronDown size={13} className={`transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {isOpen && !disabled && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 overflow-hidden text-xs">
          <div className="p-1.5 border-b border-slate-100 bg-slate-50 flex items-center gap-1.5">
            <Search size={12} className="text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={placeholder}
              className="w-full bg-transparent text-xs text-slate-700 outline-none placeholder:text-slate-400 py-0.5"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X size={11} />
              </button>
            )}
          </div>

          <div className="max-h-52 overflow-y-auto divide-y divide-slate-50">
            {filteredOptions.length === 0 ? (
              <div className="py-3 px-2 text-center text-slate-400 text-[11px]">
                No matching options
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchTerm('');
                    }}
                    className={`w-full px-2.5 py-1.5 text-left text-xs flex items-center justify-between gap-1 transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-[#2271b1] font-bold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isSelected && <Check size={12} className="text-[#2271b1] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MockTestEditor({ seriesId, initialTest = null, isEdit = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: sessionStatus } = useSession();

  const paramTab = searchParams.get('tab');
  const initialTab =
    paramTab === 'mock_questions' || paramTab === 'sectional' || isEdit
      ? 'mock_questions'
      : 'settings';
  const [activeTab, setActiveTab] = useState(initialTab); // 'settings' | 'mock_questions'
  const [dedicatedCount, setDedicatedCount] = useState(
    initialTest?.mock_questions?.length || initialTest?.total_questions || 0
  );

  const [saving, setSaving] = useState(false);
  const [serverMessage, setServerMessage] = useState(null);

  // Input Refs for smooth error scrolling & focus
  const titleRef = useRef(null);
  const slugRef = useRef(null);
  const durationRef = useRef(null);
  const totalMarksRef = useRef(null);

  // Series details
  const [series, setSeries] = useState(null);

  // Test Details Form State
  const [formData, setFormData] = useState({
    title: initialTest?.title || '',
    slug: initialTest?.slug || '',
    test_type: initialTest?.test_type || 'full_length',
    is_paid: initialTest?.is_paid !== undefined ? Boolean(initialTest.is_paid) : true,
    duration_minutes: initialTest?.duration_minutes || 60,
    total_marks: initialTest?.total_marks || 100,
    pass_marks: initialTest?.pass_marks || 35,
    negative_marking: initialTest?.negative_marking !== undefined ? initialTest.negative_marking : 0.25,
    marks_per_question: initialTest?.marks_per_question || 1,
    target_questions: initialTest?.target_questions || 100,
    medium: initialTest?.medium || 'Bilingual',
    instructions: initialTest?.instructions || `<h4>General Instructions:</h4>
<ul>
  <li>The clock will be set at the server. The countdown timer at the top right corner of the screen will display the remaining time available for you to complete the examination.</li>
  <li>Each correct answer carries 1 mark (or specified marks).</li>
  <li>Negative marking will be applicable for wrong answers as indicated.</li>
  <li>Do not refresh the page during the test.</li>
</ul>`,
    status: initialTest?.status || 'Published',
    order: initialTest?.order || 0,
    seo: {
      allow_indexing: initialTest?.seo?.allow_indexing ?? true,
      meta_title: initialTest?.seo?.meta_title || '',
      meta_keywords: initialTest?.seo?.meta_keywords || '',
      meta_description: initialTest?.seo?.meta_description || '',
    },
  });

  const [formErrors, setFormErrors] = useState({});

  // Calculated total marks based on allocated/target questions and marks per question
  const calculatedMarks = useMemo(() => {
    const qCount = dedicatedCount > 0 ? dedicatedCount : (Number(formData.target_questions) || 100);
    const marksPerQ = Number(formData.marks_per_question) || 1;
    return qCount * marksPerQ;
  }, [dedicatedCount, formData.target_questions, formData.marks_per_question]);

  // Sync state whenever initialTest changes/loads
  useEffect(() => {
    if (initialTest) {
      setFormData({
        title: initialTest.title || '',
        slug: initialTest.slug || '',
        test_type: initialTest.test_type || 'full_length',
        is_paid: initialTest.is_paid !== undefined ? Boolean(initialTest.is_paid) : true,
        duration_minutes: initialTest.duration_minutes || 60,
        total_marks: initialTest.total_marks || 100,
        pass_marks: initialTest.pass_marks || 35,
        negative_marking: initialTest.negative_marking !== undefined ? initialTest.negative_marking : 0.25,
        marks_per_question: initialTest.marks_per_question || 1,
        target_questions: initialTest.target_questions || 100,
        medium: initialTest.medium || 'Bilingual',
        instructions: initialTest.instructions || '',
        status: initialTest.status || 'Published',
        order: initialTest.order || 0,
        seo: {
          allow_indexing: initialTest?.seo?.allow_indexing ?? true,
          meta_title: initialTest?.seo?.meta_title || '',
          meta_keywords: initialTest?.seo?.meta_keywords || '',
          meta_description: initialTest?.seo?.meta_description || '',
        },
      });
    }
  }, [initialTest]);

  // Fetch series details
  useEffect(() => {
    if (sessionStatus === 'loading') return;
    const fetchMeta = async () => {
      try {
        const token = getAuthToken(session);
        const headers = {
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
        if (seriesId) {
          const res = await fetch(`${API_BASE}/apis/v1/mock-test-series/${seriesId}`, {
            cache: 'no-store',
            headers,
          });
          const data = await res.json();
          if (data.success) setSeries(data.data);
        }
      } catch (err) {
        console.error('Error fetching series meta:', err);
      }
    };
    fetchMeta();
  }, [seriesId, session, sessionStatus]);

  // Submit Test Save
  const handleSaveTest = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setServerMessage(null);

    const errors = {};
    let firstErrorRef = null;

    if (!formData.title?.trim()) {
      errors.title = 'Test title is required';
      firstErrorRef = titleRef;
    }
    if (!formData.slug?.trim()) {
      errors.slug = 'Valid URL slug is required';
      firstErrorRef = firstErrorRef || slugRef;
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      if (activeTab !== 'settings') setActiveTab('settings');
      setTimeout(() => {
        if (firstErrorRef?.current) {
          firstErrorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          firstErrorRef.current.focus();
        }
      }, 50);
      setServerMessage({ type: 'error', text: 'Please fill in required fields in the Test Settings tab.' });
      return;
    }

    try {
      setSaving(true);
      const token = getAuthToken(session);

      const finalSeriesId = seriesId || initialTest?.series?._id || initialTest?.series;

      const payload = {
        ...formData,
        series: finalSeriesId,
        title: formData.title.trim(),
        slug: slugify(formData.slug),
        instructions: cleanHtmlContent(formData.instructions || ''),
        target_questions: Number(formData.target_questions) || 100,
        total_marks: Number(formData.total_marks) || 100,
        total_questions: dedicatedCount > 0 ? dedicatedCount : (initialTest?.total_questions || undefined),
        seo: {
          allow_indexing: formData.seo?.allow_indexing ?? true,
          meta_title: stripHtmlToPlainText(formData.seo?.meta_title || formData.title.trim()),
          meta_keywords: stripHtmlToPlainText(formData.seo?.meta_keywords || ''),
          meta_description: stripHtmlToPlainText(formData.seo?.meta_description || ''),
        },
      };

      const url = isEdit
        ? `${API_BASE}/apis/v1/mock-tests/${initialTest._id}`
        : `${API_BASE}/apis/v1/mock-tests`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        const msg = isEdit ? 'Test updated and questions synced successfully.' : 'Test created and questions allocated successfully.';
        setServerMessage({
          type: 'success',
          text: msg,
        });
        toast.success(msg);
        setTimeout(() => {
          router.push(`/edu-admin/mock-tests/${seriesId}/tests`);
        }, 800);
      } else {
        if (data.errors) {
          setFormErrors(data.errors);
          if (activeTab !== 'settings') setActiveTab('settings');
          setTimeout(() => {
            if (data.errors.slug && slugRef.current) {
              slugRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
              slugRef.current.focus();
            } else if (data.errors.title && titleRef.current) {
              titleRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
              titleRef.current.focus();
            }
          }, 50);
        }
        const errMsg =
          res.status === 401
            ? `${data.message || 'Authentication failed.'} Please sign out and log in again on this backend.`
            : data.message || 'Failed to save mock test.';
        if (res.status === 401) {
          clearAuthToken();
        }
        setServerMessage({ type: 'error', text: errMsg, requiresRelogin: res.status === 401 });
        toast.error(errMsg);
      }
    } catch (err) {
      console.error('Save test error:', err);
      const errMsg = 'Network error occurred while saving test.';
      setServerMessage({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 w-full font-sans text-slate-800 pb-24">
      {/* Toast Alert */}
      {serverMessage && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2.5 border animate-in slide-in-from-top-2 ${
            serverMessage.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {serverMessage.type === 'error' ? (
            <AlertCircle size={15} className="text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
          )}
          <span>{serverMessage.text}</span>
          {serverMessage.requiresRelogin && (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/edu-login' })}
              className="ml-1 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold cursor-pointer shrink-0"
            >
              Re-login Now
            </button>
          )}
          <button
            type="button"
            onClick={() => setServerMessage(null)}
            className="text-slate-400 hover:text-slate-700 font-bold ml-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:px-6 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/edu-admin/mock-tests/${seriesId}/tests`}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 text-slate-700 hover:text-[#2271b1] border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shadow-2xs group"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform text-slate-500 group-hover:text-[#2271b1]" />
            <span>Back to Series Tests</span>
          </Link>

          <div className="h-5 w-[1px] bg-slate-200 hidden sm:block" />

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>{isEdit ? 'Edit Mock Test' : 'Create New Mock Test'}</span>
            </h1>
            <p className="text-[11px] text-slate-500 truncate max-w-md">
              Series: <span className="font-semibold text-slate-700">{series?.title || 'Mock Series'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <Link
            href={`/edu-admin/mock-tests/${seriesId}/tests`}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-2xs cursor-pointer"
          >
            Cancel
          </Link>

          <button
            type="button"
            onClick={handleSaveTest}
            disabled={saving}
            className="px-5 py-2 bg-[#2271b1] hover:bg-[#135e96] active:bg-[#0a4b78] disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-2xs hover:shadow-xs cursor-pointer flex items-center gap-2"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            <span>{isEdit ? 'Save Changes' : 'Create & Save Test'}</span>
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-6 pt-3 rounded-t-2xl shadow-2xs overflow-x-auto custom-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'settings'
              ? 'border-[#2271b1] text-[#2271b1]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Settings size={16} />
          <span>Step 1: Test Details &amp; Rules</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('mock_questions')}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'mock_questions'
              ? 'border-[#2271b1] text-[#2271b1]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers size={16} className="text-emerald-600" />
          <span>Step 2: Sectional Question Bank (Dedicated)</span>
          <span className="ml-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
            {dedicatedCount}
          </span>
        </button>
      </div>

      {/* Tab 1: Settings */}
      {activeTab === 'settings' && (
        <div className="bg-white border border-slate-200 border-t-0 rounded-b-2xl p-5 sm:p-7 shadow-xs space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Title */}
            <div className="space-y-1 md:col-span-2">
              <label className="text-xs font-semibold text-slate-800">
                Test Title <span className="text-rose-500">*</span>
              </label>
              <input
                ref={titleRef}
                type="text"
                value={formData.title}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    title: e.target.value,
                    slug: !isEdit ? slugify(e.target.value) : prev.slug,
                  }));
                  if (formErrors.title) setFormErrors((p) => ({ ...p, title: null }));
                }}
                placeholder="e.g. SSC CGL 2024 Tier 1 Full Length Mock Test 1"
                className={`w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border rounded-xl text-slate-800 outline-none transition-all ${
                  formErrors.title
                    ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                    : 'border-slate-300 focus:border-[#2271b1]'
                }`}
              />
              {formErrors.title && (
                <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1 mt-1">
                  <AlertCircle size={12} /> {formErrors.title}
                </p>
              )}
            </div>

            {/* Slug */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                URL Slug <span className="text-rose-500">*</span>
              </label>
              <input
                ref={slugRef}
                type="text"
                value={formData.slug}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, slug: slugify(e.target.value) }));
                  if (formErrors.slug) setFormErrors((p) => ({ ...p, slug: null }));
                }}
                placeholder="e.g. ssc-cgl-tier-1-mock-test-1"
                className={`w-full px-3.5 py-2 text-xs bg-white border font-mono rounded-xl text-slate-800 outline-none transition-all ${
                  formErrors.slug
                    ? 'border-rose-500 bg-rose-50/20 ring-2 ring-rose-200'
                    : 'border-slate-300 focus:border-[#2271b1]'
                }`}
              />
              {formErrors.slug && (
                <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1 mt-1">
                  <AlertCircle size={12} /> {formErrors.slug}
                </p>
              )}
            </div>

            {/* Test Type */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Test Type
              </label>
              <select
                value={formData.test_type}
                onChange={(e) => setFormData((prev) => ({ ...prev, test_type: e.target.value }))}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              >
                <option value="full_length">Full Length Mock Test</option>
                <option value="sectional">Sectional Test</option>
                <option value="chapter">Chapter Test</option>
                <option value="previous_year">Previous Year Paper</option>
                <option value="live">Live Mock Test</option>
                <option value="mini">Mini Mock Test</option>
              </select>
            </div>

            {/* Access Type: Paid vs Free */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Access Type (Paid / Free)
              </label>
              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="access_type"
                    checked={!formData.is_paid}
                    onChange={() => setFormData((prev) => ({ ...prev, is_paid: false }))}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">100% Free Practice Test</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                  <input
                    type="radio"
                    name="access_type"
                    checked={formData.is_paid}
                    onChange={() => setFormData((prev) => ({ ...prev, is_paid: true }))}
                    className="text-[#2271b1] focus:ring-[#2271b1]"
                  />
                  <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Locked (Paid Pass Required)</span>
                </label>
              </div>
            </div>

            {/* Medium / Language */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Test Medium / Language
              </label>
              <select
                value={formData.medium}
                onChange={(e) => setFormData((prev) => ({ ...prev, medium: e.target.value }))}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none font-semibold"
              >
                <option value="Bilingual">Bilingual (Hindi &amp; English)</option>
                <option value="English">English Only</option>
                <option value="Hindi">Hindi Only</option>
              </select>
              <p className="text-[10px] text-slate-500">
                {formData.medium === 'Bilingual'
                  ? 'Students can switch between Hindi and English during test taking.'
                  : `Test will be presented strictly in ${formData.medium}.`}
              </p>
            </div>

            {/* Duration */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Duration (Minutes)
              </label>
              <input
                type="number"
                value={formData.duration_minutes}
                onChange={(e) => setFormData((prev) => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                placeholder="60"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              />
            </div>

            {/* Marks Per Question */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Marks per Correct Question
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={formData.marks_per_question}
                onChange={(e) => setFormData((prev) => ({ ...prev, marks_per_question: Math.max(0, Number(e.target.value) || 0) }))}
                placeholder="1"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              />
            </div>

            {/* Negative Marking */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Negative Marking per Wrong Question
              </label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={formData.negative_marking}
                onChange={(e) => setFormData((prev) => ({ ...prev, negative_marking: Math.max(0, Number(e.target.value) || 0) }))}
                placeholder="0 (or 0.25 / 0.5)"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              />
            </div>

            {/* Total Marks */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Total Marks (Override or Calculated: {typeof calculatedMarks !== 'undefined' ? calculatedMarks : (Number(formData?.target_questions || 100) * Number(formData?.marks_per_question || 1))})
              </label>
              <input
                type="number"
                value={formData.total_marks}
                onChange={(e) => setFormData((prev) => ({ ...prev, total_marks: Number(e.target.value) }))}
                placeholder="100"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              />
            </div>

            {/* Target Question Capacity */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                <span>Target Questions Capacity</span>
                <span className="text-[10px] text-slate-500 font-normal">
                  {formData.medium === 'Bilingual' ? 'Bilingual: 1 EN + 1 HI per question' : 'Single medium'}
                </span>
              </label>
              <input
                type="number"
                min="1"
                value={formData.target_questions || 100}
                onChange={(e) => setFormData((prev) => ({ ...prev, target_questions: Math.max(1, Number(e.target.value) || 1) }))}
                placeholder="100"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              />
            </div>

            {/* Pass Marks */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Pass Marks
              </label>
              <input
                type="number"
                value={formData.pass_marks}
                onChange={(e) => setFormData((prev) => ({ ...prev, pass_marks: Number(e.target.value) }))}
                placeholder="35"
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              />
            </div>

            {/* Status */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-800">
                Publish Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 focus:border-[#2271b1] rounded-lg text-slate-800 outline-none"
              >
                <option value="Published">Published (Live for test taking)</option>
                <option value="Draft">Draft (Hidden)</option>
              </select>
            </div>
          </div>

          {/* Test Instructions */}
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <label className="text-xs font-semibold text-slate-800">
              Exam Instructions &amp; Guidelines (Displayed before student starts test)
            </label>
            <JoditEditorWrapper
              value={formData.instructions}
              onChange={(val) => setFormData((prev) => ({ ...prev, instructions: val }))}
              height={220}
              placeholder="Enter exam guidelines and instructions..."
            />
          </div>

          {/* Proceed Button to Step 2 */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              Dedicated Sectional Bank: <strong className="text-emerald-700">{dedicatedCount} Questions</strong>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('mock_questions')}
              className="px-5 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-2xs cursor-pointer flex items-center gap-2"
            >
              <span>Proceed to Sectional Question Bank ({dedicatedCount})</span>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Dedicated Sectional Question Bank (Professional Architecture) */}
      {activeTab === 'mock_questions' && (
        <div className="bg-white border border-slate-200 border-t-0 rounded-b-2xl p-4 sm:p-6 shadow-xs space-y-5">
          {initialTest?._id ? (
            <MockTestSectionalQuestionBank
              testId={initialTest._id}
              testTitle={formData.title}
              onCountChange={(count) => setDedicatedCount(count)}
            />
          ) : (
            <div className="py-14 text-center bg-slate-50/60 rounded-2xl border border-slate-200 space-y-3 p-6">
              <AlertCircle size={36} className="mx-auto text-amber-500" />
              <h3 className="text-sm font-bold text-slate-800">Save Test Details First</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Before importing questions or creating sections, please complete Step 1 and save this mock test.
              </p>
              <button
                type="button"
                onClick={handleSaveTest}
                disabled={saving}
                className="px-5 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-xl text-xs font-bold transition-all shadow-2xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                <span>Save Test Details Now</span>
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
