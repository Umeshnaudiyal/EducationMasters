'use client';

import React, { useState, useEffect, useMemo, useRef, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Send,
  RotateCcw,
  Flag,
  Check,
  X,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  Loader2,
  Trophy,
  Globe,
  Languages,
  Filter,
  ShieldCheck,
  FileText,
  User,
  CheckSquare,
  Square,
  Info,
  Lock,
  Menu,
  AlertTriangle,
  Layers,
  Maximize2,
  Minimize2,
  ChevronDown,
  MinusCircle,
  Bookmark,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LeaderboardView from '@/components/mock-test/LeaderboardView';
import UnlockPassModal from '@/components/mock-test/UnlockPassModal';
import { useAuthModal } from '@/context/AuthModalContext';
import MathRichContent from '@/components/common/MathRichContent';
import { getImageUrl } from '@/utils/image';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

export default function MockTestTakingEnginePage({ params }) {
  const router = useRouter();
  const unwrappedParams = use(params);
  const seriesSlug = unwrappedParams.slug;
  const testSlug = unwrappedParams.testSlug;

  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const isAuthenticated = Boolean(session?.user);
  const [test, setTest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPassModalOpen, setIsPassModalOpen] = useState(false);
  const [userHasActivePass, setUserHasActivePass] = useState(false);

  // Instructions & Exam Start State
  const [hasStartedExam, setHasStartedExam] = useState(false);
  const [agreedToDeclaration, setAgreedToDeclaration] = useState(false);

  // Language session state: 'Hindi' | 'English' (Default is specific to candidate's preference, NEVER mixed)
  const [selectedLanguage, setSelectedLanguage] = useState('English');
  const [solutionLangFilter, setSolutionLangFilter] = useState('English');

  // Test session state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: selectedOptionIndex }
  const [markedForReview, setMarkedForReview] = useState(new Set()); // Set of questionIds
  const [visited, setVisited] = useState(new Set([0])); // Set of question indices in current language view

  // Timer
  const [timeLeft, setTimeLeft] = useState(3600);
  const [isTestSubmitted, setIsTestSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showExitConfirmModal, setShowExitConfirmModal] = useState(false);
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = useState(false);
  const [resultTab, setResultTab] = useState('scorecard'); // 'scorecard' | 'leaderboard' | 'solutions'

  // Section Timing States (Strict Sectional Timing / Banking / CAT pattern)
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [sectionTimeLeft, setSectionTimeLeft] = useState(0);
  const [completedSections, setCompletedSections] = useState(new Set());
  const [showSectionSubmitConfirm, setShowSectionSubmitConfirm] = useState(false);

  // Professional CBT & Testbook UX States
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [viewInMode, setViewInMode] = useState('bilingual'); // 'bilingual' | 'english' | 'hindi'
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [isQuestionPaperOpen, setIsQuestionPaperOpen] = useState(false);
  const [isInstructionsModalOpen, setIsInstructionsModalOpen] = useState(false);
  const [activeSectionFilter, setActiveSectionFilter] = useState('');
  const [openSectionDropdown, setOpenSectionDropdown] = useState(null);
  const [zoomedImageUrl, setZoomedImageUrl] = useState('');
  const dropdownCloseTimerRef = useRef(null);
  const [showLastQuestionLoopModal, setShowLastQuestionLoopModal] = useState(false);
  const [showReloadWarningModal, setShowReloadWarningModal] = useState(false);
  const [showFullscreenRequiredModal, setShowFullscreenRequiredModal] = useState(false);

  // Student name for guest
  const [guestName, setGuestName] = useState('Student Aspirant');

  // Fetch Test with populated questions
  useEffect(() => {
    const fetchTest = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${BACKEND_URL}/apis/v1/mock-tests/${testSlug}`);
        const data = await res.json();
        if (data.success && data.data) {
          const testData = data.data;
          setTest(testData);
          setTimeLeft((testData.duration_minutes || 60) * 60);

          const isDedicated = Boolean(
            testData.has_dedicated_questions ||
            (testData.mock_questions && testData.mock_questions.length > 0)
          );
          const rawQs = isDedicated ? (testData.mock_questions || []) : (testData.questions || []);
          const hasHindi = isDedicated
            ? rawQs.some((q) => Boolean(q.question_text?.hi || q.options?.some((o) => o.hi)))
            : rawQs.some((q) => (q.language || '').toLowerCase() === 'hindi');
          const hasEnglish = isDedicated
            ? rawQs.some((q) => Boolean(q.question_text?.en || q.options?.some((o) => o.en)))
            : rawQs.some((q) => (q.language || '').toLowerCase() === 'english');

          // Choose initial language
          if (testData.medium === 'Hindi' && hasHindi) {
            setSelectedLanguage('Hindi');
            setSolutionLangFilter('Hindi');
          } else if (hasEnglish) {
            setSelectedLanguage('English');
            setSolutionLangFilter('English');
          } else if (hasHindi) {
            setSelectedLanguage('Hindi');
            setSolutionLangFilter('Hindi');
          } else {
            setSelectedLanguage('English');
            setSolutionLangFilter('English');
          }
        } else {
          setError(data.message || 'Mock test not found');
        }
      } catch (err) {
        console.error('Fetch test error:', err);
        setError('Failed to load mock test');
      } finally {
        setLoading(false);
      }
    };
    fetchTest();
  }, [testSlug]);

  // Check real-time pass status for user
  useEffect(() => {
    const checkPassStatus = async () => {
      const userEmail = session?.user?.email;
      const userId = session?.user?.id || session?.user?._id;
      if (!userEmail && !userId) return;

      try {
        const res = await fetch(
          `${BACKEND_URL}/apis/v1/payments/user-status?email=${encodeURIComponent(userEmail || '')}&userId=${userId || ''}`
        );
        const data = await res.json();
        if (data.success && data.data?.hasPass) {
          setUserHasActivePass(true);
        }
      } catch (e) {
        console.error('Pass status error:', e);
      }
    };
    checkPassStatus();
  }, [session]);

  const userRole = (session?.user?.role || '').toLowerCase();
  const isAdmin = userRole === 'admin' || userRole === 'superadmin';
  const isFree = !test?.is_paid || test?.is_free;
  const hasSubscription = Boolean(
    (session?.user?.subscription?.isActive &&
      session?.user?.subscription?.plan &&
      session?.user?.subscription?.plan !== 'free') ||
    userHasActivePass
  );
  // Both free and paid mock tests require authenticated login first
  const isUnlocked = isAuthenticated && (isFree || isAdmin || hasSubscription);

  // Dedicated Mock Test Bank Check (Isolated from public MCQs)
  const isDedicatedBank = Boolean(
    test?.has_dedicated_questions ||
    (test?.mock_questions && test.mock_questions.length > 0)
  );
  const dedicatedQuestions = test?.mock_questions || [];

  // Derived questions partitioned by student's active language session
  const rawQuestions = isDedicatedBank ? dedicatedQuestions : (test?.questions || []);
  const hindiQuestions = isDedicatedBank ? [] : rawQuestions.filter((q) => (q.language || '').toLowerCase() === 'hindi');
  const englishQuestions = isDedicatedBank ? [] : rawQuestions.filter((q) => (q.language || '').toLowerCase() === 'english');
  const hasMultipleLanguages = isDedicatedBank ? true : (hindiQuestions.length > 0 && englishQuestions.length > 0);

  // Available language choices for candidate selection
  const hasHindiOption = isDedicatedBank
    ? dedicatedQuestions.some((q) => Boolean(q.question_text?.hi || q.options?.some((o) => o.hi)))
    : hindiQuestions.length > 0;
  const hasEnglishOption = isDedicatedBank
    ? dedicatedQuestions.some((q) => Boolean(q.question_text?.en || q.options?.some((o) => o.en)))
    : englishQuestions.length > 0;

  // Active question set strictly scoped to the selected language
  const questionsToRender = isDedicatedBank
    ? dedicatedQuestions
    : selectedLanguage.toLowerCase() === 'hindi'
      ? (hindiQuestions.length > 0 ? hindiQuestions : rawQuestions)
      : (englishQuestions.length > 0 ? englishQuestions : rawQuestions);

  const currentQ = questionsToRender[currentIndex] || questionsToRender[0];
  const timerHandlersRef = useRef({});

  // Timer countdown: ONLY active when test has actually been started by candidate
  useEffect(() => {
    if (!hasStartedExam || isTestSubmitted || !test || timeLeft <= 0) return;

    const isStrictTiming = Boolean(test.has_sectional_timing && test.sections && test.sections.length > 1);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          timerHandlersRef.current.handleFinalSubmit?.();
          return 0;
        }
        return prev - 1;
      });

      if (isStrictTiming) {
        setSectionTimeLeft((prevSec) => {
          if (prevSec <= 1) {
            timerHandlersRef.current.handleAdvanceSection?.();
            return 0;
          }
          return prevSec - 1;
        });
      } else if (test.sections && test.sections.length > 0) {
        setSectionTimeLeft((prevSec) => (prevSec > 0 ? prevSec - 1 : 0));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [hasStartedExam, isTestSubmitted, test, timeLeft, currentSectionIndex]);

  // Per-Question Time Tracker (Testbook / CBT Style)
  useEffect(() => {
    if (!hasStartedExam || isTestSubmitted) return;
    setQuestionSeconds(0);
    const qInterval = setInterval(() => {
      setQuestionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(qInterval);
  }, [currentIndex, hasStartedExam, isTestSubmitted]);

  // Fullscreen change listener & fixed fullscreen lock
  useEffect(() => {
    const onFsChange = () => {
      const isFs = Boolean(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
      setIsFullScreen(isFs);
      if (!isFs && hasStartedExam && !isTestSubmitted) {
        setShowFullscreenRequiredModal(true);
      } else if (isFs) {
        setShowFullscreenRequiredModal(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    document.addEventListener('mozfullscreenchange', onFsChange);
    document.addEventListener('MSFullscreenChange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
      document.removeEventListener('mozfullscreenchange', onFsChange);
      document.removeEventListener('MSFullscreenChange', onFsChange);
    };
  }, [hasStartedExam, isTestSubmitted]);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => { });
      }
    } else {
      if (hasStartedExam && !isTestSubmitted) {
        toast.info('Test is fixed to fullscreen to maintain exam integrity.');
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      }
    }
  };

  const formatTimeDigital = (totalSecs) => {
    const s = Math.max(0, totalSecs || 0);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    return {
      hrs: String(hrs).padStart(2, '0'),
      mins: String(mins).padStart(2, '0'),
      secs: String(secs).padStart(2, '0'),
    };
  };

  const formatQuestionTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Available examination sections (from test.sections or auto-discovered from questions)
  const availableSections = useMemo(() => {
    if (test?.sections && test.sections.length > 0) {
      return test.sections;
    }
    const seen = new Set();
    const list = [];
    questionsToRender.forEach((q) => {
      const sName = (q.section_name || 'General').trim();
      if (!seen.has(sName.toLowerCase())) {
        seen.add(sName.toLowerCase());
        list.push({ name: sName });
      }
    });
    return list.length > 0 ? list : [{ name: 'Reasoning' }];
  }, [test, questionsToRender]);

  // Sub-sections index per section -> maps each sub-section to its 1st question globalIdx & count
  const sectionSubSectionsMap = useMemo(() => {
    const map = {};
    availableSections.forEach((sec) => {
      const secKey = (sec.name || 'General').toLowerCase().trim();
      const subMap = new Map();

      questionsToRender.forEach((q, gIdx) => {
        const qSecKey = (q.section_name || 'General').toLowerCase().trim();
        if (qSecKey !== secKey) return;
        const subName = (q.sub_section_name || '').trim();
        if (!subName) return;
        const subKey = subName.toLowerCase();
        if (!subMap.has(subKey)) {
          subMap.set(subKey, {
            name: subName,
            firstGlobalIdx: gIdx,
            startQNum: gIdx + 1,
            endQNum: gIdx + 1,
            questionCount: 1,
          });
        } else {
          const entry = subMap.get(subKey);
          entry.questionCount += 1;
          entry.endQNum = gIdx + 1;
        }
      });

      map[secKey] = Array.from(subMap.values());
    });
    return map;
  }, [availableSections, questionsToRender]);

  // Close open section sub-menu on outside click, scroll resize, or Escape key
  useEffect(() => {
    if (!openSectionDropdown) return;
    const handleDismiss = () => setOpenSectionDropdown(null);
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenSectionDropdown(null);
    };
    window.addEventListener('click', handleDismiss);
    window.addEventListener('resize', handleDismiss);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleDismiss);
      window.removeEventListener('resize', handleDismiss);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openSectionDropdown]);

  // Active section computation
  const activeSecName = useMemo(() => {
    if (activeSectionFilter) return activeSectionFilter;
    if (test?.sections && test.sections.length > 0) {
      if (test.has_sectional_timing) {
        return test.sections[currentSectionIndex]?.name || 'Reasoning';
      }
      return currentQ?.section_name || test.sections[0]?.name || 'Reasoning';
    }
    return currentQ?.section_name || availableSections[0]?.name || 'Reasoning';
  }, [activeSectionFilter, test, currentSectionIndex, currentQ, availableSections]);

  const activeSectionIndex = useMemo(() => {
    const idx = availableSections.findIndex(
      (s) => s.name.toLowerCase().trim() === activeSecName.toLowerCase().trim()
    );
    return idx >= 0 ? idx : currentSectionIndex;
  }, [availableSections, activeSecName, currentSectionIndex]);

  const isLastSection = activeSectionIndex >= availableSections.length - 1;

  // Questions filtered for palette by active section
  const sectionQuestions = useMemo(() => {
    if (availableSections.length <= 1) {
      return questionsToRender.map((q, idx) => ({ ...q, globalIdx: idx }));
    }
    const secKey = activeSecName.toLowerCase().trim();
    const filtered = questionsToRender
      .map((q, idx) => ({ ...q, globalIdx: idx }))
      .filter((q) => (q.section_name || 'General').toLowerCase().trim() === secKey);
    return filtered.length > 0 ? filtered : questionsToRender.map((q, idx) => ({ ...q, globalIdx: idx }));
  }, [questionsToRender, activeSecName, availableSections]);

  // Check if candidate is on the last question of current section
  const isLastQuestionOfSection = useMemo(() => {
    if (!sectionQuestions || sectionQuestions.length === 0 || !currentQ) return false;
    return sectionQuestions[sectionQuestions.length - 1]?._id === currentQ?._id;
  }, [sectionQuestions, currentQ]);

  // Check if candidate is on the last question of the last section / entire exam
  const isAtLastSectionLastQuestion = Boolean(
    isLastSection && (isLastQuestionOfSection || currentIndex >= questionsToRender.length - 1)
  );

  // Dynamic Direction / Passage Question Range (e.g. "Que No. 3 - 6" matching Testbook)
  const directionRange = useMemo(() => {
    if (!currentQ?.instruction) return `${currentIndex + 1}`;
    const currentInst = (currentQ.instruction?.en || currentQ.instruction?.hi || '').trim();
    if (!currentInst) return `${currentIndex + 1}`;
    let start = currentIndex + 1;
    let end = currentIndex + 1;
    for (let i = currentIndex - 1; i >= 0; i--) {
      const q = questionsToRender[i];
      const inst = (q.instruction?.en || q.instruction?.hi || '').trim();
      if (inst && inst === currentInst) {
        start = i + 1;
      } else {
        break;
      }
    }
    for (let i = currentIndex + 1; i < questionsToRender.length; i++) {
      const q = questionsToRender[i];
      const inst = (q.instruction?.en || q.instruction?.hi || '').trim();
      if (inst && inst === currentInst) {
        end = i + 1;
      } else {
        break;
      }
    }
    return start === end ? `${start}` : `${start} - ${end}`;
  }, [currentQ, currentIndex, questionsToRender]);

  // Section summary table data for final test submission modal (matching Testbook UI)
  const sectionSummaryTableData = useMemo(() => {
    return availableSections.map((sec) => {
      const secQs = questionsToRender.filter(
        (q) => (q.section_name || 'General').toLowerCase().trim() === sec.name.toLowerCase().trim()
      );
      const qCount = secQs.length;
      const ansCount = secQs.filter(
        (q) => answers[q._id] !== undefined && !markedForReview.has(q._id)
      ).length;
      const markedAnsCount = secQs.filter(
        (q) => answers[q._id] !== undefined && markedForReview.has(q._id)
      ).length;
      const markedOnly = secQs.filter(
        (q) => answers[q._id] === undefined && markedForReview.has(q._id)
      ).length;

      const attempted = ansCount + markedAnsCount;
      const visitedCount = secQs.filter((q) => {
        const gIdx = questionsToRender.findIndex((x) => x._id === q._id);
        return visited.has(gIdx);
      }).length;

      const notAnswered = Math.max(0, visitedCount - attempted);
      const notVisited = Math.max(0, qCount - visitedCount);
      const markedForReviewCount = markedOnly + markedAnsCount;

      return {
        name: sec.name,
        questionCount: qCount,
        answered: attempted,
        notAnswered: notAnswered,
        markedForReview: markedForReviewCount,
        notVisited: notVisited,
      };
    });
  }, [availableSections, questionsToRender, answers, markedForReview, visited]);

  // Lock body scroll during active exam session so the simulator covers the whole screen without page scroll
  useEffect(() => {
    if (hasStartedExam && !isTestSubmitted) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [hasStartedExam, isTestSubmitted]);

  // Intercept browser back button while exam is active to prevent navigating back to instructions
  useEffect(() => {
    if (!hasStartedExam || isTestSubmitted) return;

    window.history.pushState({ inExam: true }, '');

    const handlePopState = () => {
      window.history.pushState({ inExam: true }, '');
      setShowExitConfirmModal(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [hasStartedExam, isTestSubmitted]);

  // Intercept window/tab reload and keyboard refresh shortcuts
  useEffect(() => {
    if (!hasStartedExam || isTestSubmitted) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'Warning: Reloading or leaving this page will automatically submit your assessment and end your exam. Are you sure you want to proceed?';
      return e.returnValue;
    };

    const handleKeyDown = (e) => {
      if (
        e.key === 'F5' ||
        ((e.key === 'r' || e.key === 'R') && (e.ctrlKey || e.metaKey))
      ) {
        e.preventDefault();
        e.stopPropagation();
        setShowReloadWarningModal(true);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [hasStartedExam, isTestSubmitted]);

  // Transmit auto-submit beacon if window is unloaded / forced reload
  useEffect(() => {
    if (!hasStartedExam || isTestSubmitted || !test) return;

    const handleUnload = () => {
      const targetQuestions = questionsToRender.length > 0 ? questionsToRender : rawQuestions;
      const responsesPayload = targetQuestions.map((q) => {
        const selectedIdx = answers[q._id] !== undefined ? answers[q._id] : null;
        let selectedKey = null;
        if (selectedIdx !== null) {
          if (isDedicatedBank && Array.isArray(q.options) && q.options[selectedIdx]) {
            selectedKey = q.options[selectedIdx].key || String.fromCharCode(65 + selectedIdx);
          } else {
            selectedKey = String.fromCharCode(65 + selectedIdx);
          }
        }
        return {
          question_id: q._id,
          selected_option_index: selectedIdx,
          selected_option_key: selectedKey,
          is_marked_for_review: markedForReview.has(q._id),
        };
      });

      const totalTimeSpent = (test.duration_minutes || 60) * 60 - timeLeft;
      const payload = JSON.stringify({
        responses: responsesPayload,
        time_spent_seconds: totalTimeSpent,
        user_id: session?.user?.id || session?.user?._id || '',
        user_name: session?.user?.name || guestName,
        user_email: session?.user?.email || '',
        attempted_language: selectedLanguage,
      });

      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          `${BACKEND_URL}/apis/v1/mock-tests/${test._id}/submit`,
          new Blob([payload], { type: 'application/json' })
        );
      }
    };

    window.addEventListener('unload', handleUnload);
    return () => {
      window.removeEventListener('unload', handleUnload);
    };
  }, [hasStartedExam, isTestSubmitted, test, questionsToRender, rawQuestions, isDedicatedBank, answers, markedForReview, timeLeft, session, guestName, selectedLanguage]);

  // Track visited questions within current language view
  const goToQuestion = (index, bypassSectionLock = false) => {
    if (index < 0 || index >= questionsToRender.length) return;
    const targetQ = questionsToRender[index];
    if (!bypassSectionLock && test?.has_sectional_timing && test?.sections && test.sections.length > 1) {
      const currentSec = test.sections[currentSectionIndex];
      if (
        currentSec &&
        targetQ?.section_name &&
        targetQ.section_name.toLowerCase().trim() !== currentSec.name.toLowerCase().trim()
      ) {
        toast.warning({
          title: '🔒 Section Navigation Restricted',
          message: `In strict timing mode, you can only attempt questions in the active section (${currentSec.name}).`,
        });
        return;
      }
    }
    if (targetQ?.section_name) {
      setActiveSectionFilter(targetQ.section_name);
    }
    setCurrentIndex(index);
    setVisited((prev) => new Set([...prev, index]));
    setIsMobilePaletteOpen(false);
  };

  // Section Tab Navigation Handler
  const handleSectionTabClick = (secName, sIdx) => {
    if (test?.has_sectional_timing && test?.sections && test.sections.length > 1) {
      if (sIdx !== currentSectionIndex) {
        toast.warning({
          title: '🔒 Strict Sectional Timing',
          message: 'Cross-sectional navigation is restricted until current section is submitted.',
        });
        return;
      }
    }
    setOpenSectionDropdown(null);
    setActiveSectionFilter(secName);
    setCurrentSectionIndex(sIdx);
    const targetIdx = questionsToRender.findIndex(
      (q) => (q.section_name || 'General').toLowerCase().trim() === secName.toLowerCase().trim()
    );
    if (targetIdx >= 0) {
      goToQuestion(targetIdx, true);
    }
  };

  // Sub-Section Dropdown Item Navigation Handler (Jumps directly to 1st question of that sub-section)
  const handleSubSectionSelect = (secName, sIdx, subItem) => {
    if (test?.has_sectional_timing && test?.sections && test.sections.length > 1) {
      if (sIdx !== currentSectionIndex) {
        toast.warning({
          title: '🔒 Strict Sectional Timing',
          message: 'Cross-sectional navigation is restricted until current section is submitted.',
        });
        return;
      }
    }
    setOpenSectionDropdown(null);
    setActiveSectionFilter(secName);
    setCurrentSectionIndex(sIdx);
    if (typeof subItem?.firstGlobalIdx === 'number' && subItem.firstGlobalIdx >= 0) {
      goToQuestion(subItem.firstGlobalIdx, true);
    }
  };

  const openSectionSubMenu = (anchorEl, sec, sIdx) => {
    if (!anchorEl) return;
    if (dropdownCloseTimerRef.current) {
      clearTimeout(dropdownCloseTimerRef.current);
      dropdownCloseTimerRef.current = null;
    }
    const secKey = (sec.name || 'General').toLowerCase().trim();
    const subs = sectionSubSectionsMap[secKey] || [];
    if (subs.length === 0) return;

    const rect = anchorEl.getBoundingClientRect();
    const menuWidth = 240;
    const clampedLeft = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 12));
    setOpenSectionDropdown({
      secName: sec.name,
      sIdx,
      subSections: subs,
      top: rect.bottom + 4,
      left: clampedLeft,
      width: Math.max(rect.width, menuWidth),
    });
  };

  const scheduleCloseDropdown = () => {
    if (dropdownCloseTimerRef.current) clearTimeout(dropdownCloseTimerRef.current);
    dropdownCloseTimerRef.current = setTimeout(() => {
      setOpenSectionDropdown(null);
    }, 160);
  };

  // Advance section (when a section is submitted by candidate)
  const handleAdvanceSection = (nextIdx = null) => {
    if (!test || availableSections.length === 0) return;

    // Determine current active section index
    const activeIdx = availableSections.findIndex(
      (s) => s.name.toLowerCase().trim() === activeSecName.toLowerCase().trim()
    );
    const currentIdx = activeIdx >= 0 ? activeIdx : currentSectionIndex;
    const targetIdx = nextIdx !== null ? nextIdx : currentIdx + 1;

    if (targetIdx < availableSections.length) {
      const targetSec = availableSections[targetIdx];
      setCompletedSections((prev) => new Set([...prev, currentIdx]));
      setCurrentSectionIndex(targetIdx);
      setActiveSectionFilter(targetSec.name);

      const nextDuration = (targetSec.duration_minutes || 0) * 60;
      if (nextDuration > 0) {
        setSectionTimeLeft(nextDuration);
      }

      // Find the first question belonging to this new section and display it immediately
      let targetQIdx = questionsToRender.findIndex(
        (q) => (q.section_name || 'General').toLowerCase().trim() === targetSec.name.toLowerCase().trim()
      );

      // Fallback: match by cleaned name if exact match not found
      if (targetQIdx < 0) {
        const cleanTarget = targetSec.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        targetQIdx = questionsToRender.findIndex((q) => {
          const cleanQ = (q.section_name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          return cleanQ && (cleanQ.includes(cleanTarget) || cleanTarget.includes(cleanQ));
        });
      }

      // Fallback 2: first question after current index
      if (targetQIdx < 0 && questionsToRender.length > 0) {
        targetQIdx = Math.min(currentIndex + 1, questionsToRender.length - 1);
      }

      if (targetQIdx >= 0) {
        goToQuestion(targetQIdx, true);
      }

      toast.info({
        title: `⏱️ Switched to Section ${targetIdx + 1}: ${targetSec.name}`,
        message: targetSec.duration_minutes
          ? `${targetSec.duration_minutes} mins allotted.`
          : `Now attempting ${targetSec.name} questions.`,
      });
    } else {
      // Reached the end of the last section -> show Final Test Submit Table Modal
      setShowSubmitConfirm(true);
    }
  };

  // Triggered when user clicks "Submit Section" button
  const handleSubmitSectionButtonClick = () => {
    if (isLastSection) {
      // On the last section, submitting shows the Final Test Submit Table Modal (Image 3)
      setShowSubmitConfirm(true);
    } else {
      // Intermediate section shows the Section Summary Modal (Image 1)
      setShowSectionSubmitConfirm(true);
    }
  };

  // Language switch handler
  const handleLanguageChange = (lang) => {
    setSelectedLanguage(lang);
    setSolutionLangFilter(lang);
    setCurrentIndex(0);
    setVisited(new Set([0]));
  };

  // Option selection
  const handleSelectOption = (optionIndex) => {
    if (isTestSubmitted || !currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ._id]: optionIndex,
    }));
  };

  // Clear current response
  const handleClearResponse = () => {
    if (isTestSubmitted || !currentQ) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQ._id];
      return next;
    });
  };

  // Mark for review & next
  const handleMarkForReviewAndNext = () => {
    if (!currentQ) return;
    setMarkedForReview((prev) => {
      const next = new Set(prev);
      next.add(currentQ._id);
      return next;
    });
    handleSaveAndNext();
  };

  // Save & Next
  const handleSaveAndNext = () => {
    if (isAtLastSectionLastQuestion) {
      // Reached the last question of the last section / test -> open Final Test Submit Table Modal
      setShowSubmitConfirm(true);
      return;
    }

    if (isLastQuestionOfSection) {
      // Reached the end of an intermediate section -> open Section Submit Modal to advance section
      setShowSectionSubmitConfirm(true);
      return;
    }

    if (currentIndex < questionsToRender.length - 1) {
      goToQuestion(currentIndex + 1);
    }
  };

  // Format timer HH:MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs > 0 ? `${hrs}:` : ''}${String(remMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Final Submit
  const handleFinalSubmit = async () => {
    if (isTestSubmitted || !test) return;
    try {
      setSubmitting(true);
      setShowSubmitConfirm(false);

      const totalTimeSpent = (test.duration_minutes || 60) * 60 - timeLeft;

      // Submit responses strictly for the questions in candidate's language section
      const targetQuestions = questionsToRender.length > 0 ? questionsToRender : rawQuestions;
      const responsesPayload = targetQuestions.map((q) => {
        const selectedIdx = answers[q._id] !== undefined ? answers[q._id] : null;
        let selectedKey = null;
        if (selectedIdx !== null) {
          if (isDedicatedBank && Array.isArray(q.options) && q.options[selectedIdx]) {
            selectedKey = q.options[selectedIdx].key || String.fromCharCode(65 + selectedIdx);
          } else {
            selectedKey = String.fromCharCode(65 + selectedIdx);
          }
        }
        return {
          question_id: q._id,
          selected_option_index: selectedIdx,
          selected_option_key: selectedKey,
          is_marked_for_review: markedForReview.has(q._id),
        };
      });

      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-tests/${test._id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.user?.token ? { Authorization: `Bearer ${session.user.token}` } : {}),
        },
        body: JSON.stringify({
          responses: responsesPayload,
          time_spent_seconds: totalTimeSpent,
          user_id: session?.user?.id || session?.user?._id || '',
          user_name: session?.user?.name || guestName,
          user_email: session?.user?.email || '',
          attempted_language: selectedLanguage,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setEvaluationResult(data.data);
        setIsTestSubmitted(true);
        toast.success({
          title: '🎉 Test Submitted Successfully!',
          message: `Your score: ${data.data.score || 0}/${data.data.total_marks || 0} (${data.data.percentage || 0}%). Solutions & analytics ready!`,
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        toast.error(data.message || 'Failed to submit test. Please try again.');
      }
    } catch (err) {
      console.error('Submit test error:', err);
      toast.error('Network error during test submission.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    timerHandlersRef.current = { handleFinalSubmit, handleAdvanceSection };
  });

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-300">Loading Assessment Environment...</p>
      </div>
    );
  }

  // Error state
  if (error || !test) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4 space-y-4">
        <AlertCircle size={48} className="text-rose-500" />
        <h2 className="text-xl font-bold text-slate-800">{error || 'Test not found'}</h2>
        <Link
          href={`/mock-test/${seriesSlug}`}
          className="px-5 py-2.5 bg-[#2271b1] text-white text-xs font-bold rounded-xl"
        >
          Back to Series
        </Link>
      </div>
    );
  }

  // Empty questions
  if (!rawQuestions || rawQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-4 space-y-4">
        <BookOpen size={48} className="text-slate-400" />
        <h2 className="text-xl font-bold text-slate-800">No Questions Allocated in this Test Yet</h2>
        <p className="text-xs text-slate-500">The administrator is currently allocating questions from the question bank.</p>
        <Link
          href={`/mock-test/${seriesSlug}`}
          className="px-5 py-2.5 bg-[#2271b1] text-white text-xs font-bold rounded-xl"
        >
          Back to Series
        </Link>
      </div>
    );
  }

  // Question counts breakdown for active language set (Official CBT 5-Category Standards)
  const totalQ = questionsToRender.length;
  const answeredCount = questionsToRender.filter((q) => answers[q._id] !== undefined && !markedForReview.has(q._id)).length;
  const markedOnlyCount = questionsToRender.filter((q) => answers[q._id] === undefined && markedForReview.has(q._id)).length;
  const markedAndAnsweredCount = questionsToRender.filter((q) => answers[q._id] !== undefined && markedForReview.has(q._id)).length;
  const markedCount = markedOnlyCount; // for backward compatibility
  const visitedInCurrentViewCount = questionsToRender.filter((_, idx) => visited.has(idx)).length;
  const unattemptedCount = Math.max(0, visitedInCurrentViewCount - (answeredCount + markedAndAnsweredCount));
  const notVisitedCount = Math.max(0, totalQ - visitedInCurrentViewCount);

  // Section-specific counts for active section summary (calculated directly without hooks)
  const secAttemptedCount = sectionQuestions.filter((q) => answers[q._id] !== undefined).length;
  const secMarkedCount = sectionQuestions.filter((q) => markedForReview.has(q._id)).length;
  const secUnattemptedCount = Math.max(0, sectionQuestions.length - secAttemptedCount);

  // Re-attempt handler
  const handleReAttempt = () => {
    setIsTestSubmitted(false);
    setHasStartedExam(false);
    setAgreedToDeclaration(false);
    setEvaluationResult(null);
    setAnswers({});
    setMarkedForReview(new Set());
    setVisited(new Set([0]));
    setCurrentIndex(0);
    setCurrentSectionIndex(0);
    setCompletedSections(new Set());
    const firstSecDur = test?.sections && test.sections[0]?.duration_minutes ? test.sections[0].duration_minutes * 60 : 0;
    setSectionTimeLeft(firstSecDur);
    setTimeLeft((test?.duration_minutes || 60) * 60);
    setResultTab('scorecard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filter solutions list by selected solution language tab
  const displayedSolutions = isDedicatedBank
    ? rawQuestions
    : rawQuestions.filter((q) => {
      if (solutionLangFilter === 'all') return true;
      return (q.language || '').toLowerCase() === solutionLangFilter.toLowerCase();
    });

  // Candidate identifiers
  const candidateName = session?.user?.name || guestName;
  const candidateEmail = session?.user?.email || 'Registered Candidate';

  // =========================================================================
  // VIEW 1: PRE-EXAM INSTRUCTIONS & LANGUAGE SELECTION WINDOW (TCS/NTA CBT STYLE)
  // =========================================================================
  if (!hasStartedExam && !isTestSubmitted) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] text-slate-800 flex flex-col font-sans">
        {/* Top Assessment Header */}
        <header className="bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 py-2.5 sm:py-3.5 shadow-md shrink-0">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                href={`/mock-test/${seriesSlug}`}
                className="text-slate-400 hover:text-white p-1.5 sm:p-2 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
                title="Back to Series"
              >
                <ArrowLeft size={17} />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <h1 className="text-xs sm:text-base font-bold text-white tracking-tight truncate max-w-[180px] min-[360px]:max-w-[240px] sm:max-w-none">
                    {test.title}
                  </h1>
                  <span className="hidden sm:inline-block px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold rounded border border-blue-400/30 uppercase shrink-0">
                    {test.test_type?.replace('_', ' ') || 'CBT EXAM'}
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-slate-400 truncate">
                  Instructions Window
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3 bg-slate-800/90 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg border border-slate-700 text-[11px] sm:text-xs shrink-0">
              <Clock size={13} className="text-emerald-400 shrink-0" />
              <span><strong className="text-white">{test.duration_minutes || 60}m</strong><span className="hidden sm:inline text-slate-300 font-medium"> ({test.duration_minutes || 60} Mins)</span></span>
            </div>
          </div>
        </header>

        {/* Main Instructions Container */}
        <main className="max-w-6xl mx-auto w-full p-2.5 sm:p-5 lg:p-7 flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
            {/* Left 8 Cols: Comprehensive Instructions & Language Picker */}
            <div className="lg:col-span-8 space-y-6">

              {/* If user is not authenticated: Show Login Required Banner */}
              {!isAuthenticated ? (
                <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Lock size={20} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-slate-900 flex items-center gap-2">
                        <span>Login Required to Take This Test</span>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-[10px] uppercase font-bold">
                          {isFree ? 'Free Test' : 'Pass Required'}
                        </span>
                      </h4>
                      <p className="text-slate-600 text-xs mt-0.5">
                        {isFree
                          ? 'This is a Free Mock Test. Please sign in or create an account to start this test, record your score, and view full bilingual solutions.'
                          : 'Please log in to your account first so your pass can be linked and verified before starting.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openAuthModal({
                        mode: 'login',
                        title: isFree ? '🔐 Login Required to Start Free Test' : '🔐 Login Required to Access Test',
                        subtitle: isFree
                          ? 'Please sign in or create an account to begin this free assessment and record your performance.'
                          : 'Please log in to your account first so your pass can be linked and verified.',
                      })
                    }
                    className="shrink-0 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Lock size={13} />
                    <span>{isFree ? 'Login to Start Test' : 'Login to Unlock Pass'}</span>
                  </button>
                </div>
              ) : !isUnlocked ? (
                /* Pass Required Banner if logged in but paid and not unlocked */
                <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-2xs">
                      <Lock size={20} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h4 className="font-black text-sm text-slate-900 flex items-center gap-2">
                        <span>Pass Required To Take This Mock Test</span>
                        <span className="px-2 py-0.2 bg-amber-200 text-amber-900 rounded-full text-[10px] uppercase font-bold">Premium</span>
                      </h4>
                      <p className="text-slate-600 text-xs mt-0.5">
                        This test is part of the premium series. Please unlock the pass to attempt this test, view step-by-step solutions, and get your live All-India Rank.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPassModalOpen(true)}
                    className="shrink-0 px-5 py-2.5 bg-slate-900 hover:bg-[#00c5d2] text-white font-extrabold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Lock size={13} />
                    <span>Unlock Pass</span>
                  </button>
                </div>
              ) : null}

              {/* Card 1: Exam Overview & Specifications */}
              <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 sm:p-5 shadow-2xs space-y-3">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <FileText size={17} className="text-[#2271b1]" />
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">
                    General Examination Instructions
                  </h2>
                </div>

                {/* Exam Key Metrics Strip (Sleek, Compact, Less Boxes) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50/90 p-2 sm:p-2.5 rounded-lg border border-slate-200">
                  <div className="p-1 sm:p-1.5 text-center">
                    <span className="text-slate-500 block text-[10px] sm:text-[11px] font-medium">Total Time</span>
                    <strong className="text-slate-900 text-xs sm:text-sm font-bold">{test.duration_minutes || 60} Mins</strong>
                  </div>
                  <div className="p-1 sm:p-1.5 text-center">
                    <span className="text-slate-500 block text-[10px] sm:text-[11px] font-medium">Questions</span>
                    <strong className="text-slate-900 text-xs sm:text-sm font-bold">
                      {isDedicatedBank
                        ? rawQuestions.length
                        : selectedLanguage === 'Hindi' && hindiQuestions.length > 0
                          ? hindiQuestions.length
                          : englishQuestions.length > 0
                            ? englishQuestions.length
                            : rawQuestions.length} Total
                    </strong>
                  </div>
                  <div className="p-1 sm:p-1.5 text-center">
                    <span className="text-slate-500 block text-[10px] sm:text-[11px] font-medium">Marks / Correct</span>
                    <strong className="text-emerald-700 text-xs sm:text-sm font-bold">+{test.marks_per_question ?? 1} Mark</strong>
                  </div>
                  <div className="p-1 sm:p-1.5 text-center">
                    <span className="text-slate-500 block text-[10px] sm:text-[11px] font-medium">Negative Marking</span>
                    <strong className="text-rose-700 text-xs sm:text-sm font-bold">
                      {Number(test.negative_marking) > 0 ? `-${test.negative_marking}` : '0 (None)'}
                    </strong>
                  </div>
                </div>

                {/* Rich Guidelines Content */}
                <div className="text-xs text-slate-700 leading-relaxed space-y-1.5 pt-0.5">
                  <p>
                    1. The examination will automatically submit when the countdown timer reaches zero.
                  </p>
                  <p>
                    2. You can navigate to any question at any time by clicking on its number on the Question Palette.
                  </p>
                  <p>
                    3. Clicking on <strong>Save &amp; Next</strong> saves your answer for the current question and moves forward.
                  </p>
                  <p>
                    4. Clicking on <strong>Mark for Review &amp; Next</strong> marks the question for rechecking before final submission.
                  </p>
                </div>
              </div>

              {/* Card 2: Question Palette Color Codes Legend */}
              <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 sm:p-5 shadow-2xs space-y-2.5">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <Info size={17} className="text-[#2271b1]" />
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Navigating to a Question &amp; Palette Legend
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2 p-1.5 sm:p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-slate-200 text-slate-700 font-bold text-[10px] sm:text-[11px] flex items-center justify-center shrink-0">
                      01
                    </span>
                    <span className="text-slate-700 text-[11px] truncate">Not visited yet</span>
                  </div>

                  <div className="flex items-center gap-2 p-1.5 sm:p-2 rounded-lg bg-rose-50 border border-rose-200">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-rose-500 text-white font-bold text-[10px] sm:text-[11px] flex items-center justify-center shrink-0">
                      02
                    </span>
                    <span className="text-rose-900 text-[11px] truncate">Not answered</span>
                  </div>

                  <div className="flex items-center gap-2 p-1.5 sm:p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-emerald-500 text-white font-bold text-[10px] sm:text-[11px] flex items-center justify-center shrink-0">
                      03
                    </span>
                    <span className="text-emerald-900 text-[11px] truncate">Answered</span>
                  </div>

                  <div className="flex items-center gap-2 p-1.5 sm:p-2 rounded-lg bg-purple-50 border border-purple-200">
                    <span className="w-5 h-5 sm:w-6 sm:h-6 rounded bg-purple-500 text-white font-bold text-[10px] sm:text-[11px] flex items-center justify-center shrink-0">
                      04
                    </span>
                    <span className="text-purple-900 text-[11px] truncate">Marked for review</span>
                  </div>
                </div>
              </div>

              {/* Card 3: EXAM MEDIUM / LANGUAGE SELECTION */}
              <div className="bg-white rounded-xl border border-sky-300/80 p-3.5 sm:p-5 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Globe size={17} className="text-[#2271b1]" />
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                      Choose Your Examination Medium / Language
                    </h3>
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-bold text-[#2271b1] bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    Mandatory
                  </span>
                </div>

                <p className="text-[11px] sm:text-xs text-slate-600">
                  Select your preferred language medium for this test session. Only questions in your chosen medium will appear.
                </p>

                {/* Medium Selection Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                  {/* Hindi Option */}
                  {hasHindiOption && (
                    <button
                      type="button"
                      onClick={() => handleLanguageChange('Hindi')}
                      className={`p-2.5 sm:p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between group ${selectedLanguage === 'Hindi'
                        ? 'border-amber-500 bg-amber-50/70 ring-1 ring-amber-300 shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">🇮🇳</span>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                            Hindi Medium (हिंदी)
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-medium">
                            {isDedicatedBank ? rawQuestions.length : hindiQuestions.length} Questions
                          </p>
                        </div>
                      </div>

                      <div
                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${selectedLanguage === 'Hindi'
                          ? 'border-amber-500 bg-amber-500 text-white'
                          : 'border-slate-300 group-hover:border-slate-400'
                          }`}
                      >
                        {selectedLanguage === 'Hindi' && <Check size={11} strokeWidth={3} />}
                      </div>
                    </button>
                  )}

                  {/* English Option */}
                  {hasEnglishOption && (
                    <button
                      type="button"
                      onClick={() => handleLanguageChange('English')}
                      className={`p-2.5 sm:p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between group ${selectedLanguage === 'English'
                        ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-300 shadow-2xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">🇬🇧</span>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                            English Medium
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-medium">
                            {isDedicatedBank ? rawQuestions.length : englishQuestions.length} Questions
                          </p>
                        </div>
                      </div>

                      <div
                        className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${selectedLanguage === 'English'
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 group-hover:border-slate-400'
                          }`}
                      >
                        {selectedLanguage === 'English' && <Check size={11} strokeWidth={3} />}
                      </div>
                    </button>
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200 p-2 sm:p-2.5 rounded-lg text-[11px] sm:text-xs text-slate-600 flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                  <span>
                    Selected: <strong className="text-slate-900">{selectedLanguage === 'Hindi' ? '🇮🇳 Hindi' : '🇬🇧 English'}</strong> ({questionsToRender.length} Questions)
                  </span>
                </div>
              </div>

              {/* Card 4: Declaration & Undertaking */}
              <div className="bg-white rounded-xl border border-slate-200/90 p-3 sm:p-4 shadow-2xs space-y-2">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                  <ShieldCheck size={17} className="text-emerald-600" />
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Candidate Declaration
                  </h3>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer select-none group">
                  <input
                    type="checkbox"
                    checked={agreedToDeclaration}
                    onChange={(e) => setAgreedToDeclaration(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-[#2271b1] focus:ring-blue-500 cursor-pointer"
                  />
                  <span className="text-[11px] sm:text-xs text-slate-700 leading-relaxed font-medium">
                    I have read and understood all instructions. All computer hardware, browser tabs, and network connections allotted to me are in proper working condition. I agree that in case of not adhering to instructions, my assessment may be disqualified.
                  </span>
                </label>
              </div>
            </div>

            {/* Right 4 Cols: Candidate Profile & Start CTA Sidebar */}
            <div className="lg:col-span-4 space-y-3.5 lg:sticky lg:top-20">
              {/* Candidate Info Card */}
              <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 sm:p-5 shadow-2xs text-center space-y-2.5">
                {!isAuthenticated ? (
                  <>
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-slate-100 text-slate-500 border border-slate-200 flex items-center justify-center font-black text-lg mx-auto shadow-2xs">
                      <User size={22} className="text-slate-400" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900">Guest Visitor</h3>
                      <p className="text-[11px] text-amber-600 font-semibold mt-0.5">Authentication Required</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openAuthModal({
                          mode: 'login',
                          title: '🔐 Login to Candidate Portal',
                          subtitle: 'Sign in to access mock tests, track real-time scorecards, and unlock test passes.',
                        })
                      }
                      className="w-full py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-lg transition cursor-pointer border border-blue-200"
                    >
                      Sign In / Register
                    </button>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-100 text-[#2271b1] border border-blue-200 flex items-center justify-center font-black text-base mx-auto shadow-2xs">
                      {candidateName.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">{candidateName}</h3>
                      <p className="text-[11px] text-slate-500 truncate">{candidateEmail}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[10.5px] text-left">
                      <div className="bg-slate-50 p-1.5 sm:p-2 rounded-md">
                        <span className="text-slate-400 block">Exam Language</span>
                        <strong className="text-slate-800 font-bold">
                          {selectedLanguage === 'Hindi' ? '🇮🇳 Hindi' : '🇬🇧 English'}
                        </strong>
                      </div>
                      <div className="bg-slate-50 p-1.5 sm:p-2 rounded-md">
                        <span className="text-slate-400 block">Total Qs</span>
                        <strong className="text-slate-800 font-bold">{questionsToRender.length} Qs</strong>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Start Test Action Box */}
              <div className="bg-slate-900 rounded-xl p-3.5 sm:p-4 text-white shadow-xs space-y-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {!isAuthenticated
                      ? 'Login Required'
                      : isUnlocked
                        ? 'Ready to Begin?'
                        : 'Subscription Pass Required'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold">
                    {!isAuthenticated
                      ? isFree
                        ? 'Sign In to Start Free Test'
                        : 'Sign In to Unlock Pass'
                      : isUnlocked
                        ? 'Start Timed Examination'
                        : 'Unlock Pass to Start Test'}
                  </h4>
                  <p className="text-[11px] text-slate-300">
                    {!isAuthenticated
                      ? 'Sign in or create a free account to attempt this test.'
                      : isUnlocked
                        ? 'Timer starts immediately upon clicking begin.'
                        : 'Unlock pass to attempt questions and see live rankings.'}
                  </p>
                </div>

                {!isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() =>
                      openAuthModal({
                        mode: 'login',
                        title: isFree ? '🔐 Login Required to Start Free Test' : '🔐 Login Required to Access Test',
                        subtitle: isFree
                          ? 'Please sign in or create an account to begin this free assessment.'
                          : 'Please log in to your account first.',
                      })
                    }
                    className="w-full py-2.5 sm:py-3 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Lock size={14} />
                    <span>{isFree ? 'Login to Start Test' : 'Login to Unlock Pass'}</span>
                    <ArrowRight size={14} />
                  </button>
                ) : isUnlocked ? (
                  <>
                    <button
                      type="button"
                      disabled={!agreedToDeclaration}
                      onClick={() => {
                        if (typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
                          document.documentElement.requestFullscreen().catch(() => {});
                        }
                        setHasStartedExam(true);
                        setTimeLeft((test.duration_minutes || 60) * 60);
                        const firstSecDur = test?.sections && test.sections[0]?.duration_minutes ? test.sections[0].duration_minutes * 60 : 0;
                        setSectionTimeLeft(firstSecDur);
                        setCurrentSectionIndex(0);
                        setCompletedSections(new Set());
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-full py-2.5 sm:py-3 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer ${agreedToDeclaration
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-[0.99]'
                        : 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60'
                        }`}
                    >
                      <span>I am ready to begin</span>
                      <ArrowRight size={15} />
                    </button>

                    {!agreedToDeclaration && (
                      <p className="text-[10px] text-amber-300 text-center">
                        * Please check the declaration box to enable start.
                      </p>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPassModalOpen(true)}
                    className="w-full py-2.5 sm:py-3 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer bg-amber-500 hover:bg-amber-600 text-slate-950"
                  >
                    <Lock size={14} />
                    <span>Unlock Pass to Start Test</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Unlock Pass & Plans Popup Modal */}
        <UnlockPassModal
          isOpen={isPassModalOpen}
          onClose={() => setIsPassModalOpen(false)}
          series={test?.series}
          targetTest={test}
          onSuccess={() => {
            setUserHasActivePass(true);
          }}
        />
      </div>
    );
  }

  // Digital section / exam countdown digits
  const digitalTime = formatTimeDigital(test?.has_sectional_timing ? sectionTimeLeft : timeLeft);

  // =========================================================================
  // VIEW 2: ACTIVE TEST SIMULATOR & POST-SUBMIT RESULTS
  // =========================================================================
  return (
    <div className={`w-full ${isTestSubmitted ? 'min-h-screen bg-[#f8fafc]' : 'fixed inset-0 z-40 bg-white sm:bg-[#f1f5f9] h-screen w-screen overflow-hidden'} flex flex-col font-sans text-slate-800 select-none`}>
      {/* Top CBT Navbar (Testbook / TCS iON Clean UI) */}
      {!isTestSubmitted ? (
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 h-12 sm:h-14 shrink-0 z-40 flex items-center justify-between shadow-2xs">
          {/* Left: Exit & Test Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setShowExitConfirmModal(true)}
              className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              title="Exit Examination"
              aria-label="Exit Examination"
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className="text-xs sm:text-sm font-bold text-slate-800 truncate max-w-[130px] min-[360px]:max-w-[180px] sm:max-w-md">
              {test.title}
            </h1>
          </div>

          {/* Center: Digital Section Time [ 00 ] : [ 11 ] : [ 38 ] */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-[11px] sm:text-xs font-bold text-slate-600 hidden sm:inline">
              Section Time
            </span>
            <div className="flex items-center gap-1 font-mono text-xs sm:text-sm font-black">
              <span className="bg-[#475569] text-white px-2 py-0.5 rounded shadow-xs">{digitalTime.hrs}</span>
              <span className="text-slate-700 font-bold">:</span>
              <span className="bg-[#475569] text-white px-2 py-0.5 rounded shadow-xs">{digitalTime.mins}</span>
              <span className="text-slate-700 font-bold">:</span>
              <span className="bg-[#475569] text-white px-2 py-0.5 rounded shadow-xs">{digitalTime.secs}</span>
            </div>
          </div>

          {/* Right: Switch Full Screen Button & Mobile Palette Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleFullScreen}
              className={`px-2.5 sm:px-3 py-1 border rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs ${
                isFullScreen
                  ? 'border-emerald-400 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                  : 'border-sky-400 hover:border-sky-500 text-sky-700 hover:bg-sky-50 bg-white'
              }`}
            >
              <Maximize2 size={13} className={isFullScreen ? 'text-emerald-600' : ''} />
              <span className="hidden sm:inline">{isFullScreen ? 'Fullscreen Active' : 'Switch Full Screen'}</span>
            </button>

            {/* Mobile Hamburger Trigger for Question Palette Sidebar */}
            <button
              type="button"
              onClick={() => setIsMobilePaletteOpen(true)}
              className="lg:hidden p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-300 cursor-pointer shrink-0 transition-colors flex items-center justify-center"
              aria-label="Open Question Palette Sidebar"
              title="Question Palette"
            >
              <Menu size={16} />
            </button>
          </div>
        </header>
      ) : (
        /* Top Header for Submitted / Evaluation Result View */
        <header className="bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 h-13 sm:h-16 shrink-0 z-40 shadow-md flex items-center">
          <div className="max-w-[1680px] w-full mx-auto flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <Link
                href={`/mock-test/${seriesSlug}`}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors shrink-0"
                title="Back to Series"
              >
                <ArrowLeft size={16} />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-1 sm:gap-2">
                  <h1 className="text-xs sm:text-base font-bold text-white truncate max-w-[140px] sm:max-w-md">
                    {test.title}
                  </h1>
                  <span className="hidden md:inline-block px-1.5 py-0.5 bg-slate-800 text-slate-300 text-[10px] font-bold rounded border border-slate-700 uppercase shrink-0">
                    {test.test_type?.replace('_', ' ') || 'CBT'}
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                  Medium: <span className="text-white font-semibold">{selectedLanguage === 'Hindi' ? '🇮🇳 Hindi' : '🇬🇧 English'}</span> • Total: <span className="text-slate-200 font-semibold">{totalQ} Qs</span> • Marks: <span className="text-slate-200 font-semibold">{totalQ * (test.marks_per_question ?? 1)}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReAttempt}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Re-Attempt</span>
              </button>
              <Link
                href={`/mock-test/${seriesSlug}`}
                className="px-3.5 py-1.5 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-xl transition-colors"
              >
                All Tests
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* SECTIONS Tabs Bar (Visible during active test, directly under Top Navbar) */}
      {!isTestSubmitted && (
        <div className="bg-[#f8fafc] border-b border-slate-200 px-3 sm:px-6 py-1.5 flex items-center justify-between gap-2 overflow-x-auto shrink-0 custom-scrollbar z-30">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider shrink-0">
              SECTIONS
            </span>
            {availableSections.map((sec, sIdx) => {
              const secKey = (sec.name || 'General').toLowerCase().trim();
              const isCurrent = activeSecName.toLowerCase().trim() === secKey;
              const subs = sectionSubSectionsMap[secKey] || [];
              const hasSubs = subs.length > 0;
              const isMenuOpen = openSectionDropdown?.sIdx === sIdx;

              return (
                <div
                  key={sIdx}
                  data-sec-group="1"
                  onMouseEnter={(e) => {
                    if (hasSubs) openSectionSubMenu(e.currentTarget, sec, sIdx);
                  }}
                  onMouseLeave={() => {
                    if (hasSubs) scheduleCloseDropdown();
                  }}
                  className={`inline-flex items-stretch rounded overflow-hidden shrink-0 transition-all border ${
                    isCurrent
                      ? 'bg-[#0e7490] text-white border-[#0e7490] shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSectionTabClick(sec.name, sIdx);
                    }}
                    className={`px-3 sm:px-3.5 py-1 text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                      isCurrent ? 'text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{sec.name}</span>
                  </button>

                  {hasSubs && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isMenuOpen) {
                          setOpenSectionDropdown(null);
                        } else {
                          openSectionSubMenu(e.currentTarget.closest('[data-sec-group]'), sec, sIdx);
                        }
                      }}
                      aria-label={`View sub-sections of ${sec.name}`}
                      title={`${subs.length} Sub-sections — click to jump directly`}
                      className={`px-1.5 py-1 border-l flex items-center justify-center cursor-pointer transition-colors ${
                        isCurrent
                          ? 'border-white/25 hover:bg-[#155e75] text-white'
                          : 'border-slate-200 hover:bg-slate-100 text-slate-500'
                      }`}
                    >
                      <ChevronDown
                        size={13}
                        className={`transition-transform duration-150 ${isMenuOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {availableSections.length > 0 && (
            <button
              type="button"
              onClick={handleSubmitSectionButtonClick}
              className="px-3.5 py-1 bg-[#00bcd4] hover:bg-[#00acc1] text-white text-[11px] font-bold rounded shadow-xs shrink-0 cursor-pointer transition-colors"
            >
              {isLastSection ? 'Submit Test' : 'Submit Section'}
            </button>
          )}
        </div>
      )}

      {/* Fixed Sub-Sections Dropdown Overlay (Never clipped by horizontal bar scrolling) */}
      {!isTestSubmitted && openSectionDropdown && openSectionDropdown.subSections?.length > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={() => {
            if (dropdownCloseTimerRef.current) {
              clearTimeout(dropdownCloseTimerRef.current);
              dropdownCloseTimerRef.current = null;
            }
          }}
          onMouseLeave={scheduleCloseDropdown}
          style={{
            top: `${openSectionDropdown.top}px`,
            left: `${openSectionDropdown.left}px`,
            minWidth: `${openSectionDropdown.width}px`,
          }}
          className="fixed z-50 max-w-[300px] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150"
        >
          <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 truncate">
              {openSectionDropdown.secName} • Sub-Sections
            </span>
            <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200 shrink-0">
              {openSectionDropdown.subSections.length}
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 py-1">
            {openSectionDropdown.subSections.map((sub, subIdx) => {
              const isActiveSectionMatch =
                activeSecName.toLowerCase().trim() ===
                openSectionDropdown.secName.toLowerCase().trim();
              const isActiveSubMatch =
                isActiveSectionMatch &&
                (currentQ?.sub_section_name || '').toLowerCase().trim() ===
                  sub.name.toLowerCase().trim();

              return (
                <button
                  key={subIdx}
                  type="button"
                  onClick={() =>
                    handleSubSectionSelect(openSectionDropdown.secName, openSectionDropdown.sIdx, sub)
                  }
                  className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer ${
                    isActiveSubMatch
                      ? 'bg-teal-50 text-teal-900 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isActiveSubMatch ? 'bg-teal-600' : 'bg-slate-300'
                      }`}
                    />
                    <span className="truncate">{sub.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      Q{sub.startQNum} ({sub.questionCount})
                    </span>
                    {isActiveSubMatch && <Check size={13} className="text-teal-600" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Screen: If Submitted, show Result Scorecard & Leaderboard; else show Live Question Simulator */}
      {isTestSubmitted && evaluationResult ? (
        /* SCORECARD, LEADERBOARD & SOLUTIONS VIEW (WIDE FULL SCREEN WIDTH) */
        <main className="max-w-[1520px] mx-auto w-full p-4 sm:p-6 lg:p-8 space-y-6 flex-1">
          {/* Result Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setResultTab('scorecard')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${resultTab === 'scorecard'
                  ? 'bg-[#2271b1] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
              >
                <Award size={15} />
                <span>Scorecard &amp; Summary</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  router.push(`/leaderboard?test=${test?._id || ''}&series=${test?.series?._id || test?.series || seriesSlug || ''}&medium=${selectedLanguage}`);
                }}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer bg-white text-slate-700 hover:bg-amber-50 hover:text-amber-800 border border-slate-200"
              >
                <Trophy size={15} className="text-amber-500" />
                <span>Live Leaderboard</span>
                <ArrowRight size={13} className="text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => setResultTab('solutions')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${resultTab === 'solutions'
                  ? 'bg-[#2271b1] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
              >
                <BookOpen size={15} />
                <span>Detailed Solutions</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {evaluationResult.language && (
                <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold rounded-full">
                  <Globe size={12} />
                  <span>Medium: {evaluationResult.language}</span>
                </span>
              )}
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-full">
                <CheckCircle2 size={13} className="text-emerald-600" />
                <span>Score Saved</span>
              </span>
            </div>
          </div>

          {/* TAB 1: SCORECARD & OVERVIEW (CLEAN, MODERN, UNIFIED) */}
          {resultTab === 'scorecard' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-6 text-center max-w-4xl mx-auto">
                <div className="inline-flex p-3 bg-emerald-50 text-emerald-600 rounded-xl shadow-2xs">
                  <Award size={32} />
                </div>

                <div className="space-y-1">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    Test Completed Successfully!
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Your attempt for <strong className="text-slate-800">{test?.title}</strong> in <strong className="text-slate-800">{selectedLanguage} medium</strong> has been evaluated &amp; recorded.
                  </p>
                </div>

                {/* Unified Performance Panel */}
                <div className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 sm:p-5 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-0 sm:divide-x divide-slate-200 text-center">
                  <div className="sm:px-4 space-y-0.5">
                    <span className="text-xs text-slate-500 font-bold block">Your Score</span>
                    <div className="text-2xl sm:text-3xl font-black text-[#2271b1]">
                      {evaluationResult.score} <span className="text-xs text-slate-400 font-normal">/ {evaluationResult.max_score}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-semibold block">{evaluationResult.percentage || Math.round((evaluationResult.score / (evaluationResult.max_score || 1)) * 100)}% Marks</span>
                  </div>

                  <div className="sm:px-4 space-y-0.5">
                    <span className="text-xs text-slate-500 font-bold block">Estimated Rank</span>
                    <div className="text-2xl sm:text-3xl font-black text-amber-600">
                      #{evaluationResult.rank || 1}
                      <span className="text-xs text-slate-400 font-normal"> / {evaluationResult.total_participants || 1}</span>
                    </div>
                    <span className="text-[11px] text-amber-700 font-bold bg-amber-100/80 px-2 py-0.5 rounded-full inline-block">
                      Top {Math.max(0.1, Number((((evaluationResult.rank || 1) / (evaluationResult.total_participants || 1)) * 100).toFixed(1)))}%
                    </span>
                  </div>

                  <div className="sm:px-4 space-y-0.5">
                    <span className="text-xs text-slate-500 font-bold block">Accuracy</span>
                    <div className="text-2xl sm:text-3xl font-black text-emerald-600">
                      {evaluationResult.accuracy}%
                    </div>
                    <span className="text-[11px] text-slate-500 font-semibold block">{evaluationResult.total_correct} of {evaluationResult.total_questions} Correct</span>
                  </div>

                  <div className="sm:px-4 space-y-0.5">
                    <span className="text-xs text-slate-500 font-bold block">Time Spent</span>
                    <div className="text-2xl sm:text-3xl font-black text-slate-800">
                      {formatTime(evaluationResult.time_spent_seconds || 0)}
                    </div>
                    <span className="text-[11px] text-slate-500 font-semibold block">Total Duration</span>
                  </div>
                </div>

                {/* Secondary Stats Strip */}
                <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-600 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                    <span>Correct: <b className="text-emerald-700">{evaluationResult.total_correct}</b></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                    <span>Incorrect: <b className="text-rose-700">{evaluationResult.total_incorrect}</b></span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" />
                    <span>Unattempted: <b className="text-slate-700">{evaluationResult.total_unattempted}</b></span>
                  </div>
                </div>

                {/* Action CTA Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      router.push(`/leaderboard?test=${test?._id || ''}&series=${test?.series?._id || test?.series || seriesSlug || ''}&medium=${selectedLanguage}`);
                    }}
                    className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy size={15} />
                    <span>View Rank on Leaderboard</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setResultTab('solutions')}
                    className="px-5 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs hover:shadow transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen size={15} />
                    <span>Review Step-by-Step Solutions</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReAttempt}
                    className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw size={15} />
                    <span>Re-Attempt Test</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE LEADERBOARD (WIDE FULL WIDTH FALLBACK) */}
          {resultTab === 'leaderboard' && (
            <div className="space-y-4 w-full">
              <LeaderboardView
                testId={test._id}
                title={`${test.title} - Test Leaderboard`}
                currentUser={session?.user}
                initialLanguage={selectedLanguage}
              />
            </div>
          )}

          {/* TAB 3: STEP-BY-STEP SOLUTIONS (RENDERED ONLY WHEN USER CHOOSES SOLUTIONS) */}
          {resultTab === 'solutions' && (
            <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-4 sm:p-7 shadow-xs space-y-4 sm:space-y-6">
              <div className="border-b border-slate-100 pb-3 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen size={18} className="text-[#2271b1]" />
                    <h3 className="text-lg font-bold text-slate-900">
                      Step-by-Step Solutions &amp; Explanations
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500 font-semibold">
                    Showing {displayedSolutions.length} Questions
                  </span>
                </div>

                {/* Solutions Language Filter */}
                {hasMultipleLanguages && (
                  <div className="flex items-center gap-2 pt-1 text-xs">
                    <span className="text-slate-500 font-semibold flex items-center gap-1">
                      <Filter size={13} className="text-slate-400" />
                      <span>Filter Medium:</span>
                    </span>
                    <div className="inline-flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
                      {hasHindiOption && (
                        <button
                          type="button"
                          onClick={() => setSolutionLangFilter('Hindi')}
                          className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${solutionLangFilter === 'Hindi'
                            ? 'bg-amber-500 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-amber-800'
                            }`}
                        >
                          <span>🇮🇳 Hindi ({isDedicatedBank ? rawQuestions.length : hindiQuestions.length})</span>
                        </button>
                      )}
                      {hasEnglishOption && (
                        <button
                          type="button"
                          onClick={() => setSolutionLangFilter('English')}
                          className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${solutionLangFilter === 'English'
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-blue-800'
                            }`}
                        >
                          <span>🇬🇧 English ({isDedicatedBank ? rawQuestions.length : englishQuestions.length})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSolutionLangFilter('all')}
                        className={`px-3 py-1 rounded-md transition-all cursor-pointer ${solutionLangFilter === 'all'
                          ? 'bg-slate-800 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                          }`}
                      >
                        All ({rawQuestions.length})
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                {displayedSolutions.map((q, idx) => {
                  const resp = (evaluationResult.responses || []).find((r) => String(r.question_id) === String(q._id)) || {};
                  const isCorrect = resp.is_correct;
                  const isAttempted = resp.is_attempted;
                  const selectedOpt = resp.selected_option_index;
                  const correctOpt = resp.correct_option_index;
                  const isHindi = (q.language || '').toLowerCase() === 'hindi';

                  return (
                    <div
                      key={q._id}
                      className={`p-5 rounded-2xl border space-y-3 ${!isAttempted
                        ? 'border-slate-200 bg-slate-50/50'
                        : isCorrect
                          ? 'border-emerald-200 bg-emerald-50/20'
                          : 'border-rose-200 bg-rose-50/20'
                        }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white border border-slate-200 text-slate-800">
                            {solutionLangFilter === 'Hindi'
                              ? `H${idx + 1}`
                              : solutionLangFilter === 'English'
                                ? `E${idx + 1}`
                                : `Q${idx + 1}`}
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${isDedicatedBank
                              ? 'bg-indigo-50 text-indigo-900 border-indigo-300'
                              : isHindi
                                ? 'bg-amber-50 text-amber-900 border-amber-300'
                                : 'bg-blue-50 text-blue-900 border-blue-300'
                              }`}
                          >
                            {isDedicatedBank ? 'Bilingual (EN / HI)' : isHindi ? '🇮🇳 Hindi' : '🇬🇧 English'}
                          </span>

                          {(q.section_name || q.subject_name) && (
                            <span className="text-[11px] font-semibold text-[#2271b1] bg-blue-50 px-2 py-0.5 rounded">
                              {q.section_name || q.subject_name}
                            </span>
                          )}
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${!isAttempted
                            ? 'bg-slate-200 text-slate-700'
                            : isCorrect
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                            }`}
                        >
                          {!isAttempted
                            ? 'Unattempted'
                            : isCorrect
                              ? `Correct (+${q.positive_marks ?? test.marks_per_question ?? 1})`
                              : (q.negative_marks ?? Number(test.negative_marking)) > 0
                                ? `Incorrect (-${q.negative_marks ?? test.negative_marking})`
                                : 'Incorrect (0)'}
                        </span>
                      </div>

                      {/* Optional Passage / Instructions */}
                      {isDedicatedBank && (q.instruction?.en || q.instruction?.hi) && (
                        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 text-xs text-amber-950 space-y-1">
                          <span className="font-bold text-[10.5px] uppercase tracking-wider text-amber-800 block">Direction / Passage:</span>
                          <MathRichContent
                            content={
                              solutionLangFilter === 'Hindi'
                                ? (q.instruction?.hi || q.instruction?.en)
                                : (q.instruction?.en || q.instruction?.hi)
                            }
                          />
                        </div>
                      )}

                      {/* Question Content */}
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 leading-relaxed">
                        {isDedicatedBank ? (
                          solutionLangFilter === 'Hindi'
                            ? <MathRichContent content={q.question_text?.hi || q.question_text?.en || ''} />
                            : solutionLangFilter === 'English'
                              ? <MathRichContent content={q.question_text?.en || q.question_text?.hi || ''} />
                              : (
                                <div className="space-y-1.5">
                                  {q.question_text?.en && <MathRichContent content={q.question_text.en} />}
                                  {q.question_text?.hi && (
                                    <MathRichContent
                                      content={q.question_text.hi}
                                      className="text-slate-700 font-medium"
                                    />
                                  )}
                                </div>
                              )
                        ) : (
                          <MathRichContent content={q.content || ''} />
                        )}
                      </div>

                      {/* Question Image if any */}
                      {(q.question_image || q.image) && (
                        <div className="pt-1">
                          <img
                            src={getImageUrl(q.question_image || q.image)}
                            alt="Question Diagram"
                            onClick={() => setZoomedImageUrl(getImageUrl(q.question_image || q.image))}
                            className="max-h-56 w-auto max-w-full rounded-lg border border-slate-200 bg-white object-contain shadow-2xs cursor-zoom-in p-1"
                            title="Click to enlarge diagram"
                          />
                        </div>
                      )}

                      {/* Options Breakdown */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        {(q.options || []).map((opt, oIdx) => {
                          const optKey = isDedicatedBank ? (opt.key || String.fromCharCode(65 + oIdx)) : String.fromCharCode(65 + oIdx);
                          const isChosen = selectedOpt === oIdx || (resp.selected_option_key && String(resp.selected_option_key).toUpperCase() === optKey.toUpperCase());
                          const isTheCorrectOne = isDedicatedBank
                            ? ((q.correct_option && optKey.toUpperCase() === String(q.correct_option).toUpperCase()) || (resp.correct_option_key && optKey.toUpperCase() === String(resp.correct_option_key).toUpperCase()) || correctOpt === oIdx)
                            : (opt.is_correct || opt.text === q.correct_answer || correctOpt === oIdx);

                          const optText = isDedicatedBank
                            ? (solutionLangFilter === 'Hindi'
                              ? (opt.hi || opt.en || '')
                              : solutionLangFilter === 'English'
                                ? (opt.en || opt.hi || '')
                                : `${opt.en || ''}${opt.hi && opt.hi !== opt.en && opt.en ? `<br/><span class="text-slate-600">${opt.hi}</span>` : (!opt.en ? opt.hi || '' : '')}`)
                            : (opt.text || '');

                          return (
                            <div
                              key={oIdx}
                              className={`p-3 rounded-xl border flex flex-col gap-2 ${isTheCorrectOne
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-900 font-bold'
                                : isChosen
                                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                                  : 'border-slate-200 bg-white text-slate-700'
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  <span className="font-bold shrink-0">{optKey}.</span>
                                  <div className="min-w-0 flex-1">
                                    {optText && <MathRichContent content={optText} inline />}
                                  </div>
                                </div>

                                {isTheCorrectOne && (
                                  <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded shrink-0">
                                    Correct Answer
                                  </span>
                                )}
                                {isChosen && !isTheCorrectOne && (
                                  <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-100 px-2 py-0.5 rounded shrink-0">
                                    Your Choice
                                  </span>
                                )}
                              </div>

                              {opt.image && (
                                <div className="pl-5">
                                  <img
                                    src={getImageUrl(opt.image)}
                                    alt={`Option ${optKey}`}
                                    onClick={() => setZoomedImageUrl(getImageUrl(opt.image))}
                                    className="max-h-28 w-auto rounded border border-slate-200 bg-white object-contain p-0.5 cursor-zoom-in"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Solution / Explanation */}
                      {(isDedicatedBank ? (q.explanation?.en || q.explanation?.hi || q.explanation?.image) : (q.ans_info || q.ans_info_image)) && (
                        <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-xl text-xs space-y-2">
                          <span className="font-bold text-[#2271b1] block">Explanation:</span>
                          <div className="text-slate-700 leading-relaxed space-y-1.5">
                            {isDedicatedBank ? (
                              solutionLangFilter === 'Hindi'
                                ? <MathRichContent content={q.explanation?.hi || q.explanation?.en} />
                                : solutionLangFilter === 'English'
                                  ? <MathRichContent content={q.explanation?.en || q.explanation?.hi} />
                                  : (
                                    <>
                                      {q.explanation?.en && <MathRichContent content={q.explanation.en} />}
                                      {q.explanation?.hi && (
                                        <div className="pt-1 border-t border-blue-100">
                                          <MathRichContent content={q.explanation.hi} className="text-slate-600" />
                                        </div>
                                      )}
                                    </>
                                  )
                            ) : (
                              <MathRichContent content={q.ans_info || ''} />
                            )}

                            {(q.explanation?.image || q.ans_info_image) && (
                              <div className="pt-1">
                                <img
                                  src={getImageUrl(q.explanation?.image || q.ans_info_image)}
                                  alt="Explanation Diagram"
                                  onClick={() => setZoomedImageUrl(getImageUrl(q.explanation?.image || q.ans_info_image))}
                                  className="max-h-56 w-auto rounded-lg border border-blue-200 bg-white object-contain p-1 cursor-zoom-in"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </main>
      ) : (
        /* LIVE TEST ENGINE (DESKTOP FULL HEIGHT WORKSPACE, MOBILE FULL HEIGHT OPTIMIZED - TESTBOOK / TCS iON UI) */
        <main className="w-full flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 overflow-hidden bg-white">
          {/* LEFT WORKSPACE: Question Header, Split Content & Bottom Toolbar (8 cols in lg, 9 cols in xl) */}
          <div className="flex-1 min-h-0 lg:col-span-8 xl:col-span-9 flex flex-col h-full border-r border-slate-200 overflow-hidden">
            {/* Sub-header Bar (Question No, Marks, Time, View In, Report) */}
            <div className="px-3 sm:px-6 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-bold text-slate-900">
                  Question No. {currentIndex + 1}
                </span>
                {currentQ?.sub_section_name && (
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                    {currentQ.sub_section_name}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 sm:gap-4 shrink-0 text-xs">
                {/* Marks pill: green (+1), red (-0.25) */}
                <div className="flex items-center gap-1 font-bold">
                  <span className="text-slate-500 font-normal hidden sm:inline">Marks</span>
                  <span className="bg-emerald-600 text-white text-[10.5px] px-1.5 py-0.5 rounded font-black">
                    +{currentQ?.positive_marks ?? test.marks_per_question ?? 1}
                  </span>
                  <span className="bg-rose-600 text-white text-[10.5px] px-1.5 py-0.5 rounded font-black">
                    -{Number(currentQ?.negative_marks ?? test.negative_marking) > 0 ? (currentQ?.negative_marks ?? test.negative_marking) : '0'}
                  </span>
                </div>

                {/* Per question time */}
                <div className="flex items-center gap-1 text-slate-600 font-medium">
                  <span className="hidden sm:inline">Time</span>
                  <span className="font-mono font-bold text-slate-800">{formatQuestionTime(questionSeconds)}</span>
                </div>

                {/* View In dropdown */}
                <div className="flex items-center gap-1 text-slate-600">
                  <span className="hidden sm:inline">View in</span>
                  <div className="relative inline-block">
                    <select
                      value={viewInMode}
                      onChange={(e) => {
                        const val = e.target.value;
                        setViewInMode(val);
                        if (val === 'hindi') setSelectedLanguage('Hindi');
                        if (val === 'english') setSelectedLanguage('English');
                      }}
                      className="bg-white border border-slate-300 text-slate-700 text-xs rounded px-2 py-1 pr-6 font-semibold focus:outline-none focus:ring-1 focus:ring-teal-500 appearance-none cursor-pointer"
                    >
                      <option value="bilingual">English and Hindi</option>
                      <option value="english">English</option>
                      <option value="hindi">Hindi</option>
                    </select>
                    <ChevronDown size={12} className="absolute right-1.5 top-2 pointer-events-none text-slate-500" />
                  </div>
                </div>

                {/* Report Link */}
                <button
                  type="button"
                  onClick={() => toast.info('Question flagged for review.')}
                  className="text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold cursor-pointer"
                  title="Report this question"
                >
                  <span>▲ Report</span>
                </button>
              </div>
            </div>

            {/* Scrollable Question Content Area */}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {(() => {
                const renderQuestionStemAndOptions = (isSplitMode) => (
                  <>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm sm:text-base mb-1.5">Question:</h4>
                      <div className="text-xs sm:text-sm text-slate-900 leading-relaxed space-y-2">
                        {(viewInMode === 'bilingual' || viewInMode === 'english') && (
                          <MathRichContent
                            content={currentQ?.question_text?.en || currentQ?.content || ''}
                            className="font-medium text-slate-900"
                          />
                        )}
                        {(viewInMode === 'bilingual' || viewInMode === 'hindi') && currentQ?.question_text?.hi && (
                          <MathRichContent
                            content={currentQ.question_text.hi}
                            className="text-slate-700 font-medium"
                          />
                        )}
                      </div>
                    </div>

                    {/* Question Diagram / Image (Click to zoom) */}
                    {(currentQ?.question_image || currentQ?.image) && (
                      <div className="pt-1">
                        <img
                          src={getImageUrl(currentQ.question_image || currentQ.image)}
                          alt="Question Diagram"
                          onClick={() => setZoomedImageUrl(getImageUrl(currentQ.question_image || currentQ.image))}
                          className={`${isSplitMode ? 'max-h-56' : 'max-h-64'} w-auto max-w-full rounded border border-slate-200 bg-white object-contain shadow-2xs p-1 cursor-zoom-in`}
                          title="Click image to enlarge"
                        />
                      </div>
                    )}

                    {/* Radio Options List (with Math & Optional Diagram Images) */}
                    <div className={isSplitMode ? 'space-y-2 pt-2' : 'space-y-2.5 pt-2'}>
                      {(currentQ?.options || []).map((opt, oIdx) => {
                        const isSelected = answers[currentQ._id] === oIdx;
                        return (
                          <label
                            key={oIdx}
                            onClick={() => handleSelectOption(oIdx)}
                            className={`flex items-start gap-3 ${
                              isSplitMode
                                ? 'p-2 rounded hover:bg-slate-50'
                                : 'p-2.5 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200'
                            } ${isSelected ? 'bg-teal-50/50 border-teal-200' : ''} cursor-pointer text-xs sm:text-sm select-none transition-colors`}
                          >
                            <span
                              className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                                isSelected ? 'border-teal-600 bg-teal-600' : 'border-slate-400 bg-white'
                              }`}
                            >
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <div className="space-y-1.5 min-w-0 flex-1">
                              {(viewInMode === 'bilingual' || viewInMode === 'english') && (opt.en || opt.text) && (
                                <MathRichContent
                                  content={opt.en || opt.text || ''}
                                  inline
                                  className="text-slate-900 font-normal"
                                />
                              )}
                              {(viewInMode === 'bilingual' || viewInMode === 'hindi') &&
                                opt.hi &&
                                (viewInMode === 'hindi' || opt.hi !== opt.en) && (
                                  <div className="text-slate-600">
                                    <MathRichContent content={opt.hi} inline />
                                  </div>
                                )}
                              {opt.image && (
                                <div className="pt-1">
                                  <img
                                    src={getImageUrl(opt.image)}
                                    alt={`Option ${opt.key || oIdx + 1} diagram`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setZoomedImageUrl(getImageUrl(opt.image));
                                    }}
                                    className="max-h-32 w-auto max-w-full rounded border border-slate-200 bg-white object-contain p-1 cursor-zoom-in"
                                  />
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </>
                );

                const hasPassage = Boolean(
                  currentQ?.instruction?.en ||
                    currentQ?.instruction?.hi ||
                    (typeof currentQ?.instruction === 'string' && currentQ.instruction.trim().length > 0)
                );

                return hasPassage ? (
                  /* 2-COLUMN SPLIT LAYOUT FOR DIRECTION / COMPREHENSION (50% Comprehension / 50% Question & Options) */
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 min-h-full">
                    {/* Left Column: Comprehension & Direction Passage */}
                    <div className="p-4 sm:p-6 overflow-y-auto space-y-3 bg-[#fbfcfd]">
                      <div className="border-b border-slate-200 pb-2 flex items-center gap-2">
                        <span className="underline italic font-bold text-slate-900 text-sm">Comprehension</span>
                        <span className="text-xs text-slate-600 font-semibold">(Que No. {directionRange})</span>
                      </div>

                      {/* Direction in English */}
                      {(viewInMode === 'bilingual' || viewInMode === 'english') &&
                        (currentQ.instruction?.en || (typeof currentQ.instruction === 'string' && currentQ.instruction)) && (
                          <div className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5">
                            <p className="font-bold text-slate-900">
                              Direction: Read the following information carefully and answer the questions that follow:
                            </p>
                            <MathRichContent
                              content={
                                currentQ.instruction?.en ||
                                (typeof currentQ.instruction === 'string' ? currentQ.instruction : '')
                              }
                              className="text-slate-700 font-normal"
                            />
                          </div>
                        )}

                      {/* Direction in Hindi */}
                      {(viewInMode === 'bilingual' || viewInMode === 'hindi') && currentQ.instruction?.hi && (
                        <div className="text-xs sm:text-sm text-slate-800 leading-relaxed space-y-1.5 pt-3 border-t border-slate-200">
                          <p className="font-bold text-slate-900">
                            निर्देश: निम्नलिखित जानकारी का ध्यानपूर्वक अध्ययन कीजिए और नीचे दिए गए प्रश्नों के उत्तर दीजिए:
                          </p>
                          <MathRichContent
                            content={currentQ.instruction.hi}
                            className="text-slate-700 font-normal"
                          />
                        </div>
                      )}
                    </div>

                    {/* Right Column: Question Text, Diagram & Radio Options */}
                    <div className="p-4 sm:p-6 overflow-y-auto space-y-4 bg-white">
                      {renderQuestionStemAndOptions(true)}
                    </div>
                  </div>
                ) : (
                  /* STANDARD FULL-WIDTH QUESTION CARD (No Passage) */
                  <div className="p-4 sm:p-7 space-y-4 max-w-4xl">
                    {renderQuestionStemAndOptions(false)}
                  </div>
                );
              })()}
            </div>

            {/* Bottom Actions Toolbar (Pinned to bottom of workspace) */}
            
            <div className="px-3 sm:px-6 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] bg-[#f8fafc] border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkForReviewAndNext}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-semibold cursor-pointer shadow-2xs"
                >
                  Mark for Review &amp; Next
                </button>
                <button
                  type="button"
                  disabled={answers[currentQ?._id] === undefined}
                  onClick={handleClearResponse}
                  className="px-3 py-1.5 sm:px-4 sm:py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-semibold disabled:opacity-40 cursor-pointer shadow-2xs"
                >
                  Clear Response
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveAndNext}
                  className={`px-4 sm:px-6 py-1.5 sm:py-2 text-white rounded text-xs sm:text-sm font-bold shadow-xs cursor-pointer transition-colors ${
                    isAtLastSectionLastQuestion
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-[#00bcd4] hover:bg-[#00acc1]'
                  }`}
                >
                  {isAtLastSectionLastQuestion ? 'Submit Test' : 'Save & Next'}
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SIDEBAR: Candidate Profile & Section Question Matrix (lg:col-span-4 xl:col-span-3) */}
          <div className="hidden lg:flex lg:col-span-4 xl:col-span-3 bg-[#f0f9ff]/50 flex-col h-full overflow-hidden border-l border-slate-200">
            {/* Candidate Header */}
            <div className="p-3 bg-white border-b border-slate-200 flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                <User size={20} />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">{candidateName}</h4>
                <p className="text-[10.5px] text-slate-500 truncate">Candidate Portal</p>
              </div>
            </div>

            {/* 5 CBT Status Counters / Legend (Official TCS iON / Testbook style) */}
            <div className="p-2.5 sm:p-3 bg-white border-b border-slate-200 text-[11px] font-semibold space-y-1.5 shrink-0">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {answeredCount}
                  </span>
                  <span className="text-slate-700 truncate">Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {markedOnlyCount}
                  </span>
                  <span className="text-slate-700 truncate">Marked</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded bg-white border border-slate-400 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                    {notVisitedCount}
                  </span>
                  <span className="text-slate-700 truncate">Not Visited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 relative">
                    {markedAndAnsweredCount}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500" />
                  </span>
                  <span className="text-slate-700 truncate">Marked &amp; answered</span>
                </div>
                <div className="flex items-center gap-1.5 col-span-2">
                  <span className="w-5 h-5 rounded bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {unattemptedCount}
                  </span>
                  <span className="text-slate-700">Not Answered</span>
                </div>
              </div>
            </div>

            {/* Section Heading Banner */}
            <div className="bg-[#e0f2fe] px-3.5 py-1.5 border-y border-sky-200 shrink-0">
              <h4 className="text-xs font-bold text-sky-950 uppercase tracking-wider flex items-center justify-between">
                <span>SECTION : {activeSecName}</span>
                {currentQ?.sub_section_name && (
                  <span className="text-[10px] bg-white/80 text-sky-800 px-1.5 py-0.5 rounded font-semibold normal-case border border-sky-200">
                    {currentQ.sub_section_name}
                  </span>
                )}
              </h4>
            </div>

            {/* Scrollable Question Matrix Grid */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {sectionQuestions.map((q) => {
                  const gIdx = q.globalIdx;
                  const isAnswered = answers[q._id] !== undefined;
                  const isMarked = markedForReview.has(q._id);
                  const isCurrent = currentIndex === gIdx;
                  const isVisited = visited.has(gIdx);

                  let colorClass = 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100';
                  if (isAnswered && isMarked) {
                    colorClass = 'bg-purple-600 text-white border-purple-700';
                  } else if (isAnswered) {
                    colorClass = 'bg-emerald-600 text-white border-emerald-700';
                  } else if (isMarked) {
                    colorClass = 'bg-purple-600 text-white border-purple-700';
                  } else if (isVisited) {
                    colorClass = 'bg-rose-600 text-white border-rose-700';
                  }

                  return (
                    <button
                      key={q._id}
                      type="button"
                      onClick={() => goToQuestion(gIdx)}
                      className={`h-8 sm:h-9 rounded text-xs font-bold border transition-all cursor-pointer flex items-center justify-center relative ${colorClass} ${isCurrent ? 'ring-2 ring-blue-600 ring-offset-1 font-black shadow-xs scale-105' : ''
                        }`}
                    >
                      <span>{gIdx + 1}</span>
                      {isAnswered && isMarked && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Section Button */}
            <div className="p-3 bg-white border-t border-slate-200 shrink-0">
              <button
                type="button"
                onClick={handleSubmitSectionButtonClick}
                className="w-full py-2 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-xs rounded transition-colors shadow-xs cursor-pointer tracking-wide"
              >
                {isLastSection ? 'Submit Test' : 'Submit Section'}
              </button>
            </div>

            {/* Bottom Actions: Question Paper & Instructions */}
            <div className="p-2.5 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsQuestionPaperOpen(true)}
                className="py-1.5 bg-[#e0f2fe] hover:bg-[#bae6fd] text-sky-900 border border-sky-300 text-xs font-bold rounded cursor-pointer transition-colors text-center"
              >
                Question Paper
              </button>
              <button
                type="button"
                onClick={() => setIsInstructionsModalOpen(true)}
                className="py-1.5 bg-[#e0f2fe] hover:bg-[#bae6fd] text-sky-900 border border-sky-300 text-xs font-bold rounded cursor-pointer transition-colors text-center"
              >
                Instructions
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Mobile Question Palette Slide-over Modal Drawer */}
      {isMobilePaletteOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          {/* Backdrop */}
          <div
            onClick={() => setIsMobilePaletteOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
          />

          {/* Drawer Panel */}
          <div className="relative w-[85%] max-w-[320px] bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
            {/* Candidate & Palette Header */}
            <div className="p-3 border-b border-slate-200 flex items-center justify-between bg-slate-50 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-sky-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  <User size={16} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-slate-900 truncate">{candidateName}</h3>
                  <p className="text-[10px] text-slate-500 truncate">Candidate Portal</p>
                </div>
              </div>

              <button
                onClick={() => setIsMobilePaletteOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition"
                aria-label="Close Palette"
              >
                <X size={15} />
              </button>
            </div>

            {/* 5 CBT Status Legend */}
            <div className="p-2.5 bg-slate-50/50 border-b border-slate-100 shrink-0">
              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-semibold">
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                    {answeredCount}
                  </span>
                  <span className="truncate">Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center shrink-0">
                    {markedOnlyCount}
                  </span>
                  <span className="truncate">Marked</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded bg-white border border-slate-400 text-slate-700 font-bold flex items-center justify-center shrink-0">
                    {notVisitedCount}
                  </span>
                  <span className="truncate">Not Visited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center shrink-0">
                    {markedAndAnsweredCount}
                  </span>
                  <span className="truncate">Marked &amp; Ans</span>
                </div>
                <div className="flex items-center gap-1.5 col-span-2">
                  <span className="w-4 h-4 rounded bg-rose-600 text-white font-bold flex items-center justify-center shrink-0">
                    {unattemptedCount}
                  </span>
                  <span className="truncate">Not Answered</span>
                </div>
              </div>
            </div>

            {/* Active Section Banner */}
            <div className="bg-[#e0f2fe] px-3 py-1.5 border-y border-sky-200 shrink-0">
              <h4 className="text-[11px] font-bold text-sky-950 uppercase tracking-wider flex items-center justify-between">
                <span>SECTION : {activeSecName}</span>
                {currentQ?.sub_section_name && (
                  <span className="text-[10px] bg-white/80 text-sky-800 px-1.5 py-0.5 rounded font-semibold normal-case border border-sky-200">
                    {currentQ.sub_section_name}
                  </span>
                )}
              </h4>
            </div>

            {/* Questions Grid */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              <div className="grid grid-cols-5 gap-1.5">
                {sectionQuestions.map((q) => {
                  const gIdx = q.globalIdx;
                  const isAnswered = answers[q._id] !== undefined;
                  const isMarked = markedForReview.has(q._id);
                  const isCurrent = currentIndex === gIdx;
                  const isVisited = visited.has(gIdx);

                  let colorClass = 'bg-white text-slate-700 border-slate-300';
                  if (isAnswered && isMarked) {
                    colorClass = 'bg-purple-600 text-white border-purple-700';
                  } else if (isAnswered) {
                    colorClass = 'bg-emerald-600 text-white border-emerald-700';
                  } else if (isMarked) {
                    colorClass = 'bg-purple-600 text-white border-purple-700';
                  } else if (isVisited) {
                    colorClass = 'bg-rose-600 text-white border-rose-700';
                  }

                  return (
                    <button
                      key={q._id}
                      type="button"
                      onClick={() => goToQuestion(gIdx)}
                      className={`h-8 rounded text-xs font-bold border transition-all cursor-pointer flex items-center justify-center ${colorClass} ${isCurrent ? 'ring-2 ring-blue-600 font-black shadow-xs' : ''
                        }`}
                    >
                      {gIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Actions in Mobile Drawer */}
            <div className="p-2.5 border-t border-slate-200 bg-slate-50 space-y-2 shrink-0">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobilePaletteOpen(false);
                    setIsQuestionPaperOpen(true);
                  }}
                  className="py-1.5 bg-[#e0f2fe] text-sky-900 border border-sky-300 text-xs font-bold rounded"
                >
                  Question Paper
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobilePaletteOpen(false);
                    setIsInstructionsModalOpen(true);
                  }}
                  className="py-1.5 bg-[#e0f2fe] text-sky-900 border border-sky-300 text-xs font-bold rounded"
                >
                  Instructions
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsMobilePaletteOpen(false);
                  handleSubmitSectionButtonClick();
                }}
                className="w-full py-2 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-xs rounded shadow-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>{isLastSection ? 'Submit Test' : 'Submit Section'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Paper Modal (All Questions View) */}
      {isQuestionPaperOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col border border-slate-200 overflow-hidden">
            <div className="p-3.5 sm:p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-sky-600" />
                <h3 className="font-bold text-sm sm:text-base text-slate-800">
                  Question Paper Overview — {test.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsQuestionPaperOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {questionsToRender.map((q, idx) => (
                <div key={q._id || idx} className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 bg-white border border-slate-200 px-2 py-0.5 rounded">
                        Question {idx + 1}
                      </span>
                      {q.sub_section_name && (
                        <span className="text-teal-700 font-semibold bg-teal-50 border border-teal-200 px-2 py-0.5 rounded text-[11px]">
                          {q.sub_section_name}
                        </span>
                      )}
                    </div>
                    <span className="text-sky-700 font-semibold bg-sky-50 px-2 py-0.5 rounded">
                      {q.section_name || 'General'}
                    </span>
                  </div>
                  {(q.instruction?.en || q.instruction?.hi) && (
                    <div className="p-2 bg-amber-50/70 border border-amber-200 rounded text-xs text-amber-950">
                      <MathRichContent content={q.instruction.en || q.instruction.hi} />
                    </div>
                  )}
                  <div className="text-xs sm:text-sm text-slate-800 font-medium space-y-1">
                    <MathRichContent content={q.question_text?.en || q.content || ''} />
                    {q.question_text?.hi && (
                      <MathRichContent content={q.question_text.hi} className="text-slate-600" />
                    )}
                  </div>
                  {(q.question_image || q.image) && (
                    <img
                      src={getImageUrl(q.question_image || q.image)}
                      alt={`Question ${idx + 1} diagram`}
                      className="max-h-36 w-auto rounded border border-slate-200 bg-white object-contain p-1"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsQuestionPaperOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded text-xs font-bold cursor-pointer"
              >
                Close Question Paper
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Diagram Zoom Lightbox Modal */}
      {zoomedImageUrl && (
        <div
          onClick={() => setZoomedImageUrl('')}
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-zoom-out animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-xl p-2 shadow-2xl border border-slate-200"
          >
            <button
              type="button"
              onClick={() => setZoomedImageUrl('')}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-lg hover:bg-slate-700 cursor-pointer"
              aria-label="Close zoomed image"
            >
              <X size={16} />
            </button>
            <img
              src={zoomedImageUrl}
              alt="Zoomed diagram"
              className="max-h-[82vh] w-auto max-w-full object-contain rounded"
            />
          </div>
        </div>
      )}

      {/* CBT Instructions Modal (Matches Official Testbook Screen) */}
      {isInstructionsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col border border-slate-200 overflow-hidden">
            <div className="p-3.5 sm:p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Info size={18} className="text-sky-600" />
                <h3 className="font-bold text-sm sm:text-base text-slate-800">
                  Examination Instructions &amp; Symbol Legend
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsInstructionsModalOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition"
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs sm:text-sm text-slate-800 space-y-4 leading-relaxed">
              <h4 className="font-bold text-slate-900 text-sm">General Instructions:</h4>
              <ol className="list-decimal pl-5 space-y-2">
                <li>The clock will be set at the server. The countdown timer in the top section displays remaining examination time. When the timer reaches zero, the test ends automatically.</li>
                <li>
                  The Question Palette displayed on the right side of the screen shows the status of each question using the following symbols:
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 font-normal">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-white border border-slate-400 shrink-0" />
                      <span>You have not visited the question yet.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                      <span>You have not answered the question.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                      <span>You have answered the question.</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                      <span>You have NOT answered, but marked for review.</span>
                    </div>
                    <div className="flex items-center gap-2 sm:col-span-2">
                      <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0 relative">
                        1
                        <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500" />
                      </span>
                      <span>You have answered the question, but marked it for review.</span>
                    </div>
                  </div>
                </li>
              </ol>

              <h4 className="font-bold text-slate-900 text-sm pt-2">Navigating to a Question:</h4>
              <ul className="list-disc pl-5 space-y-1">
                <li>Click on the question number in the Question Palette to jump directly to that numbered question.</li>
                <li>Click on <strong>Save &amp; Next</strong> to save your answer for the current question and go to the next question.</li>
                <li>Click on <strong>Mark for Review &amp; Next</strong> to save or flag your answer and mark it for review.</li>
              </ul>

              <h4 className="font-bold text-slate-900 text-sm pt-2">Answering a Question:</h4>
              <ul className="list-disc pl-5 space-y-1">
                <li>To select your answer, click on the radio button corresponding to the desired option.</li>
                <li>To deselect your chosen answer, click on <strong>Clear Response</strong>.</li>
                <li>To change your chosen answer, simply click on the bubble of another option.</li>
              </ul>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setIsInstructionsModalOpen(false)}
                className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded text-xs font-bold cursor-pointer"
              >
                Close Instructions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal (Official Testbook CBT Table Dialog - Image 3) */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-md shadow-2xl max-w-3xl w-full overflow-hidden border border-slate-200">
            {/* Header: Centered Test Summary Title */}
            <div className="py-4 px-6 border-b border-slate-100 text-center">
              <h3 className="font-bold text-lg sm:text-xl text-slate-800">
                Submit your test
              </h3>
            </div>

            {/* Table of Sections Breakdown */}
            <div className="p-4 sm:p-6 overflow-x-auto">
              <table className="w-full text-xs sm:text-sm border-collapse border border-[#00bcd4]">
                <thead>
                  <tr className="bg-[#00bcd4] text-white font-bold">
                    <th className="py-2.5 px-3 text-left border border-white/20">Section</th>
                    <th className="py-2.5 px-3 text-center border border-white/20">No. of questions</th>
                    <th className="py-2.5 px-3 text-center border border-white/20">Answered</th>
                    <th className="py-2.5 px-3 text-center border border-white/20">Not Answered</th>
                    <th className="py-2.5 px-3 text-center border border-white/20">Marked for Review</th>
                    <th className="py-2.5 px-3 text-center border border-white/20">Not Visited</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sectionSummaryTableData.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50 text-slate-800 font-medium">
                      <td className="py-2.5 px-3 text-left border border-slate-200 font-semibold">{row.name}</td>
                      <td className="py-2.5 px-3 text-center border border-slate-200">{row.questionCount}</td>
                      <td className="py-2.5 px-3 text-center border border-slate-200 font-semibold text-emerald-700">{row.answered}</td>
                      <td className="py-2.5 px-3 text-center border border-slate-200 font-semibold text-rose-600">{row.notAnswered}</td>
                      <td className="py-2.5 px-3 text-center border border-slate-200 font-semibold text-purple-700">{row.markedForReview}</td>
                      <td className="py-2.5 px-3 text-center border border-slate-200 text-slate-600">{row.notVisited}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions Row: Close and Submit */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="px-6 py-1.5 bg-[#90a4ae] hover:bg-[#78909c] text-white font-bold text-xs sm:text-sm rounded shadow-xs cursor-pointer transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleFinalSubmit}
                disabled={submitting}
                className="px-6 py-1.5 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-xs sm:text-sm rounded shadow-xs cursor-pointer transition-colors flex items-center gap-1.5 min-w-[80px] justify-center"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                <span>Submit</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reached Last Question of Exam Loop Confirmation Dialog (Official Testbook Screen - Image 2) */}
      {showLastQuestionLoopModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
            <div className="p-6">
              <p className="text-sm sm:text-base font-medium text-slate-800 leading-relaxed">
                You have reached the last question of the exam. Do you want to go to the first question ?
              </p>
            </div>
            <div className="px-6 pb-4 pt-1 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLastQuestionLoopModal(false)}
                className="px-5 py-1.5 text-slate-700 hover:text-slate-900 font-semibold text-xs sm:text-sm rounded cursor-pointer transition"
              >
                No
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLastQuestionLoopModal(false);
                  goToQuestion(0, true);
                  if (availableSections.length > 0) {
                    setActiveSectionFilter(availableSections[0].name);
                    setCurrentSectionIndex(0);
                  }
                }}
                className="px-6 py-1.5 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-xs sm:text-sm rounded shadow-xs cursor-pointer transition-colors"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit / Return to Instructions Confirmation Modal */}
      {showExitConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-5 sm:p-6 max-w-sm sm:max-w-md w-full space-y-4 shadow-2xl text-center border border-slate-100">
            {/* Warning Icon Badge */}
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle size={24} strokeWidth={2.2} />
            </div>

            {/* Title & Explanation */}
            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                Cannot Return to Instructions
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Your examination has already started and the timer is running. Returning to the instructions page is restricted. Leaving this test window will automatically submit your assessment.
              </p>
            </div>

            {/* Current Session Summary Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] font-medium">Answered</span>
                <span className="font-bold text-emerald-600 text-sm">{answeredCount}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-medium">Unanswered</span>
                <span className="font-bold text-rose-500 text-sm">{unattemptedCount}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-medium">Time Left</span>
                <span className="font-bold text-slate-800 text-sm font-mono">{formatTime(timeLeft)}</span>
              </div>
            </div>

            {/* Professional Alert Notice */}
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2.5 rounded-lg text-left leading-normal font-medium flex items-start gap-1.5">
              <AlertCircle size={14} className="text-amber-600 shrink-0 mt-0.5" />
              <span>
                To record your responses and view your scorecard, please complete your test or choose <strong>Submit &amp; Exit</strong>.
              </span>
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  setShowExitConfirmModal(false);
                  await handleFinalSubmit();
                }}
                disabled={submitting}
                className="w-full sm:w-auto px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 cursor-pointer transition flex items-center justify-center gap-1.5"
              >
                {submitting ? <Loader2 size={13} className="animate-spin" /> : null}
                <span>Submit &amp; Exit Test</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExitConfirmModal(false)}
                className="w-full sm:w-auto flex-1 px-5 py-2.5 bg-[#2271b1] hover:bg-[#135e96] text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs cursor-pointer transition flex items-center justify-center gap-1"
              >
                <ArrowRight size={14} className="rotate-180" />
                <span>Return to Test</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Required Enforced Modal */}
      {showFullscreenRequiredModal && hasStartedExam && !isTestSubmitted && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-sm sm:max-w-md w-full shadow-2xl text-center space-y-4 border border-slate-100">
            <div className="w-14 h-14 rounded-full bg-cyan-50 text-[#00bcd4] flex items-center justify-center mx-auto shadow-inner">
              <Maximize2 size={26} strokeWidth={2.3} />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Fullscreen Mode Required
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                This examination is fixed to fullscreen mode. To prevent distractions and uphold examination integrity, please return to fullscreen to resume your test.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  if (typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
                    document.documentElement.requestFullscreen().then(() => {
                      setShowFullscreenRequiredModal(false);
                    }).catch(() => {
                      setShowFullscreenRequiredModal(false);
                    });
                  } else {
                    setShowFullscreenRequiredModal(false);
                  }
                }}
                className="w-full py-3 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs cursor-pointer transition flex items-center justify-center gap-2"
              >
                <Maximize2 size={15} />
                <span>Resume in Fullscreen</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reload Warning & Auto-Submit Modal */}
      {showReloadWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-5 sm:p-6 max-w-sm sm:max-w-md w-full space-y-4 shadow-2xl text-center border border-slate-100">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle size={24} strokeWidth={2.2} />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                Warning: Reloading Will Submit Test
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Reloading or refreshing this page is restricted. Reloading will automatically submit your assessment and record your final responses.
              </p>
            </div>

            {/* Current Session Summary Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <span className="text-slate-400 block text-[10px] font-medium">Answered</span>
                <span className="font-bold text-emerald-600 text-sm">{answeredCount}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-medium">Unanswered</span>
                <span className="font-bold text-rose-500 text-sm">{unattemptedCount}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-medium">Time Left</span>
                <span className="font-bold text-slate-800 text-sm font-mono">{formatTime(timeLeft)}</span>
              </div>
            </div>

            <p className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 p-2.5 rounded-lg text-left leading-normal font-medium flex items-start gap-1.5">
              <AlertCircle size={14} className="text-rose-600 shrink-0 mt-0.5" />
              <span>
                To continue your examination without submitting, please click <strong>Return to Test</strong>.
              </span>
            </p>

            <div className="flex flex-col-reverse sm:flex-row items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={async () => {
                  setShowReloadWarningModal(false);
                  await handleFinalSubmit();
                }}
                disabled={submitting}
                className="w-full sm:w-auto px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 cursor-pointer transition flex items-center justify-center gap-1.5"
              >
                {submitting ? <Loader2 size={13} className="animate-spin" /> : null}
                <span>Submit &amp; Exit Test</span>
              </button>

              <button
                type="button"
                onClick={() => setShowReloadWarningModal(false)}
                className="w-full sm:w-auto flex-1 px-5 py-2.5 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs cursor-pointer transition flex items-center justify-center gap-1"
              >
                <span>Return to Test</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section Submit Confirmation Modal (Official Testbook CBT Summary Dialog) */}
      {showSectionSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-md shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            {/* Header: Centered Section Summary Title */}
            <div className="py-4 px-6 border-b border-slate-200 text-center">
              <h3 className="font-bold text-base sm:text-lg text-slate-800">
                Summary of {activeSecName || test?.sections?.[currentSectionIndex]?.name || 'Section'}
              </h3>
            </div>

            {/* Metrics Breakdown Rows */}
            <div className="divide-y divide-slate-100 px-6 sm:px-8 py-1 text-sm text-slate-700">
              {/* Row 1: Section Time Left with Dark Digital Boxes */}
              <div className="py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3 text-slate-600 font-medium">
                  <Clock size={19} className="text-slate-400 shrink-0" />
                  <span>Section Time Left:</span>
                </div>
                <div className="flex items-center gap-1 font-mono text-xs font-bold text-slate-800">
                  <span className="bg-[#64748b] text-white px-2 py-0.5 rounded shadow-2xs">{digitalTime.hrs}</span>
                  <span className="text-slate-500 font-bold">:</span>
                  <span className="bg-[#64748b] text-white px-2 py-0.5 rounded shadow-2xs">{digitalTime.mins}</span>
                  <span className="text-slate-500 font-bold">:</span>
                  <span className="bg-[#64748b] text-white px-2 py-0.5 rounded shadow-2xs">{digitalTime.secs}</span>
                </div>
              </div>

              {/* Row 2: Attempted Count */}
              <div className="py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3 text-slate-600 font-medium">
                  <CheckCircle2 size={19} className="text-slate-400 shrink-0" />
                  <span>Attempted</span>
                </div>
                <span className="font-semibold text-slate-800 text-sm">{secAttemptedCount}</span>
              </div>

              {/* Row 3: Unattempted Count */}
              <div className="py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3 text-slate-600 font-medium">
                  <MinusCircle size={19} className="text-slate-400 shrink-0" />
                  <span>Unattempted</span>
                </div>
                <span className="font-semibold text-slate-800 text-sm">{secUnattemptedCount}</span>
              </div>

              {/* Row 4: Marked Count */}
              <div className="py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3 text-slate-600 font-medium">
                  <Bookmark size={19} className="text-slate-400 shrink-0" />
                  <span>Marked</span>
                </div>
                <span className="font-semibold text-slate-800 text-sm">{secMarkedCount}</span>
              </div>
            </div>

            {/* Bottom Actions Row */}
            <div className="px-6 sm:px-8 py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-white">
              <p className="font-bold text-slate-800 text-sm text-left">
                Are you sure you want to submit this section?
              </p>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowSectionSubmitConfirm(false);
                    handleAdvanceSection();
                  }}
                  className="px-6 py-1.5 bg-[#00bcd4] hover:bg-[#00acc1] text-white font-bold text-sm rounded shadow-xs cursor-pointer transition-colors min-w-[70px]"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setShowSectionSubmitConfirm(false)}
                  className="px-6 py-1.5 bg-[#b0bec5] hover:bg-[#90a4ae] text-white font-bold text-sm rounded shadow-xs cursor-pointer transition-colors min-w-[70px]"
                >
                  No
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
