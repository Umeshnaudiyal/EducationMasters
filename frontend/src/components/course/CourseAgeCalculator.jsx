'use client';

import React, { useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Info,
  RotateCcw,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuthModal } from '@/context/AuthModalContext';
import { getAuthToken } from '@/utils/auth';
import {
  calculateCourseAgeEligibility,
  formatAgeYearsText,
  formatYmdDisplay,
  getCourseAgeCategoryOptions,
  getTodayYmd,
  hasActiveCourseAgeEligibility,
  normalizeCourseAgeEligibility,
  resolveCourseAgeCriteria,
} from '@/utils/courseGuideConfig';

/**
 * Compact interactive Age Eligibility Calculator shown beneath the Table of Contents on Course Overview pages.
 */
export default function CourseAgeCalculator({ courseName = '', ageEligibility = null, details = {} }) {
  const config = useMemo(
    () => normalizeCourseAgeEligibility(ageEligibility, details),
    [ageEligibility, details]
  );

  const visible = hasActiveCourseAgeEligibility(config);
  const categories = useMemo(() => getCourseAgeCategoryOptions(config), [config]);
  const defaultRefDate = config.asOfDate || getTodayYmd();

  const [dob, setDob] = useState('');
  const [refDate, setRefDate] = useState(defaultRefDate);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState('');
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const [checkedState, setCheckedState] = useState(null);
  const [inputError, setInputError] = useState('');

  const effectiveRefDate = refDate || defaultRefDate;
  const activeCategoryKey = useMemo(() => {
    if (categories.length === 0) return '';
    return categories.some((c) => c.key === selectedCategoryKey)
      ? selectedCategoryKey
      : categories[0].key;
  }, [categories, selectedCategoryKey]);

  const activeCriteria = useMemo(
    () => resolveCourseAgeCriteria(config, activeCategoryKey),
    [config, activeCategoryKey]
  );

  const limitSummary = useMemo(() => {
    const parts = [];
    const minTxt = formatAgeYearsText(activeCriteria.minAgeYears);
    const maxTxt = formatAgeYearsText(activeCriteria.maxAgeYears);

    if (minTxt && maxTxt) {
      parts.push(`Age: ${minTxt} – ${maxTxt}`);
    } else if (minTxt) {
      parts.push(`Min Age: ${minTxt}`);
    } else if (maxTxt) {
      parts.push(`Max Age: ${maxTxt}`);
    }

    if (activeCriteria.minDob && activeCriteria.maxDob) {
      parts.push(
        `DOB: ${formatYmdDisplay(activeCriteria.minDob)} – ${formatYmdDisplay(activeCriteria.maxDob)}`
      );
    } else if (activeCriteria.minDob) {
      parts.push(`Born ≥ ${formatYmdDisplay(activeCriteria.minDob)}`);
    } else if (activeCriteria.maxDob) {
      parts.push(`Born ≤ ${formatYmdDisplay(activeCriteria.maxDob)}`);
    }

    return parts;
  }, [activeCriteria]);

  const result =
    checkedState &&
    checkedState.dob === dob &&
    checkedState.refDate === effectiveRefDate &&
    checkedState.categoryKey === activeCategoryKey
      ? checkedState.result
      : null;

  const computeEligibility = () => {
    if (!dob || dob.length !== 10) return null;
    return calculateCourseAgeEligibility({
      dobStr: dob,
      refDateStr: effectiveRefDate,
      config,
      categoryKey: activeCategoryKey,
    });
  };

  const applyComputedEligibility = (computed) => {
    setInputError('');
    setCheckedState({
      result: computed,
      dob,
      refDate: effectiveRefDate,
      categoryKey: activeCategoryKey,
    });
  };

  const handleCheckEligibility = () => {
    const isLoggedIn = Boolean(session?.user || getAuthToken(session));
    if (!isLoggedIn) {
      setInputError('');
      openAuthModal({
        mode: 'register',
        title: `Register to Check ${courseName ? `${courseName} ` : ''}Eligibility`,
        subtitle:
          'Create a free account or sign in to check your exact age eligibility and relaxed category limits.',
        onSuccess: () => {
          const computed = computeEligibility();
          if (computed) {
            applyComputedEligibility(computed);
          }
        },
      });
      return;
    }

    if (!dob || dob.length !== 10) {
      setCheckedState(null);
      setInputError('Please select your Date of Birth first.');
      return;
    }

    const computed = computeEligibility();
    if (!computed) {
      setCheckedState(null);
      setInputError('Please enter a valid Date of Birth.');
      return;
    }

    applyComputedEligibility(computed);
  };

  if (!visible) return null;

  return (
    <section
      aria-label={`${courseName} Age Eligibility Calculator`}
      className="rounded-2xl border border-amber-200/65 bg-gradient-to-br from-[#FFF4DF] via-[#FFF8EC] to-[#FFFCF5] p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5"
    >
      {/* Top Header Inside Warm Backdrop */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white border border-amber-100 shadow-xs flex items-center justify-center shrink-0">
            <Calculator size={19} className="text-amber-600" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-500 leading-snug">
              Age Eligibility Calculator
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1E1B4B] tracking-tight leading-tight">
              Are you eligible for {courseName || 'this exam'}?
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {limitSummary.map((badge) => (
            <span
              key={badge}
              className="rounded-full bg-white/95 border border-amber-200/80 px-3 py-1 text-[11.5px] font-bold text-amber-900 shadow-2xs"
            >
              {badge}
            </span>
          ))}
          {config.asOfDate && (
            <span className="rounded-full bg-white/80 border border-amber-200/70 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              Cutoff: {formatYmdDisplay(config.asOfDate)}
            </span>
          )}
        </div>
      </div>

      {/* Elevated Floating White Calculator Card */}
      <div className="rounded-2xl bg-white border border-amber-100/90 shadow-[0_6px_22px_-6px_rgba(15,23,42,0.08)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[13px] sm:text-sm font-bold text-slate-900">
            <Calendar size={15} className="text-amber-600 shrink-0" />
            <span>Enter your Date of Birth &amp; Caste to check eligibility</span>
          </div>

          {(dob || refDate !== defaultRefDate || (categories[0] && activeCategoryKey !== categories[0].key) || checkedState || inputError) && (
            <button
              type="button"
              onClick={() => {
                setDob('');
                setRefDate(defaultRefDate);
                setSelectedCategoryKey(categories[0]?.key || '');
                setCheckedState(null);
                setInputError('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/80 px-2.5 py-1 text-[11.5px] font-bold text-amber-900 cursor-pointer transition"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* 3-Input Row: Date of Birth | Age As On | Caste / Category Dropdown */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label
              htmlFor="course-age-dob"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Your Date of Birth
            </label>
            <input
              id="course-age-dob"
              type="date"
              value={dob}
              max={effectiveRefDate}
              onChange={(e) => {
                setDob(e.target.value);
                setCheckedState(null);
                setInputError('');
              }}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3.5 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 transition"
            />
          </div>

          <div>
            <label
              htmlFor="course-age-asof"
              className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-700"
            >
              <span>Calculate Age As On</span>
              {config.asOfDate && refDate !== config.asOfDate && (
                <button
                  type="button"
                  onClick={() => setRefDate(config.asOfDate)}
                  className="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
                >
                  Use official cutoff
                </button>
              )}
            </label>
            <input
              id="course-age-asof"
              type="date"
              value={effectiveRefDate}
              onChange={(e) => {
                setRefDate(e.target.value);
                setCheckedState(null);
                setInputError('');
              }}
              className="w-full h-11 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3.5 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 transition"
            />
          </div>

          <div>
            <label
              htmlFor="course-age-caste"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700"
            >
              <Users size={12} className="text-amber-600 shrink-0" />
              <span>Caste / Category</span>
            </label>
            <div className="relative">
              <select
                id="course-age-caste"
                value={activeCategoryKey}
                onChange={(e) => {
                  setSelectedCategoryKey(e.target.value);
                  setCheckedState(null);
                  setInputError('');
                }}
                className="w-full h-11 appearance-none rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white pl-3.5 pr-9 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 transition cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat.key} value={cat.key}>
                    {cat.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
            </div>
          </div>
        </div>

        {/* Check Eligibility Action & Validation */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
          <div className="min-w-0">
            {inputError ? (
              <p className="text-xs font-semibold text-rose-600" role="alert">
                {inputError}
              </p>
            ) : (
              <p className="text-[11.5px] text-slate-500">
                Click &ldquo;Check Eligibility&rdquo; after entering your details to verify your age.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleCheckEligibility}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 active:bg-amber-900 text-white text-xs sm:text-[13px] font-bold px-5 py-2.5 shadow-sm shadow-amber-900/15 cursor-pointer transition shrink-0 w-full sm:w-auto"
          >
            <CheckCircle2 size={15} />
            <span>Check Eligibility</span>
          </button>
        </div>

        {/* Eligibility Result */}
        {result && (
          result.valid ? (
            <div
              className={`rounded-xl border px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5 ${
                result.eligible
                  ? 'border-emerald-200 bg-emerald-50/85 text-emerald-950'
                  : 'border-rose-200 bg-rose-50/90 text-rose-950'
              }`}
            >
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                {result.eligible ? (
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
                ) : (
                  <XCircle size={18} className="text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
                )}
                <div className="text-xs sm:text-[13px] leading-snug">
                  <span className="font-extrabold">
                    {result.eligible
                      ? `Great! You are eligible for ${courseName || 'this exam'} 🎉`
                      : 'Oops! You are not eligible 😔'}
                  </span>
                  <span className="mx-1.5 opacity-40">&bull;</span>
                  <span className="font-medium opacity-90">{result.summaryText}</span>
                </div>
              </div>

              <div
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold tabular-nums shrink-0 ${
                  result.eligible
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {result.age.years} Yrs {result.age.months} Mos {result.age.days} Days
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
              {result.error}
            </div>
          )
        )}

        {config.note && (
          <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
            <Info size={13} className="text-amber-600 shrink-0" />
            <span>{config.note}</span>
          </p>
        )}
      </div>
    </section>
  );
}

