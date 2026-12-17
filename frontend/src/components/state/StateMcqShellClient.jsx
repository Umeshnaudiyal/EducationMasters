'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import StatePortalShell from './StatePortalShell';
import {
  STATE_GK_SUBJECTS,
  resolveCanonicalStateInfo,
  resolveStateTabData,
} from './statePortalConfig';
import {
  StateTabFeaturedBanner,
  StateTabTopDescription,
  StateTabBottomDescription,
} from './StateTabContentBlocks';
import MathRichContent from '@/components/common/MathRichContent';
import GlobalLoader from '@/components/GlobalLoader';
import { getImageUrl } from '@/utils/image';
import { API_BASE } from '@/utils/api';
import {
  Search,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  X,
  BookOpen,
} from 'lucide-react';

const PAGE_LIMIT = 20;

const slugifySubject = (text = '') =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

export default function StateMcqShellClient({
  slug,
  initialProfile = null,
  initialQuestionCount = 0,
  seoOverride = null,
}) {
  const searchParams = useSearchParams();
  const selectedSubjectSlug = (searchParams.get('subject') || '').trim().toLowerCase();

  const [profile, setProfile] = useState(initialProfile);
  const [subjectSearch, setSubjectSearch] = useState('');

  // Focused subject quiz state (only active when ?subject= is selected)
  const [language, setLanguage] = useState('English');
  const [questions, setQuestions] = useState([]);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [page, setPage] = useState(1);
  const [quizLoading, setQuizLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [activeFilterMode, setActiveFilterMode] = useState('subject'); // 'subject' | 'topic'
  const [zoomedImage, setZoomedImage] = useState(null);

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

  const stateDoc = useMemo(() => profile?.state || {}, [profile]);
  const stats = useMemo(
    () => profile?.stats || { mcqs: initialQuestionCount },
    [profile, initialQuestionCount]
  );
  const stateInfo = resolveCanonicalStateInfo(slug, stateDoc);
  const stateName = stateInfo.name;
  const resolvedSlug = stateInfo.slug;

  // Build unified subject cards enriched with live DB question counts for this state
  const dbSubjects = useMemo(
    () => (Array.isArray(profile?.mcqSubjects) ? profile.mcqSubjects : []),
    [profile]
  );

  const subjectCards = useMemo(() => {
    const consumedDbNames = new Set();

    const coreCards = STATE_GK_SUBJECTS.map((sub) => {
      let matchedCount = 0;
      dbSubjects.forEach((entry) => {
        const rawLower = String(entry.name || '').toLowerCase().trim();
        const isMatch =
          rawLower === sub.name.toLowerCase() ||
          rawLower === sub.slug ||
          sub.aliases.some((alias) => rawLower === alias || rawLower.includes(alias));
        if (isMatch) {
          matchedCount += Number(entry.count) || 0;
          consumedDbNames.add(rawLower);
        }
      });
      return {
        ...sub,
        count: matchedCount,
      };
    });

    const extraCards = [];
    dbSubjects.forEach((entry) => {
      const rawLower = String(entry.name || '').toLowerCase().trim();
      if (!rawLower || consumedDbNames.has(rawLower)) return;
      extraCards.push({
        name: entry.name,
        slug: slugifySubject(entry.name),
        iconSrc: '/gk.png',
        aliases: [rawLower],
        count: Number(entry.count) || 0,
      });
    });

    return [...coreCards, ...extraCards];
  }, [dbSubjects]);

  const filteredSubjectCards = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return subjectCards;
    return subjectCards.filter((sub) => sub.name.toLowerCase().includes(q));
  }, [subjectCards, subjectSearch]);

  const selectedSubjectMeta = useMemo(() => {
    if (!selectedSubjectSlug) return null;
    if (selectedSubjectSlug === 'all') {
      return { name: 'All General Knowledge Subjects', slug: 'all', iconSrc: '/gk.png' };
    }
    const found = subjectCards.find((s) => s.slug === selectedSubjectSlug);
    if (found) return found;
    return {
      name: selectedSubjectSlug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      slug: selectedSubjectSlug,
      iconSrc: '/gk.png',
    };
  }, [selectedSubjectSlug, subjectCards]);

  const fetchQuizPage = useCallback(
    async (pageNum, mode = 'subject') => {
      const params = new URLSearchParams({
        state: resolvedSlug,
        page: String(pageNum),
        limit: String(PAGE_LIMIT),
        language,
      });
      if (selectedSubjectSlug && selectedSubjectSlug !== 'all') {
        params.set(mode === 'topic' ? 'topic' : 'subject', selectedSubjectSlug);
      }
      const res = await fetch(`${API_BASE}/questions?${params.toString()}`, { cache: 'no-store' });
      return res.json();
    },
    [resolvedSlug, selectedSubjectSlug, language]
  );

  // Load questions whenever user clicks into a subject (?subject=...)
  useEffect(() => {
    if (!selectedSubjectSlug) return;
    let cancelled = false;

    const loadSubjectQuestions = async () => {
      setQuizLoading(true);
      setQuestions([]);
      setTotalQuestions(0);
      setPage(1);
      setUserAnswers({});
      setRevealedAnswers({});
      setActiveFilterMode('subject');

      try {
        let json = await fetchQuizPage(1, 'subject');
        if (cancelled) return;

        let list = Array.isArray(json?.data) ? json.data : [];
        let total = Number(json?.pagination?.total ?? list.length);
        let usedMode = 'subject';

        // If DB organized state GK under topic_name instead of subject_name, check topic match seamlessly
        if (list.length === 0 && selectedSubjectSlug !== 'all') {
          const topicJson = await fetchQuizPage(1, 'topic');
          if (cancelled) return;
          const topicList = Array.isArray(topicJson?.data) ? topicJson.data : [];
          if (topicList.length > 0) {
            list = topicList;
            total = Number(topicJson?.pagination?.total ?? topicList.length);
            usedMode = 'topic';
          }
        }

        if (!cancelled) {
          setActiveFilterMode(usedMode);
          setQuestions(list);
          setTotalQuestions(total);
        }
      } catch (err) {
        console.error('Error fetching state subject MCQs:', err);
        if (!cancelled) {
          setQuestions([]);
          setTotalQuestions(0);
        }
      } finally {
        if (!cancelled) setQuizLoading(false);
      }
    };

    loadSubjectQuestions();
    return () => {
      cancelled = true;
    };
  }, [selectedSubjectSlug, fetchQuizPage]);

  const handleLoadMoreQuiz = async () => {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const json = await fetchQuizPage(nextPage, activeFilterMode);
      if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
        setQuestions((prev) => {
          const seen = new Set(prev.map((q) => String(q._id || q.sql_id)));
          const additions = json.data.filter((q) => !seen.has(String(q._id || q.sql_id)));
          return [...prev, ...additions];
        });
        setPage(nextPage);
      }
    } catch (err) {
      console.error('Load more subject MCQs error:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const resolveCorrectIndex = (q) => {
    if (Array.isArray(q.options)) {
      const idx = q.options.findIndex((opt) => opt.is_correct);
      if (idx !== -1) return idx;
    }
    if (q.correct_answer) {
      const match = String(q.correct_answer).match(/Option\s*([0-9]+)/i);
      if (match) return parseInt(match[1], 10) - 1;
      const cleanLetter = String(q.correct_answer).trim().toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(cleanLetter)) {
        return cleanLetter.charCodeAt(0) - 65;
      }
    }
    return -1;
  };

  const scoreSummary = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    questions.forEach((q, idx) => {
      const qId = q._id || q.sql_id || idx;
      if (userAnswers[qId] !== undefined) {
        attempted += 1;
        if (userAnswers[qId] === resolveCorrectIndex(q)) {
          correct += 1;
        }
      }
    });
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { attempted, correct, accuracy };
  }, [questions, userAnswers]);

  const totalMcqsBadge = Number(stats.mcqs || initialQuestionCount || 0);
  const mcqTab = resolveStateTabData(stateDoc, 'mcq');
  const isHindiQuizView =
    selectedSubjectMeta && selectedSubjectSlug === 'all' && language === 'Hindi';
  const showStateLevelEditorial = !selectedSubjectMeta || selectedSubjectSlug === 'all';
  const customMcqTitle = selectedSubjectMeta
    ? selectedSubjectSlug === 'all'
      ? isHindiQuizView
        ? mcqTab.title_hi || seoOverride?.custom_h1 || `${stateName} All General Knowledge MCQs`
        : mcqTab.title || seoOverride?.custom_h1 || `${stateName} All General Knowledge MCQs`
      : `${stateName} ${selectedSubjectMeta.name} MCQs`
    : mcqTab.title || seoOverride?.custom_h1 || `Subject Wise ${stateName} General Knowledge`;
  const customMcqSubtitle = showStateLevelEditorial
    ? mcqTab.subtitle || seoOverride?.subtitle || ''
    : '';
  const effectiveFeaturedImage = showStateLevelEditorial
    ? mcqTab.featured_image || seoOverride?.featured_image || ''
    : '';
  const effectiveTopHtml = showStateLevelEditorial
    ? isHindiQuizView
      ? mcqTab.top_description_hi || mcqTab.top_description || ''
      : mcqTab.top_description || seoOverride?.top_content_html || ''
    : '';
  const effectiveBottomHtml = showStateLevelEditorial
    ? isHindiQuizView
      ? mcqTab.bottom_description_hi || mcqTab.bottom_description || ''
      : mcqTab.bottom_description || seoOverride?.bottom_content_html || ''
    : '';

  return (
    <StatePortalShell
      slug={slug}
      activeTab="mcq-question"
      stateData={stateDoc}
      stats={stats}
      customTitle={customMcqTitle}
      customSubtitle={customMcqSubtitle}
    >
      <StateTabFeaturedBanner
        image={effectiveFeaturedImage}
        alt={customMcqTitle}
      />

      <StateTabTopDescription html={effectiveTopHtml} />

      {!selectedSubjectMeta ? (
        /* ============================================================== */
        /* 1. SUBJECT-WISE STATE GENERAL KNOWLEDGE DIRECTORY ONLY        */
        /* ============================================================== */
        <div className="space-y-5">
          {/* Search Subjects & Verified Count Bar — Zero Duplicate Title */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  placeholder={`Filter ${stateName} GK subjects...`}
                  className="w-full pl-8 pr-8 py-1.5 sm:py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0b63b6]/20 focus:border-[#0b63b6] transition"
                />
                {subjectSearch && (
                  <button
                    type="button"
                    onClick={() => setSubjectSearch('')}
                    aria-label="Clear subject search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <span className="hidden sm:inline-flex items-center justify-center text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-2.5 rounded-xl shrink-0 tabular-nums text-center">
                {totalMcqsBadge > 0
                  ? `${totalMcqsBadge.toLocaleString()}+ MCQs found for ${stateName}`
                  : `${subjectCards.length} subjects found for ${stateName}`}
              </span>
            </div>

            <div className="flex sm:hidden items-center text-[11px]">
              <span className="inline-flex items-center font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums">
                {totalMcqsBadge > 0
                  ? `${totalMcqsBadge.toLocaleString()}+ MCQs found for ${stateName}`
                  : `${subjectCards.length} subjects found for ${stateName}`}
              </span>
            </div>
          </div>

          {/* Clean Subject Grid */}
          <div className="min-h-[380px]">
            {filteredSubjectCards.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredSubjectCards.map((sub) => (
                  <Link
                    key={sub.slug}
                    href={`/${encodeURIComponent(sub.slug)}/${encodeURIComponent(resolvedSlug)}/mcq-questions`}
                    className="p-4 rounded-2xl border border-slate-200/85 hover:border-[#0b63b6] bg-white hover:bg-blue-50/20 hover:shadow-md transition-all flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-full p-2 bg-slate-50 border border-slate-200/80 group-hover:border-[#0b63b6]/40 group-hover:bg-white group-hover:scale-105 transition-all flex items-center justify-center shrink-0">
                        <img
                          src={sub.iconSrc}
                          alt={sub.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            if (!e.currentTarget.dataset.fallback) {
                              e.currentTarget.dataset.fallback = 'true';
                              e.currentTarget.src = '/gk.png';
                            }
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#0b63b6] truncate transition-colors">
                          {sub.name}
                        </h3>
                        <p className="text-[11.5px] font-medium text-slate-500 mt-0.5 truncate">
                          {sub.count > 0
                            ? `${sub.count.toLocaleString()} ${stateName} MCQs`
                            : 'Practice Subject MCQs'}
                        </p>
                      </div>
                    </div>

                    <span className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[#0b63b6] text-slate-400 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ChevronRight size={15} />
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center space-y-2 border-t border-slate-100">
                <p className="text-sm font-bold text-slate-800">
                  No subject matching &ldquo;{subjectSearch}&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => setSubjectSearch('')}
                  className="text-xs font-bold text-[#0b63b6] hover:underline cursor-pointer"
                >
                  Show all subjects
                </button>
              </div>
            )}
          </div>

          {/* Subtle Mixed Practice Bar */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Want mixed previous-year &amp; practice questions across all {stateName} subjects?
            </p>
            <Link
              href={`/state/${resolvedSlug}/mcq-question?subject=all`}
              className="px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 shrink-0 transition"
            >
              <span>Practice Mixed {stateName} GK</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      ) : (
        /* ============================================================== */
        /* 2. FOCUSED STATE + SUBJECT MCQ PRACTICE STREAM                */
        /* ============================================================== */
        <div className="space-y-5">
          {/* Compact Top Toolbar — Zero Duplicate Title */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200">
            <Link
              href={`/state/${resolvedSlug}/mcq-question`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b63b6] hover:underline"
            >
              <ArrowLeft size={14} />
              <span>All {stateName} GK Subjects</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded tabular-nums">
                {totalQuestions} Questions
              </span>
              {scoreSummary.attempted > 0 && (
                <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded tabular-nums">
                  Score: {scoreSummary.correct}/{scoreSummary.attempted} ({scoreSummary.accuracy}%)
                </span>
              )}
              {scoreSummary.attempted > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setUserAnswers({});
                    setRevealedAnswers({});
                  }}
                  title="Reset Answers"
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw size={13} />
                </button>
              )}
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
                {['English', 'Hindi'].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition ${language === lang
                      ? 'bg-[#0b63b6] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {quizLoading ? (
            <GlobalLoader
              text={`Loading ${stateName} ${selectedSubjectMeta.name} MCQs...`}
              subtext="Preparing objective questions with solutions"
              minHeight="min-h-[260px]"
            />
          ) : questions.length > 0 ? (
            <div className="space-y-4">
              <div className="divide-y divide-slate-200/80">
                {questions.map((q, idx) => {
                  const qId = q._id || q.sql_id || idx;
                  const correctIndex = resolveCorrectIndex(q);
                  const selectedOpt = userAnswers[qId];
                  const isAnswered = selectedOpt !== undefined;
                  const isRevealed = Boolean(revealedAnswers[qId]);

                  return (
                    <div key={qId} className="py-5 first:pt-1 last:pb-1 space-y-3">
                      <div className="text-sm sm:text-[15.5px] font-bold text-slate-900 leading-relaxed flex items-start gap-2">
                        <span className="text-[#0b63b6] shrink-0">Q{idx + 1}.</span>
                        <div className="min-w-0 flex-1">
                          <MathRichContent content={q.content || ''} inline />
                        </div>
                      </div>

                      {q.question_image && (
                        <div>
                          <img
                            src={getImageUrl(q.question_image)}
                            alt={`Question ${idx + 1}`}
                            onClick={() => setZoomedImage(getImageUrl(q.question_image))}
                            className="max-h-60 w-auto rounded-xl border border-slate-200 cursor-pointer hover:opacity-95"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Array.isArray(q.options) &&
                          q.options.slice(0, 4).map((opt, optIdx) => {
                            const letter = String.fromCharCode(65 + optIdx);
                            const isChecked = selectedOpt === optIdx;
                            const isOptionCorrect = optIdx === correctIndex;
                            const showCorrect = (isAnswered || isRevealed) && isOptionCorrect;
                            const showWrong = isAnswered && isChecked && !isOptionCorrect;

                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={isAnswered}
                                onClick={() =>
                                  setUserAnswers((prev) => ({ ...prev, [qId]: optIdx }))
                                }
                                className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2 transition ${isAnswered ? 'cursor-default' : 'cursor-pointer'
                                  } ${showCorrect
                                    ? 'bg-emerald-50/85 border-emerald-400 text-emerald-950 font-semibold'
                                    : showWrong
                                      ? 'bg-rose-50/85 border-rose-300 text-rose-950 font-semibold'
                                      : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200/80 text-slate-800'
                                  }`}
                              >
                                <span className="min-w-0 break-words leading-snug">
                                  <strong className="mr-1.5 text-slate-900">{letter}.</strong>
                                  <MathRichContent content={opt.text || ''} inline />
                                </span>
                                {showCorrect && (
                                  <span className="shrink-0 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                                    ✓ Correct
                                  </span>
                                )}
                                {showWrong && (
                                  <span className="shrink-0 text-[11px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
                                    ✕ Wrong
                                  </span>
                                )}
                              </button>
                            );
                          })}
                      </div>

                      {isAnswered && (
                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedAnswers((prev) => ({ ...prev, [qId]: !prev[qId] }))
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0b63b6] hover:underline cursor-pointer"
                          >
                            {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                            <span>{isRevealed ? 'Hide Answer & Explanation' : 'View Answer & Explanation'}</span>
                          </button>

                          {isRevealed && (
                            <div className="mt-2.5 bg-emerald-50/75 border border-emerald-200 rounded-xl p-3.5 text-xs sm:text-sm text-emerald-950 space-y-1.5">
                              <div className="flex items-center gap-2 font-bold text-emerald-900">
                                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                                <span>
                                  Correct Answer: Option{' '}
                                  {correctIndex >= 0 ? String.fromCharCode(65 + correctIndex) : 'N/A'}
                                </span>
                              </div>
                              {q.ans_info && (
                                <div className="text-slate-700 pl-6 pt-1 border-t border-emerald-200/60 leading-relaxed">
                                  <strong className="text-emerald-950">Explanation:</strong>{' '}
                                  <MathRichContent content={q.ans_info} inline />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {questions.length < totalQuestions && (
                <div className="pt-4 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={handleLoadMoreQuiz}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-blue-50 hover:bg-blue-100 text-[#0b63b6] rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 transition"
                  >
                    <span>
                      {loadingMore
                        ? 'Loading More Questions...'
                        : `Load More Questions (${totalQuestions - questions.length} Remaining)`}
                    </span>
                    <ChevronDown size={14} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center space-y-3 border-t border-slate-100">
              <BookOpen size={32} className="mx-auto text-slate-300" />
              <h3 className="text-sm sm:text-base font-bold text-slate-800">
                No {language} questions tagged yet for {stateName} &mdash; {selectedSubjectMeta.name}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Switch language above, return to all {stateName} subjects, or practice mixed {stateName} GK questions.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Link
                  href={`/state/${resolvedSlug}/mcq-question`}
                  className="px-4 py-2 bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold rounded-lg transition"
                >
                  &larr; All {stateName} GK Subjects
                </Link>
                {selectedSubjectSlug !== 'all' && (
                  <Link
                    href={`/state/${resolvedSlug}/mcq-question?subject=all`}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition"
                  >
                    Practice Mixed {stateName} GK
                  </Link>
                )}
                {selectedSubjectSlug !== 'all' && (
                  <Link
                    href={`/${encodeURIComponent(selectedSubjectSlug)}/mcq-questions`}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition"
                  >
                    National {selectedSubjectMeta.name} MCQs &rarr;
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <StateTabBottomDescription html={effectiveBottomHtml} />

      {zoomedImage && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <img
            src={zoomedImage}
            alt="Question diagram"
            className="max-w-full max-h-[85vh] rounded-xl bg-white p-2 shadow-2xl"
          />
        </div>
      )}
    </StatePortalShell>
  );
}
