'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Header from '@/components/Header';
import LiveTicker from '@/components/LiveTicker';
import Footer from '@/components/Footer';
import { useAuthModal } from '@/context/AuthModalContext';
import { useToast } from '@/context/ToastContext';
import { getImageUrl } from '@/utils/image';
import {
  StateTabFeaturedBanner,
  StateTabTopDescription,
  formatEditorRichHtml,
} from '@/components/state/StateTabContentBlocks';
import {
  SUBJECTS_LIST,
  STATES_LIST,
  EXAMS_LIST,
  getTaxonomyInfo,
  getStateExamTaxonomyInfo,
  getStateTopicTaxonomyInfo,
  getSubjectComboTaxonomyInfo,
  buildSubjectMcqUrl,
  fetchMcqPageSeo,
} from '@/utils/mcqTaxonomies';

const SUBJECT_TAXONOMY_TYPES = new Set([
  'subject',
  'subject_state',
  'subject_topic',
  'subject_state_topic',
]);

const isSubjectTaxonomy = (type) => SUBJECT_TAXONOMY_TYPES.has(type);

const resolveClientTaxonomy = ({
  taxInfo,
  slug,
  stateSlug,
  examSlug,
  topicSlug,
  language,
  questionCount,
}) => {
  if (stateSlug) {
    return getSubjectComboTaxonomyInfo({
      subjectSlug: slug,
      stateSlug,
      topicSlug,
      language,
      questionCount,
    });
  }
  if (topicSlug) {
    const isKnownState = STATES_LIST.some((s) => s.slug === String(slug || '').toLowerCase());
    if (!isKnownState) {
      return getSubjectComboTaxonomyInfo({
        subjectSlug: slug,
        topicSlug,
        language,
        questionCount,
      });
    }
    return getStateTopicTaxonomyInfo(slug, topicSlug, language, questionCount);
  }
  if (examSlug) {
    return getStateExamTaxonomyInfo(slug, examSlug, language, questionCount);
  }
  if (taxInfo && taxInfo.language === language) {
    return taxInfo;
  }
  return getTaxonomyInfo(slug, language, questionCount);
};
import EduAiAnalysisModal from '@/components/EduAiAnalysisModal';
import DynamicAdSlot from '@/components/DynamicAdSlot';
import SidebarTopSquareAd from '@/components/SidebarTopSquareAd';
import {
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Share2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  BookOpen,
  Send,
  Globe,
  Briefcase,
  Layers,
  Sparkles,
  Search,
  X,
  RotateCcw,
  Trophy,
  Award,
  HelpCircle,
  Timer,
  Play,
  Pause,
  Flame,
  Filter,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  Lightbulb,
  MessageSquare,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Flag,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AnimatedClock,
  AnimatedZap,
  AnimatedSparkles,
  AnimatedCheckCircle,
  AnimatedAward,
  AnimatedAiEye,
  AnimatedBrain,
  AnimatedRotateCcw,
} from '@/components/AnimatedIcons';
import { BACKEND_URL } from '@/utils/api';



const MOBILE_QUICK_TOPICS = [
  { name: 'All GK', slug: 'general-knowledge', type: 'subject', icon: '⚡' },
  { name: 'History', slug: 'history', type: 'subject', icon: '📜' },
  { name: 'Geography', slug: 'geography', type: 'subject', icon: '🌍' },
  { name: 'Polity', slug: 'polity', type: 'subject', icon: '⚖️' },
  { name: 'Science', slug: 'science', type: 'subject', icon: '🔬' },
  { name: 'Hindi', slug: 'hindi', type: 'subject', icon: '🔤' },
  { name: 'English', slug: 'english', type: 'subject', icon: '📖' },
  { name: 'Mathematics', slug: 'mathematics', type: 'subject', icon: '🔢' },
  { name: 'Computer', slug: 'computer', type: 'subject', icon: '💻' },
  { name: 'Economics', slug: 'economics', type: 'subject', icon: '📊' },
  { name: 'States GK (32)', type: 'open_tab', tab: 'state', icon: '🏛️' },
  { name: 'Govt Exams (14)', type: 'open_tab', tab: 'exam', icon: '🎯' },
];

const formatShortDate = (dateStr) => {
  if (!dateStr) return 'Sep 25';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

// Professional Exam Hierarchy & Priority Sorting for Clean Presentation
const EXAM_TIER_PRIORITIES = [
  // Tier 1: Union Civil Services & Defence Officers
  { match: /^(ias|upsc|civil\s*services|nda|cds|cse)/i, tier: 10 },
  // Tier 2: State Public Service Commissions (PCS)
  { match: /(^|\b)(pcs|ukpsc|uppsc|bpsc|mppsc|rpsc|hpsc|jpsc|ras|ro\s*aro)(\b|$)/i, tier: 20 },
  { match: /(^|\b)(lower\s*pcs)(\b|$)/i, tier: 25 },
  // Tier 3: National Staff Selection Commission (SSC)
  { match: /(^|\b)(ssc|cgl|chsl|cpo|mts|ssc\s*gd)(\b|$)/i, tier: 30 },
  // Tier 4: Banking & Financial Institutions
  { match: /(^|\b)(bank\s*po|sbi|ibps|rbi)(\b|$)/i, tier: 40 },
  { match: /(^|\b)(bank\s*special|bank\s*clerk|bank)(\b|$)/i, tier: 45 },
  // Tier 5: Railways (RRB)
  { match: /(^|\b)(railway|rrb|ntpc|alp)(\b|$)/i, tier: 50 },
  { match: /(^|\b)(group\s*d)(\b|$)/i, tier: 55 },
  // Tier 6: Teaching & Eligibility
  { match: /(^|\b)(ctet|utet|tet|net|set|b\.?\s*ed|d\.?el\.?ed)(\b|$)/i, tier: 60 },
  // Tier 7: State Subordinate Services (Group C / VDO / Lekhpal / Patwari)
  { match: /(^|\b)(group\s*c|uksssc|upsssc|vdo|vpdo|patwari|lekhpal)(\b|$)/i, tier: 70 },
  // Tier 8: Police & Uniformed Forces
  { match: /(^|\b)(police|sub\s*inspector|si|constable|jail\s*warden)(\b|$)/i, tier: 80 },
  // Tier 9: University Entrance / Higher Aptitude
  { match: /(^|\b)(cuet|cat|mat|clat|neet|jee)(\b|$)/i, tier: 90 },
];

const getExamPriority = (examName) => {
  const clean = String(examName || '').trim();
  for (const entry of EXAM_TIER_PRIORITIES) {
    if (entry.match.test(clean)) return entry.tier;
  }
  return 100;
};

const sortExamsInProfessionalOrder = (examList) => {
  return [...examList].sort((a, b) => {
    const pA = getExamPriority(a);
    const pB = getExamPriority(b);
    if (pA !== pB) return pA - pB;
    return String(a).localeCompare(String(b));
  });
};

const sortYearsDescending = (yearList) => {
  return [...yearList].sort((a, b) => {
    const numA = parseInt(String(a).match(/\d{4}/)?.[0] || '0', 10);
    const numB = parseInt(String(b).match(/\d{4}/)?.[0] || '0', 10);
    if (numA && numB) return numB - numA;
    return String(b).localeCompare(String(a));
  });
};

export default function McqQuestionPage({
  initialSlug = 'general-knowledge',
  initialSubjectName = 'General Knowledge',
  initialStateSlug = '',
  initialExamSlug = '',
  initialTopicSlug = '',
  initialLanguage = 'English',
  taxInfo = null,
  seoOverride: initialSeoOverride = null,
  initialQuestionCount = 0,
  hideHeaderFooter = false,
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const { showToast } = useToast();

  // Constants for buffered questions loading: fetch 50, show 28 initially, load 28 more per click
  const BATCH_SIZE = 50;
  const INITIAL_VISIBLE = 28;
  const STEP_VISIBLE = 28;

  const [currentSlug, setCurrentSlug] = useState(initialSlug);
  const [language, setLanguage] = useState(initialLanguage);
  const [prevInitialLanguage, setPrevInitialLanguage] = useState(initialLanguage);
  const [seoOverride, setSeoOverride] = useState(initialSeoOverride);
  const [totalQuestions, setTotalQuestions] = useState(Number(initialQuestionCount) || 0);

  // Sync language state cleanly without synchronous effect warnings
  if (initialLanguage !== prevInitialLanguage) {
    setPrevInitialLanguage(initialLanguage);
    setLanguage(initialLanguage);
  }

  const [prevTaxInfo, setPrevTaxInfo] = useState(taxInfo);
  const [prevInitialSlug, setPrevInitialSlug] = useState(initialSlug);
  const [prevInitialStateSlug, setPrevInitialStateSlug] = useState(initialStateSlug);
  const [prevInitialTopicSlug, setPrevInitialTopicSlug] = useState(initialTopicSlug);
  const [prevInitialExamSlug, setPrevInitialExamSlug] = useState(initialExamSlug);

  const [taxonomy, setTaxonomy] = useState(() =>
    resolveClientTaxonomy({
      taxInfo,
      slug: initialSlug,
      stateSlug: initialStateSlug,
      examSlug: initialExamSlug,
      topicSlug: initialTopicSlug,
      language: initialLanguage,
      questionCount: initialQuestionCount,
    })
  );

  // Re-sync taxonomy & overrides whenever navigation passes new props
  if (
    taxInfo !== prevTaxInfo ||
    initialSlug !== prevInitialSlug ||
    initialStateSlug !== prevInitialStateSlug ||
    initialTopicSlug !== prevInitialTopicSlug ||
    initialExamSlug !== prevInitialExamSlug
  ) {
    setPrevTaxInfo(taxInfo);
    setPrevInitialSlug(initialSlug);
    setPrevInitialStateSlug(initialStateSlug);
    setPrevInitialTopicSlug(initialTopicSlug);
    setPrevInitialExamSlug(initialExamSlug);

    const nextTax = resolveClientTaxonomy({
      taxInfo,
      slug: initialSlug,
      stateSlug: initialStateSlug,
      examSlug: initialExamSlug,
      topicSlug: initialTopicSlug,
      language: initialLanguage,
      questionCount: initialQuestionCount,
    });

    setTaxonomy(nextTax);
    setCurrentSlug(initialSlug);
    setSeoOverride(initialSeoOverride);
    setTotalQuestions(Number(initialQuestionCount) || 0);
  }

  // Buffered questions management: fetch 50 by default, display 28 initially
  const [allQuestions, setAllQuestions] = useState([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [siteTotalCount, setSiteTotalCount] = useState(11300);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [apiPage, setApiPage] = useState(1);
  const [newlyLoadedStartIndex, setNewlyLoadedStartIndex] = useState(0);

  // The slice of questions currently visible to the student
  const questions = useMemo(() => {
    return allQuestions.slice(0, visibleCount);
  }, [allQuestions, visibleCount]);
  const [expiringJobs, setExpiringJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [rightTab, setRightTab] = useState('expiring');

  // Exclusive Single-Accordion Filter ('subject' | 'state' | 'exam' | null)
  // By default, subjectwise is open (or matches current taxonomy if state/exam)
  const [activeAccordion, setActiveAccordion] = useState(() => {
    const tax = taxInfo || getTaxonomyInfo(initialSlug);
    return tax?.type === 'state' || tax?.type === 'state_exam' || tax?.type === 'state_topic'
      ? 'state'
      : tax?.type === 'exam'
        ? 'exam'
        : 'subject';
  });

  const toggleAccordion = (type) => {
    setActiveAccordion((prev) => (prev === type ? null : type));
  };
  const [showMoreIntro, setShowMoreIntro] = useState(false);

  const [subjectSearch, setSubjectSearch] = useState('');
  const [stateSearch, setStateSearch] = useState('');
  const [examSearch, setExamSearch] = useState('');

  const filteredSubjects = useMemo(() => {
    if (!subjectSearch.trim()) return SUBJECTS_LIST;
    const q = subjectSearch.toLowerCase().trim();
    return SUBJECTS_LIST.filter((s) => s.name.toLowerCase().includes(q));
  }, [subjectSearch]);

  const filteredStates = useMemo(() => {
    if (!stateSearch.trim()) return STATES_LIST;
    const q = stateSearch.toLowerCase().trim();
    return STATES_LIST.filter((s) => s.name.toLowerCase().includes(q));
  }, [stateSearch]);

  const filteredExams = useMemo(() => {
    if (!examSearch.trim()) return EXAMS_LIST;
    const q = examSearch.toLowerCase().trim();
    return EXAMS_LIST.filter((e) => e.name.toLowerCase().includes(q));
  }, [examSearch]);

  const [userAnswers, setUserAnswers] = useState({});
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [savedQuestions, setSavedQuestions] = useState({});
  const [isFullscreenMode, setIsFullscreenMode] = useState(false);
  const [activeDiscussQuestion, setActiveDiscussQuestion] = useState(null);
  const [newCommentText, setNewCommentText] = useState('');
  const [questionComments, setQuestionComments] = useState({});
  const [shareUrl, setShareUrl] = useState('');
  const [zoomedImage, setZoomedImage] = useState(null);

  // Deterministic random seed per visitor session for state pages (ensures smooth pagination without duplicates)
  const [sessionSeed] = useState(() => Math.floor(Math.random() * 90000) + 10000);
  const [stateTopics, setStateTopics] = useState([]);
  const [subjectTopics, setSubjectTopics] = useState([]);

  // 🚩 Question Report Modal State
  const [reportingQuestion, setReportingQuestion] = useState(null);
  const [reportReason, setReportReason] = useState('Wrong Answer Key');
  const [reportSelectedOption, setReportSelectedOption] = useState(-1);
  const [isCustomOption, setIsCustomOption] = useState(false);
  const [customOptionText, setCustomOptionText] = useState('');
  const [reportRemarks, setReportRemarks] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // ⏱️ Practice Stopwatch State
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState(false);
  const [isStopwatchPaused, setIsStopwatchPaused] = useState(false);

  // 📱 Mobile Filter Drawer State
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [mobileFilterTab, setMobileFilterTab] = useState('subject'); // 'subject' | 'state' | 'exam'
  const [mobileFilterSearch, setMobileFilterSearch] = useState('');

  // Load saved bookmarks from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('saved_mcqs');
      if (saved) setSavedQuestions(JSON.parse(saved));
    } catch (err) { }
  }, []);

  // Fetch topics available for this state (powers the Topic filter pill on state MCQ pages)
  useEffect(() => {
    const isStateTaxonomy =
      taxonomy?.type === 'state' ||
      taxonomy?.type === 'state_exam' ||
      taxonomy?.type === 'state_topic';
    if (!isStateTaxonomy) return;

    const targetState = taxonomy?.stateSlug || currentSlug;
    if (!targetState) return;

    let isMounted = true;
    fetch(`${BACKEND_URL}/apis/v1/states/${targetState}/topics`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data?.success && Array.isArray(data.data)) {
          setStateTopics(data.data);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch state topics:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [taxonomy?.type, taxonomy?.stateSlug, currentSlug]);

  // Fetch topics available for this Subject (optionally scoped by State)
  useEffect(() => {
    if (!isSubjectTaxonomy(taxonomy?.type)) return;

    const targetSubject = taxonomy?.subjectSlug || currentSlug;
    if (!targetSubject) return;

    let isMounted = true;
    const params = new URLSearchParams({
      limit: '150',
      subject: targetSubject,
      includeQuestionTopics: 'true',
    });
    if (taxonomy?.stateSlug) {
      params.set('state', taxonomy.stateSlug);
    }

    fetch(`${BACKEND_URL}/apis/v1/topics?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data?.success && Array.isArray(data.data)) {
          setSubjectTopics(data.data);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch subject topics:', err);
      });

    return () => {
      isMounted = false;
    };
  }, [taxonomy?.type, taxonomy?.subjectSlug, taxonomy?.stateSlug, currentSlug]);

  // Handle ESC key to exit Fullscreen Mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isFullscreenMode) {
        setIsFullscreenMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreenMode]);

  // Lock body scroll when mobile filter drawer or fullscreen mode is open
  useEffect(() => {
    if (isMobileFilterOpen || isFullscreenMode) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileFilterOpen, isFullscreenMode]);

  // Mobile Filter Search compute
  const mobileFilteredItems = useMemo(() => {
    let sourceList = SUBJECTS_LIST;
    if (mobileFilterTab === 'state') sourceList = STATES_LIST;
    else if (mobileFilterTab === 'exam') sourceList = EXAMS_LIST;

    if (!mobileFilterSearch.trim()) return sourceList;
    const q = mobileFilterSearch.toLowerCase().trim();
    return sourceList.filter((item) => item.name.toLowerCase().includes(q));
  }, [mobileFilterTab, mobileFilterSearch]);

  // 🧠 Edu AI Performance Analysis Modal State
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [initialAiTab, setInitialAiTab] = useState('subjects');
  const [lastAnalyzedAnswers, setLastAnalyzedAnswers] = useState(null);

  // Fingerprint of current user answers
  const answersFingerprint = useMemo(() => {
    return JSON.stringify(userAnswers || {});
  }, [userAnswers]);

  const isAlreadyAnalyzed =
    lastAnalyzedAnswers !== null &&
    lastAnalyzedAnswers === answersFingerprint &&
    Object.keys(userAnswers || {}).length > 0;

  const handleAnalysisComplete = useCallback((snapshot) => {
    setLastAnalyzedAnswers(snapshot);
  }, []);

  // Jump to specific question from AI Matrix Grid
  const handleJumpToQuestion = (idx) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(`question-box-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-4', 'ring-blue-500/50', 'bg-blue-50/50', 'rounded-2xl', 'transition-all', 'duration-500');
      setTimeout(() => {
        el.classList.remove('ring-4', 'ring-blue-500/50', 'bg-blue-50/50', 'rounded-2xl');
      }, 2500);
    }
  };

  // Stopwatch ticking interval
  useEffect(() => {
    let interval = null;
    if (isStopwatchRunning) {
      interval = setInterval(() => {
        setStopwatchSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isStopwatchRunning]);

  // ⏱️ Automatically stop and pause stopwatch when user starts/opens AI Analysis
  useEffect(() => {
    if (isAiModalOpen) {
      setIsStopwatchRunning(false);
      setIsStopwatchPaused(true);
    }
  }, [isAiModalOpen]);

  // Format stopwatch MM:SS or HH:MM:SS
  const formatStopwatchTime = (totalSec) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Toggle Pause/Resume
  const handleToggleStopwatch = () => {
    if (isStopwatchRunning) {
      setIsStopwatchRunning(false);
      setIsStopwatchPaused(true);
    } else {
      if (stats.attempted > 0 || stopwatchSeconds > 0) {
        setIsStopwatchRunning(true);
        setIsStopwatchPaused(false);
      }
    }
  };

  // Hydration-safe share URL resolution & defensive query cleanup
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (window.location.search) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      setShareUrl(`${window.location.origin}${window.location.pathname}`);
    }
  }, [currentSlug, visibleCount]);

  // Reactive sync when route parameter or initialSlug changes
  useEffect(() => {
    if (initialSlug && initialSlug !== currentSlug) {
      setCurrentSlug(initialSlug);
      setVisibleCount(INITIAL_VISIBLE);
      setNewlyLoadedStartIndex(0);
      setShowMoreIntro(false);
    }
  }, [initialSlug, currentSlug]);

  // Reset introduction collapse state whenever category or language changes
  useEffect(() => {
    setShowMoreIntro(false);
  }, [currentSlug, language]);

  // Update taxonomy dynamically whenever currentSlug, language, or question count changes
  useEffect(() => {
    const isCurrentRouteSlug = currentSlug === initialSlug;
    const tax = resolveClientTaxonomy({
      taxInfo: isCurrentRouteSlug ? taxInfo : null,
      slug: currentSlug,
      stateSlug: isCurrentRouteSlug ? initialStateSlug : '',
      examSlug: isCurrentRouteSlug ? initialExamSlug : '',
      topicSlug: isCurrentRouteSlug ? initialTopicSlug : '',
      language,
      questionCount: totalQuestions,
    });
    setTaxonomy(tax);
    if (tax?.type === 'state' || tax?.type === 'state_exam' || tax?.type === 'state_topic') {
      setActiveAccordion('state');
    } else if (tax?.type === 'exam') {
      setActiveAccordion('exam');
    } else {
      setActiveAccordion('subject');
    }
  }, [
    currentSlug,
    language,
    totalQuestions,
    initialSlug,
    initialStateSlug,
    initialExamSlug,
    initialTopicSlug,
    taxInfo,
  ]);

  // Fetch dynamic SEO override from backend when category or language changes
  useEffect(() => {
    let isMounted = true;
    const loadDynamicSeo = async () => {
      try {
        const isSubjectRoute = isSubjectTaxonomy(taxonomy?.type);
        const seoData = await fetchMcqPageSeo({
          slug: currentSlug,
          language,
          type: taxonomy?.type,
          subjectSlug: isSubjectRoute ? (taxonomy?.subjectSlug || currentSlug) : undefined,
          stateSlug: taxonomy?.stateSlug,
          examSlug: taxonomy?.examSlug,
          topicSlug: taxonomy?.topicSlug,
        });
        if (!isMounted) return;
        if (seoData?.seo) {
          setSeoOverride(seoData.seo);
        } else {
          setSeoOverride(null);
        }
        if (typeof seoData?.question_count === 'number' && seoData.question_count > 0) {
          setTotalQuestions((prev) => (prev > 0 ? prev : seoData.question_count));
        }
      } catch (err) {
        console.warn('Error fetching dynamic MCQ page SEO:', err);
      }
    };
    loadDynamicSeo();
    return () => { isMounted = false; };
  }, [
    currentSlug,
    language,
    taxonomy?.type,
    taxonomy?.subjectSlug,
    taxonomy?.stateSlug,
    taxonomy?.examSlug,
    taxonomy?.topicSlug,
  ]);

  // Dynamic Browser Tab Title & Meta SEO Update
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const metaTitle = seoOverride?.meta_title || taxonomy.title;
      document.title = metaTitle;

      // Update meta description
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.setAttribute('content', seoOverride?.meta_description || taxonomy.description);

      // Update canonical link
      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      const isHindi = language === 'Hindi';
      const defaultPath = isSubjectTaxonomy(taxonomy.type)
        ? buildSubjectMcqUrl({
          subjectSlug: taxonomy.subjectSlug || currentSlug,
          stateSlug: taxonomy.stateSlug || '',
          topicSlug: taxonomy.topicSlug || '',
          language,
        })
        : taxonomy.type === 'state_topic'
          ? (isHindi
            ? `/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.topicSlug}/hindi-language/mcq-questions`
            : `/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.topicSlug}/mcq-questions`)
          : taxonomy.type === 'state_exam'
            ? (isHindi
              ? `/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.examSlug}/hindi-language/mcq-questions`
              : `/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.examSlug}/mcq-questions`)
            : taxonomy.type === 'state'
              ? (isHindi
                ? `/state/${currentSlug}/hindi-language/mcq-questions`
                : `/state/${currentSlug}/mcq-questions`)
              : (isHindi
                ? `/${currentSlug}/hindi-language/mcq-questions`
                : `/${currentSlug}/mcq-questions`);
      const canonicalUrl = seoOverride?.canonical_url || `https://educationmasters.in${defaultPath}/`;
      canonical.setAttribute('href', canonicalUrl);
    }
  }, [taxonomy, currentSlug, totalQuestions, language, seoOverride]);

  const handleToggleLanguage = (targetLang) => {
    const nextLang = targetLang || (language === 'English' ? 'Hindi' : 'English');
    setLanguage(nextLang);
    setVisibleCount(INITIAL_VISIBLE);
    setNewlyLoadedStartIndex(0);
    setUserAnswers({});
    setRevealedAnswers({});

    const targetSlug = currentSlug || 'general-knowledge';
    if (isSubjectTaxonomy(taxonomy.type)) {
      router.push(
        buildSubjectMcqUrl({
          subjectSlug: taxonomy.subjectSlug || targetSlug,
          stateSlug: taxonomy.stateSlug || '',
          topicSlug: taxonomy.topicSlug || '',
          language: nextLang,
        })
      );
      return;
    }

    const isState = taxonomy.type === 'state';
    const isStateExam = taxonomy.type === 'state_exam';
    const isStateTopic = taxonomy.type === 'state_topic';

    if (nextLang === 'Hindi') {
      if (isStateTopic && (taxonomy.stateSlug || currentSlug) && taxonomy.topicSlug) {
        router.push(`/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.topicSlug}/hindi-language/mcq-questions`);
      } else if (isStateExam && taxonomy.stateSlug && taxonomy.examSlug) {
        router.push(`/state/${taxonomy.stateSlug}/${taxonomy.examSlug}/hindi-language/mcq-questions`);
      } else if (isState) {
        router.push(`/state/${targetSlug}/hindi-language/mcq-questions`);
      } else {
        router.push(`/${targetSlug}/hindi-language/mcq-questions`);
      }
    } else {
      if (isStateTopic && (taxonomy.stateSlug || currentSlug) && taxonomy.topicSlug) {
        router.push(`/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.topicSlug}/mcq-questions`);
      } else if (isStateExam && taxonomy.stateSlug && taxonomy.examSlug) {
        router.push(`/state/${taxonomy.stateSlug}/${taxonomy.examSlug}/mcq-questions`);
      } else if (isState) {
        router.push(`/state/${targetSlug}/mcq-questions`);
      } else {
        router.push(`/${targetSlug}/mcq-questions`);
      }
    }
  };

  const handleSelectTaxonomy = (targetSlug, targetType) => {
    setIsMobileFilterOpen(false);
    if (targetSlug === currentSlug && !taxonomy?.stateSlug && !taxonomy?.topicSlug) return;
    setCurrentSlug(targetSlug);
    setVisibleCount(INITIAL_VISIBLE);
    setNewlyLoadedStartIndex(0);
    setUserAnswers({});
    setRevealedAnswers({});
    const targetTax = getTaxonomyInfo(targetSlug, language);
    const type = targetType || targetTax.type;
    const isHindi = language === 'Hindi';
    if (type === 'state') {
      router.push(isHindi ? `/state/${targetSlug}/hindi-language/mcq-questions` : `/state/${targetSlug}/mcq-questions`);
    } else if (type === 'subject' && isSubjectTaxonomy(taxonomy?.type) && taxonomy?.stateSlug) {
      router.push(
        buildSubjectMcqUrl({
          subjectSlug: targetSlug,
          stateSlug: taxonomy.stateSlug,
          language,
        })
      );
    } else {
      router.push(isHindi ? `/${targetSlug}/hindi-language/mcq-questions` : `/${targetSlug}/mcq-questions`);
    }
  };

  // Helper to fetch questions batch from API
  const fetchQuestionsBatch = useCallback(async (pageNum, limit = BATCH_SIZE) => {
    try {
      const queryParams = new URLSearchParams({
        page: String(pageNum),
        limit: String(limit),
      });

      if (taxonomy.type === 'state_topic') {
        queryParams.set('state', taxonomy.stateSlug || taxonomy.slug);
        queryParams.set('topic', taxonomy.topicSlug);
      } else if (taxonomy.type === 'state_exam') {
        queryParams.set('state', taxonomy.stateSlug || taxonomy.slug);
        queryParams.set('exam', taxonomy.examSlug);
      } else if (taxonomy.type === 'exam') {
        queryParams.set('exam', taxonomy.rawName || taxonomy.slug);
      } else if (taxonomy.type === 'state') {
        queryParams.set('state', taxonomy.rawName || taxonomy.slug);
      } else if (isSubjectTaxonomy(taxonomy.type)) {
        queryParams.set('subject', taxonomy.subjectSlug || taxonomy.slug);
        if (taxonomy.stateSlug) {
          queryParams.set('state', taxonomy.stateSlug);
        }
        if (taxonomy.topicSlug) {
          queryParams.set('topic', taxonomy.topicSlug);
        }
      } else {
        queryParams.set('subject', taxonomy.slug);
      }

      // Random order for state pages (state, state exam, and state topic)
      if (taxonomy.type === 'state' || taxonomy.type === 'state_exam' || taxonomy.type === 'state_topic') {
        queryParams.set('sort', 'random');
        queryParams.set('seed', String(sessionSeed));
      }

      if (language && language !== 'all') {
        queryParams.set('language', language);
      }

      const res = await fetch(`${BACKEND_URL}/apis/v1/questions?${queryParams.toString()}`);
      const data = await res.json();
      return data;
    } catch (err) {
      console.error('Error fetching questions batch:', err);
      return null;
    }
  }, [taxonomy, language, sessionSeed]);

  const isPrefetchingRef = useRef(false);

  // Initial load: Fetch 50 questions, display 28 initially, prefetch next 50 in background
  useEffect(() => {
    let isMounted = true;
    const loadInitialBatch = async () => {
      setLoading(true);
      setAllQuestions([]);
      setVisibleCount(INITIAL_VISIBLE);
      setApiPage(1);
      setNewlyLoadedStartIndex(0);

      try {
        const data = await fetchQuestionsBatch(1, BATCH_SIZE);
        if (!isMounted || !data?.success) return;

        const fetchedItems = data.data || [];
        const total = typeof data.pagination?.total === 'number'
          ? data.pagination.total
          : fetchedItems.length;

        setAllQuestions(fetchedItems);
        setTotalQuestions(total);
        if (data.counts?.all) {
          setSiteTotalCount(data.counts.all);
        }
        setVisibleCount(Math.min(INITIAL_VISIBLE, total));

        // Background prefetch next 50 if more exist to ensure zero-latency Load More
        if (fetchedItems.length < total) {
          isPrefetchingRef.current = true;
          fetchQuestionsBatch(2, BATCH_SIZE).then((nextData) => {
            if (isMounted && nextData?.success && Array.isArray(nextData.data)) {
              setAllQuestions((prev) => {
                const existingIds = new Set(prev.map((q, i) => q._id || q.sql_id || i));
                const uniqueNew = nextData.data.filter((q, i) => !existingIds.has(q._id || q.sql_id || i));
                return [...prev, ...uniqueNew];
              });
              setApiPage(2);
            }
          }).catch((err) => {
            console.warn('Background prefetch error:', err);
          }).finally(() => {
            isPrefetchingRef.current = false;
          });
        }
      } catch (err) {
        console.error('Error loading initial questions:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadInitialBatch();

    return () => {
      isMounted = false;
    };
  }, [taxonomy, currentSlug, language, fetchQuestionsBatch]);

  // Load More: Reveals next 28 questions with smooth animation; answers and performance stats are preserved
  const handleLoadMore = async () => {
    if (loadingMore || visibleCount >= totalQuestions) return;

    const nextVisible = Math.min(visibleCount + STEP_VISIBLE, totalQuestions);
    setNewlyLoadedStartIndex(visibleCount);

    // If buffer already has enough questions loaded:
    if (allQuestions.length >= nextVisible) {
      setVisibleCount(nextVisible);

      // Check if buffer is running low (< 28 remaining) and fetch next 50 in background
      const bufferRemaining = allQuestions.length - nextVisible;
      if (bufferRemaining < STEP_VISIBLE && allQuestions.length < totalQuestions && !isPrefetchingRef.current) {
        isPrefetchingRef.current = true;
        const nextPage = apiPage + 1;
        fetchQuestionsBatch(nextPage, BATCH_SIZE).then((nextData) => {
          if (nextData?.success && Array.isArray(nextData.data)) {
            setAllQuestions((prev) => {
              const existingIds = new Set(prev.map((q, i) => q._id || q.sql_id || i));
              const uniqueNew = nextData.data.filter((q, i) => !existingIds.has(q._id || q.sql_id || i));
              return [...prev, ...uniqueNew];
            });
            setApiPage(nextPage);
          }
        }).catch((err) => {
          console.warn('Buffer prefetch error:', err);
        }).finally(() => {
          isPrefetchingRef.current = false;
        });
      }
      return;
    }

    // If buffer needs immediate replenishment:
    setLoadingMore(true);
    try {
      const nextPage = apiPage + 1;
      const nextData = await fetchQuestionsBatch(nextPage, BATCH_SIZE);
      if (nextData?.success && Array.isArray(nextData.data)) {
        let updatedTotal = allQuestions.length;
        setAllQuestions((prev) => {
          const existingIds = new Set(prev.map((q, i) => q._id || q.sql_id || i));
          const uniqueNew = nextData.data.filter((q, i) => !existingIds.has(q._id || q.sql_id || i));
          const combined = [...prev, ...uniqueNew];
          updatedTotal = combined.length;
          return combined;
        });
        setApiPage(nextPage);
        setVisibleCount(Math.min(nextVisible, updatedTotal));
      }
    } catch (err) {
      console.error('Error in handleLoadMore:', err);
      showToast({
        type: 'error',
        title: 'Network Error',
        message: 'Could not load more questions. Please try again.',
      });
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchJobs = async () => {
      try {
        const stateQuery = taxonomy?.type === 'state' && currentSlug ? `&state=${encodeURIComponent(currentSlug)}` : '';
        const res = await fetch(`${BACKEND_URL}/apis/v1/jobs/expiring-soon?limit=6${stateQuery}`);
        const data = await res.json();
        if (isMounted && data.success && Array.isArray(data.data) && data.data.length > 0) {
          setExpiringJobs(data.data);
        } else {
          const fallbackRes = await fetch(`${BACKEND_URL}/apis/v1/jobs?limit=6&status=publish${stateQuery}`);
          const fallbackData = await fallbackRes.json();
          if (isMounted && fallbackData.success) {
            setExpiringJobs(fallbackData.data || []);
          }
        }
      } catch (err) {
        console.error('Error loading sidebar jobs:', err);
      } finally {
        if (isMounted) setLoadingJobs(false);
      }
    };
    fetchJobs();
    return () => {
      isMounted = false;
    };
  }, [taxonomy, currentSlug]);

  // Record attempted wrong questions in persistent local store for student review
  const recordAttemptedQuestion = (questionId, q, selectedIndex, correctIndex, isWrong) => {
    try {
      const storageKey = 'attempted_wrong_mcqs';
      const existingRaw = typeof window !== 'undefined' ? localStorage.getItem(storageKey) : null;
      let wrongStore = existingRaw ? JSON.parse(existingRaw) : {};

      const key = String(questionId);
      if (isWrong) {
        wrongStore[key] = {
          id: key,
          questionText: q.content || q.question_text || q.question || 'Question content',
          options: Array.isArray(q.options)
            ? q.options.map((opt) => ({
              text: opt.text || '',
              is_correct: !!opt.is_correct,
            }))
            : [],
          selectedOptionIndex: selectedIndex,
          selectedOptionText: q.options?.[selectedIndex]?.text || '',
          correctOptionIndex: correctIndex,
          correctOptionText: q.options?.[correctIndex]?.text || '',
          ansInfo: q.ans_info || q.explanation || '',
          ansInfoImage: q.ans_info_image || q.explanation_image || '',
          subject: q.subject_name || q.subject?.name || taxonomy?.name || 'General Studies',
          topic: q.topic_name || q.topic?.name || '',
          state: q.state?.name || q.state_name || taxonomy?.state_name || '',
          exam: q.exam?.name || q.exam_name || taxonomy?.exam_name || '',
          taxonomySlug: currentSlug || '',
          taxonomyType: taxonomy?.type || '',
          attemptedAt: new Date().toISOString(),
          isResolved: false,
        };
      } else {
        // If question was previously recorded as wrong and student now answered correctly
        if (wrongStore[key]) {
          wrongStore[key] = {
            ...wrongStore[key],
            isResolved: true,
            resolvedAt: new Date().toISOString(),
            selectedOptionIndex: selectedIndex,
            selectedOptionText: q.options?.[selectedIndex]?.text || '',
          };
        }
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem(storageKey, JSON.stringify(wrongStore));
        if (session?.user?.id || session?.user?.email) {
          const userKey = `attempted_wrong_mcqs_${session.user.id || session.user.email}`;
          localStorage.setItem(userKey, JSON.stringify(wrongStore));
        }
      }
    } catch (err) {
      console.error('Error storing attempted wrong question:', err);
    }
  };

  const lastAuthPromptRef = useRef(0);

  const handleSelectOption = (questionId, optionIndex) => {
    // If user has already answered this question, they cannot change their answer
    if (userAnswers[questionId] !== undefined) {
      return;
    }

    const currentAttemptedCount = Object.keys(userAnswers).length;

    // If user has answered 3 questions and attempts to answer the 4th question while unauthenticated:
    if (currentAttemptedCount >= 3 && !session?.user) {
      // eslint-disable-next-line react-hooks/purity
      const now = Date.now();
      if (now - lastAuthPromptRef.current < 2000) {
        return;
      }
      lastAuthPromptRef.current = now;

      openAuthModal({
        mode: 'register',
        mandatory: true,
        preventClose: true,
        title: '🔐 Free Sign In Required',
        subtitle: 'Please create a free account or sign in to continue practicing unlimited questions and access Edu AI Analytics.',
      });
      showToast({
        type: 'info',
        title: 'Free Sign In Required',
        message: 'Please sign in or create a free account to continue practicing.',
        duration: 5000,
      });
      return;
    }

    setUserAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));

    // Check correctness and store if wrong
    const q = questions.find((item, idx) => (item._id || item.sql_id || idx) === questionId);
    if (q) {
      let correctIndex = -1;
      if (Array.isArray(q.options)) {
        correctIndex = q.options.findIndex((opt) => opt.is_correct);
      }
      if (correctIndex === -1 && q.correct_answer) {
        const match = String(q.correct_answer).match(/Option\s*([0-9]+)/i);
        if (match) correctIndex = parseInt(match[1], 10) - 1;
        else if (['A', 'B', 'C', 'D'].includes(String(q.correct_answer).trim().toUpperCase())) {
          correctIndex = String(q.correct_answer).trim().toUpperCase().charCodeAt(0) - 65;
        }
      }

      if (correctIndex >= 0) {
        const isWrong = optionIndex !== correctIndex;
        recordAttemptedQuestion(questionId, q, optionIndex, correctIndex, isWrong);
      }
    }

    // ⏱️ Auto-start / resume stopwatch as soon as user answers a question!
    if (!isStopwatchRunning) {
      setIsStopwatchRunning(true);
      setIsStopwatchPaused(false);
    }
  };

  const handleOpenAiAnalysis = (targetTab = 'subjects') => {
    setInitialAiTab(targetTab);

    // 1. Must answer at least 1 question first
    const answeredCount = Object.keys(userAnswers).length;
    if (answeredCount === 0) {
      showToast({
        type: 'info',
        title: 'Answer a Question First',
        message: 'Please answer at least 1 question below to generate your personalized AI Performance Analysis & accuracy graph.',
        duration: 5000,
      });
      return;
    }

    // 2. Must be registered / logged in
    if (!session?.user) {
      openAuthModal({
        mode: 'register',
        mandatory: true,
        preventClose: true,
        title: '🧠 Free Sign In Required',
        subtitle: 'Edu AI Subject Diagnostics & Accuracy Graph is available for registered students. Create a free account or log in to view in-depth performance analytics.',
      });
      showToast({
        type: 'info',
        title: 'Free Sign In Required',
        message: 'Please sign in or create a free account to view AI Performance Analysis.',
        duration: 5000,
      });
      return;
    }

    // ⏱️ Stop the stopwatch as soon as user starts/opens AI Analysis
    setIsStopwatchRunning(false);
    setIsStopwatchPaused(true);

    // 3. Open AI Analysis modal
    setIsAiModalOpen(true);
  };

  const toggleViewAnswer = (questionId) => {
    // Only allow toggling if user has answered the question
    if (userAnswers[questionId] === undefined) return;

    setRevealedAnswers((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  const toggleSaveQuestion = (questionId) => {
    setSavedQuestions((prev) => {
      const isSaved = !prev[questionId];
      const next = { ...prev, [questionId]: isSaved };
      try {
        localStorage.setItem('saved_mcqs', JSON.stringify(next));
      } catch (err) { }
      showToast({
        type: 'success',
        title: isSaved ? '🔖 Question Saved' : 'Removed from Saved',
        message: isSaved ? 'Question bookmarked for quick revision.' : 'Question removed from bookmarks.',
        duration: 3000,
      });
      return next;
    });
  };

  const handleAddComment = (questionId) => {
    if (!newCommentText.trim()) return;
    const commentObj = {
      id: Date.now(),
      author: session?.user?.name || 'Student',
      text: newCommentText.trim(),
      time: 'Just now',
    };
    setQuestionComments((prev) => ({
      ...prev,
      [questionId]: [...(prev[questionId] || []), commentObj],
    }));
    setNewCommentText('');
    showToast({
      type: 'success',
      title: 'Comment Added',
      message: 'Your discussion note has been posted.',
      duration: 3000,
    });
  };

  // 🚩 Open Question Report Modal
  const handleOpenReportModal = (question, questionNum, qId, correctIndex) => {
    setReportingQuestion({
      ...question,
      questionNum,
      qId,
      correctIndex,
    });
    setReportReason('Wrong Answer Key');
    setReportSelectedOption(-1);
    setIsCustomOption(false);
    setCustomOptionText('');
    setReportRemarks('');
  };

  // 🚩 Submit Question Report to Backend
  const handleSubmitQuestionReport = async (e) => {
    e?.preventDefault();
    if (!reportingQuestion) return;

    if (!isCustomOption && reportSelectedOption < 0 && reportReason === 'Wrong Answer Key') {
      showToast({
        type: 'warning',
        title: 'Choose Right Answer',
        message: 'Please select what you think is the right answer or choose "Other" to suggest your own.',
        duration: 4000,
      });
      return;
    }

    if (isCustomOption && !customOptionText.trim()) {
      showToast({
        type: 'warning',
        title: 'Enter Custom Option',
        message: 'Please enter your suggested correct option or answer text.',
        duration: 4000,
      });
      return;
    }

    try {
      setIsSubmittingReport(true);
      const payload = {
        question_id: reportingQuestion._id || null,
        question_sql_id: reportingQuestion.id || reportingQuestion.sql_id || null,
        question_text: reportingQuestion.content || reportingQuestion.question_text || 'Question content',
        options: reportingQuestion.options || [],
        reported_reason: reportReason,
        suggested_option_index: isCustomOption ? -1 : reportSelectedOption,
        suggested_option_text: isCustomOption
          ? customOptionText.trim()
          : (reportSelectedOption >= 0 ? reportingQuestion.options?.[reportSelectedOption]?.text : ''),
        is_custom_option: isCustomOption,
        custom_option_text: isCustomOption ? customOptionText.trim() : '',
        remarks: reportRemarks.trim(),
        user_name: session?.user?.name || '',
        user_email: session?.user?.email || '',
      };

      const res = await fetch(`${BACKEND_URL}/apis/v1/question-reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.user?.token ? { Authorization: `Bearer ${session.user.token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit report');
      }

      showToast({
        type: 'success',
        title: 'Report Submitted',
        message: 'Thank you! Your report has been submitted to our academic team for review.',
        duration: 4500,
      });
      setReportingQuestion(null);
    } catch (err) {
      console.error('Error submitting report:', err);
      showToast({
        type: 'error',
        title: 'Submission Failed',
        message: err.message || 'Could not submit report. Please try again.',
        duration: 4000,
      });
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Live Performance & Stats Calculation (Correct, Incorrect, Percentage, Result)
  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const stats = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let attempted = 0;

    questions.forEach((q, idx) => {
      const qId = q._id || q.sql_id || idx;
      const selected = userAnswers[qId];

      if (selected !== undefined) {
        attempted += 1;
        let correctIndex = -1;
        if (Array.isArray(q.options)) {
          correctIndex = q.options.findIndex((opt) => opt.is_correct);
        }
        if (correctIndex === -1 && q.correct_answer) {
          const match = String(q.correct_answer).match(/Option\s*([0-9]+)/i);
          if (match) correctIndex = parseInt(match[1], 10) - 1;
          else if (['A', 'B', 'C', 'D'].includes(String(q.correct_answer).trim().toUpperCase())) {
            correctIndex = String(q.correct_answer).trim().toUpperCase().charCodeAt(0) - 65;
          }
        }

        if (selected === correctIndex) {
          correct += 1;
        } else {
          incorrect += 1;
        }
      }
    });

    const total = questions.length;
    const percentage = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const progressPercent = total > 0 ? Math.round((attempted / total) * 100) : 0;

    let resultText = 'Ready to Start';
    let resultColor = 'text-slate-700 bg-slate-50 border-slate-200';
    let resultBadge = 'bg-slate-200 text-slate-700';
    let resultIcon = '🎯';

    if (attempted > 0) {
      if (percentage >= 80) {
        resultText = 'Excellent (A+)';
        resultColor = 'text-emerald-800 bg-emerald-50/80 border-emerald-300';
        resultBadge = 'bg-emerald-600 text-white';
        resultIcon = '🏆';
      } else if (percentage >= 60) {
        resultText = 'Good Job (B)';
        resultColor = 'text-blue-800 bg-blue-50/80 border-blue-300';
        resultBadge = 'bg-blue-600 text-white';
        resultIcon = '⭐';
      } else if (percentage >= 40) {
        resultText = 'Average (C)';
        resultColor = 'text-amber-800 bg-amber-50/80 border-amber-300';
        resultBadge = 'bg-amber-600 text-white';
        resultIcon = '📈';
      } else {
        resultText = 'Needs Practice';
        resultColor = 'text-rose-800 bg-rose-50/80 border-rose-300';
        resultBadge = 'bg-rose-600 text-white';
        resultIcon = '💪';
      }
    }

    return {
      correct,
      incorrect,
      attempted,
      total,
      unattempted: total - attempted,
      percentage,
      progressPercent,
      resultText,
      resultColor,
      resultBadge,
      resultIcon,
    };
  }, [questions, userAnswers]);

  // Auto-stop stopwatch when all questions on the page are completed
  useEffect(() => {
    if (questions.length > 0 && stats.attempted === stats.total && isStopwatchRunning) {
      setIsStopwatchRunning(false);
    }
  }, [stats.attempted, stats.total, questions.length, isStopwatchRunning]);

  const allRevealed = useMemo(() => {
    if (questions.length === 0) return false;
    return questions.every((q, idx) => {
      const qId = q._id || q.sql_id || idx;
      return !!revealedAnswers[qId];
    });
  }, [questions, revealedAnswers]);

  const handleToggleAllAnswers = () => {
    if (allRevealed) {
      setRevealedAnswers({});
    } else {
      const allTrue = {};
      questions.forEach((q, idx) => {
        const qId = q._id || q.sql_id || idx;
        allTrue[qId] = true;
      });
      setRevealedAnswers(allTrue);
    }
  };

  const handleResetQuiz = () => {
    setUserAnswers({});
    setRevealedAnswers({});
    setStopwatchSeconds(0);
    setIsStopwatchRunning(false);
    setIsStopwatchPaused(false);
    setLastAnalyzedAnswers(null);
  };

  const handleShareClick = (platform) => {
    const defaultPath = isSubjectTaxonomy(taxonomy.type)
      ? buildSubjectMcqUrl({
        subjectSlug: taxonomy.subjectSlug || currentSlug,
        stateSlug: taxonomy.stateSlug || '',
        topicSlug: taxonomy.topicSlug || '',
        language,
      })
      : taxonomy.type === 'state_topic'
        ? `/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.topicSlug}/mcq-questions`
        : taxonomy.type === 'state_exam'
          ? `/state/${taxonomy.stateSlug || currentSlug}/${taxonomy.examSlug}/mcq-questions`
          : taxonomy.type === 'state'
            ? `/state/${currentSlug}/mcq-questions`
            : `/${currentSlug}/mcq-questions`;
    const fallbackUrl = `https://educationmasters.in${defaultPath}/`;
    const targetUrl = shareUrl || (typeof window !== 'undefined' ? window.location.href : fallbackUrl);
    const qCountPrefix = totalQuestions > 0 ? `${totalQuestions}+ ` : '';
    const titleText = `${qCountPrefix}${taxonomy.name} MCQ Questions with Answers`;

    if (platform === 'instagram') {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(targetUrl).catch(() => {});
      }
      showToast({
        type: 'success',
        title: 'Link Copied for Instagram',
        message: 'MCQ page link copied! Paste it in your Instagram Story, Bio, or DM.',
        duration: 4500,
      });
      if (typeof window !== 'undefined') {
        window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
      }
      return;
    }

    let shareLink = '';
    switch (platform) {
      case 'facebook':
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(targetUrl)}`;
        break;
      case 'telegram':
        shareLink = `https://t.me/share/url?url=${encodeURIComponent(targetUrl)}&text=${encodeURIComponent(titleText)}`;
        break;
      default:
        break;
    }
    if (shareLink && typeof window !== 'undefined') {
      window.open(shareLink, '_blank', 'noopener,noreferrer');
    }
  };

  const getPaginationItems = (current, total) => {
    if (total <= 9) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current <= 4) {
      return [1, 2, 3, 4, 5, 6, '...', total - 1, total];
    }
    if (current >= total - 3) {
      return [1, 2, '...', total - 5, total - 4, total - 3, total - 2, total - 1, total];
    }
    return [1, '...', current - 2, current - 1, current, current + 1, current + 2, '...', total];
  };

  const startItem = totalQuestions === 0 ? 0 : 1;
  const endItem = Math.min(visibleCount, totalQuestions);
  const hasMore = visibleCount < totalQuestions;
  const remainingQuestions = Math.max(0, totalQuestions - visibleCount);
  const nextBatchCount = Math.min(STEP_VISIBLE, remainingQuestions);

  return (
    <div className={hideHeaderFooter ? 'flex flex-col bg-white font-sans text-slate-900' : 'min-h-screen flex flex-col bg-white font-sans text-slate-900'}>
      {/* 1. Header & Live Ticker */}
      {!hideHeaderFooter && <Header />}
      {!hideHeaderFooter && <LiveTicker />}

      {/* 2. Main Page Layout with Skyscraper Sidebar & 3-Column Content */}
      <div className="max-w-[1550px] mx-auto px-3 sm:px-4 py-6 flex-1 w-full bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* ============================================================== */}
          {/* ============================================================== */}
          {/* LEFT COLUMN: Sidebar Navigation with Instant Search & Accordions */}
          {/* ============================================================== */}
          <aside className="hidden lg:block lg:col-span-3 space-y-3.5 sticky top-20 self-start">

            {/* Sidebar Top Mini Header */}
            <div className="flex items-center justify-between px-1.5 pb-0.5">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-4 rounded-full bg-blue-600 inline-block shadow-xs shadow-blue-500/50" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Question Bank
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/80 shadow-2xs">
                74 Topics
              </span>
            </div>

            {/* Accordion 1: Subjectwise MCQ */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden">
              <div
                onClick={() => toggleAccordion('subject')}
                className={`p-3 sm:p-3.5 flex items-center justify-between cursor-pointer select-none transition-all duration-200 group ${activeAccordion === 'subject'
                  ? 'bg-gradient-to-r from-blue-50/70 via-indigo-50/30 to-white border-b border-blue-100'
                  : 'bg-white hover:bg-slate-50/90'
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-xs shadow-blue-500/25 group-hover:scale-105 transition-transform duration-200 shrink-0">
                    <BookOpen size={17} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <span className="tracking-tight text-slate-900 font-bold text-sm block truncate group-hover:text-blue-600 transition-colors">
                      Subjectwise MCQ
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 block -mt-0.5">
                      28 Core Subjects
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 leading-none shadow-2xs">
                    {filteredSubjects.length !== SUBJECTS_LIST.length
                      ? `${filteredSubjects.length}/${SUBJECTS_LIST.length}`
                      : SUBJECTS_LIST.length}
                  </span>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${activeAccordion === 'subject' ? 'bg-blue-100/70 text-blue-700 rotate-180' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-800'
                    }`}>
                    <ChevronDown size={14} className="transition-transform duration-200" />
                  </div>
                </div>
              </div>

              {activeAccordion === 'subject' && (
                <div className="bg-slate-50/40">
                  {/* Search Bar */}
                  <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs p-2 border-b border-slate-100">
                    <div className="relative flex items-center">
                      <Search size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        value={subjectSearch}
                        onChange={(e) => setSubjectSearch(e.target.value)}
                        placeholder="Search 28 subjects..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 hover:bg-white focus:bg-white text-slate-800 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all shadow-2xs"
                      />
                      {subjectSearch && (
                        <button
                          type="button"
                          onClick={() => setSubjectSearch('')}
                          className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-100 transition"
                          title="Clear search"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List items */}
                  <div className="max-h-[250px] overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                    {filteredSubjects.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 font-medium">
                        No subjects match &ldquo;{subjectSearch}&rdquo;
                      </div>
                    ) : (
                      filteredSubjects.map((sub) => {
                        const isSelected =
                          isSubjectTaxonomy(taxonomy.type) &&
                          (taxonomy.subjectSlug || currentSlug) === sub.slug;
                        const subjectHref = isSubjectTaxonomy(taxonomy.type) && taxonomy.stateSlug
                          ? buildSubjectMcqUrl({
                            subjectSlug: sub.slug,
                            stateSlug: taxonomy.stateSlug,
                            language,
                          })
                          : buildSubjectMcqUrl({ subjectSlug: sub.slug, language });
                        return (
                          <Link
                            key={sub.slug}
                            href={subjectHref}
                            onClick={(e) => {
                              e.preventDefault();
                              handleSelectTaxonomy(sub.slug, 'subject');
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-all flex items-center justify-between cursor-pointer text-xs group/item ${isSelected
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-xs'
                              : 'text-slate-700 hover:bg-white hover:text-blue-700 hover:shadow-2xs font-medium'
                              }`}
                          >
                            <span className="truncate">{sub.name}</span>
                            {isSelected ? (
                              <Check size={13} className="text-white shrink-0 ml-1.5" />
                            ) : (
                              <ChevronRight size={12} className="text-slate-300 opacity-0 group-hover/item:opacity-100 group-hover/item:text-blue-500 shrink-0 transition" />
                            )}
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Accordion 2: Statewise Preparation */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden">
              <div
                onClick={() => toggleAccordion('state')}
                className={`p-3 sm:p-3.5 flex items-center justify-between cursor-pointer select-none transition-all duration-200 group ${activeAccordion === 'state'
                  ? 'bg-gradient-to-r from-emerald-50/70 via-teal-50/30 to-white border-b border-emerald-100'
                  : 'bg-white hover:bg-slate-50/90'
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs shadow-emerald-500/25 group-hover:scale-105 transition-transform duration-200 shrink-0">
                    <Layers size={17} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <span className="tracking-tight text-slate-900 font-bold text-sm block truncate group-hover:text-emerald-600 transition-colors">
                      Statewise Preparation
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 block -mt-0.5">
                      32 States & UTs
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70 leading-none shadow-2xs">
                    {filteredStates.length !== STATES_LIST.length
                      ? `${filteredStates.length}/${STATES_LIST.length}`
                      : STATES_LIST.length}
                  </span>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${activeAccordion === 'state' ? 'bg-emerald-100/70 text-emerald-700 rotate-180' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-800'
                    }`}>
                    <ChevronDown size={14} className="transition-transform duration-200" />
                  </div>
                </div>
              </div>

              {activeAccordion === 'state' && (
                <div className="bg-slate-50/40">
                  {/* Search Bar */}
                  <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs p-2 border-b border-slate-100">
                    <div className="relative flex items-center">
                      <Search size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        value={stateSearch}
                        onChange={(e) => setStateSearch(e.target.value)}
                        placeholder="Search 32 states..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 hover:bg-white focus:bg-white text-slate-800 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all shadow-2xs"
                      />
                      {stateSearch && (
                        <button
                          type="button"
                          onClick={() => setStateSearch('')}
                          className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-100 transition"
                          title="Clear search"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List items */}
                  <div className="max-h-[250px] overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                    {filteredStates.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 font-medium">
                        No states match &ldquo;{stateSearch}&rdquo;
                      </div>
                    ) : (
                      filteredStates.map((st) => {
                        const isSelected =
                          (taxonomy.type === 'state' ||
                            taxonomy.type === 'state_exam' ||
                            taxonomy.type === 'state_topic') &&
                          (taxonomy.stateSlug || currentSlug) === st.slug;
                        return (
                          <Link
                            key={st.slug}
                            href={`/state/${st.slug}/mcq-questions`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleSelectTaxonomy(st.slug, 'state');
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-all flex items-center justify-between cursor-pointer text-xs group/item ${isSelected
                              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold shadow-xs'
                              : 'text-slate-700 hover:bg-white hover:text-emerald-700 hover:shadow-2xs font-medium'
                              }`}
                          >
                            <span className="truncate">{st.name}</span>
                            {isSelected ? (
                              <Check size={13} className="text-white shrink-0 ml-1.5" />
                            ) : (
                              <ChevronRight size={12} className="text-slate-300 opacity-0 group-hover/item:opacity-100 group-hover/item:text-emerald-500 shrink-0 transition" />
                            )}
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Accordion 3: Govt. Examwise MCQ */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all duration-200 overflow-hidden">
              <div
                onClick={() => toggleAccordion('exam')}
                className={`p-3 sm:p-3.5 flex items-center justify-between cursor-pointer select-none transition-all duration-200 group ${activeAccordion === 'exam'
                  ? 'bg-gradient-to-r from-amber-50/70 via-orange-50/30 to-white border-b border-amber-100'
                  : 'bg-white hover:bg-slate-50/90'
                  }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs shadow-amber-500/25 group-hover:scale-105 transition-transform duration-200 shrink-0">
                    <Sparkles size={17} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <span className="tracking-tight text-slate-900 font-bold text-sm block truncate group-hover:text-amber-600 transition-colors">
                      Govt. Examwise MCQ
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 block -mt-0.5">
                      14 Top Exams
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/70 leading-none shadow-2xs">
                    {filteredExams.length !== EXAMS_LIST.length
                      ? `${filteredExams.length}/${EXAMS_LIST.length}`
                      : EXAMS_LIST.length}
                  </span>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${activeAccordion === 'exam' ? 'bg-amber-100/70 text-amber-700 rotate-180' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-800'
                    }`}>
                    <ChevronDown size={14} className="transition-transform duration-200" />
                  </div>
                </div>
              </div>

              {activeAccordion === 'exam' && (
                <div className="bg-slate-50/40">
                  {/* Search Bar */}
                  <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs p-2 border-b border-slate-100">
                    <div className="relative flex items-center">
                      <Search size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
                      <input
                        type="text"
                        value={examSearch}
                        onChange={(e) => setExamSearch(e.target.value)}
                        placeholder="Search 14 exams..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 hover:bg-white focus:bg-white text-slate-800 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all shadow-2xs"
                      />
                      {examSearch && (
                        <button
                          type="button"
                          onClick={() => setExamSearch('')}
                          className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-100 transition"
                          title="Clear search"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* List items */}
                  <div className="max-h-[250px] overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                    {filteredExams.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 font-medium">
                        No exams match &ldquo;{examSearch}&rdquo;
                      </div>
                    ) : (
                      filteredExams.map((ex) => {
                        const isSelected = taxonomy.type === 'exam' && currentSlug === ex.slug;
                        return (
                          <Link
                            key={ex.slug}
                            href={`/${ex.slug}/mcq-questions`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleSelectTaxonomy(ex.slug);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-all flex items-center justify-between cursor-pointer text-xs group/item ${isSelected
                              ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white font-bold shadow-xs'
                              : 'text-slate-700 hover:bg-white hover:text-amber-700 hover:shadow-2xs font-medium'
                              }`}
                          >
                            <span className="truncate">{ex.name}</span>
                            {isSelected ? (
                              <Check size={13} className="text-white shrink-0 ml-1.5" />
                            ) : (
                              <ChevronRight size={12} className="text-slate-300 opacity-0 group-hover/item:opacity-100 group-hover/item:text-amber-500 shrink-0 transition" />
                            )}
                          </Link>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* ============================================================== */}
          {/* CENTER COLUMN: Perfectly Placed Breadcrumbs + Beautiful Content */}
          {/* ============================================================== */}
          <main className="col-span-1 lg:col-span-6 xl:col-span-6 space-y-4">

            {/* Dynamic Breadcrumbs Tailored for Exams / States / Subjects */}
            <div className="text-xs text-slate-500 mb-1 flex items-center justify-between gap-2 font-medium overflow-x-auto whitespace-nowrap scrollbar-none">
              <div className="flex items-center gap-1.5 min-w-0">
                <Link href="/" className="hover:text-blue-600 text-blue-600 underline">
                  Home
                </Link>
                <span>›</span>
                {taxonomy.type === 'state_exam' ? (
                  <>
                    <Link href="/state" className="hover:text-blue-600 text-blue-600 underline">
                      Statewise
                    </Link>
                    <span>›</span>
                    <Link href={`/state/${taxonomy.stateSlug || taxonomy.slug}/mcq-questions`} className="hover:text-blue-600 text-blue-600 underline">
                      {taxonomy.stateName}
                    </Link>
                    <span>›</span>
                    <span className="text-slate-800 font-bold truncate">{taxonomy.examName} MCQs</span>
                  </>
                ) : taxonomy.type === 'state_topic' ? (
                  <>
                    <Link href="/state" className="hover:text-blue-600 text-blue-600 underline">
                      Statewise
                    </Link>
                    <span>›</span>
                    <Link href={`/state/${taxonomy.stateSlug || taxonomy.slug}/mcq-questions`} className="hover:text-blue-600 text-blue-600 underline">
                      {taxonomy.stateName}
                    </Link>
                    <span>›</span>
                    <span className="text-slate-800 font-bold truncate">{taxonomy.topicName} MCQs</span>
                  </>
                ) : isSubjectTaxonomy(taxonomy.type) && taxonomy.type !== 'subject' ? (
                  <>
                    <Link href="/subjects" className="hover:text-blue-600 text-blue-600 underline">
                      Subjects
                    </Link>
                    <span>›</span>
                    <Link
                      href={buildSubjectMcqUrl({
                        subjectSlug: taxonomy.subjectSlug || taxonomy.slug,
                        language,
                      })}
                      className="hover:text-blue-600 text-blue-600 underline"
                    >
                      {taxonomy.subjectName}
                    </Link>
                    {taxonomy.stateSlug && (
                      <>
                        <span>›</span>
                        {taxonomy.topicSlug ? (
                          <Link
                            href={buildSubjectMcqUrl({
                              subjectSlug: taxonomy.subjectSlug || taxonomy.slug,
                              stateSlug: taxonomy.stateSlug,
                              language,
                            })}
                            className="hover:text-blue-600 text-blue-600 underline"
                          >
                            {taxonomy.stateName}
                          </Link>
                        ) : (
                          <span className="text-slate-800 font-bold truncate">{taxonomy.stateName}</span>
                        )}
                      </>
                    )}
                    {taxonomy.topicSlug && (
                      <>
                        <span>›</span>
                        <span className="text-slate-800 font-bold truncate">{taxonomy.topicName}</span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <Link href={taxonomy.breadcrumbCatLink || '/subjects'} className="hover:text-blue-600 text-blue-600 underline">
                      {taxonomy.breadcrumbCategory || 'Subjects'}
                    </Link>
                    <span>›</span>
                    <span className="text-slate-800 font-bold truncate">{taxonomy.name}</span>
                  </>
                )}
                {language === 'Hindi' && (
                  <>
                    <span>›</span>
                    <span className="text-amber-900 font-bold bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[10px]">
                      हिन्दी (Hindi)
                    </span>
                  </>
                )}
              </div>

              {/* Language Switcher Badge (Aligned cleanly in breadcrumb header row) */}
              <button
                type="button"
                onClick={() => handleToggleLanguage()}
                className={`shrink-0 px-2.5 py-1 font-bold text-xs rounded border transition cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95 ${language === 'Hindi'
                  ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                  }`}
                title={language === 'Hindi' ? 'Switch to English Questions' : 'Switch to Hindi (हिन्दी) Questions'}
              >
                <Globe size={13} className={language === 'Hindi' ? 'text-amber-600' : 'text-blue-600'} />
                <span>{language === 'Hindi' ? 'English' : 'हिन्दी'}</span>
              </button>
            </div>

            {/* Top Title Header */}
            <div className="border-b border-slate-200 pb-3">
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
                {seoOverride?.custom_h1 || taxonomy.h1 || (
                  <>
                    {totalQuestions > 0 ? `${totalQuestions}+ ` : ''}
                    {taxonomy.name} Questions with Answers in {language}
                  </>
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 font-normal">
                {seoOverride?.subtitle || taxonomy.subtitle}
              </p>

              {/* Social Share Bar + Sub-Filter Row */}
              <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-100 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-700 mr-1 flex items-center gap-1">
                    <Share2 size={13} className="text-blue-600" /> Share:
                  </span>

                  {/* Instagram */}
                  <button
                    type="button"
                    onClick={() => handleShareClick('instagram')}
                    className="group inline-flex items-center justify-center h-7 px-2 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-95 text-white transition-all duration-300 ease-out shadow-2xs hover:shadow-md transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-xs font-medium"
                    title="Share on Instagram"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24">
                      <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5zM17.5 6.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />
                    </svg>
                    <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-[11px] transition-all duration-300 ease-out group-hover:max-w-20 group-hover:opacity-100 group-hover:ml-1">
                      Instagram
                    </span>
                  </button>

                  {/* Facebook */}
                  <button
                    type="button"
                    onClick={() => handleShareClick('facebook')}
                    className="group inline-flex items-center justify-center h-7 px-2 rounded-full bg-[#1877F2] hover:bg-[#166fe5] text-white transition-all duration-300 ease-out shadow-2xs hover:shadow-md transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-xs font-medium"
                    title="Share on Facebook"
                  >
                    <svg className="w-3.5 h-3.5 fill-current shrink-0 transition-transform duration-300 group-hover:scale-110" viewBox="0 0 24 24">
                      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.89h-2.34V21.9C18.34 21.12 22 16.99 22 12z" />
                    </svg>
                    <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-[11px] transition-all duration-300 ease-out group-hover:max-w-20 group-hover:opacity-100 group-hover:ml-1">
                      Facebook
                    </span>
                  </button>

                  {/* Telegram */}
                  <button
                    type="button"
                    onClick={() => handleShareClick('telegram')}
                    className="group inline-flex items-center justify-center h-7 px-2 rounded-full bg-[#0088cc] hover:bg-[#0077b5] text-white transition-all duration-300 ease-out shadow-2xs hover:shadow-md transform hover:-translate-y-0.5 active:scale-95 cursor-pointer text-xs font-medium"
                    title="Share on Telegram"
                  >
                    <Send size={12} className="-ml-0.5 shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap text-[11px] transition-all duration-300 ease-out group-hover:max-w-20 group-hover:opacity-100 group-hover:ml-1">
                      Telegram
                    </span>
                  </button>
                </div>

                {/* State, Exam & Topic Sub-Filter Pills (Aligned with Share Line) */}
                {isSubjectTaxonomy(taxonomy.type) && (
                  <div className="flex items-center gap-2 shrink-0 my-1 flex-wrap">
                    {/* State Filter Dropdown (Subjectwise MCQ) */}
                    <div className="flex items-center gap-1.5 bg-white border border-slate-300 hover:border-blue-500 rounded-full px-3 py-1 text-xs shadow-2xs transition-all">
                      <SlidersHorizontal size={12} className="text-blue-600 shrink-0" />
                      <select
                        value={taxonomy.stateSlug || ''}
                        onChange={(e) => {
                          const nextState = e.target.value;
                          const keepTopic = !taxonomy.stateSlug || !nextState ? (taxonomy.topicSlug || '') : '';
                          router.push(
                            buildSubjectMcqUrl({
                              subjectSlug: taxonomy.subjectSlug || currentSlug,
                              stateSlug: nextState,
                              topicSlug: keepTopic,
                              language,
                            })
                          );
                        }}
                        className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-hidden cursor-pointer max-w-[170px] sm:max-w-[200px] truncate"
                      >
                        <option value="">All States ▾</option>
                        {STATES_LIST.map((st) => (
                          <option key={st.slug} value={st.slug}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {taxonomy.stateSlug && (
                      <button
                        type="button"
                        onClick={() => {
                          router.push(
                            buildSubjectMcqUrl({
                              subjectSlug: taxonomy.subjectSlug || currentSlug,
                              stateSlug: '',
                              topicSlug: taxonomy.topicSlug || '',
                              language,
                            })
                          );
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full px-2.5 py-1 transition-colors cursor-pointer"
                        title="Clear State Filter"
                      >
                        <X size={12} /> Clear
                      </button>
                    )}

                    {/* Topic Filter Dropdown (Subjectwise MCQ) */}
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1.5 bg-white border border-slate-300 hover:border-emerald-500 rounded-full px-3 py-1 text-xs shadow-2xs transition-all">
                        <SlidersHorizontal size={12} className="text-emerald-600 shrink-0" />
                        <select
                          value={taxonomy.topicSlug || ''}
                          onChange={(e) => {
                            const nextTopic = e.target.value;
                            router.push(
                              buildSubjectMcqUrl({
                                subjectSlug: taxonomy.subjectSlug || currentSlug,
                                stateSlug: taxonomy.stateSlug || '',
                                topicSlug: nextTopic,
                                language,
                              })
                            );
                          }}
                          className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-hidden cursor-pointer max-w-[170px] sm:max-w-[210px] truncate"
                        >
                          <option value="">All Topics ▾</option>
                          {taxonomy.topicSlug &&
                            !subjectTopics.some((top) => top.slug === taxonomy.topicSlug) && (
                              <option value={taxonomy.topicSlug}>
                                {taxonomy.topicName || taxonomy.topicSlug}
                              </option>
                            )}
                          {subjectTopics.map((top) => (
                            <option key={top.slug} value={top.slug}>
                              {top.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      {taxonomy.topicSlug && (
                        <button
                          type="button"
                          onClick={() => {
                            router.push(
                              buildSubjectMcqUrl({
                                subjectSlug: taxonomy.subjectSlug || currentSlug,
                                stateSlug: taxonomy.stateSlug || '',
                                topicSlug: '',
                                language,
                              })
                            );
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full px-2.5 py-1 transition-colors cursor-pointer"
                          title="Clear Topic Filter"
                        >
                          <X size={12} /> Clear
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {(taxonomy.type === 'state' ||
                  taxonomy.type === 'state_exam' ||
                  taxonomy.type === 'state_topic') && (
                    <div className="flex items-center gap-2 shrink-0 my-1 flex-wrap">
                      {/* Exam Filter Dropdown */}
                      <div className="flex items-center gap-1.5 bg-white border border-slate-300 hover:border-blue-500 rounded-full px-3 py-1 text-xs shadow-2xs transition-all">
                        <SlidersHorizontal size={12} className="text-blue-600 shrink-0" />
                        <select
                          value={taxonomy.type === 'state_exam' ? (taxonomy.examSlug || '') : ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            const targetState = taxonomy.stateSlug || taxonomy.slug;
                            const isHi = language === 'Hindi';
                            if (val) {
                              router.push(isHi
                                ? `/state/${targetState}/${val}/hindi-language/mcq-questions`
                                : `/state/${targetState}/${val}/mcq-questions`);
                            } else {
                              router.push(isHi
                                ? `/state/${targetState}/hindi-language/mcq-questions`
                                : `/state/${targetState}/mcq-questions`);
                            }
                          }}
                          className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
                        >
                          <option value="">All State Exams ▾</option>
                          {EXAMS_LIST.map((ex) => (
                            <option key={ex.slug} value={ex.slug}>
                              {ex.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {taxonomy.type === 'state_exam' && (
                        <button
                          type="button"
                          onClick={() => {
                            const isHi = language === 'Hindi';
                            router.push(isHi
                              ? `/state/${taxonomy.stateSlug || taxonomy.slug}/hindi-language/mcq-questions`
                              : `/state/${taxonomy.stateSlug || taxonomy.slug}/mcq-questions`);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full px-2.5 py-1 transition-colors cursor-pointer"
                          title="Clear Exam Filter"
                        >
                          <X size={12} /> Clear
                        </button>
                      )}

                      {/* Topic Filter Dropdown (State pages only, aligned with Exam filter) */}
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-1.5 bg-white border border-slate-300 hover:border-emerald-500 rounded-full px-3 py-1 text-xs shadow-2xs transition-all">
                          <SlidersHorizontal size={12} className="text-emerald-600 shrink-0" />
                          <select
                            value={taxonomy.type === 'state_topic' ? (taxonomy.topicSlug || '') : ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              const targetState = taxonomy.stateSlug || taxonomy.slug;
                              const isHi = language === 'Hindi';
                              if (val) {
                                router.push(isHi
                                  ? `/state/${targetState}/${val}/hindi-language/mcq-questions`
                                  : `/state/${targetState}/${val}/mcq-questions`);
                              } else {
                                router.push(isHi
                                  ? `/state/${targetState}/hindi-language/mcq-questions`
                                  : `/state/${targetState}/mcq-questions`);
                              }
                            }}
                            className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-hidden cursor-pointer max-w-[170px] sm:max-w-[210px] truncate"
                          >
                            <option value="">All Topics ▾</option>
                            {taxonomy.type === 'state_topic' &&
                              taxonomy.topicSlug &&
                              !stateTopics.some((top) => top.slug === taxonomy.topicSlug) && (
                                <option value={taxonomy.topicSlug}>
                                  {taxonomy.topicName || taxonomy.topicSlug}
                                </option>
                              )}
                            {stateTopics.map((top) => (
                              <option key={top.slug} value={top.slug}>
                                {top.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        {taxonomy.type === 'state_topic' && (
                          <button
                            type="button"
                            onClick={() => {
                              const isHi = language === 'Hindi';
                              router.push(isHi
                                ? `/state/${taxonomy.stateSlug || taxonomy.slug}/hindi-language/mcq-questions`
                                : `/state/${taxonomy.stateSlug || taxonomy.slug}/mcq-questions`);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full px-2.5 py-1 transition-colors cursor-pointer"
                            title="Clear Topic Filter"
                          >
                            <X size={12} /> Clear
                          </button>
                        )}
                      </div>
                    </div>
                  )}
              </div>
            </div>

            {seoOverride?.featured_image && !isSubjectTaxonomy(taxonomy.type) && (
              <div className="mb-4">
                <StateTabFeaturedBanner
                  image={seoOverride.featured_image}
                  alt={seoOverride?.custom_h1 || taxonomy.name}
                />
              </div>
            )}

            {/* Custom Top Editorial Content Override (If configured by Admin) OR Default Intro Callout Box */}
            {seoOverride?.top_content_html &&
              seoOverride.top_content_html.replace(/<[^>]*>/g, '').trim().length > 0 ? (
                <div className="mb-4">
                  <StateTabTopDescription
                    key={`${currentSlug}-${language}`}
                    html={seoOverride.top_content_html}
                    readMoreLabel={language === 'Hindi' ? 'और पढ़ें' : 'Read More'}
                    showLessLabel={language === 'Hindi' ? 'कम दिखाएं' : 'Show Less'}
                  />
                </div>
              ) : (
              /* Dynamic Intro / SEO Callout Box with High Contrast (Shown when no custom dynamic description is present) */
              <div className="bg-[#f8fafc] border-l-4 border-blue-600 border-y border-r border-slate-200 rounded p-4 text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2 mb-4 shadow-2xs">
                <p className="font-semibold text-slate-900 text-sm sm:text-base">
                  <span className="text-blue-600 underline cursor-pointer">{taxonomy.name}</span>{' '}
                  {language === 'Hindi'
                    ? 'प्रश्नोत्तरी उत्तर एवं विस्तृत व्याख्या सहित'
                    : `Questions with Answers in ${language} – Best for Competitive Exams`}{' '}
                  <span className="inline-block bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded ml-1">
                    {taxonomy.tag}
                  </span>
                </p>
                <p className="text-slate-600 font-normal">
                  {taxonomy.description}
                </p>
                {showMoreIntro && (
                  <div className="pt-2 border-t border-slate-200 text-slate-600 space-y-1.5 animate-in fade-in">
                    <p>
                      {language === 'Hindi'
                        ? 'सभी बहुविकल्पीय प्रश्नों में प्रमाणित उत्तर, विस्तृत चरण-दर-चरण समाधान एवं महत्वपूर्ण परीक्षा नोट्स शामिल हैं। अपनी तैयारी परखें और परीक्षा में उच्चतम अंक प्राप्त करें।'
                        : 'All multiple choice questions feature verified answers, detailed step-by-step explanations, and important reference notes. Test your knowledge, track accuracy, and boost your exam scores today.'}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowMoreIntro(!showMoreIntro)}
                  className="mt-1 text-blue-600 font-semibold hover:text-blue-800 transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs group select-none"
                >
                  <span>
                    {showMoreIntro ? (language === 'Hindi' ? 'कम दिखाएं' : 'Show less') : (language === 'Hindi' ? 'और पढ़ें...' : 'Show more...')}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${showMoreIntro ? 'rotate-180' : 'group-hover:translate-y-0.5'
                      }`}
                  />
                </button>
              </div>
            )}

            {/* Loading Indicator */}
            {loading ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs sm:text-sm text-slate-600 font-medium">Loading {taxonomy.name} questions...</p>
              </div>
            ) : questions.length === 0 ? (
              <div className="py-16 text-center space-y-3 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                <BookOpen size={36} className="mx-auto text-slate-400" />
                <h3 className="font-bold text-slate-800 text-base sm:text-lg">No questions found for {taxonomy.name}</h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  Try selecting another category from the left menu or switching the language filter.
                </p>
              </div>
            ) : (
              /* MCQ Questions List with Dynamic Performance Header & In-Feed Ad Spacing */
              <div className="space-y-6">

                {/* ======================================================= */}
                {/* LIVE MCQ PERFORMANCE SCORECARD & STOPWATCH HEADER */}
                {/* ======================================================= */}
                <div className="sticky top-14 sm:top-16 z-20 bg-white/95 backdrop-blur-xs rounded-xl border border-slate-200 shadow-2xs p-2 sm:p-3 mb-4 transition-all duration-150 select-none w-full box-border transform-none">
                  {/* Top Bar with Title, Stopwatch & Action Controls */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5 sm:gap-2 pb-1.5 sm:pb-2 border-b border-slate-100">

                    {/* Left: Title & Attempted Count Badge + Mobile Action Buttons */}
                    <div className="flex items-center justify-between md:justify-start gap-1.5 sm:gap-2.5 w-full md:w-auto">
                      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-2xs shrink-0">
                          <Sparkles size={13} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight flex items-center gap-1 sm:gap-1.5">
                            <span className="truncate">Live Scorecard</span>
                            <span className="text-[10px] sm:text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-1.5 sm:px-2 py-0.2 rounded-full whitespace-nowrap">
                              {stats.attempted}/{stats.total}
                            </span>
                          </h3>
                          <p className="text-[10px] text-slate-500 font-normal hidden md:block">
                            Instant accuracy, score evaluation &amp; speed analytics
                          </p>
                        </div>
                      </div>

                      {/* Mobile Top Controls: Topics Button + Fullscreen Button + Reset Button */}
                      <div className="flex md:hidden items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileFilterTab(taxonomy.type === 'state' ? 'state' : taxonomy.type === 'exam' ? 'exam' : 'subject');
                            setMobileFilterSearch('');
                            setIsMobileFilterOpen(true);
                          }}
                          className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] rounded-lg border border-blue-200 flex items-center gap-1 cursor-pointer active:scale-95 shadow-2xs shrink-0"
                        >
                          <Filter size={11} className="text-blue-600 shrink-0" />
                          <span>Topics</span>
                          <ChevronDown size={11} className="text-blue-500 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsFullscreenMode(true)}
                          className="p-1 sm:p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg border border-slate-300 flex items-center justify-center cursor-pointer active:scale-95 shadow-2xs shrink-0"
                          title="Fullscreen Focus Mode"
                        >
                          <Maximize2 size={13} className="text-slate-700" />
                        </button>

                        <button
                          type="button"
                          onClick={handleResetQuiz}
                          disabled={stats.attempted === 0 && stopwatchSeconds === 0}
                          className="p-1 sm:px-2 sm:py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-[11px] sm:text-xs font-bold rounded-lg border border-rose-200 transition-all flex items-center gap-1 cursor-pointer shadow-2xs active:scale-95 shrink-0"
                          title="Reset answers & restart stopwatch"
                        >
                          <AnimatedRotateCcw size={12} className="text-rose-600 shrink-0" />
                          <span className="hidden sm:inline">Reset</span>
                        </button>
                      </div>
                    </div>

                    {/* Right: Stopwatch & AI Analysis, Fullscreen & Desktop Reset */}
                    <div className="grid grid-cols-2 md:flex md:items-center gap-1.5 sm:gap-2 w-full md:w-auto">

                      {/* 1. ⏱️ Live Stopwatch Pill */}
                      <div
                        className={`flex items-center justify-between md:justify-start gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-semibold transition-all duration-200 shadow-2xs ${isStopwatchRunning
                          ? 'bg-emerald-50/90 border-emerald-300 text-emerald-900 ring-1 ring-emerald-400/50'
                          : isStopwatchPaused
                            ? 'bg-amber-50/90 border-amber-300 text-amber-900 ring-1 ring-amber-400/50'
                            : stats.attempted > 0 && stats.attempted === stats.total
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                      >
                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <AnimatedClock
                            size={12}
                            className={
                              isStopwatchRunning
                                ? 'text-emerald-600'
                                : isStopwatchPaused
                                  ? 'text-amber-600'
                                  : 'text-slate-500'
                            }
                          />
                          <span className="font-mono text-xs sm:text-sm font-black tracking-tight">
                            {formatStopwatchTime(stopwatchSeconds)}
                          </span>
                        </div>

                        {/* Stopwatch State Indicator & Pause/Resume Controls */}
                        {isStopwatchRunning ? (
                          <div className="flex items-center gap-1 border-l border-emerald-300/80 pl-1">
                            <span className="flex h-1.5 w-1.5 relative">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                            </span>
                            <button
                              type="button"
                              onClick={handleToggleStopwatch}
                              title="Pause Stopwatch"
                              className="p-0.5 hover:bg-emerald-200/70 rounded text-emerald-800 transition cursor-pointer"
                            >
                              <Pause size={10} />
                            </button>
                          </div>
                        ) : isStopwatchPaused ? (
                          <div className="flex items-center gap-1 border-l border-amber-300/80 pl-1">
                            <span className="text-[9px] sm:text-[10px] text-amber-700 font-bold">
                              Paused
                            </span>
                            <button
                              type="button"
                              onClick={handleToggleStopwatch}
                              title="Resume Stopwatch"
                              className="p-0.5 hover:bg-amber-200/70 rounded text-amber-800 transition cursor-pointer"
                            >
                              <Play size={10} />
                            </button>
                          </div>
                        ) : stats.attempted > 0 && stats.attempted === stats.total ? (
                          <span className="text-[9px] sm:text-[10px] text-indigo-700 font-bold border-l border-indigo-200 pl-1">
                            🏆 Done
                          </span>
                        ) : (
                          <span className="text-[9px] sm:text-[10px] text-slate-400 border-l border-slate-200 pl-1">
                            Timer
                          </span>
                        )}
                      </div>

                      {/* 2. 🧠 Edu AI Performance Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenAiAnalysis('subjects')}
                        className="group relative px-2 sm:px-3 py-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:via-indigo-500 hover:to-blue-600 active:scale-95 text-white text-[11px] sm:text-xs font-bold rounded-lg border border-blue-500/40 transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        title="Edu AI Performance, Accuracy Graph & Speed Diagnostics"
                      >
                        <AnimatedAiEye size={13} className="text-white shrink-0" />
                        <span className="font-bold text-[11px] sm:text-xs whitespace-nowrap">
                          {isAlreadyAnalyzed ? 'AI Result' : 'AI Analysis'}
                        </span>
                        {isAlreadyAnalyzed && (
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" title="Analysis ready" />
                        )}
                      </button>

                      {/* 3. ⛶ Fullscreen Focus Mode Button */}
                      <button
                        type="button"
                        onClick={() => setIsFullscreenMode(true)}
                        className="hidden md:flex group px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 transition-all duration-200 items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95 shrink-0"
                        title="Open Fullscreen Focus Mode (Esc to exit)"
                      >
                        <Maximize2 size={13} className="text-slate-700 group-hover:scale-110 transition-transform" />
                        <span>Fullscreen</span>
                      </button>

                      {/* 4. ↺ Reset Button for Desktop */}
                      <button
                        type="button"
                        onClick={handleResetQuiz}
                        disabled={stats.attempted === 0 && stopwatchSeconds === 0}
                        className="hidden md:flex group px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold rounded-lg border border-rose-200 transition-all duration-200 items-center gap-1 cursor-pointer shadow-2xs active:scale-95 shrink-0"
                        title="Reset answers & restart stopwatch"
                      >
                        <AnimatedRotateCcw size={13} className="text-rose-600 group-hover:text-rose-700" />
                        <span>Reset</span>
                      </button>

                    </div>
                  </div>

                  {/* Compact High-Density Metric Cards Grid - Reduced height with inline counts & Total Attempts */}
                  <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-4 gap-1.5 sm:gap-2 pt-1.5">

                    {/* 1. Total Attempts Card */}
                    <div className="bg-slate-50/80 border border-slate-200/90 rounded-lg px-2 py-1.5 sm:px-2.5 sm:py-1.5 flex items-center justify-between shadow-2xs hover:bg-slate-100/70 transition">
                      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                        <span className="text-[10px] sm:text-xs font-semibold text-slate-700 whitespace-nowrap">
                          <span className="hidden sm:inline">Total </span>Attempts
                        </span>
                        <span className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
                          {stats.attempted}
                          {/* <span className="text-[9px] sm:text-[10px] font-normal text-slate-400">/{stats.total}</span> */}
                        </span>
                      </div>
                      <Layers size={13} className="text-slate-400 shrink-0 ml-0.5" />
                    </div>

                    {/* 2. Correct Stat Card (Compact with inline count to right of 'Correct') */}
                    <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-lg px-2 py-1.5 sm:px-2.5 sm:py-1.5 flex items-center justify-between shadow-2xs hover:bg-emerald-100/50 transition">
                      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                        <span className="text-[10px] sm:text-xs font-semibold text-emerald-800 whitespace-nowrap">Correct</span>
                        <span className="text-xs sm:text-sm font-black text-emerald-700 tracking-tight">
                          {stats.correct}
                        </span>
                      </div>
                      <CheckCircle2 size={13} className="text-emerald-600 shrink-0 ml-0.5" />
                    </div>

                    {/* 3. Incorrect Stat Card (Compact with inline count to right of 'Incorrect') */}
                    <div
                      onClick={stats.incorrect > 0 ? () => handleOpenAiAnalysis('mistakes') : undefined}
                      className={`bg-rose-50/70 border border-rose-200/90 rounded-lg px-2 py-1.5 sm:px-2.5 sm:py-1.5 flex items-center justify-between shadow-2xs hover:bg-rose-100/50 transition ${stats.incorrect > 0 ? 'cursor-pointer hover:border-rose-300 hover:shadow-xs' : ''}`}
                      title={stats.incorrect > 0 ? "Click to review your mistakes in Edu AI Diagnostics" : "0 mistakes"}
                    >
                      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                        <span className="text-[10px] sm:text-xs font-semibold text-rose-800 whitespace-nowrap">Incorrect</span>
                        <span className="text-xs sm:text-sm font-black text-rose-700 tracking-tight">
                          {stats.incorrect}
                        </span>
                      </div>
                      <XCircle size={13} className="text-rose-600 shrink-0 ml-0.5" />
                    </div>

                    {/* 4. Accuracy Stat Card (Compact inline layout) */}
                    <div className="hidden sm:flex bg-blue-50/70 border border-blue-200/90 rounded-lg px-2 py-1.5 sm:px-2.5 sm:py-1.5 items-center justify-between shadow-2xs hover:bg-blue-100/50 transition">
                      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                        <span className="text-[10px] sm:text-xs font-semibold text-blue-800 whitespace-nowrap">Accuracy</span>
                        <span className="text-xs sm:text-sm font-black text-blue-700 tracking-tight">
                          {stats.percentage}%
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-blue-600 shrink-0 ml-0.5">%</span>
                    </div>

                    {/* 5. Result & Performance Card (Compact inline layout) */}
                    {/* <div className={`hidden lg:flex rounded-lg px-2 py-1.5 sm:px-2.5 sm:py-1.5 border items-center justify-between shadow-2xs transition ${stats.resultColor}`}>
                      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                        <span className="text-[10px] sm:text-xs font-semibold text-slate-700 shrink-0">Score</span>
                        <span className="text-xs font-black tracking-tight ">
                          {stats.resultText}
                        </span>
                      </div>
                      <span className="text-xs shrink-0 ml-0.5">{stats.resultIcon}</span>
                    </div> */}

                  </div>

                  {/* Overall Test Completion Progress Bar */}
                  <div className="mt-1.5 pt-1 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px] sm:text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 flex-1">
                      <span className="font-semibold text-slate-700 shrink-0 text-[10px] sm:text-[11px]">Progress:</span>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden border border-slate-200/80">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-500 ease-out"
                          style={{ width: `${stats.progressPercent}%` }}
                        />
                      </div>
                    </div>
                    <span className="font-bold text-slate-700 text-[10px] sm:text-[11px] shrink-0">{stats.progressPercent}% Completed</span>
                  </div>
                </div>

                {questions.map((q, idx) => {
                  const qId = q._id || q.sql_id || idx;
                  const questionNum = idx + 1;
                  const selectedOpt = userAnswers[qId];
                  const isRevealed = !!revealedAnswers[qId];
                  const isNewlyLoaded = idx >= newlyLoadedStartIndex && newlyLoadedStartIndex > 0;
                  const staggerDelay = isNewlyLoaded ? Math.min((idx - newlyLoadedStartIndex) * 25, 400) : 0;

                  let correctIndex = -1;
                  if (Array.isArray(q.options)) {
                    correctIndex = q.options.findIndex((opt) => opt.is_correct);
                  }
                  if (correctIndex === -1 && q.correct_answer) {
                    const match = String(q.correct_answer).match(/Option\s*([0-9]+)/i);
                    if (match) correctIndex = parseInt(match[1], 10) - 1;
                    else if (['A', 'B', 'C', 'D'].includes(String(q.correct_answer).trim().toUpperCase())) {
                      correctIndex = String(q.correct_answer).trim().toUpperCase().charCodeAt(0) - 65;
                    }
                  }

                  // In-Feed Ad after #3, then every 7 questions (#10, #17, #24...)
                  const showAdAfter = (idx + 1 === 3) || (idx + 1 > 3 && (idx + 1 - 3) % 7 === 0);

                  return (
                    <React.Fragment key={qId}>
                      {/* Single Question Box with Clean Layout & Entrance Animation */}
                      <div
                        id={`question-box-${idx}`}
                        style={isNewlyLoaded ? { animationDelay: `${staggerDelay}ms` } : undefined}
                        className={`space-y-3 pb-4 p-1 rounded-xl transition-colors duration-300 ${isNewlyLoaded ? 'animate-mcq-card' : ''
                          }`}
                      >
                        {/* Question Title */}
                        <div className="flex items-start gap-2">
                          <h2 className="text-sm sm:text-[16px] font-bold text-slate-900 leading-snug">
                            <span className="text-slate-900 mr-1.5">{questionNum}.</span>
                            {q.content || 'Question content'}
                          </h2>
                        </div>

                        {/* Question Previous Years & Multi-Exam Appearance (Clean Professional Italic Citation with Tier Ordering) */}
                        {((Array.isArray(q.years) && q.years.length > 0) || (Array.isArray(q.examination_names) && q.examination_names.length > 0) || (q.repeat_count > 1)) && (() => {
                          const rawExams = Array.isArray(q.examination_names) ? q.examination_names.filter(Boolean) : [];
                          const examList = sortExamsInProfessionalOrder(rawExams);
                          const rawYears = Array.isArray(q.years) ? q.years.filter(Boolean) : [];
                          const yearList = sortYearsDescending(rawYears);

                          // Keep citation compact: show up to 4 exams, then "+N more"
                          const maxExams = 4;
                          let examsStr = '';
                          if (examList.length > 0) {
                            if (examList.length <= maxExams) {
                              examsStr = examList.join(', ');
                            } else {
                              examsStr = `${examList.slice(0, maxExams).join(', ')} +${examList.length - maxExams} more`;
                            }
                          }

                          // Show up to 3 years
                          const maxYears = 3;
                          let yearsStr = '';
                          if (yearList.length > 0) {
                            if (yearList.length <= maxYears) {
                              yearsStr = yearList.join(', ');
                            } else {
                              yearsStr = `${yearList.slice(0, maxYears).join(', ')}...`;
                            }
                          }

                          const metaParts = [];
                          if (examsStr) metaParts.push(examsStr);
                          if (yearsStr) metaParts.push(yearsStr);

                          const hasExamsOrYears = metaParts.length > 0;
                          if (!hasExamsOrYears && q.repeat_count > 1) {
                            metaParts.push(`Asked ${q.repeat_count} Times`);
                          }

                          const fullTooltip = [
                            examList.length > 0 ? `Exams: ${examList.join(', ')}` : null,
                            yearList.length > 0 ? `Years: ${yearList.join(', ')}` : null,
                            q.repeat_count > 1 ? `Asked ${q.repeat_count} Times` : null,
                          ].filter(Boolean).join(' | ');

                          return (
                            <div className="text-[11.5px] sm:text-xs -mt-2 leading-tight flex items-center gap-1.5 flex-wrap">
                              {metaParts.length > 0 && (
                                <span className="inline-flex items-center text-slate-500 font-medium italic" title={fullTooltip}>
                                  <span className="text-slate-400 not-italic mr-0.5">[</span>
                                  {hasExamsOrYears && (
                                    <span className="text-slate-500 not-italic font-normal mr-1">Asked in:</span>
                                  )}
                                  <span className="text-slate-600 hover:text-slate-900 transition-colors">
                                    {metaParts.join(' • ')}
                                  </span>
                                  <span className="text-slate-400 not-italic ml-0.5">]</span>
                                </span>
                              )}
                              {q.repeat_count > 1 && hasExamsOrYears && (
                                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-amber-700 bg-amber-50/70 border border-amber-200/60 px-1.5 py-0.2 rounded">
                                  <Flame size={10} className="text-amber-600" /> Asked {q.repeat_count} Times
                                </span>
                              )}
                            </div>
                          );
                        })()}

                        {/* 2-Column Options Grid with Subtle, Professional Borders */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 pt-0.5">
                          {Array.isArray(q.options) &&
                            q.options.slice(0, 4).map((opt, optIdx) => {
                              const letter = String.fromCharCode(65 + optIdx);
                              const isChecked = selectedOpt === optIdx;
                              const isAnswered = selectedOpt !== undefined;
                              const isOptionCorrect = optIdx === correctIndex;
                              const showCorrectHighlight = (isAnswered || isRevealed) && isOptionCorrect;
                              const showWrongHighlight = isAnswered && isChecked && !isOptionCorrect;

                              return (
                                <label
                                  key={optIdx}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    if (!isAnswered) {
                                      handleSelectOption(qId, optIdx);
                                    }
                                  }}
                                  className={`flex items-center justify-between gap-2.5 px-3 py-2 sm:py-2.5 rounded-xl border text-xs sm:text-sm select-none transition ${isAnswered ? 'cursor-default' : 'cursor-pointer'
                                    } ${showCorrectHighlight
                                      ? 'bg-emerald-50/80 border-emerald-400 text-emerald-950 font-semibold shadow-2xs'
                                      : showWrongHighlight
                                        ? 'bg-rose-50/80 border-rose-300 text-rose-950 font-semibold shadow-2xs'
                                        : isChecked
                                          ? 'bg-blue-50/70 border-blue-500 text-blue-950 font-semibold shadow-2xs'
                                          : isAnswered
                                            ? 'bg-transparent border-transparent text-slate-500 font-normal opacity-70'
                                            : 'bg-transparent border-transparent hover:bg-slate-100/70 text-slate-800 font-normal'
                                    }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <input
                                      type="radio"
                                      name={`question-opt-${qId}`}
                                      checked={isChecked}
                                      disabled={isAnswered}
                                      onChange={() => {
                                        if (!isAnswered) handleSelectOption(qId, optIdx);
                                      }}
                                      className={`accent-blue-600 w-4 h-4 shrink-0 ${isAnswered ? 'cursor-default' : 'cursor-pointer'}`}
                                    />
                                    <span className="min-w-0 break-words leading-tight">
                                      <strong className="mr-1 text-slate-900 font-bold">{letter}.</strong>
                                      {opt.text}
                                    </span>
                                  </div>

                                  {/* Visual status indicators - ONLY visible when user clicks View Answer */}
                                  {showCorrectHighlight && (
                                    <span className="shrink-0 text-[11px] font-bold text-emerald-700 flex items-center gap-1 bg-emerald-100/90 px-2 py-0.5 rounded-md">
                                      ✓ Correct
                                    </span>
                                  )}
                                  {showWrongHighlight && (
                                    <span className="shrink-0 text-[11px] font-bold text-rose-700 flex items-center gap-1 bg-rose-100/90 px-2 py-0.5 rounded-md">
                                      ✕ Wrong
                                    </span>
                                  )}
                                </label>
                              );
                            })}
                        </div>

                        {/* View Answer / Action Bar - ONLY shown when user answers the question */}
                        {selectedOpt !== undefined && (
                          <div className="flex items-center justify-between pt-1 animate-in fade-in duration-200">
                            <div className="flex items-center gap-3.5">
                              <button
                                type="button"
                                onClick={() => toggleViewAnswer(qId)}
                                className="text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition cursor-pointer py-1 group"
                              >
                                {isRevealed ? (
                                  <>
                                    <EyeOff size={14} className="group-hover:scale-110 transition-transform" />
                                    <span>Hide Answer</span>
                                  </>
                                ) : (
                                  <>
                                    <Eye size={14} className="group-hover:scale-110 transition-transform" />
                                    <span>View Answer</span>
                                  </>
                                )}
                              </button>

                              <span className="text-slate-300 text-xs select-none">|</span>

                              <button
                                type="button"
                                onClick={() => handleOpenReportModal(q, questionNum, qId, correctIndex)}
                                className="text-xs sm:text-sm font-semibold text-slate-500 hover:text-rose-600 flex items-center gap-1.5 transition cursor-pointer py-1 group"
                                title="Report question error or wrong answer key"
                              >
                                <Flag size={14} className="text-slate-400 group-hover:text-rose-500 group-hover:scale-110 transition-transform" />
                                <span>Report</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Collapsible Answer & Explanation Box (Only shown when user answers and clicks View Answer) */}
                        {selectedOpt !== undefined && isRevealed && (
                          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 text-xs sm:text-sm text-emerald-950 space-y-1.5 animate-in fade-in duration-200">
                            <div className="flex items-center gap-2 font-bold text-emerald-900 text-sm">
                              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                              <span>
                                Correct Answer: Option{' '}
                                {correctIndex >= 0 ? String.fromCharCode(65 + correctIndex) : 'N/A'}{' '}
                                {correctIndex >= 0 && q.options?.[correctIndex]?.text
                                  ? `(${q.options[correctIndex].text})`
                                  : ''}
                              </span>
                            </div>
                            {q.ans_info && (
                              <p className="text-slate-700 text-xs sm:text-sm pl-6 pt-1.5 border-t border-emerald-200/70 leading-relaxed font-normal">
                                <strong className="text-emerald-950 font-semibold">Explanation:</strong> {q.ans_info}
                              </p>
                            )}
                            {q.ans_info_image && (
                              <div className="pl-6 pt-2">
                                <div className="inline-block rounded-xl overflow-hidden border border-emerald-200 bg-white shadow-2xs group max-w-full">
                                  <img
                                    src={getImageUrl(q.ans_info_image)}
                                    alt="Answer Explanation Diagram"
                                    onClick={() => setZoomedImage(getImageUrl(q.ans_info_image))}
                                    className="max-h-64 sm:max-h-80 w-auto max-w-full object-contain cursor-pointer transition-transform duration-200 hover:scale-[1.01]"
                                    loading="lazy"
                                  />
                                  <div className="px-3 py-1.5 bg-emerald-50/80 border-t border-emerald-100 flex items-center justify-between text-[11px] text-emerald-800">
                                    <span className="font-semibold flex items-center gap-1">
                                      <ImageIcon size={12} />
                                      <span>Explanation Diagram &amp; Illustration</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setZoomedImage(getImageUrl(q.ans_info_image))}
                                      className="text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1 cursor-pointer hover:underline"
                                    >
                                      <Maximize2 size={11} />
                                      <span>Enlarge</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* ======================================================= */}
                      {/* IN-FEED MOCK TEST BANNER (After Question #3, #10...)     */}
                      {/* ======================================================= */}
                      {showAdAfter && (
                        <DynamicAdSlot slotKey="mcq_in_feed" dimensions="728 x 90" minHeight="90px" className="my-5">
                          <div className="p-3.5 sm:p-4 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-xs shrink-0">
                                EM
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 text-xs sm:text-sm">
                                  Practice 15,000+ Free Mock Tests &amp; Quizzes
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Instant score analysis, all-India rank &amp; detailed solutions.
                                </p>
                              </div>
                            </div>
                            <Link
                              href="/mock-tests"
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-xl transition shadow-xs shrink-0 self-start sm:self-auto inline-block text-center"
                            >
                              Start Free Test
                            </Link>
                          </div>
                        </DynamicAdSlot>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* ============================================================== */}
            {/* ZERO-DELAY BUFFERED LOAD MORE & PROGRESS BAR                   */}
            {/* ============================================================== */}
            <div className="pt-5 pb-3 border-t border-slate-200/80 space-y-2.5">
              {/* Progress Summary Info Card */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-800">
                    Showing {startItem} to {endItem}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span>of {totalQuestions} Questions</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-xs">
                  <span className="text-blue-600 font-bold">
                    {Math.min(100, Math.round((visibleCount / (totalQuestions || 1)) * 100))}% Loaded
                  </span>
                  {remainingQuestions > 0 && (
                    <span className="text-slate-400">({remainingQuestions} remaining)</span>
                  )}
                </div>
              </div>

              {/* Syllabus / Question Bank Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden border border-slate-200/60">
                <div
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${Math.min(100, Math.round((visibleCount / (totalQuestions || 1)) * 100))}%`,
                  }}
                />
              </div>

              {/* Action Button / End Message */}
              {hasMore ? (
                <div className="flex flex-col items-center justify-center pt-1.5 space-y-1.5">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="group relative inline-flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 hover:from-blue-700 hover:via-blue-700 hover:to-indigo-700 active:scale-[0.98] text-white text-xs sm:text-[13px] font-semibold rounded-lg shadow-xs hover:shadow-sm transition-all duration-150 cursor-pointer disabled:opacity-75 disabled:cursor-wait"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 size={14} className="animate-spin text-white" />
                        <span>Loading Next Questions...</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown size={14} className="text-white/90 group-hover:translate-y-0.5 transition-transform shrink-0" />
                        <span>Load More Questions (+{nextBatchCount})</span>
                        <span className="text-[10.5px] bg-white/20 px-1.5 py-0.5 rounded-md font-medium text-white/95">
                          {endItem} of {totalQuestions}
                        </span>
                      </>
                    )}
                  </button>
                  <p className="text-[10.5px] text-slate-400 font-normal">
                    ⚡ Instant practice with zero latency • Answers &amp; scorecard preserved
                  </p>
                </div>
              ) : totalQuestions > 0 ? (
                <div className="py-6 px-4 bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200/80 rounded-2xl text-center space-y-2 shadow-2xs animate-in fade-in">
                  <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 font-bold mb-0.5 shadow-2xs">
                    ✓
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">
                    All {totalQuestions} Questions Loaded!
                  </h4>
                  <p className="text-xs text-slate-600 max-w-md mx-auto">
                    You have unlocked all verified multiple-choice questions for {taxonomy.name}. Review your performance score above or try our Edu AI diagnostics.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined') {
                          window.scrollTo({ top: 120, behavior: 'smooth' });
                        }
                      }}
                      className="px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition shadow-2xs cursor-pointer active:scale-95"
                    >
                      ↑ Back to Top
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenAiAnalysis('subjects')}
                      className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-semibold rounded-lg transition shadow-2xs cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles size={13} />
                      <span>Edu AI Analysis</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Custom Manual Bottom Content / Syllabus Notes (If configured by Admin) */}
              {seoOverride?.bottom_content_html && (
                <div
                  className="mt-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-2xs state-about-editor-content"
                  dangerouslySetInnerHTML={{
                    __html: formatEditorRichHtml(seoOverride.bottom_content_html),
                  }}
                />
              )}

              {/* Interactive FAQ Accordion (If configured by Admin) */}
              {Array.isArray(seoOverride?.faqs) && seoOverride.faqs.length > 0 && (
                <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <HelpCircle size={18} className="text-blue-600" />
                    Frequently Asked Questions ({taxonomy.name})
                  </h3>
                  <div className="space-y-2.5">
                    {seoOverride.faqs.map((faq, fIdx) => (
                      <details key={fIdx} className="group border border-slate-200 rounded-lg overflow-hidden bg-slate-50/50 open:bg-white transition-colors">
                        <summary className="p-3 text-xs sm:text-sm font-semibold text-slate-900 cursor-pointer select-none list-none flex items-center justify-between hover:text-blue-600">
                          <span>{faq.question}</span>
                          <ChevronDown size={14} className="text-slate-400 group-open:rotate-180 transition-transform shrink-0 ml-2" />
                        </summary>
                        <div className="px-3 pb-3 text-xs sm:text-sm text-slate-600 border-t border-slate-100 pt-2 leading-relaxed">
                          {faq.answer}
                        </div>
                      </details>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </main>

          {/* ============================================================== */}
          {/* RIGHT COLUMN: Tabbed Sidebar with Visible Images               */}
          {/* ============================================================== */}
          <aside className="col-span-1 lg:col-span-3 space-y-6 sticky top-20">
            {/* Top Right Square Ad Space */}
            <SidebarTopSquareAd />

            <div className="bg-[#f0f2f5] border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
              {/* Tabs matching Syllabus Page */}
              <div className="flex items-center bg-[#e4e7ec] border-b border-slate-300">
                <button
                  type="button"
                  onClick={() => setRightTab('expiring')}
                  className={`flex-1 py-3.5 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${rightTab === 'expiring'
                    ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600 rounded-tl-lg'
                    : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                    }`}
                >
                  Jobs Expiring Soon
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('mcq')}
                  className={`flex-1 py-3.5 px-3 text-center text-xs sm:text-sm whitespace-nowrap transition cursor-pointer border-b-2 ${rightTab === 'mcq'
                    ? 'bg-[#f0f2f5] text-blue-600 font-bold border-blue-600 rounded-tr-lg'
                    : 'text-slate-600 hover:text-slate-900 font-medium border-transparent'
                    }`}
                >
                  Discover More
                </button>
              </div>

              {/* Tab Content */}
              <div className="p-4 bg-[#f0f2f5]">
                {rightTab === 'expiring' ? (
                  <div>
                    {/* Subheader */}
                    <div className="flex items-center justify-between text-[11px] sm:text-xs mb-3 pb-2.5 border-b border-slate-300 gap-1.5">
                      <span className="text-slate-700 font-normal whitespace-nowrap">
                        {taxonomy?.type === 'state' && taxonomy?.title
                          ? `${expiringJobs.length} ${taxonomy.title} Jobs expiring in 30 Days`
                          : expiringJobs.length > 0
                            ? `${expiringJobs.length} Jobs are expiring soon`
                            : 'Latest Government Jobs'}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          href={taxonomy?.type === 'state' && currentSlug ? `/jobs-expiring-in-30-days?state=${encodeURIComponent(currentSlug)}` : '/jobs-expiring-in-30-days'}
                          className="text-blue-600 font-normal hover:underline whitespace-nowrap text-[11px] sm:text-xs"
                        >
                          View All
                        </Link>
                        <span className="bg-blue-600 text-white text-[10px] sm:text-[11px] font-normal px-1.5 py-0.5 rounded inline-flex items-center gap-1 leading-none whitespace-nowrap shadow-2xs">
                          <span>📰</span>
                          <span>Jobs</span>
                        </span>
                      </div>
                    </div>

                    {/* Jobs List with PROPER VISIBLE RECTANGULAR THUMBNAILS */}
                    {loadingJobs ? (
                      <div className="py-8 text-center text-xs text-slate-500 font-medium">Loading latest jobs...</div>
                    ) : expiringJobs.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500 font-medium">No recent jobs available</div>
                    ) : (
                      <div className="divide-y divide-slate-300">
                        {expiringJobs.map((item) => {
                          const miniMediaUrl = getImageUrl(item.featured_media || item.image);

                          return (
                            <Link
                              key={item._id || item.slug}
                              href={`/job/${item.slug || item._id}`}
                              className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3 group transition block"
                            >
                              {/* Large visible thumbnail container */}
                              <div className="w-24 sm:w-28 h-16 sm:h-18 bg-white rounded border border-slate-300 overflow-hidden shrink-0 shadow-2xs">
                                <img
                                  src={miniMediaUrl}
                                  alt={item.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  onError={(e) => {
                                    if (!e.currentTarget.dataset.fallback) {
                                      e.currentTarget.dataset.fallback = 'true';
                                      e.currentTarget.src = '/job-search.png';
                                    } else {
                                      e.currentTarget.style.display = 'none';
                                    }
                                  }}
                                />
                              </div>

                              {/* Job Details */}
                              <div className="flex-1 min-w-0 flex flex-col justify-between h-16 sm:h-18">
                                <h4 className="text-xs sm:text-sm font-normal text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                                  {item.title}
                                </h4>
                                <div className="text-xs text-slate-500 font-normal flex items-center justify-between mt-auto">
                                  <span>Last Date: {formatShortDate(item.app_ends || item.dates?.last_date)}</span>
                                  <span className="text-blue-600 font-semibold text-[11px]">Jobs</span>
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Discover More Tab Content */
                  <div className="space-y-2 py-1">
                    <div className="divide-y divide-slate-200 text-xs font-semibold">
                      {[
                        { label: 'Education Resources', href: '/category/education' },
                        { label: 'General Knowledge Hub', href: '/general-knowledge/mcq-questions' },
                        { label: 'Government Exam Syllabus', href: '/syllabus' },
                        { label: 'Current Affairs & Articles', href: '/articles' },
                        { label: 'Online Typing Speed Test', href: '/typing-test' },
                        { label: 'Mock Test Series 2026', href: '/mock-tests' },
                      ].map((item, i) => (
                        <Link
                          key={i}
                          href={item.href}
                          className="py-2.5 px-2 flex items-center justify-between text-slate-700 hover:text-blue-600 hover:bg-white/60 transition rounded"
                        >
                          <span>{item.label}</span>
                          <ChevronRight size={13} className="text-slate-400" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sponsored Helicopter Banner matching Syllabus Page */}
            <DynamicAdSlot slotKey="mcq_sidebar_sponsored" dimensions="300 x 250" minHeight="250px">
              {/* <div className="bg-[#e7f9ee] border border-[#a3e6be] rounded border-dashed p-4 min-h-[250px] flex flex-col items-center justify-center text-center relative overflow-hidden shadow-2xs">
                <div className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider mb-1.5">
                  Sponsored Banner
                </div>
                <h4 className="font-bold text-slate-800 text-xs">
                  Book a Helicopter in Greece
                </h4>
                <p className="text-[11px] text-slate-600 mt-1">
                  Luxury charters &amp; private flight tours available online.
                </p>
                <button
                  type="button"
                  className="mt-3 bg-black hover:bg-zinc-800 text-white font-bold text-xs px-4 py-1.5 rounded transition shadow-2xs"
                >
                  Book Now
                </button>
              </div> */}
            </DynamicAdSlot>
          </aside>

        </div>
      </div>

      {/* 3. Footer */}
      {!hideHeaderFooter && <Footer />}

      {/* 📱 Mobile Floating Topic/Filter Trigger (Always available under thumb as user scrolls) */}
      <div className="fixed bottom-5 right-4 z-40 lg:hidden">
        <button
          type="button"
          onClick={() => {
            setMobileFilterTab(taxonomy.type === 'state' ? 'state' : taxonomy.type === 'exam' ? 'exam' : 'subject');
            setMobileFilterSearch('');
            setIsMobileFilterOpen(true);
          }}
          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 active:scale-95 text-white font-bold text-xs rounded-full shadow-xl flex items-center gap-2 border border-white/20 transition-all cursor-pointer ring-2 ring-blue-400/30"
        >
          <SlidersHorizontal size={14} className="text-white" />
          <span>74 Topics</span>
          <span className="bg-white/25 text-white text-[10px] px-1.5 py-0.5 rounded-full">▾</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* 📱 MOBILE FILTER DRAWER / BOTTOM SHEET MODAL (Mobile Only)     */}
      {/* ============================================================== */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
          {/* Backdrop with Blur */}
          <div
            onClick={() => setIsMobileFilterOpen(false)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
          />

          {/* Bottom Sheet Modal Container */}
          <div className="relative w-full bg-white rounded-t-3xl shadow-2xl max-h-[88vh] h-[85vh] flex flex-col z-10 animate-in slide-in-from-bottom duration-300 overflow-hidden border-t border-slate-200">
            {/* Top Drag Handle */}
            <div className="pt-2.5 pb-1 flex justify-center">
              <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
            </div>

            {/* Modal Header */}
            <div className="px-4 py-2.5 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                  <SlidersHorizontal size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-tight">
                    Select Topic or Exam
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    74 Total Categories • {siteTotalCount ? `${siteTotalCount.toLocaleString()}+ Questions` : '11,000+ Questions'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>

            {/* Segmented Category Filter Tabs */}
            <div className="p-3 bg-slate-50/80 border-b border-slate-200 space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setMobileFilterTab('subject');
                    setMobileFilterSearch('');
                  }}
                  className={`py-2 px-1 text-center rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer ${mobileFilterTab === 'subject'
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 font-semibold hover:bg-white/50'
                    }`}
                >
                  <BookOpen size={13} className="shrink-0" />
                  <span className="truncate">Subjects ({SUBJECTS_LIST.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileFilterTab('state');
                    setMobileFilterSearch('');
                  }}
                  className={`py-2 px-1 text-center rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer ${mobileFilterTab === 'state'
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 font-semibold hover:bg-white/50'
                    }`}
                >
                  <Layers size={13} className="shrink-0" />
                  <span className="truncate">States ({STATES_LIST.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileFilterTab('exam');
                    setMobileFilterSearch('');
                  }}
                  className={`py-2 px-1 text-center rounded-lg text-xs transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer ${mobileFilterTab === 'exam'
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'text-slate-700 hover:text-slate-900 font-semibold hover:bg-white/50'
                    }`}
                >
                  <Sparkles size={13} className="shrink-0" />
                  <span className="truncate">Exams ({EXAMS_LIST.length})</span>
                </button>
              </div>

              {/* Instant Search Bar */}
              <div className="relative flex items-center">
                <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={mobileFilterSearch}
                  onChange={(e) => setMobileFilterSearch(e.target.value)}
                  placeholder={
                    mobileFilterTab === 'subject'
                      ? 'Search from 28 subjects (History, Science, Maths...)'
                      : mobileFilterTab === 'state'
                        ? 'Search from 32 states (UP, Bihar, Uttarakhand...)'
                        : 'Search from 14 exams (IAS, PCS, SSC, CTET...)'
                  }
                  className="w-full pl-9 pr-8 py-2 text-xs bg-white text-slate-800 placeholder-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-2xs"
                />
                {mobileFilterSearch && (
                  <button
                    type="button"
                    onClick={() => setMobileFilterSearch('')}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    title="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Items List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar bg-slate-50/30">
              <div className="text-[11px] font-bold text-slate-500 px-1 flex items-center justify-between">
                <span>
                  {mobileFilterTab === 'subject'
                    ? `Available Subjects (${mobileFilteredItems.length})`
                    : mobileFilterTab === 'state'
                      ? `State GK Tests (${mobileFilteredItems.length})`
                      : `Govt. Exam Quizzes (${mobileFilteredItems.length})`}
                </span>
                {mobileFilterSearch && (
                  <span className="text-blue-600 font-semibold">Filtered results</span>
                )}
              </div>

              {mobileFilteredItems.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <Search size={18} />
                  </div>
                  <p className="text-xs font-bold text-slate-700">No matching items found</p>
                  <p className="text-[11px] text-slate-500">Try typing a different keyword</p>
                  <button
                    type="button"
                    onClick={() => setMobileFilterSearch('')}
                    className="mt-2 text-xs text-blue-600 font-semibold hover:underline cursor-pointer"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {mobileFilteredItems.map((item) => {
                    const isSelected =
                      ((taxonomy.stateSlug || currentSlug) === item.slug &&
                        mobileFilterTab === 'state' &&
                        (taxonomy.type === 'state' ||
                          taxonomy.type === 'state_exam' ||
                          taxonomy.type === 'state_topic')) ||
                      (mobileFilterTab === 'exam' && taxonomy.type === 'exam' && currentSlug === item.slug) ||
                      (mobileFilterTab === 'subject' &&
                        isSubjectTaxonomy(taxonomy.type) &&
                        (taxonomy.subjectSlug || currentSlug) === item.slug);

                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => handleSelectTaxonomy(item.slug, mobileFilterTab || item.category)}
                        className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 active:scale-[0.98] cursor-pointer ${isSelected
                          ? 'bg-blue-50/90 border-blue-600 ring-1 ring-blue-600 text-blue-900 shadow-2xs font-bold'
                          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 shadow-2xs'
                          }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold border ${isSelected
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                          >
                            {mobileFilterTab === 'state' ? '🏛️' : mobileFilterTab === 'exam' ? '🎯' : '📚'}
                          </div>
                          <div className="min-w-0">
                            <span className={`block text-xs sm:text-sm truncate ${isSelected ? 'font-bold text-blue-900' : 'font-semibold text-slate-800'}`}>
                              {item.name}
                            </span>
                            <span className="block text-[10px] text-slate-500 font-normal truncate">
                              {item.fullExamName || (mobileFilterTab === 'state' ? `${item.name} GK Questions` : `${item.name} Multiple Choice Questions`)}
                            </span>
                          </div>
                        </div>

                        {isSelected ? (
                          <div className="flex items-center gap-1 shrink-0 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs">
                            <CheckCircle2 size={11} />
                            <span>Active</span>
                          </div>
                        ) : (
                          <ChevronRight size={14} className="text-slate-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Sticky Action Footer */}
            <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Active Selection</span>
                <span className="text-xs font-bold text-slate-900 truncate block">
                  {taxonomy.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-black active:scale-95 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Edu AI Performance & Subject-Wise Analysis Modal */}
      <EduAiAnalysisModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        questions={questions}
        userAnswers={userAnswers}
        stopwatchSeconds={stopwatchSeconds}
        taxonomy={taxonomy}
        onJumpToQuestion={handleJumpToQuestion}
        initialTab={initialAiTab}
        lastAnalyzedAnswers={lastAnalyzedAnswers}
        onAnalysisComplete={handleAnalysisComplete}
      />

      {/* ============================================================== */}
      {/* 🖥️ DEDICATED FULLSCREEN MCQ FOCUS MODE (DISTRACTION-FREE)     */}
      {/* ============================================================== */}
      {isFullscreenMode && (
        <div className="fixed inset-0 z-50 bg-[#f8fafc] flex flex-col animate-in fade-in duration-200">
          {/* Top Sticky Header */}
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
            <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
              {/* Left info */}
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                  EM
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-xs sm:text-base font-black text-slate-900 truncate tracking-tight">
                      {taxonomy.name} Focus
                    </h1>
                    <span className="text-[9px] sm:text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-1.5 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      {stats.attempted}/{stats.total}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 hidden sm:block font-medium">
                    Distraction-Free Practice • Press <kbd className="font-mono bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[10px] text-slate-700 font-bold">Esc</kbd> to exit
                  </p>
                </div>
              </div>

              {/* Center Live Score Colorful Pills */}
              <div className="hidden lg:flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200 text-xs font-semibold">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold flex items-center gap-1">
                  <CheckCircle2 size={12} className="text-emerald-600" /> {stats.correct} Correct
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 font-bold flex items-center gap-1">
                  <XCircle size={12} className="text-rose-600" /> {stats.incorrect} Incorrect
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold">
                  {stats.percentage}% Accuracy
                </span>
              </div>

              {/* Right Controls */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Stopwatch Pill */}
                <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 shadow-2xs">
                  <AnimatedClock size={12} className="text-blue-600" />
                  <span>{formatStopwatchTime(stopwatchSeconds)}</span>
                </div>

                {/* AI Analysis */}
                <button
                  type="button"
                  onClick={() => handleOpenAiAnalysis('subjects')}
                  className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
                >
                  <AnimatedAiEye size={13} className="text-white shrink-0" />
                  <span className="hidden sm:inline">
                    {isAlreadyAnalyzed ? 'AI Result' : 'AI Analysis'}
                  </span>
                  {isAlreadyAnalyzed && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </button>

                {/* Exit Fullscreen Button */}
                <button
                  type="button"
                  onClick={() => setIsFullscreenMode(false)}
                  className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 bg-slate-900 hover:bg-black active:scale-95 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 shadow-xs cursor-pointer"
                  title="Exit Fullscreen Mode (Esc)"
                >
                  <Minimize2 size={13} />
                  <span>Exit<span className="hidden sm:inline"> Focus</span></span>
                </button>
              </div>
            </div>

            {/* Top Slim Progress Bar */}
            <div className="w-full bg-slate-100 h-1 overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 h-full transition-all duration-300 ease-out"
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>
          </header>

          {/* Scrollable Questions Body */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 custom-scrollbar">
            <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6">
              {questions.map((q, idx) => {
                const qId = q._id || q.sql_id || idx;
                const questionNum = idx + 1;
                const selectedOpt = userAnswers[qId];
                const isRevealed = !!revealedAnswers[qId];

                let correctIndex = -1;
                if (Array.isArray(q.options)) {
                  correctIndex = q.options.findIndex((opt) => opt.is_correct);
                }
                if (correctIndex === -1 && q.correct_answer) {
                  const match = String(q.correct_answer).match(/Option\s*([0-9]+)/i);
                  if (match) correctIndex = parseInt(match[1], 10) - 1;
                  else if (['A', 'B', 'C', 'D'].includes(String(q.correct_answer).trim().toUpperCase())) {
                    correctIndex = String(q.correct_answer).trim().toUpperCase().charCodeAt(0) - 65;
                  }
                }

                return (
                  <div
                    key={qId}
                    id={`fullscreen-q-${idx}`}
                    className="bg-white rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-sm transition-all duration-200 p-4 sm:p-7 space-y-3.5 sm:space-y-4.5"
                  >
                    {/* Question Header */}
                    <div className="flex items-start gap-2.5 sm:gap-3.5">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                        {questionNum}
                      </div>
                      <h2 className="text-sm sm:text-lg font-bold text-slate-900 leading-snug pt-0.5">
                        {q.content || 'Question content'}
                      </h2>
                    </div>

                    {/* Options (Reduced padding in fullscreen) */}
                    <div className="space-y-1 sm:space-y-1 pt-0.5">
                      {Array.isArray(q.options) &&
                        q.options.slice(0, 4).map((opt, optIdx) => {
                          const letter = String.fromCharCode(65 + optIdx);
                          const isChecked = selectedOpt === optIdx;
                          const isAnswered = selectedOpt !== undefined;
                          const isOptionCorrect = optIdx === correctIndex;
                          const showCorrectHighlight = (isAnswered || isRevealed) && isOptionCorrect;
                          const showWrongHighlight = isAnswered && isChecked && !isOptionCorrect;

                          return (
                            <label
                              key={optIdx}
                              onClick={() => {
                                if (!isAnswered) handleSelectOption(qId, optIdx);
                              }}
                              className={`flex items-center justify-between gap-2.5 sm:gap-3 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-lg border text-xs sm:text-sm select-none transition-all duration-150 ${isAnswered ? 'cursor-default' : 'cursor-pointer'
                                } ${showCorrectHighlight
                                  ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-semibold shadow-2xs'
                                  : showWrongHighlight
                                    ? 'bg-rose-50/90 border-rose-300 text-rose-950 font-semibold shadow-2xs'
                                    : isChecked
                                      ? 'bg-blue-50/70 border-blue-500 text-blue-950 font-semibold shadow-2xs'
                                      : isAnswered
                                        ? 'bg-transparent border-transparent text-slate-500 font-normal opacity-70'
                                        : 'bg-transparent border-transparent hover:bg-slate-100/70 text-slate-800 font-normal'
                                }`}
                            >
                              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                                <span
                                  className={`font-black text-xs sm:text-sm shrink-0 ${showCorrectHighlight
                                    ? 'text-emerald-800'
                                    : showWrongHighlight
                                      ? 'text-rose-800'
                                      : isChecked
                                        ? 'text-blue-700'
                                        : 'text-slate-900'
                                    }`}
                                >
                                  {letter})
                                </span>

                                <div
                                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center shrink-0 border transition-all ${showCorrectHighlight
                                    ? 'border-emerald-600 bg-emerald-600'
                                    : showWrongHighlight
                                      ? 'border-rose-500 bg-rose-500'
                                      : isChecked
                                        ? 'border-blue-600 bg-blue-600'
                                        : 'border-slate-300 bg-white'
                                    }`}
                                >
                                  {(isChecked || showCorrectHighlight || showWrongHighlight) && (
                                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                                  )}
                                </div>

                                <span className="min-w-0 break-words leading-snug">
                                  {opt.text}
                                </span>
                              </div>

                              {showCorrectHighlight && (
                                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                              )}
                              {showWrongHighlight && (
                                <XCircle size={16} className="text-rose-600 shrink-0" />
                              )}
                            </label>
                          );
                        })}
                    </div>

                    {/* Action Buttons Row */}
                    <div className="flex items-center justify-between pt-2 sm:pt-2.5 border-t border-slate-100 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        {selectedOpt !== undefined && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleViewAnswer(qId)}
                              className="px-3.5 sm:px-4 py-2 min-h-[34px] bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer animate-in fade-in duration-200"
                            >
                              <Lightbulb size={13} className="text-white shrink-0" />
                              <span>{isRevealed ? 'Hide Answer' : 'View Answer'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenReportModal(q, questionNum, qId, correctIndex)}
                              className="px-3.5 sm:px-4 py-2 min-h-[34px] bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-300 active:scale-95 text-xs font-semibold rounded-lg transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer animate-in fade-in duration-200"
                              title="Report question mistake or wrong answer"
                            >
                              <Flag size={13} className="text-rose-500 shrink-0" />
                              <span>Report</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleSaveQuestion(qId)}
                          className={`px-3.5 sm:px-4 py-2 min-h-[34px] text-xs font-semibold rounded-lg border transition flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer active:scale-95 ${savedQuestions[qId]
                            ? 'bg-amber-50 border-amber-300 text-amber-800 font-bold'
                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                            }`}
                        >
                          {savedQuestions[qId] ? (
                            <>
                              <BookmarkCheck size={13} className="text-amber-600 shrink-0" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Bookmark size={13} className="text-slate-500 shrink-0" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Explanation Box */}
                    {selectedOpt !== undefined && isRevealed && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-emerald-950 space-y-1.5 animate-in fade-in duration-200">
                        <div className="flex items-center gap-2 font-bold text-emerald-900 text-xs sm:text-sm">
                          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                          <span>
                            Correct Answer: Option{' '}
                            {correctIndex >= 0 ? String.fromCharCode(65 + correctIndex) : 'N/A'}{' '}
                            {correctIndex >= 0 && q.options?.[correctIndex]?.text
                              ? `(${q.options[correctIndex].text})`
                              : ''}
                          </span>
                        </div>
                        {q.ans_info && (
                          <p className="text-slate-700 text-xs sm:text-sm pl-6 pt-1.5 border-t border-emerald-200/70 leading-relaxed font-normal">
                            <strong className="text-emerald-950 font-semibold">Explanation:</strong> {q.ans_info}
                          </p>
                        )}
                        {q.ans_info_image && (
                          <div className="pl-6 pt-2">
                            <div className="inline-block rounded-xl overflow-hidden border border-emerald-200 bg-white shadow-2xs group max-w-full">
                              <img
                                src={getImageUrl(q.ans_info_image)}
                                alt="Answer Explanation Diagram"
                                onClick={() => setZoomedImage(getImageUrl(q.ans_info_image))}
                                className="max-h-64 sm:max-h-80 w-auto max-w-full object-contain cursor-pointer transition-transform duration-200 hover:scale-[1.01]"
                                loading="lazy"
                              />
                              <div className="px-3 py-1.5 bg-emerald-50/80 border-t border-emerald-100 flex items-center justify-between text-[11px] text-emerald-800">
                                <span className="font-semibold flex items-center gap-1">
                                  <ImageIcon size={12} />
                                  <span>Explanation Diagram &amp; Illustration</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setZoomedImage(getImageUrl(q.ans_info_image))}
                                  className="text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1 cursor-pointer hover:underline"
                                >
                                  <Maximize2 size={11} />
                                  <span>Enlarge</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Fullscreen Load More button */}
              {hasMore && (
                <div className="pt-4 pb-8 text-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition cursor-pointer disabled:opacity-75"
                  >
                    {loadingMore ? (
                      <>
                        <Loader2 size={16} className="animate-spin text-white" />
                        <span>Loading Next Questions...</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown size={16} />
                        <span>Load More Questions (+{nextBatchCount})</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 💬 QUESTION DISCUSSION & COMMUNITY NOTES MODAL                 */}
      {/* ============================================================== */}
      {activeDiscussQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div
            onClick={() => setActiveDiscussQuestion(null)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 z-10 flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-xs">
                  {activeDiscussQuestion.questionNum}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Question Discussion &amp; Notes
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Student insights, shortcuts &amp; doubts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDiscussQuestion(null)}
                className="w-7 h-7 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar">
              {/* Question preview */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 leading-snug">
                {activeDiscussQuestion.content}
              </div>

              {/* Verified Explanation Note & Diagram */}
              {(activeDiscussQuestion.ans_info || activeDiscussQuestion.ans_info_image) && (
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs sm:text-sm space-y-2">
                  <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    Verified Solution &amp; Key Concept:
                  </span>
                  {activeDiscussQuestion.ans_info && (
                    <p className="text-slate-700 font-normal leading-relaxed pl-5">
                      {activeDiscussQuestion.ans_info}
                    </p>
                  )}
                  {activeDiscussQuestion.ans_info_image && (
                    <div className="pl-5 pt-1">
                      <img
                        src={getImageUrl(activeDiscussQuestion.ans_info_image)}
                        alt="Solution Diagram"
                        onClick={() => setZoomedImage(getImageUrl(activeDiscussQuestion.ans_info_image))}
                        className="max-h-56 w-auto max-w-full rounded-lg border border-emerald-200 bg-white object-contain cursor-pointer hover:opacity-95 shadow-2xs"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Community Discussion Notes */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare size={13} className="text-blue-600" />
                  Discussion Comments ({questionComments[activeDiscussQuestion.qId]?.length || 0})
                </h4>

                {(!questionComments[activeDiscussQuestion.qId] || questionComments[activeDiscussQuestion.qId].length === 0) ? (
                  <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    No comments yet. Have a doubt or a shortcut method? Post below!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {questionComments[activeDiscussQuestion.qId].map((c) => (
                      <div key={c.id} className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex items-center justify-between text-slate-600">
                          <span className="font-bold text-slate-900">{c.author}</span>
                          <span className="text-[10px] text-slate-400">{c.time}</span>
                        </div>
                        <p className="text-slate-700">{c.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add comment box */}
                <div className="pt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddComment(activeDiscussQuestion.qId);
                    }}
                    placeholder="Ask a question or share a tip..."
                    className="flex-1 px-3.5 py-2 text-xs bg-white text-slate-800 placeholder-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddComment(activeDiscussQuestion.qId)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ============================================================== */}
      {/* 🚩 REPORT QUESTION POPUP MODAL                                */}
      {/* ============================================================== */}
      {reportingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div
            onClick={() => !isSubmittingReport && setReportingQuestion(null)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />
          <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200 z-10 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50/90">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-2xs shrink-0">
                  <Flag size={15} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Report Question #{reportingQuestion.questionNum}
                    </h3>
                    <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold rounded-full">
                      Accuracy Feedback
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Spotted an incorrect answer key or question error? Help us fix it.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingReport && setReportingQuestion(null)}
                className="w-7 h-7 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSubmitQuestionReport} className="flex flex-col flex-1 min-h-0">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-4 custom-scrollbar text-xs">
                {/* Question Context Preview */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/90 text-slate-800 space-y-1">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    Question Statement
                  </div>
                  <p className="font-semibold text-xs sm:text-sm text-slate-900 leading-snug">
                    {reportingQuestion.content || reportingQuestion.question_text || 'Question content'}
                  </p>
                </div>

                {/* Reason Selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                    <span>What is the issue? <span className="text-rose-500">*</span></span>
                    <span className="text-[10px] text-slate-400 font-normal">Select the best match</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {[
                      'Wrong Answer Key',
                      'Typo / Spelling Error',
                      'Incomplete Question',
                      'Multiple Correct Answers',
                      'Other Issue',
                    ].map((reason) => {
                      const isSelected = reportReason === reason;
                      return (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setReportReason(reason)}
                          className={`px-3 py-2 rounded-lg border text-left transition flex items-center gap-2 cursor-pointer text-xs ${isSelected
                            ? 'bg-rose-50/90 border-rose-300 text-rose-900 font-semibold ring-1 ring-rose-400/30'
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                            }`}
                        >
                          <div
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${isSelected ? 'border-rose-600 bg-rose-600' : 'border-slate-300 bg-white'
                              }`}
                          >
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <span>{reason}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Suggest Correct Answer */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800">
                      What should be the right answer? <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-slate-400">Choose option or type custom</span>
                  </div>

                  <div className="space-y-1.5">
                    {Array.isArray(reportingQuestion.options) &&
                      reportingQuestion.options.slice(0, 4).map((opt, optIdx) => {
                        const letter = String.fromCharCode(65 + optIdx);
                        const isSystemCorrect = optIdx === reportingQuestion.correctIndex;
                        const isChecked = !isCustomOption && reportSelectedOption === optIdx;

                        return (
                          <label
                            key={optIdx}
                            onClick={() => {
                              setIsCustomOption(false);
                              setReportSelectedOption(optIdx);
                            }}
                            className={`flex items-start gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition select-none ${isChecked
                              ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-semibold shadow-2xs'
                              : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                              }`}
                          >
                            <div
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${isChecked ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                                }`}
                            >
                              {isChecked && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                            <span className="font-bold shrink-0">{letter})</span>
                            <span className="flex-1 break-words leading-relaxed">{opt.text}</span>
                            {isSystemCorrect && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded font-normal shrink-0">
                                Current Key
                              </span>
                            )}
                          </label>
                        );
                      })}

                    {/* "Other" Option */}
                    <label
                      onClick={() => {
                        setIsCustomOption(true);
                        setReportSelectedOption(-1);
                      }}
                      className={`flex items-start gap-2.5 px-3 py-2 rounded-lg border cursor-pointer transition select-none ${isCustomOption
                        ? 'bg-blue-50/90 border-blue-400 text-blue-950 font-semibold shadow-2xs ring-1 ring-blue-400/20'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${isCustomOption ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white'
                          }`}
                      >
                        {isCustomOption && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="font-bold shrink-0">Other)</span>
                      <span className="flex-1">Other / Suggest a new correct answer</span>
                    </label>

                    {/* Custom Option Text Input when Other is selected */}
                    {isCustomOption && (
                      <div className="pl-6 pt-1 space-y-1 animate-in fade-in duration-150">
                        <label className="text-[11px] font-bold text-blue-900 block">
                          Type your suggested right answer: <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={customOptionText}
                          onChange={(e) => setCustomOptionText(e.target.value)}
                          placeholder="e.g., Governor (Under Article 165) or your corrected option text..."
                          className="w-full px-3 py-2 text-xs bg-white text-slate-900 border border-blue-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium"
                          autoFocus
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Remarks */}
                <div className="space-y-1 pt-1 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-800 block">
                    Additional Remarks / Book Reference (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={reportRemarks}
                    onChange={(e) => setReportRemarks(e.target.value)}
                    placeholder="Provide official reference, textbook page, or additional details for the academic reviewer..."
                    className="w-full px-3 py-2 text-xs bg-white text-slate-900 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => !isSubmittingReport && setReportingQuestion(null)}
                  disabled={isSubmittingReport}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-bold rounded-lg shadow-2xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingReport ? (
                    <>
                      <Loader2 size={13} className="animate-spin text-white" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Flag size={13} className="text-white" />
                      <span>Submit Report</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Lightbox Modal for Fullscreen Explanation Diagram Zoom */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 backdrop-blur-xs p-3 sm:p-6 animate-in fade-in duration-150"
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-w-5xl max-h-[92vh] bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <ImageIcon size={15} className="text-[#2271b1]" />
                <span>Solution Diagram &amp; Illustration</span>
              </span>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="p-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-2 sm:p-4 overflow-auto flex items-center justify-center max-h-[82vh] bg-slate-900/5">
              <img
                src={zoomedImage}
                alt="Enlarged Solution Diagram"
                className="max-h-[78vh] max-w-full w-auto object-contain rounded-lg shadow-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* Keyframe animation for newly revealed MCQ cards */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @keyframes mcqCardEnter {
          0% {
            opacity: 0;
            transform: translateY(16px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-mcq-card {
          animation: mcqCardEnter 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `,
        }}
      />
    </div>
  );
}
