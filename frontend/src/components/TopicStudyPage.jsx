'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import { useAuthModal } from '@/context/AuthModalContext';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { getImageUrl } from '@/utils/image';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { API_BASE } from '@/utils/api';
import {
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  BookOpen,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  RotateCcw,
  Layers,
  Clock,
  HelpCircle,
  ArrowRight,
  List,
  Home,
  Lock,
  ShieldCheck,
  Sparkles,
  Loader2,
  X,
} from 'lucide-react';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const INITIAL_VISIBLE_MCQS = 5;

const formatShortDate = (dateStr) => {
  if (!dateStr) return 'Recent';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

const resolveCorrectIndex = (q) => {
  const opts = Array.isArray(q?.options) ? q.options : [];
  const flagIdx = opts.findIndex((o) => Boolean(o?.is_correct));
  if (flagIdx !== -1) return flagIdx;

  const ansRaw = String(q?.correct_answer || '').trim();
  if (!ansRaw) return -1;
  if (ansRaw.length === 1 && /^[A-Fa-f]$/.test(ansRaw)) {
    const idx = ansRaw.toUpperCase().charCodeAt(0) - 65;
    if (idx >= 0 && idx < opts.length) return idx;
  }
  return opts.findIndex((o) => String(o?.text || '').trim().toLowerCase() === ansRaw.toLowerCase());
};

export default function TopicStudyPage({
  subject,
  studyClass = null,
  topicsInClass = [],
  currentTopic = null,
  mcqs = [],
  defaultTopicPlan = null,
  topicPlans: initialTopicPlans = [],
}) {
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const [sidebarTab, setSidebarTab] = useState('expiring');
  const [expiringJobs, setExpiringJobs] = useState([]);
  const [expiringTotal, setExpiringTotal] = useState(0);
  const [relatedSubjects, setRelatedSubjects] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Topic Lock & Razorpay Access State
  const [plans, setPlans] = useState(initialTopicPlans);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [hasTopicAccess, setHasTopicAccess] = useState(false);
  const [paying, setPaying] = useState(false);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [unlockTargetTopic, setUnlockTargetTopic] = useState(null);

  const sortedTopics = useMemo(() => {
    const arr = Array.isArray(topicsInClass) ? [...topicsInClass] : [];
    return arr.sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0));
  }, [topicsInClass]);

  const authToken = getAuthToken(session);

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        if (plans.length === 0) {
          const planRes = await fetch(`${API_BASE}/topics/plans`);
          const planJson = await planRes.json();
          if (!cancelled && planJson?.success && Array.isArray(planJson.data)) {
            setPlans(planJson.data);
          }
        }
        if (authToken) {
          const accRes = await fetch(`${API_BASE}/topics/plans/check-access`, {
            headers: { Authorization: `Bearer ${authToken}` },
          });
          const accJson = await accRes.json();
          if (!cancelled && accJson?.success) {
            setHasTopicAccess(Boolean(accJson.data?.hasAccess));
          }
        }
      } catch {
        // ignore background check failure
      }
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [authToken, plans.length]);

  const activeUnlockPlan = useMemo(() => {
    if (selectedPlanId) {
      const picked = plans.find((p) => String(p._id) === String(selectedPlanId));
      if (picked) return picked;
    }
    if (currentTopic?.topic_plan && typeof currentTopic.topic_plan === 'object') {
      return currentTopic.topic_plan;
    }
    return (
      plans.find((p) => p.isDefault) ||
      plans[0] ||
      defaultTopicPlan || {
        name: 'Lifetime Topic Notes Pass',
        price: 99,
        originalPrice: 299,
        validityLabel: 'Lifetime Access',
        badge: 'LIFETIME PASS',
        features: [
          'Unlock all locked study topics & detailed notes',
          'Lifetime validity with zero recurring fees',
          'Instant activation via Razorpay',
        ],
      }
    );
  }, [selectedPlanId, plans, currentTopic, defaultTopicPlan]);

  const isCurrentTopicLocked = Boolean(currentTopic?.is_locked && !hasTopicAccess);

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (typeof window !== 'undefined' && window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const startRazorpayUnlock = async (tokenOverride = null) => {
    const token = tokenOverride || getAuthToken(session);
    if (!token) {
      openAuthModal({
        mode: 'login',
        title: 'Sign In to Unlock Topic Notes',
        subtitle: `Sign in or register free to unlock for ₹${activeUnlockPlan?.price ?? 99} (${activeUnlockPlan?.validityLabel || 'Lifetime Access'}).`,
        onSuccess: (authData) => {
          const freshToken = authData?.token || getAuthToken(session);
          if (freshToken) startRazorpayUnlock(freshToken);
        },
      });
      return;
    }

    setPaying(true);
    try {
      const orderRes = await fetch(`${API_BASE}/topics/plans/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planId: activeUnlockPlan?._id || null }),
      });
      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson?.success) {
        throw new Error(orderJson?.message || 'Unable to start payment');
      }

      const d = orderJson.data;
      if (d?.free && d?.hasAccess) {
        setHasTopicAccess(true);
        toast.success('Topic access activated!');
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || typeof window.Razorpay !== 'function') {
        throw new Error('Payment gateway failed to load. Please try again.');
      }

      const rzp = new window.Razorpay({
        key: d.keyId,
        amount: d.amount,
        currency: d.currency || 'INR',
        name: 'Education Masters',
        description: `${d.plan?.name || 'Lifetime Topic Access'} (${d.plan?.validityLabel || 'Lifetime'})`,
        order_id: d.orderId,
        prefill: {
          name: d.user?.name || '',
          email: d.user?.email || '',
          contact: d.user?.phone || '',
        },
        theme: { color: '#00896b' },
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${API_BASE}/topics/plans/verify-payment`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                ...response,
                planId: d.plan?._id || activeUnlockPlan?._id || null,
              }),
            });
            const verifyJson = await verifyRes.json();
            if (!verifyRes.ok || !verifyJson?.success) {
              throw new Error(verifyJson?.message || 'Payment verification failed');
            }
            setHasTopicAccess(true);
            setUnlockModalOpen(false);
            toast.success('Payment successful! All locked topics are now unlocked.');
          } catch (vErr) {
            toast.error(vErr?.message || 'Payment verification failed');
          }
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err?.message || 'Could not initiate payment');
    } finally {
      setPaying(false);
    }
  };

  // Interactive Topic MCQ state
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [showAllMcqs, setShowAllMcqs] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadSidebar = async () => {
      try {
        const [jobsRes, subRes] = await Promise.all([
          fetch(`${API_BASE}/jobs/expiring-soon?limit=6&days=30`),
          fetch(`${API_BASE}/subjects?limit=12`),
        ]);
        const [jobsJson, subJson] = await Promise.all([jobsRes.json(), subRes.json()]);
        if (cancelled) return;
        if (jobsJson?.success && Array.isArray(jobsJson.data)) {
          setExpiringJobs(jobsJson.data);
          setExpiringTotal(jobsJson.total || jobsJson.data.length);
        }
        if (subJson?.success && Array.isArray(subJson.data)) {
          setRelatedSubjects(subJson.data);
        }
      } catch (err) {
        console.error('Error loading study sidebar data:', err);
      }
    };
    loadSidebar();
    return () => {
      cancelled = true;
    };
  }, []);

  const overviewHref = studyClass?.slug ? `/${subject.slug}/${studyClass.slug}` : `/subjects/${subject.slug}`;
  const buildTopicHref = (topicSlug) =>
    studyClass?.slug
      ? `/${subject.slug}/${studyClass.slug}/topic/${topicSlug}`
      : `/${subject.slug}/topic/${topicSlug}`;

  const currentTopicIndex = useMemo(() => {
    if (!currentTopic) return -1;
    return topicsInClass.findIndex(
      (t) => String(t._id) === String(currentTopic._id) || t.slug === currentTopic.slug
    );
  }, [topicsInClass, currentTopic]);

  const prevTopic = currentTopicIndex > 0 ? topicsInClass[currentTopicIndex - 1] : null;
  const nextTopic =
    currentTopicIndex >= 0 && currentTopicIndex < topicsInClass.length - 1
      ? topicsInClass[currentTopicIndex + 1]
      : null;

  const visibleMcqs = showAllMcqs ? mcqs : mcqs.slice(0, INITIAL_VISIBLE_MCQS);

  const mcqScore = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    for (const [qId, optIdx] of Object.entries(selectedAnswers)) {
      const q = mcqs.find((item) => String(item._id) === qId);
      if (!q) continue;
      attempted++;
      if (resolveCorrectIndex(q) === optIdx) correct++;
    }
    return { attempted, correct };
  }, [selectedAnswers, mcqs]);

  const handleSelectOption = (questionId, optIdx) => {
    setSelectedAnswers((prev) => {
      if (prev[questionId] !== undefined) return prev;
      return { ...prev, [questionId]: optIdx };
    });
  };

  const toggleRevealAnswer = (questionId) => {
    setRevealedAnswers((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const resetMcqs = () => {
    setSelectedAnswers({});
    setRevealedAnswers({});
  };

  const cleanedTopicHtml = useMemo(
    () => (currentTopic?.description ? cleanHtmlContent(currentTopic.description) : ''),
    [currentTopic]
  );

  const topicImageUrl = currentTopic?.image ? getImageUrl(currentTopic.image, null) : null;
  const classImageUrl = studyClass?.image ? getImageUrl(studyClass.image, null) : null;

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800 font-sans antialiased">
      <style>{`
        .topic-article-content {
          width: 100%;
          word-break: break-word;
          overflow-wrap: break-word;
          font-size: 1rem;
          line-height: 1.8;
          color: #1e293b;
        }
        .topic-article-content h1,
        .topic-article-content h2,
        .topic-article-content h3,
        .topic-article-content h4 {
          color: #0f172a;
          font-weight: 700;
          line-height: 1.35;
          margin-top: 1.4rem;
          margin-bottom: 0.6rem;
        }
        .topic-article-content h2 { font-size: 1.35rem; }
        .topic-article-content h3 { font-size: 1.15rem; }
        .topic-article-content p {
          margin-bottom: 0.85rem;
        }
        .topic-article-content ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin-bottom: 1rem;
        }
        .topic-article-content ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin-bottom: 1rem;
        }
        .topic-article-content li {
          margin-bottom: 0.35rem;
        }
        .topic-article-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
          border: 1px solid #cbd5e1;
          border-radius: 0.5rem;
          overflow: hidden;
          font-size: 0.875rem;
        }
        .topic-article-content th {
          background-color: #1e1346;
          color: #ffffff;
          font-weight: 700;
          padding: 0.625rem 0.875rem;
          text-align: left;
          border: 1px solid #2d1b66;
        }
        .topic-article-content td {
          padding: 0.55rem 0.875rem;
          border: 1px solid #e2e8f0;
          color: #334155;
        }
        .topic-article-content tr:nth-child(even) td {
          background-color: #f8fafc;
        }
        .topic-article-content img {
          max-width: 100%;
          height: auto;
          border-radius: 0.5rem;
          margin: 1rem 0;
        }
        .topic-article-content a {
          color: #2563eb;
          text-decoration: underline;
          font-weight: 500;
        }
        .topic-article-content strong,
        .topic-article-content b {
          color: #0f172a;
          font-weight: 700;
        }
      `}</style>

      <Header />
      <LiveTicker />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 pt-2.5 pb-6 md:pt-3 md:pb-8">
        {/* Top Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center flex-wrap gap-0.5 text-xs text-slate-500 mb-2.5"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-100 text-slate-600 hover:text-[#0b63b6] font-medium transition-colors"
          >
            <Home className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Home</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <Link
            href="/subjects"
            className="px-1.5 py-0.5 rounded hover:bg-slate-100 text-slate-600 hover:text-[#0b63b6] font-medium transition-colors"
          >
            Subjects
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <Link
            href={`/subjects/${subject.slug}`}
            className="px-1.5 py-0.5 rounded hover:bg-slate-100 text-slate-600 hover:text-[#0b63b6] font-medium transition-colors"
          >
            {subject.name}
          </Link>
          {studyClass && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              {currentTopic ? (
                <Link
                  href={overviewHref}
                  className="px-1.5 py-0.5 rounded hover:bg-slate-100 text-slate-600 hover:text-[#0b63b6] font-medium transition-colors"
                >
                  {studyClass.title}
                </Link>
              ) : (
                <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0b5aa3] border border-blue-200/80 font-semibold">
                  {studyClass.title}
                </span>
              )}
            </>
          )}
          {currentTopic && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#0b5aa3] border border-blue-200/80 font-semibold truncate max-w-[200px] sm:max-w-[360px]">
                {currentTopic.name}
              </span>
            </>
          )}
        </nav>

        {/* 3-Column Study Grid matching Reference Alignment */}
        <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)_300px] xl:grid-cols-[275px_minmax(0,1fr)_320px] gap-6 items-start">
          {/* ================= LEFT COLUMN: TOPICS NAVIGATION ================= */}
          <aside className="lg:sticky lg:top-20 self-start z-10">
            {/* Mobile Accordion Trigger */}
            <div className="lg:hidden mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 shadow-2xs cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded bg-[#f4f6f9] border border-slate-200 text-[#0b63b6] flex items-center justify-center shrink-0">
                    <List className="w-3.5 h-3.5" />
                  </span>
                  <span className="truncate">
                    {currentTopic ? currentTopic.name : `${studyClass?.title || subject.name} Topics`}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold shrink-0">
                    {topicsInClass.length}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ml-2 ${
                    mobileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            <div
              className={`${
                mobileMenuOpen ? 'block' : 'hidden'
              } lg:block bg-white border border-slate-300 rounded-lg overflow-hidden shadow-2xs`}
            >
              {/* Clean Light Header (No Dark Blue Bg) */}
              <div className="px-3.5 py-2.5 bg-[#f4f6f9] border-b border-slate-300 flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#0b63b6] shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block leading-none mb-0.5">
                      {subject.name}
                    </span>
                    <span className="text-xs sm:text-[13px] font-bold text-slate-900 tracking-tight truncate block leading-tight">
                      {studyClass?.title || 'Topics'}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 shrink-0">
                  {topicsInClass.length}
                </span>
              </div>

              {/* Topics List with Clean Borders */}
              {topicsInClass.length > 0 ? (
                <nav
                  aria-label="Chapter Topics Navigation"
                  className="divide-y divide-slate-200 max-h-[68vh] overflow-y-auto overscroll-contain [scrollbar-width:thin]"
                >
                  {sortedTopics.map((t, index) => {
                    const isActive =
                      currentTopic &&
                      (String(t._id) === String(currentTopic._id) || t.slug === currentTopic.slug);
                    const isRowLocked = Boolean(t.is_locked && !hasTopicAccess);
                    return (
                      <Link
                        key={t._id || t.slug}
                        href={buildTopicHref(t.slug)}
                        onClick={(e) => {
                          setMobileMenuOpen(false);
                          if (isRowLocked) {
                            e.preventDefault();
                            setUnlockTargetTopic(t);
                            if (t.topic_plan?._id) {
                              setSelectedPlanId(String(t.topic_plan._id));
                            }
                            setUnlockModalOpen(true);
                          }
                        }}
                        className={`group flex items-start gap-2.5 px-3 py-2.5 text-xs sm:text-[13px] leading-snug transition-colors border-l-[3px] ${
                          isActive
                            ? 'bg-blue-50/90 border-l-[#0b63b6] text-[#083e75] font-bold'
                            : 'border-l-transparent text-slate-700 hover:bg-slate-50 hover:border-l-slate-300 hover:text-[#0b63b6] font-medium'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded text-[11px] flex items-center justify-center shrink-0 transition-colors mt-0.5 ${
                            isActive
                              ? 'bg-[#0b63b6] text-white font-bold'
                              : 'bg-slate-100 border border-slate-200/90 text-slate-500 font-semibold group-hover:bg-blue-50 group-hover:border-blue-200 group-hover:text-[#0b63b6]'
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="flex-1 min-w-0 break-words">{t.name}</span>
                        {isRowLocked ? (
                          <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" title="Locked Section" />
                        ) : (
                          <ChevronRight
                            className={`w-3.5 h-3.5 shrink-0 mt-0.5 transition-opacity ${
                              isActive
                                ? 'text-[#0b63b6] opacity-100'
                                : 'text-slate-300 opacity-0 group-hover:opacity-100 group-hover:text-[#0b63b6]'
                            }`}
                          />
                        )}
                      </Link>
                    );
                  })}
                </nav>
              ) : (
                <div className="p-4 text-center text-xs text-slate-500">
                  No topics published yet.
                </div>
              )}

              {/* Quick MCQ Bank Footer Action */}
              <div className="p-2.5 border-t border-slate-300 bg-[#f8fafc]">
                <Link
                  href={`/mcq-questions/${subject.slug}`}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-white hover:bg-blue-50 border border-slate-300 hover:border-[#0b63b6] text-xs font-bold text-[#0b63b6] transition-colors"
                >
                  <span className="truncate">Practice {subject.name} MCQs</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>
            </div>
          </aside>

          {/* ================= CENTER COLUMN: OVERVIEW OR TOPIC STUDY ================= */}
          <section className="space-y-5 min-w-0">
            {/* Top Ad Banner */}
            <div className="w-full">
              <DynamicAdSlot
                slotKey="article_top_banner"
                dimensions="800 x 115"
                formatName="Top Study Banner"
                minHeight="90px"
                className="w-full"
              >
                <div className="w-full min-h-[90px] bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shadow-xs border border-blue-900/40">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Education Masters Practice
                    </span>
                    <h4 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
                      Free Topic-Wise MCQs &amp; Competitive Exam Study Notes
                    </h4>
                  </div>
                  <Link
                    href={`/mcq-questions/${subject.slug}`}
                    className="shrink-0 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition whitespace-nowrap"
                  >
                    {subject.name} Quiz &rarr;
                  </Link>
                </div>
              </DynamicAdSlot>
            </div>

            {!currentTopic ? (
              /* ---------- OVERVIEW MODE: CLASS & ITS TOPICS INDEX ---------- */
              <div className="space-y-5">
                <header className="border-b border-slate-200 pb-4 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Link
                      href={`/subjects/${subject.slug}`}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200"
                    >
                      <Layers className="w-3 h-3" />
                      <span>{subject.name}</span>
                    </Link>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                      {topicsInClass.length} {topicsInClass.length === 1 ? 'Topic' : 'Topics'}
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                    {studyClass ? `${studyClass.title} — ${subject.name} Topics` : `${subject.name} Topics`}
                  </h1>

                  {studyClass?.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">{studyClass.description}</p>
                  )}
                </header>

                {classImageUrl && (
                  <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-2xs">
                    <img
                      src={classImageUrl}
                      alt={studyClass?.title || subject.name}
                      className="w-full max-h-[320px] object-cover"
                    />
                  </div>
                )}

                {topicsInClass.length > 0 ? (
                  <div className="space-y-3">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      Complete Chapter &amp; Topic Index
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {topicsInClass.map((t, index) => (
                        <Link
                          key={t._id || t.slug}
                          href={buildTopicHref(t.slug)}
                          className="group p-3.5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl flex items-center justify-between gap-3 shadow-2xs hover:shadow-sm transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0 border border-blue-100">
                              {index + 1}
                            </span>
                            <span className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-blue-600 line-clamp-2">
                              {t.name}
                            </span>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-8 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-center space-y-2.5">
                    <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
                    <h3 className="text-sm font-bold text-slate-800">No Topics Added to This Class Yet</h3>
                    <p className="text-xs text-slate-500">
                      Topics linked to {studyClass?.title || subject.name} will appear here automatically.
                    </p>
                    <Link
                      href={`/mcq-questions/${subject.slug}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition mt-1"
                    >
                      <span>Practice {subject.name} MCQs</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              /* ---------- SINGLE TOPIC STUDY MODE: 1. TITLE -> 2. TOPIC MCQs (IF ANY) -> 3. CONTENT ---------- */
              <article className="space-y-5">
                {/* 1. TITLE */}
                <header className="border-b border-slate-200 pb-3.5 space-y-2">
                  {mcqs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold border border-amber-200/80">
                        {mcqs.length} {mcqs.length === 1 ? 'MCQ' : 'MCQs'}
                      </span>
                    </div>
                  )}

                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                    {currentTopic.name}
                  </h1>
                </header>

                {isCurrentTopicLocked ? (
                  /* LOCKED TOPIC PAYWALL CARD */
                  <div className="my-4 rounded-xl border border-amber-200 bg-gradient-to-br from-[#fefce8] via-white to-emerald-50/40 p-5 sm:p-6 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-1 rounded-full">
                        <Lock size={12} />
                        Locked Study Section
                      </span>
                      {activeUnlockPlan?.badge ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#00896b] bg-[#ebf9f5] border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <Sparkles size={10} />
                          {activeUnlockPlan.badge}
                        </span>
                      ) : null}
                    </div>

                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                        Unlock {currentTopic.name} &amp; All Locked Topics
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        {activeUnlockPlan?.description ||
                          'Get instant lifetime access to all locked study notes, examples, and topic MCQs.'}
                      </p>
                    </div>

                    {plans.length > 1 ? (
                      <div className="flex flex-wrap gap-2">
                        {plans.map((pl) => {
                          const selected = String(activeUnlockPlan?._id) === String(pl._id);
                          return (
                            <button
                              key={pl._id}
                              type="button"
                              onClick={() => setSelectedPlanId(pl._id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#00896b] text-white border-[#00896b]'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#00896b]'
                              }`}
                            >
                              {pl.name} • ₹{pl.price}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl sm:text-3xl font-black text-[#00896b]">
                            ₹{activeUnlockPlan?.price ?? 99}
                          </span>
                          {Number(activeUnlockPlan?.originalPrice) > Number(activeUnlockPlan?.price ?? 99) ? (
                            <span className="text-sm text-slate-400 line-through">
                              ₹{activeUnlockPlan.originalPrice}
                            </span>
                          ) : null}
                          <span className="text-xs font-bold text-slate-600">
                            • {activeUnlockPlan?.validityLabel || 'Lifetime Access'}
                          </span>
                        </div>
                        {Array.isArray(activeUnlockPlan?.features) && activeUnlockPlan.features.length > 0 ? (
                          <ul className="space-y-1 text-xs text-slate-700">
                            {activeUnlockPlan.features.map((feat, fIdx) => (
                              <li key={fIdx} className="flex items-center gap-1.5">
                                <CheckCircle2 size={13} className="text-[#00896b] shrink-0" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>

                      <div className="shrink-0 w-full sm:w-auto flex flex-col items-center gap-1.5">
                        <button
                          type="button"
                          disabled={paying}
                          onClick={() => {
                            setUnlockTargetTopic(currentTopic);
                            setUnlockModalOpen(true);
                          }}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#00b386] hover:bg-[#009e76] disabled:opacity-60 text-white font-bold text-sm px-6 py-3 rounded-lg shadow-xs transition-colors cursor-pointer"
                        >
                          {paying ? (
                            <Loader2 size={16} className="animate-spin" />
                          ) : (
                            <Lock size={15} />
                          )}
                          <span>
                            {paying
                              ? 'Opening Checkout...'
                              : `Unlock Now for ₹${activeUnlockPlan?.price ?? 99}`}
                          </span>
                        </button>
                        <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-500">
                          <ShieldCheck size={12} className="text-[#00896b]" />
                          100% Secure Razorpay Payment
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                {/* 2. TOPIC-REFERENCED MCQS (Shown ONLY if mcqs.length > 0) */}
                {mcqs.length > 0 && (
                  <section
                    aria-label="Topic Practice Questions"
                    className="bg-slate-50/80 border border-slate-200 rounded-xl overflow-hidden shadow-2xs"
                  >
                    <div className="px-4 py-3 bg-gradient-to-r from-blue-50 via-indigo-50/70 to-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                        <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                          Practice MCQs: {currentTopic.name}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        {mcqScore.attempted > 0 && (
                          <>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                              Score: {mcqScore.correct}/{mcqScore.attempted}
                            </span>
                            <button
                              type="button"
                              onClick={resetMcqs}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Reset</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200 bg-white">
                      {visibleMcqs.map((q, qIdx) => {
                        const qId = String(q._id || qIdx);
                        const chosenIdx = selectedAnswers[qId];
                        const hasChosen = chosenIdx !== undefined;
                        const correctIdx = resolveCorrectIndex(q);
                        const isRevealed = Boolean(revealedAnswers[qId]) || hasChosen;
                        const questionText = stripHtmlToPlainText(q.content || '');
                        const explanationText = stripHtmlToPlainText(q.ans_info || '');
                        const qImg = q.question_image ? getImageUrl(q.question_image, null) : null;

                        return (
                          <div key={qId} className="p-4 space-y-3">
                            <div className="flex items-start gap-2.5">
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-blue-600 text-white text-xs font-bold shrink-0 mt-0.5">
                                {qIdx + 1}
                              </span>
                              <div className="min-w-0 flex-1 space-y-2">
                                {q.instruction && (
                                  <p className="text-xs italic text-slate-500">
                                    {stripHtmlToPlainText(q.instruction)}
                                  </p>
                                )}
                                <div className="text-sm sm:text-[15px] font-semibold text-slate-900 leading-relaxed">
                                  {questionText}
                                </div>
                                {qImg && (
                                  <img
                                    src={qImg}
                                    alt={`Question ${qIdx + 1}`}
                                    className="max-h-48 rounded-lg border border-slate-200 object-contain"
                                  />
                                )}
                              </div>
                            </div>

                            {/* Options */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-0 sm:pl-8">
                              {(q.options || []).map((opt, optIdx) => {
                                const isThisSelected = chosenIdx === optIdx;
                                const isThisCorrect = correctIdx === optIdx;

                                let btnClass =
                                  'bg-slate-50 hover:bg-blue-50/70 border-slate-200 text-slate-800';
                                if (isRevealed) {
                                  if (isThisCorrect) {
                                    btnClass =
                                      'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                                  } else if (isThisSelected) {
                                    btnClass =
                                      'bg-rose-50 border-rose-400 text-rose-900';
                                  } else {
                                    btnClass = 'bg-slate-50/60 border-slate-200 text-slate-500';
                                  }
                                }

                                return (
                                  <button
                                    key={optIdx}
                                    type="button"
                                    disabled={hasChosen}
                                    onClick={() => handleSelectOption(qId, optIdx)}
                                    className={`text-left px-3 py-2 rounded-lg border text-xs sm:text-sm transition flex items-start gap-2 cursor-pointer disabled:cursor-default ${btnClass}`}
                                  >
                                    <span className="font-bold shrink-0">
                                      ({OPTION_LETTERS[optIdx] || optIdx + 1})
                                    </span>
                                    <span className="flex-1 break-words">
                                      {stripHtmlToPlainText(opt?.text || '')}
                                    </span>
                                    {isRevealed && isThisCorrect && (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    )}
                                    {isRevealed && isThisSelected && !isThisCorrect && (
                                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>

                            {/* Toggle Solution / Explanation */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pl-0 sm:pl-8 pt-0.5">
                              <button
                                type="button"
                                onClick={() => toggleRevealAnswer(qId)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                              >
                                {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                <span>{isRevealed ? 'Hide Answer' : 'View Answer & Explanation'}</span>
                              </button>
                            </div>

                            {isRevealed && (
                              <div className="sm:ml-8 p-3 rounded-lg bg-emerald-50/70 border border-emerald-200/80 text-xs text-slate-700 space-y-1">
                                <div className="font-bold text-emerald-800">
                                  Correct Answer:{' '}
                                  {correctIdx >= 0
                                    ? `Option (${OPTION_LETTERS[correctIdx] || correctIdx + 1})`
                                    : q.correct_answer || '—'}
                                </div>
                                {explanationText && (
                                  <p className="leading-relaxed text-slate-700">{explanationText}</p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {(mcqs.length > INITIAL_VISIBLE_MCQS || currentTopic?.slug) && (
                      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        {mcqs.length > INITIAL_VISIBLE_MCQS ? (
                          <button
                            type="button"
                            onClick={() => setShowAllMcqs((prev) => !prev)}
                            className="font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                          >
                            {showAllMcqs
                              ? `Show Fewer Questions`
                              : `Show All ${mcqs.length} Questions (+${mcqs.length - INITIAL_VISIBLE_MCQS} more)`}
                          </button>
                        ) : (
                          <span className="text-slate-500 font-medium">
                            Showing all {mcqs.length} topic {mcqs.length === 1 ? 'question' : 'questions'}
                          </span>
                        )}

                        <Link
                          href={`/mcq-questions/${subject.slug}`}
                          className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline"
                        >
                          <span>Full {subject.name} MCQ Bank</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    )}
                  </section>
                )}

                {/* 3. TOPIC CONTENT (After Title & Optional MCQs) */}
                {topicImageUrl && (
                  <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-2xs">
                    <img
                      src={topicImageUrl}
                      alt={currentTopic.name}
                      className="w-full max-h-[380px] object-contain mx-auto"
                    />
                  </div>
                )}

                {cleanedTopicHtml ? (
                  <div
                    className="topic-article-content"
                    dangerouslySetInnerHTML={{ __html: cleanedTopicHtml }}
                  />
                ) : mcqs.length === 0 ? (
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-600">
                    Study notes for <strong>{currentTopic.name}</strong> are being updated. Check back soon or explore related topics in the left navigation.
                  </div>
                ) : null}
                  </>
                )}

                {/* Previous / Next Topic Footer */}
                {(prevTopic || nextTopic) && (
                  <nav className="pt-4 mt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    {prevTopic ? (
                      <Link
                        href={buildTopicHref(prevTopic.slug)}
                        className="w-full sm:w-fit sm:max-w-[48%] px-4 py-2.5 rounded-lg border border-slate-200 hover:border-blue-400 bg-slate-50/60 hover:bg-blue-50/40 transition group flex items-center gap-2.5"
                      >
                        <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block leading-tight">
                            Previous Topic
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-blue-600 truncate block">
                            {prevTopic.name}
                          </span>
                        </div>
                      </Link>
                    ) : (
                      <div className="hidden sm:block" />
                    )}

                    {nextTopic && (
                      <Link
                        href={buildTopicHref(nextTopic.slug)}
                        className="w-full sm:w-fit sm:max-w-[48%] px-4 py-2.5 rounded-lg border border-slate-200 hover:border-blue-400 bg-slate-50/60 hover:bg-blue-50/40 transition group flex items-center justify-between sm:justify-end text-right gap-2.5"
                      >
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block leading-tight">
                            Next Topic
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-blue-600 truncate block">
                            {nextTopic.name}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
                      </Link>
                    )}
                  </nav>
                )}
              </article>
            )}
          </section>

          {/* ================= RIGHT COLUMN: AD + JOBS / MCQ WIDGET ================= */}
          <aside className="space-y-6 lg:sticky lg:top-20 self-start">
            <SidebarTopSquareAd />

            <div className="bg-[#f0f2f5] border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
              <div className="flex items-center bg-[#e4e7ec] border-b border-slate-300">
                <button
                  type="button"
                  onClick={() => setSidebarTab('expiring')}
                  className={`flex-1 py-3 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${
                    sidebarTab === 'expiring'
                      ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600'
                      : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                  }`}
                >
                  Jobs Expiring Soon
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('mcq')}
                  className={`flex-1 py-3 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${
                    sidebarTab === 'mcq'
                      ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600'
                      : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                  }`}
                >
                  MCQ Questions
                </button>
              </div>

              <div className="p-4 bg-[#f0f2f5]">
                {sidebarTab === 'expiring' ? (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-3 pb-2 border-b border-slate-300">
                      <span className="text-slate-700 font-medium">
                        {expiringTotal > 0
                          ? `${expiringTotal} Jobs expiring in 30 Days`
                          : 'Upcoming Deadlines'}
                      </span>
                      <Link
                        href="/jobs-expiring-in-30-days"
                        className="text-blue-600 font-bold hover:underline"
                      >
                        View All
                      </Link>
                    </div>
                    <div className="space-y-2.5">
                      {expiringJobs.map((job) => (
                        <Link
                          key={job._id || job.slug}
                          href={`/job/${job.slug || job._id}`}
                          className="flex items-start gap-2.5 p-2 rounded-lg bg-white hover:bg-blue-50/50 border border-slate-200/80 transition group"
                        >
                          <img
                            src={getImageUrl(job.featured_media || job.image)}
                            alt={job.title}
                            className="w-12 h-9 object-cover rounded border border-slate-100 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-2 leading-snug">
                              {job.title}
                            </h4>
                            <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                              <Clock className="w-3 h-3 text-amber-500" />
                              Last Date: {formatShortDate(job.app_ends || job.last_date)}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs mb-2 pb-2 border-b border-slate-300">
                      <span className="text-slate-700 font-medium">Browse Subjects</span>
                      <Link href="/subjects" className="text-blue-600 font-bold hover:underline">
                        All Subjects
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {relatedSubjects.map((sub) => (
                        <Link
                          key={sub._id || sub.slug}
                          href={`/subjects/${sub.slug}`}
                          className="flex items-center justify-between px-3 py-2 bg-white hover:bg-blue-50/70 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 hover:text-blue-600 transition"
                        >
                          <span className="truncate">{sub.name}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />

      {/* Topic Plan Unlock Modal */}
      {unlockModalOpen && !hasTopicAccess ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[1px] p-3">
          <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#fefce8] via-white to-emerald-50/50 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
                  <Lock size={14} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 truncate">
                    Unlock {unlockTargetTopic?.name || currentTopic?.name || 'Locked Topic'}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    Select a plan to unlock all locked study notes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUnlockModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {plans.length > 1 ? (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Choose Unlock Plan
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {plans.map((pl) => {
                      const selected = String(activeUnlockPlan?._id) === String(pl._id);
                      return (
                        <button
                          key={pl._id}
                          type="button"
                          onClick={() => setSelectedPlanId(pl._id)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            selected
                              ? 'bg-[#ebf9f5] border-[#00b386] text-slate-900'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold">{pl.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {pl.validityLabel || pl.durationType}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-sm font-extrabold text-[#00896b]">₹{pl.price}</span>
                            {Number(pl.originalPrice) > Number(pl.price) ? (
                              <span className="block text-[10px] text-slate-400 line-through">
                                ₹{pl.originalPrice}
                              </span>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-emerald-200 bg-[#ebf9f5]/45 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-slate-900">
                      {activeUnlockPlan?.name || 'Lifetime Topic Notes Pass'}
                    </div>
                    <div className="text-xs font-semibold text-slate-600">
                      {activeUnlockPlan?.validityLabel || 'Lifetime Access'}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-[#00896b]">
                      ₹{activeUnlockPlan?.price ?? 99}
                    </span>
                    {Number(activeUnlockPlan?.originalPrice) > Number(activeUnlockPlan?.price ?? 99) ? (
                      <span className="block text-xs text-slate-400 line-through">
                        ₹{activeUnlockPlan.originalPrice}
                      </span>
                    ) : null}
                  </div>
                </div>

                {Array.isArray(activeUnlockPlan?.features) && activeUnlockPlan.features.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-slate-700 pt-1 border-t border-emerald-200/60">
                    {activeUnlockPlan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-[#00896b] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <button
                type="button"
                disabled={paying}
                onClick={() => startRazorpayUnlock()}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#00b386] hover:bg-[#009e76] disabled:opacity-60 text-white font-bold text-sm px-5 py-3 rounded-lg shadow-xs transition-colors cursor-pointer"
              >
                {paying ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
                <span>
                  {paying
                    ? 'Opening Razorpay...'
                    : `Pay ₹${activeUnlockPlan?.price ?? 99} & Unlock All Topics`}
                </span>
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck size={13} className="text-[#00896b]" />
                <span>Instant lifetime access • 100% Secure Razorpay Checkout</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

