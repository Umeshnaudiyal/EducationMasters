'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { TypingTestModal, MockTestModal } from '@/components/Modals';
import { useAuthModal } from '@/context/AuthModalContext';
import { useToast } from '@/context/ToastContext';
import {
  RotateCcw,
  ArrowLeft,
  Clock,
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  Share2,
  Flame,
  Volume2,
  VolumeX,
  Play,
  Layers,
  Zap,
  Globe,
  Sliders,
  Maximize,
  Minimize,
  Lock,
  UserPlus,
  LogIn,
  Target,
  TrendingUp,
  BarChart2,
  Camera,
  Download,
  Copy,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';

const WhatsAppIcon = ({ size = 16, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    className={`shrink-0 ${className}`}
  >
    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.225 8.225 0 012.41 5.83c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.196 8.196 0 01-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.66c-.19.53-1.06 1.04-1.46 1.1-.38.07-.86.1-2.49-.58-1.97-.82-3.23-2.83-3.33-2.96-.1-.14-.8-1.07-.8-2.04s.51-1.45.69-1.65c.19-.19.41-.24.55-.24.14 0 .28 0 .4.01.13.01.3.05.47.45.17.41.6 1.45.65 1.55.05.1.09.22.02.35-.07.14-.11.22-.21.35-.11.12-.23.28-.33.37-.11.11-.23.23-.1.45.13.22.58.96 1.25 1.56.86.77 1.59 1.01 1.81 1.12.22.11.35.1.48-.05.14-.14.58-.68.74-.91.16-.23.32-.19.53-.11.22.08 1.39.66 1.63.78.24.12.4.18.46.28.06.1.06.6-.13 1.13z" />
  </svg>
);

// 6 DIVERSE WORD BANKS / CATEGORIES
const WORD_BANKS = {
  general: [
    "the", "be", "of", "and", "a", "to", "in", "he", "have", "it",
    "that", "for", "they", "with", "as", "not", "on", "she", "at", "by",
    "this", "we", "you", "do", "but", "from", "or", "which", "one", "would",
    "all", "will", "there", "say", "who", "make", "when", "can", "more", "if",
    "no", "man", "out", "other", "so", "what", "time", "up", "go", "about",
    "than", "into", "could", "state", "only", "new", "year", "some", "take", "come",
    "these", "know", "see", "use", "get", "like", "then", "first", "any", "work",
    "now", "may", "such", "give", "over", "think", "most", "even", "find", "day",
    "also", "after", "way", "many", "must", "look", "before", "great", "back", "through",
    "long", "where", "much", "should", "well", "people", "down", "own", "just", "because",
    "good", "each", "those", "feel", "seem", "how", "high", "too", "place", "little",
    "world", "very", "still", "nation", "hand", "old", "life", "tell", "write", "become",
    "here", "show", "house", "both", "between", "need", "mean", "call", "develop", "under",
    "last", "right", "move", "thing", "general", "school", "never", "same", "another", "begin",
    "while", "number", "part", "turn", "real", "leave", "might", "want", "point", "form",
    "off", "child", "few", "small", "since", "against", "ask", "late", "home", "interest",
    "large", "person", "end", "open", "public", "follow", "during", "present", "without", "again"
  ],
  ssc: [
    "Government examinations evaluate typing accuracy and speed for clerical, secretarial, and assistant grade posts.",
    "Staff Selection Commission CGL and CHSL typing test requires candidates to achieve thirty-five words per minute in English.",
    "Precision and speed are equally essential for qualifying government competitive typing benchmarks across India.",
    "India Railway Recruitment Board NTPC typing test assesses candidate speed under timed environment with strict standards.",
    "Candidates preparing for clerical grade examinations must practice proper finger placement on standard QWERTY keyboards.",
    "Speed typing tests measure words per minute calculation based on standard five character word length formulas."
  ],
  tech: [
    "algorithm", "bandwidth", "compiler", "database", "encryption", "framework", "hardware", "interface",
    "javascript", "kernel", "logic", "memory", "network", "operating", "protocol", "quantum",
    "repository", "software", "terminal", "utility", "virtual", "webmaster", "xml", "yield",
    "cybersecurity", "cloud", "artificial", "intelligence", "neural", "computation", "server", "microservice"
  ],
  polity: [
    "constitution", "democracy", "parliament", "judiciary", "sovereignty", "preamble", "republic", "legislature",
    "fundamental", "rights", "duties", "directive", "principles", "amendment", "governor", "president",
    "federation", "secularism", "franchise", "cabinet", "bureaucracy", "electoral", "jurisdiction", "statute"
  ],
  current_affairs: [
    "economy", "inflation", "sustainability", "diplomacy", "infrastructure", "renewable", "summit", "bilateral",
    "biosphere", "demographics", "monetary", "fiscal", "stimulus", "exports", "logistics", "semiconductor",
    "geopolitics", "monsoon", "urbanization", "digitization", "innovation", "satellite", "gdp", "trade"
  ],
  quotes: [
    "Education is the most powerful weapon which you can use to change the world.",
    "The mind is not a vessel to be filled, but a fire to be kindled.",
    "Success is no accident. It is hard work, perseverance, learning, studying, and sacrifice.",
    "Strive for continuous improvement instead of perfection in your typing journey.",
    "Focus on accuracy first and speed will follow naturally through muscle memory."
  ]
};

const PUNCTUATIONS = [".", ",", "!", "?", ";", ":", "-"];
const NUMBERS = ["12", "45", "99", "2026", "35", "100", "7", "88", "150", "2024"];

const CATEGORY_LABELS = {
  general: 'General English',
  ssc: 'SSC CGL / Railway',
  tech: 'Tech & Code',
  polity: 'Polity & Admin',
  current_affairs: 'Current Affairs',
  quotes: 'Famous Quotes',
};

const getSpeedRating = (wpm) => {
  if (wpm >= 90) return { label: 'Master Typist', color: 'text-purple-700 bg-purple-50 border-purple-200' };
  if (wpm >= 70) return { label: 'Advanced Typist', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' };
  if (wpm >= 50) return { label: 'Fast Professional', color: 'text-blue-700 bg-blue-50 border-blue-200' };
  if (wpm >= 35) return { label: 'SSC Qualified', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  if (wpm >= 25) return { label: 'Intermediate', color: 'text-amber-700 bg-amber-50 border-amber-200' };
  return { label: 'Beginner', color: 'text-rose-700 bg-rose-50 border-rose-200' };
};

// Helper to generate a batch of randomized words
const generateWordBatch = (
  count = 120,
  bankKey = 'general',
  includePunctuation = false,
  includeNumbers = false
) => {
  const source = WORD_BANKS[bankKey] || WORD_BANKS.general;
  let generated = [];

  if (bankKey === 'ssc' || bankKey === 'quotes') {
    while (generated.length < count) {
      const sentence = source[Math.floor(Math.random() * source.length)];
      const sentenceWords = sentence.split(' ');
      generated.push(...sentenceWords);
    }
  } else {
    for (let i = 0; i < count; i++) {
      let word = source[Math.floor(Math.random() * source.length)];
      if (includePunctuation && Math.random() < 0.25) {
        const p = PUNCTUATIONS[Math.floor(Math.random() * PUNCTUATIONS.length)];
        word += p;
      }
      if (includeNumbers && Math.random() < 0.2) {
        const num = NUMBERS[Math.floor(Math.random() * NUMBERS.length)];
        word = num;
      }
      generated.push(word);
    }
  }
  return generated;
};

const drawRoundedRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const createScorecardImage = ({
  netWpm,
  accuracy,
  rawWpm,
  consistency,
  correctCharsCount,
  errorCharsCount,
  extraCharsCount,
  missedCharsCount,
  correctWordsCount,
  incorrectWordsCount,
  actualTimeTaken,
  categoryLabel,
  modeLabel,
  isSscQualified,
  speedRatingLabel,
}) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Background
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 675);
  bgGrad.addColorStop(0, '#0a0f1d');
  bgGrad.addColorStop(0.5, '#0f172a');
  bgGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 675);

  // Ambient glows
  const glow1 = ctx.createRadialGradient(220, 160, 10, 220, 160, 420);
  glow1.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
  glow1.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 1200, 675);

  const glow2 = ctx.createRadialGradient(950, 160, 10, 950, 160, 420);
  glow2.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
  glow2.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 1200, 675);

  // Outer border
  drawRoundedRect(ctx, 24, 24, 1152, 627, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 2. Header
  // Logo pill
  drawRoundedRect(ctx, 50, 46, 38, 38, 10);
  const logoGrad = ctx.createLinearGradient(50, 46, 88, 84);
  logoGrad.addColorStop(0, '#f59e0b');
  logoGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = logoGrad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('EM', 56, 73);

  // Brand title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('Education Masters', 100, 68);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
  ctx.fillText('OFFICIAL TYPING SPEED BENCHMARK SCORECARD', 102, 85);

  // Right Header Info Chips
  const dateStr = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  drawRoundedRect(ctx, 840, 48, 310, 36, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${dateStr} • ${categoryLabel} • ${modeLabel}`, 854, 71);

  // 3. Four Metric Cards Row
  const totalChars = correctCharsCount + errorCharsCount + extraCharsCount;
  const strokeRate = Math.round((totalChars / (actualTimeTaken || 1)) * 10) / 10;

  // Card 1: Net WPM
  drawRoundedRect(ctx, 50, 110, 260, 160, 18);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('⚡ NET SPEED', 70, 138);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '900 58px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(String(netWpm), 70, 204);

  ctx.fillStyle = '#d97706';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('WPM', 70 + ctx.measureText(String(netWpm)).width + 8, 194);

  // Rating pill
  drawRoundedRect(ctx, 70, 224, 180, 26, 8);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
  ctx.fillText(speedRatingLabel, 80, 241);

  // Card 2: Accuracy
  drawRoundedRect(ctx, 330, 110, 260, 160, 18);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('🎯 ACCURACY', 350, 138);

  ctx.fillStyle = '#10b981';
  ctx.font = '900 58px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${accuracy}%`, 350, 204);

  ctx.fillStyle = '#6ee7b7';
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${correctCharsCount} of ${totalChars} clean keystrokes`, 350, 241);

  // Card 3: Raw WPM
  drawRoundedRect(ctx, 610, 110, 260, 160, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('📈 RAW SPEED', 630, 138);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 58px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(String(rawWpm), 630, 204);

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('WPM', 630 + ctx.measureText(String(rawWpm)).width + 8, 194);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${strokeRate} keystrokes / second`, 630, 241);

  // Card 4: Consistency
  drawRoundedRect(ctx, 890, 110, 260, 160, 18);
  ctx.fillStyle = 'rgba(99, 102, 241, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#a5b4fc';
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  ctx.fillText('📊 CONSISTENCY', 910, 138);

  ctx.fillStyle = '#818cf8';
  ctx.font = '900 58px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${consistency}%`, 910, 204);

  ctx.fillStyle = '#c7d2fe';
  ctx.font = '12px system-ui, -apple-system, sans-serif';
  ctx.fillText(consistency >= 85 ? 'Very Smooth Rhythm' : 'Variable Typing Rhythm', 910, 241);

  // 4. Govt Exam Benchmark Card
  drawRoundedRect(ctx, 50, 290, 1100, 110, 18);
  if (isSscQualified) {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('🎉 QUALIFIED FOR SSC CGL & RRB NTPC BENCHMARK', 76, 326);

    ctx.fillStyle = '#a7f3d0';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Your verified net speed of ${netWpm} WPM and ${accuracy}% accuracy exceeds the official government exam qualification threshold (35 WPM @ 95% Acc).`,
      76,
      352
    );

    // Full progress bar
    drawRoundedRect(ctx, 76, 368, 1048, 12, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    drawRoundedRect(ctx, 76, 368, 1048, 12, 6);
    ctx.fillStyle = '#10b981';
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('🎯 PRACTICE NEEDED FOR SSC CGL BENCHMARK (35 WPM @ 95% ACC)', 76, 326);

    const diffWpm = Math.max(0, 35 - netWpm);
    ctx.fillStyle = '#fde68a';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Current score: ${netWpm} WPM with ${accuracy}% accuracy. You need ${diffWpm} more WPM to qualify for SSC CGL & Railway exams.`,
      76,
      352
    );

    // Progress bar
    drawRoundedRect(ctx, 76, 368, 1048, 12, 6);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();

    const pct = Math.min(1, Math.max(0.04, netWpm / 35));
    drawRoundedRect(ctx, 76, 368, Math.round(1048 * pct), 12, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
  }

  // 5. Diagnostics Grid
  drawRoundedRect(ctx, 50, 420, 1100, 125, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const cols = [
    { label: 'CORRECT CHARS', val: correctCharsCount, color: '#34d399' },
    { label: 'INCORRECT CHARS', val: errorCharsCount, color: '#f87171' },
    { label: 'EXTRA CHARS', val: extraCharsCount, color: '#fbbf24' },
    { label: 'MISSED CHARS', val: missedCharsCount, color: '#94a3b8' },
    { label: 'RIGHT WORDS', val: correctWordsCount, color: '#34d399' },
    { label: 'WRONG WORDS', val: incorrectWordsCount, color: '#f87171' },
  ];

  const colWidth = 1100 / cols.length;
  cols.forEach((col, idx) => {
    const cx = 50 + idx * colWidth;
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 10px system-ui, -apple-system, sans-serif';
    ctx.fillText(col.label, cx + 18, 458);

    ctx.fillStyle = col.color;
    ctx.font = 'bold 36px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(String(col.val), cx + 18, 502);

    if (idx < cols.length - 1) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + colWidth, 440);
      ctx.lineTo(cx + colWidth, 520);
      ctx.stroke();
    }
  });

  // 6. Footer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(50, 570);
  ctx.lineTo(1150, 570);
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = '13px system-ui, -apple-system, sans-serif';
  ctx.fillText('Verified Typing Speed Benchmark • Education Masters India', 50, 608);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 15px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('educationmasters.in/typing-test', 870, 608);

  return canvas;
};

export default function TypingTestPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { openAuthModal } = useAuthModal();
  const { showToast } = useToast();
  const isAuthenticated = Boolean(session?.user);

  const handleBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  }, [router]);

  // Navigation Modals
  const [isTypingModalOpen, setIsTypingModalOpen] = useState(false);
  const [isMockModalOpen, setIsMockModalOpen] = useState(false);

  // Full Screen Feature State
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Options
  const [mode, setMode] = useState('time'); // 'time' | 'words'
  const [categoryBank, setCategoryBank] = useState('general');
  const [duration, setDuration] = useState(30); // 15, 30, 60, 120
  const [wordCountOption, setWordCountOption] = useState(25); // 10, 25, 50, 100
  const [includePunctuation, setIncludePunctuation] = useState(false);
  const [includeNumbers, setIncludeNumbers] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Engine State
  const [words, setWords] = useState(() => generateWordBatch(180, 'general', false, false));
  const [userInput, setUserInput] = useState('');
  const [currWordIdx, setCurrWordIdx] = useState(0);
  const [status, setStatus] = useState('idle'); // 'idle' | 'typing' | 'finished'

  // Typed words history (stores each completed word to accurately mark incorrect words in RED)
  const [typedHistory, setTypedHistory] = useState([]);
  const [correctWordsCount, setCorrectWordsCount] = useState(0);
  const [incorrectWordsCount, setIncorrectWordsCount] = useState(0);

  const [timeLeft, setTimeLeft] = useState(30);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Real-time tracking history for graph
  const [historyData, setHistoryData] = useState([]);
  const [hoveredGraphPoint, setHoveredGraphPoint] = useState(null);

  // Scorecard Snapshot & Share State
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [capturedShot, setCapturedShot] = useState(null); // { dataUrl, blob }
  const [isShutterFlashing, setIsShutterFlashing] = useState(false);
  const [isImageCopied, setIsImageCopied] = useState(false);

  // Detailed Character Breakdown
  const [correctCharsCount, setCorrectCharsCount] = useState(0);
  const [errorCharsCount, setErrorCharsCount] = useState(0);
  const [extraCharsCount, setExtraCharsCount] = useState(0);
  const [missedCharsCount, setMissedCharsCount] = useState(0);

  // Smooth vertical scrolling line offset
  const [lineTranslateY, setLineTranslateY] = useState(0);

  const inputRef = useRef(null);
  const wordsContainerRef = useRef(null);
  const activeWordRef = useRef(null);
  const timerRef = useRef(null);
  const lastPromptTimeRef = useRef(0);

  // Registration prompt handler
  const promptRegistration = useCallback(() => {
    const now = Date.now();
    if (now - lastPromptTimeRef.current < 2000) return;
    lastPromptTimeRef.current = now;

    openAuthModal({
      mode: 'register',
      mandatory: true,
      title: '🔐 Free Registration Required',
      subtitle: 'Please create a free student account or sign in to start your typing test and access live WPM analytics.',
    });
    showToast({
      type: 'info',
      title: 'Registration Required',
      message: 'Please create a free account or sign in to start typing.',
      duration: 5000,
    });
  }, [openAuthModal, showToast]);

  // Toggle Full Screen Functionality
  const toggleFullscreen = useCallback(() => {
    if (!isFullscreen) {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(() => { });
      } else if (elem.webkitRequestFullscreen) {
        elem.webkitRequestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      setIsFullscreen(false);
    }
  }, [isFullscreen]);

  // Sync state if user presses browser native Esc/F11 for fullscreen
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      setIsFullscreen(isFs);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Mechanical Key Sound Effect
  const playClickSound = useCallback((isError = false) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isError ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(isError ? 180 : 560, ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch {
      // ignore audio context restrictions
    }
  }, [soundEnabled]);

  const startTimeRef = useRef(null);
  const statsRef = useRef({ correct: 0, error: 0, extra: 0 });

  // Sync statsRef for graph logging without triggering timer restarts
  useEffect(() => {
    statsRef.current = {
      correct: correctCharsCount,
      error: errorCharsCount,
      extra: extraCharsCount,
    };
  }, [correctCharsCount, errorCharsCount, extraCharsCount]);

  // Reset Test
  const resetTest = useCallback((overrides = {}) => {
    if (timerRef.current) clearInterval(timerRef.current);
    startTimeRef.current = null;
    setStatus('idle');
    setUserInput('');
    setCurrWordIdx(0);
    const targetDuration = overrides.duration ?? duration;
    const targetBank = overrides.categoryBank ?? categoryBank;
    const targetPunct = overrides.includePunctuation ?? includePunctuation;
    const targetNums = overrides.includeNumbers ?? includeNumbers;

    setTimeLeft(targetDuration);
    setElapsedSeconds(0);
    setHistoryData([]);
    setCorrectCharsCount(0);
    setErrorCharsCount(0);
    setExtraCharsCount(0);
    setMissedCharsCount(0);
    setTypedHistory([]);
    setCorrectWordsCount(0);
    setIncorrectWordsCount(0);
    setHoveredGraphPoint(null);
    setLineTranslateY(0);

    const initialBatch = generateWordBatch(180, targetBank, targetPunct, targetNums);
    setWords(initialBatch);

    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 50);
  }, [duration, categoryBank, includePunctuation, includeNumbers]);

  // Smooth line scrolling offset monitor
  useEffect(() => {
    if (activeWordRef.current && wordsContainerRef.current) {
      const activeTop = activeWordRef.current.offsetTop;
      if (activeTop > 45) {
        setLineTranslateY(-(activeTop - 30));
      } else {
        setLineTranslateY(0);
      }
    }
  }, [currWordIdx]);

  // Rock-Solid Continuous Timer & Performance Logger
  useEffect(() => {
    if (status === 'typing') {
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
      }

      timerRef.current = setInterval(() => {
        if (!startTimeRef.current) return;
        const elapsedSec = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setElapsedSeconds(elapsedSec);

        const { correct, error, extra } = statsRef.current;
        const totalTyped = correct + error + extra;
        const timeInMin = Math.max(0.01, elapsedSec / 60);
        const currentWpm = Math.round(correct / 5 / timeInMin) || 0;
        const currentRawWpm = Math.round(totalTyped / 5 / timeInMin) || 0;

        setHistoryData((prev) => {
          if (prev.length > 0 && prev[prev.length - 1].sec === elapsedSec) {
            return prev;
          }
          return [
            ...prev,
            {
              sec: elapsedSec,
              wpm: currentWpm,
              rawWpm: currentRawWpm,
              errors: error,
            },
          ];
        });

        if (mode === 'time') {
          const remaining = Math.max(0, duration - elapsedSec);
          setTimeLeft(remaining);
          if (remaining <= 0) {
            clearInterval(timerRef.current);
            setStatus('finished');
          }
        }
      }, 200);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, mode, duration]);

  // Keyboard listener: Tab to restart, Esc for fullscreen, auto-start timer on first keypress
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Tab' || (e.key === 'Enter' && status === 'finished')) {
        e.preventDefault();
        resetTest();
        return;
      }

      if (e.key === 'Escape' && isFullscreen) {
        toggleFullscreen();
        return;
      }

      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (status === 'finished') return;

      // 🔐 Check registration requirement before starting typing
      if (!isAuthenticated) {
        if (e.key.length === 1 || e.key === ' ' || e.key === 'Backspace') {
          e.preventDefault();
          promptRegistration();
        }
        return;
      }

      // Auto-focus input if not in a control button/input
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag !== 'input' && activeTag !== 'button' && activeTag !== 'select') {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }

      // Immediately start timer on first keypress
      if (status === 'idle' && (e.key.length === 1 || e.key === 'Backspace')) {
        setStatus('typing');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, isFullscreen, isAuthenticated, promptRegistration, resetTest, toggleFullscreen]);

  // Handle Input Typing
  const handleInputChange = (e) => {
    if (!isAuthenticated) {
      promptRegistration();
      return;
    }

    const value = e.target.value;
    setUserInput(value);

    // Immediately start timer on first character
    if (status === 'idle' && value.length > 0) {
      setStatus('typing');
    }

    if (status === 'finished') return;

    // Prevent accidental leading space or space-only skips
    if (value === ' ') {
      setUserInput('');
      return;
    }

    if (value.endsWith(' ')) {
      const typedWord = value.slice(0, -1).trim();
      if (!typedWord) {
        setUserInput('');
        return;
      }
      const targetWord = words[currWordIdx] || '';

      let wordCorrect = 0;
      let wordError = 0;

      for (let i = 0; i < targetWord.length; i++) {
        if (i < typedWord.length) {
          if (typedWord[i] === targetWord[i]) {
            wordCorrect++;
          } else {
            wordError++;
          }
        } else {
          setMissedCharsCount((m) => m + 1);
        }
      }

      const extraCharsCountForWord =
        typedWord.length > targetWord.length ? typedWord.length - targetWord.length : 0;
      if (extraCharsCountForWord > 0) {
        setExtraCharsCount((ex) => ex + extraCharsCountForWord);
      }

      const isWordFullyCorrect = typedWord === targetWord;

      // Save to typedHistory so incorrect words are marked in RED and right words in green!
      setTypedHistory((prev) => [
        ...prev,
        {
          typed: typedWord,
          target: targetWord,
          isCorrect: isWordFullyCorrect,
          extraChars: extraCharsCountForWord,
        },
      ]);

      if (isWordFullyCorrect) {
        setCorrectWordsCount((c) => c + 1);
      } else {
        setIncorrectWordsCount((inc) => inc + 1);
      }

      setCorrectCharsCount((c) => c + wordCorrect + (isWordFullyCorrect ? 1 : 0));
      setErrorCharsCount((e) => e + wordError);

      playClickSound(wordError > 0);

      if (mode === 'words' && currWordIdx + 1 >= wordCountOption) {
        setStatus('finished');
        if (timerRef.current) clearInterval(timerRef.current);
      } else {
        if (currWordIdx + 15 >= words.length) {
          const newWords = generateWordBatch(
            100,
            categoryBank,
            includePunctuation,
            includeNumbers
          );
          setWords((prev) => [...prev, ...newWords]);
        }
        setCurrWordIdx((idx) => idx + 1);
        setUserInput('');
      }
    } else {
      const targetWord = words[currWordIdx] || '';
      const isError =
        value.length > 0 && targetWord[value.length - 1] !== value[value.length - 1];
      playClickSound(isError);
    }
  };

  // Metrics Calculation
  const actualTimeTaken = mode === 'time' ? duration : Math.max(1, elapsedSeconds);
  const finalTimeMin = Math.max(0.01, actualTimeTaken / 60);
  const totalTypedCharacters = correctCharsCount + errorCharsCount + extraCharsCount;
  const netWpm = Math.max(0, Math.round(correctCharsCount / 5 / finalTimeMin));
  const rawWpm = Math.max(0, Math.round(totalTypedCharacters / 5 / finalTimeMin));
  const accuracy =
    totalTypedCharacters > 0
      ? Math.min(100, Math.round((correctCharsCount / totalTypedCharacters) * 100))
      : 100;
  const consistency = useMemo(() => {
    if (historyData.length < 2) return 95;
    const wpms = historyData.map((d) => d.wpm);
    const mean = wpms.reduce((a, b) => a + b, 0) / wpms.length;
    if (mean === 0) return 100;
    const variance = wpms.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / wpms.length;
    const stdDev = Math.sqrt(variance);
    return Math.max(50, Math.min(100, Math.round(100 - (stdDev / mean) * 50)));
  }, [historyData]);

  const isSscQualified = netWpm >= 35 && accuracy >= 95;
  const speedRating = useMemo(() => getSpeedRating(netWpm), [netWpm]);

  // Capture Scorecard Shot & Trigger Sharing
  const handleCaptureAndShare = useCallback(() => {
    // 1. Shutter flash effect & sound
    setIsShutterFlashing(true);
    playClickSound(false);
    setTimeout(() => setIsShutterFlashing(false), 220);

    // 2. Generate HD Scorecard on Canvas
    const canvas = createScorecardImage({
      netWpm,
      accuracy,
      rawWpm,
      consistency,
      correctCharsCount,
      errorCharsCount,
      extraCharsCount,
      missedCharsCount,
      correctWordsCount,
      incorrectWordsCount,
      actualTimeTaken,
      categoryLabel: CATEGORY_LABELS[categoryBank] || 'General English',
      modeLabel: mode === 'time' ? `${duration}s Limit` : `${wordCountOption} Words`,
      isSscQualified,
      speedRatingLabel: speedRating.label,
    });

    if (!canvas) {
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Could not generate scorecard shot.',
      });
      return;
    }

    const dataUrl = canvas.toDataURL('image/png');
    canvas.toBlob((blob) => {
      setCapturedShot({ dataUrl, blob });
      setIsShareModalOpen(true);
      showToast({
        type: 'success',
        title: '📸 Shot Captured!',
        message: 'Your typing scorecard shot is ready to share.',
      });

      // Attempt native file share if supported
      if (blob && typeof navigator !== 'undefined' && navigator.canShare) {
        const file = new File([blob], `typing-score-${netWpm}wpm.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          navigator
            .share({
              title: 'Education Masters Typing Scorecard',
              text: `🎯 I achieved ${netWpm} WPM with ${accuracy}% accuracy on Education Masters Typing Benchmark! Test yours at https://educationmasters.in/typing-test`,
              files: [file],
            })
            .catch(() => {});
        }
      }
    }, 'image/png');
  }, [
    netWpm,
    accuracy,
    rawWpm,
    consistency,
    correctCharsCount,
    errorCharsCount,
    extraCharsCount,
    missedCharsCount,
    correctWordsCount,
    incorrectWordsCount,
    actualTimeTaken,
    categoryBank,
    mode,
    duration,
    wordCountOption,
    isSscQualified,
    speedRating,
    showToast,
    playClickSound,
  ]);

  const handleDownloadShot = useCallback(() => {
    if (!capturedShot?.dataUrl) return;
    const a = document.createElement('a');
    a.href = capturedShot.dataUrl;
    a.download = `education-masters-typing-score-${netWpm}wpm.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    showToast({
      type: 'success',
      title: 'Downloaded!',
      message: 'Scorecard image saved to downloads.',
    });
  }, [capturedShot, netWpm, showToast]);

  const handleCopyShotImage = useCallback(async () => {
    if (!capturedShot?.blob) return;
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': capturedShot.blob }),
        ]);
        setIsImageCopied(true);
        setTimeout(() => setIsImageCopied(false), 2000);
        showToast({
          type: 'success',
          title: 'Image Copied!',
          message: 'Scorecard image copied to clipboard. Press Ctrl+V in WhatsApp, Discord, or Twitter to paste!',
        });
        return;
      }
    } catch {
      // Fallback below
    }

    // Fallback: Copy formatted text
    navigator.clipboard.writeText(
      `🎯 I achieved ${netWpm} WPM with ${accuracy}% accuracy on Education Masters Typing Benchmark! 🏆\n${
        isSscQualified ? '✅ Qualified for SSC CGL & RRB NTPC Benchmark!\n' : ''
      }Test your typing speed at https://educationmasters.in/typing-test`
    );
    showToast({
      type: 'info',
      title: 'Text Copied!',
      message: 'Direct image copying restricted; score text copied instead.',
    });
  }, [capturedShot, netWpm, accuracy, isSscQualified, showToast]);

  const handleShareWhatsApp = useCallback(() => {
    const text = encodeURIComponent(
      `🎯 I achieved *${netWpm} WPM* with *${accuracy}% accuracy* on Education Masters Typing Benchmark! 🏆\n${
        isSscQualified ? '✅ Qualified for SSC CGL & RRB NTPC Benchmark!\n' : ''
      }Check your typing speed at: https://educationmasters.in/typing-test`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  }, [netWpm, accuracy, isSscQualified]);

  const handleNativeOrTextShare = useCallback(async () => {
    const shareText = `🎯 I achieved ${netWpm} WPM with ${accuracy}% accuracy on Education Masters Typing Benchmark! 🏆\n${
      isSscQualified ? '✅ Qualified for SSC CGL & RRB NTPC Benchmark!\n' : ''
    }Check your typing speed at: https://educationmasters.in/typing-test`;

    if (capturedShot?.blob && typeof navigator !== 'undefined' && navigator.canShare) {
      try {
        const file = new File([capturedShot.blob], `typing-score-${netWpm}wpm.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Education Masters Typing Scorecard',
            text: shareText,
            files: [file],
          });
          return;
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Education Masters Typing Scorecard',
          text: shareText,
          url: 'https://educationmasters.in/typing-test',
        });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    navigator.clipboard.writeText(shareText);
    showToast({
      type: 'success',
      title: 'Copied!',
      message: 'Score text copied to clipboard.',
    });
  }, [capturedShot, netWpm, accuracy, isSscQualified, showToast]);

  return (
    <div
      className={`min-h-screen bg-[#fafbfc] text-slate-800 flex flex-col font-sans selection:bg-amber-100 selection:text-amber-900 ${isFullscreen ? 'fixed inset-0 z-[9999] overflow-y-auto p-4 sm:p-8' : ''
        }`}
    >
      {/* 1. Header Navigation - Hidden in Full Screen Mode for Pure Immersion */}
      {!isFullscreen && (
        <Header onOpenTypingModal={() => setIsTypingModalOpen(true)} />
      )}

      {/* VIEWPORT CONTAINER */}
      <main
        className={`w-full flex-1 flex flex-col ${isFullscreen
          ? 'max-w-8xl mx-auto py-2'
          : 'max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-6'
          }`}
      >
        {/* Top Control Toolbar */}
        {status !== 'finished' && (
          <div className="w-full bg-slate-100/70 p-2 sm:p-2.5 rounded-2xl mb-4 sm:mb-6 flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-300">
            {/* Left Controls: Back + Category Selector Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-2xs transition active:scale-95 cursor-pointer"
                title="Go Back"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <div className="h-4 w-px bg-slate-300 hidden sm:block" />

              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 px-1">
                <Layers className="w-3 h-3 text-amber-500" />
                <span>CATEGORY:</span>
              </span>

              {[
                { id: 'general', label: 'General English' },
                { id: 'ssc', label: 'SSC CGL / Railway' },
                { id: 'tech', label: 'Tech & Code' },
                { id: 'polity', label: 'Polity & Admin' },
                { id: 'current_affairs', label: 'Current Affairs' },
                { id: 'quotes', label: 'Famous Quotes' },
              ].map((bank) => (
                <button
                  key={bank.id}
                  onClick={() => {
                    setCategoryBank(bank.id);
                    resetTest({ categoryBank: bank.id });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${categoryBank === bank.id
                    ? 'bg-amber-500 text-white font-bold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  {bank.label}
                </button>
              ))}
            </div>

            {/* Mode, Punctuation, Sound & Full Screen Controls */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => {
                  const next = !includePunctuation;
                  setIncludePunctuation(next);
                  resetTest({ includePunctuation: next });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${includePunctuation
                  ? 'bg-amber-500 text-white font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <span>@ punctuation</span>
              </button>

              <button
                onClick={() => {
                  const next = !includeNumbers;
                  setIncludeNumbers(next);
                  resetTest({ includeNumbers: next });
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${includeNumbers
                  ? 'bg-amber-500 text-white font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <span># numbers</span>
              </button>

              <div className="h-3.5 w-px bg-slate-300 mx-1" />

              <button
                onClick={() => {
                  setMode('time');
                  resetTest();
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] transition flex items-center gap-1 cursor-pointer ${mode === 'time'
                  ? 'bg-amber-500 text-white font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <Clock className="w-3 h-3" />
                <span>time</span>
              </button>

              <button
                onClick={() => {
                  setMode('words');
                  resetTest();
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] transition flex items-center gap-1 cursor-pointer ${mode === 'words'
                  ? 'bg-amber-500 text-white font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                <span>A words</span>
              </button>

              {mode === 'time' && (
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 pl-1">
                  {[15, 30, 60, 120].map((sec) => (
                    <button
                      key={sec}
                      onClick={() => {
                        setDuration(sec);
                        resetTest({ duration: sec });
                      }}
                      className={`px-2 py-0.5 rounded transition cursor-pointer ${duration === sec
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'hover:text-slate-900'
                        }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              )}

              {/* Sound Toggle */}
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-1.5 rounded-lg text-slate-500 hover:text-slate-900 transition cursor-pointer ${soundEnabled ? 'text-amber-600' : 'text-slate-400'
                  }`}
                title="Toggle Mechanical Key Sound"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>

              {/* 📺 Full Screen Feature Toggle */}
              <button
                onClick={toggleFullscreen}
                className={`p-1.5 rounded-lg text-slate-600 hover:text-slate-950 transition flex items-center gap-1 text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 shadow-2xs cursor-pointer ${isFullscreen ? 'text-amber-600 border-amber-300 bg-amber-50/50' : ''
                  }`}
                title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Enter Full Screen'}
              >
                {isFullscreen ? (
                  <Minimize className="w-3.5 h-3.5 text-amber-600" />
                ) : (
                  <Maximize className="w-3.5 h-3.5" />
                )}
                <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. Monkeytype Active Typing Canvas */}
        {status !== 'finished' ? (
          <div className="flex-1 flex flex-col justify-center my-2 w-full">
            {/* Live Timer Indicator */}
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-3">
                <span className="text-4xl sm:text-5xl font-black text-amber-500 font-mono tracking-tight">
                  {mode === 'time' ? timeLeft : elapsedSeconds}
                </span>
                <span className="text-[11px] uppercase font-bold tracking-wider text-slate-400">
                  {mode === 'time' ? 'seconds remaining' : 'seconds elapsed'}
                </span>
              </div>

              {status === 'typing' && (
                <div className="flex items-center gap-3 sm:gap-5 text-xs font-semibold text-slate-500">
                  <div>
                    <span className="text-slate-400 text-xs mr-1">Live WPM:</span>
                    <span className="text-amber-600 font-bold font-mono text-lg">{netWpm}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-xs mr-1">Accuracy:</span>
                    <span className="text-emerald-600 font-bold font-mono text-lg">
                      {accuracy}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400 text-xs mr-1">Right:</span>
                    <span className="text-emerald-600 font-bold font-mono text-lg">
                      {correctWordsCount}
                    </span>
                  </div>
                  {incorrectWordsCount > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400 text-xs mr-1">Wrong:</span>
                      <span className="text-red-500 font-bold font-mono text-lg">
                        {incorrectWordsCount}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* SLEEK FRAMELESS CANVAS WITH AUTH LOCK OVERLAY */}
            <div
              onClick={() => {
                if (!isAuthenticated) {
                  promptRegistration();
                  return;
                }
                inputRef.current && inputRef.current.focus();
              }}
              className={`w-full bg-white/80 border border-slate-200/60 rounded-2xl p-6 sm:p-8 cursor-text shadow-sm relative overflow-hidden flex flex-col justify-start transition-all duration-200 ${isFullscreen
                ? 'h-[360px] sm:h-[420px]'
                : 'h-[200px] sm:h-[220px]'
                }`}
            >
              {/* 🔐 REGISTRATION LOCK OVERLAY (Unauthenticated users must register first) */}
              {!isAuthenticated && (
                <div className="absolute inset-0 z-30 bg-slate-900/65 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500 mb-3 shadow-lg">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white mb-1.5 tracking-tight">
                    Free Registration Required to Start Typing Test
                  </h3>
                  <p className="text-xs text-slate-300 max-w-md mb-4 leading-relaxed">
                    Please create a free student account or sign in to practice typing tests, track real-time WPM analytics, and benchmark for SSC CGL &amp; Railway exam certifications.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openAuthModal({
                          mode: 'register',
                          mandatory: true,
                          title: '🔐 Free Registration Required',
                          subtitle:
                            'Create a free student account to practice typing tests and track your WPM performance.',
                        });
                      }}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Create Free Account</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openAuthModal({ mode: 'login' });
                      }}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Sign In</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Hidden Input Catching Keystrokes */}
              <input
                ref={inputRef}
                type="text"
                value={userInput}
                onChange={handleInputChange}
                disabled={!isAuthenticated}
                className="absolute inset-0 opacity-0 w-full h-full cursor-text z-10"
                autoFocus={isAuthenticated}
              />

              {/* SMOOTH SCROLLING WORDS CONTAINER */}
              <div
                ref={wordsContainerRef}
                style={{ transform: `translateY(${lineTranslateY}px)` }}
                className={`flex flex-wrap gap-x-3 gap-y-3.5 font-mono leading-relaxed select-none text-slate-400 transition-transform duration-300 ease-out ${isFullscreen ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                  }`}
              >
                {words.map((word, wordIdx) => {
                  const isCurrentWord = wordIdx === currWordIdx;
                  const isTypedWord = wordIdx < currWordIdx;
                  const pastWord = isTypedWord ? typedHistory[wordIdx] : null;

                  // 1. ALREADY TYPED WORDS: Marked in RED if misspelled/incorrect, and GREEN if typed right!
                  if (isTypedWord && pastWord) {
                    const isWordError = !pastWord.isCorrect;

                    return (
                      <div
                        key={wordIdx}
                        className={`relative flex items-center rounded px-1 transition-colors ${isWordError
                          ? 'text-red-600 font-bold border-b-2 border-red-500 bg-red-50/70'
                          : 'text-emerald-700 font-medium bg-emerald-50/30'
                          }`}
                      >
                        {word.split('').map((char, charIdx) => {
                          const typedChar = pastWord.typed[charIdx];
                          const isCharCorrect = typedChar === char;
                          const isCharMissing = charIdx >= pastWord.typed.length;

                          let charColor = 'text-emerald-700';
                          if (isWordError) {
                            if (isCharMissing) {
                              charColor = 'text-red-400 opacity-60 underline decoration-red-400';
                            } else if (!isCharCorrect) {
                              charColor = 'text-red-600 font-bold bg-red-100/90 rounded-xs px-0.5';
                            } else {
                              charColor = 'text-red-500';
                            }
                          }

                          return (
                            <span key={charIdx} className={`relative ${charColor}`}>
                              {char}
                            </span>
                          );
                        })}

                        {/* Extra characters typed in the past word */}
                        {pastWord.extraChars > 0 && (
                          <span className="text-red-700 font-bold bg-red-200/90 rounded-xs px-0.5 line-through">
                            {pastWord.typed.slice(word.length)}
                          </span>
                        )}
                      </div>
                    );
                  }

                  // 2. CURRENT ACTIVE WORD BEING TYPED
                  if (isCurrentWord) {
                    const isCurrentWordHasError = userInput
                      .split('')
                      .some((c, i) => i < word.length && c !== word[i]);

                    return (
                      <div
                        key={wordIdx}
                        ref={activeWordRef}
                        className={`relative flex items-center rounded px-1 transition-colors ${isCurrentWordHasError
                          ? 'bg-red-50/80 border-b border-red-300'
                          : 'bg-amber-50/70'
                          }`}
                      >
                        {word.split('').map((char, charIdx) => {
                          let charStyle = 'text-slate-400';

                          if (charIdx < userInput.length) {
                            if (userInput[charIdx] === char) {
                              charStyle = 'text-amber-600 font-bold';
                            } else {
                              charStyle =
                                'text-red-600 font-bold bg-red-100/90 rounded-xs px-0.5';
                            }
                          }

                          const isCaretHere = charIdx === userInput.length;

                          return (
                            <span key={charIdx} className={`relative ${charStyle}`}>
                              {isCaretHere && (
                                <span className="absolute -left-0.5 top-0.5 bottom-0.5 w-[2.5px] bg-amber-500 rounded-full animate-pulse" />
                              )}
                              {char}
                            </span>
                          );
                        })}

                        {/* Extra typed characters in active word */}
                        {userInput.length > word.length && (
                          <span className="text-red-600 font-bold bg-red-100/90 rounded-xs px-0.5 relative">
                            <span className="absolute -right-0.5 top-0.5 bottom-0.5 w-[2.5px] bg-amber-500 rounded-full animate-pulse" />
                            {userInput.slice(word.length)}
                          </span>
                        )}
                      </div>
                    );
                  }

                  // 3. UPCOMING UNTYPED WORDS
                  return (
                    <div
                      key={wordIdx}
                      className="relative flex items-center rounded px-0.5 text-slate-400 font-normal"
                    >
                      {word}
                    </div>
                  );
                })}
              </div>

              {/* Instructions Hint */}
              <div className="absolute bottom-2 left-0 right-0 text-center text-[11px] font-semibold text-slate-400 bg-gradient-to-t from-white via-white/80 to-transparent py-1 pointer-events-none">
                {isAuthenticated
                  ? 'Click canvas or press any key to focus and type'
                  : 'Register or sign in above to start typing'}
              </div>
            </div>

            {/* Active Canvas Action Controls */}
            <div className="flex flex-col items-center justify-center mt-5 gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetTest}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200/90 text-slate-700 hover:text-amber-600 hover:border-amber-400 hover:shadow-xs text-xs font-bold transition group cursor-pointer"
                  title="Restart Test (Tab + Enter)"
                >
                  <RotateCcw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-300" />
                  <span>Restart Test</span>
                </button>
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200/90 text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:shadow-xs text-xs font-semibold transition cursor-pointer"
                  title="Go Back"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                press{' '}
                <kbd className="px-1 py-0.5 bg-slate-200/80 rounded text-slate-700 font-bold">
                  tab
                </kbd>{' '}
                to restart {isFullscreen && '• esc to exit full screen'}
              </span>
            </div>
          </div>
        ) : (
          /* 3. RESULT SCREEN - ENHANCED, MODERN, PROFESSIONAL */
          <div className="w-full space-y-5 my-2 animate-in fade-in zoom-in-95 duration-300">
            {/* Top Navigation & Status Header */}
            <div className="w-full bg-white/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 hover:text-slate-900 text-xs font-bold transition active:scale-95 cursor-pointer shadow-2xs"
                  title="Back to Previous Page"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <div className="h-6 w-px bg-slate-200 hidden sm:block" />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      Typing Performance Summary
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200/80">
                      {CATEGORY_LABELS[categoryBank] || 'General English'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {mode === 'time' ? `${duration}s Time Limit` : `${wordCountOption} Words`} • Completed in {actualTimeTaken}s
                  </p>
                </div>
              </div>

              {/* Top Quick Actions */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCaptureAndShare}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200/80 text-xs font-bold transition active:scale-95 cursor-pointer shadow-2xs group"
                  title="Take Scorecard Shot & Share"
                >
                  <Camera className="w-3.5 h-3.5 text-emerald-600 group-hover:scale-110 transition-transform duration-200" />
                  <span>Share Shot 📸</span>
                </button>

                <button
                  type="button"
                  onClick={resetTest}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs hover:shadow-md transition active:scale-95 cursor-pointer group"
                  title="Restart Test (Tab + Enter)"
                >
                  <RotateCcw className="w-3.5 h-3.5 group-hover:rotate-180 transition-transform duration-300" />
                  <span>Restart Test</span>
                  <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded bg-amber-700/40 text-amber-100 font-mono">
                    Tab + Enter
                  </span>
                </button>
              </div>
            </div>

            {/* 4 Hero Metric Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {/* Card 1: Net WPM */}
              <div className="bg-gradient-to-br from-amber-50/80 via-white to-amber-50/30 border border-amber-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs relative overflow-hidden group hover:border-amber-300 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span>Net Speed</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${speedRating.color}`}>
                    {speedRating.label}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-amber-500">
                    {netWpm}
                  </span>
                  <span className="text-xs font-bold text-amber-700/80 uppercase">WPM</span>
                </div>
                <div className="mt-2.5 pt-2 border-t border-amber-200/50 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Net words per minute</span>
                  <span className="font-semibold text-slate-700">{netWpm * 5} cpm</span>
                </div>
              </div>

              {/* Card 2: Accuracy */}
              <div className="bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/30 border border-emerald-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs relative overflow-hidden group hover:border-emerald-300 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                    <Target className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Accuracy</span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${accuracy >= 95
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : accuracy >= 90
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                  >
                    {accuracy >= 95 ? 'High Precision' : accuracy >= 90 ? 'Good' : 'Needs Practice'}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-emerald-500">
                    {accuracy}%
                  </span>
                </div>
                <div className="mt-2.5 pt-2 border-t border-emerald-200/50 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Clean keystroke ratio</span>
                  <span className="font-semibold text-emerald-700">{correctCharsCount} / {totalTypedCharacters}</span>
                </div>
              </div>

              {/* Card 3: Raw WPM */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs relative overflow-hidden group hover:border-slate-300 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-slate-400" />
                    <span>Raw Speed</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">Total strokes</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-slate-800">
                    {rawWpm}
                  </span>
                  <span className="text-xs font-bold text-slate-400 uppercase">WPM</span>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Stroke rate</span>
                  <span className="font-semibold text-slate-700">
                    {Math.round((totalTypedCharacters / (actualTimeTaken || 1)) * 10) / 10} c/s
                  </span>
                </div>
              </div>

              {/* Card 4: Consistency */}
              <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs relative overflow-hidden group hover:border-slate-300 transition">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <BarChart2 className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Consistency</span>
                  </span>
                  <span className="text-[10px] font-semibold text-indigo-600">Pace Stability</span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-indigo-600">
                    {consistency}%
                  </span>
                </div>
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Rhythm variance</span>
                  <span className="font-semibold text-indigo-700">
                    {consistency >= 85 ? 'Very Smooth' : 'Fluctuating'}
                  </span>
                </div>
              </div>
            </div>

            {/* Govt Exam Benchmark / SSC Qualification Card */}
            <div
              className={`p-4 sm:p-5 rounded-2xl border transition-all ${isSscQualified
                ? 'bg-gradient-to-r from-emerald-500/10 via-teal-50/50 to-emerald-500/5 border-emerald-300 shadow-2xs'
                : 'bg-gradient-to-r from-amber-500/10 via-orange-50/50 to-amber-500/5 border-amber-300 shadow-2xs'
                }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${isSscQualified
                      ? 'bg-emerald-500 text-white'
                      : 'bg-amber-500 text-white'
                      }`}
                  >
                    {isSscQualified ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <AlertCircle className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`text-sm sm:text-base font-bold ${isSscQualified ? 'text-emerald-900' : 'text-amber-900'
                          }`}
                      >
                        {isSscQualified
                          ? 'QUALIFIED FOR SSC CGL & RRB NTPC BENCHMARK 🎉'
                          : 'PRACTICE NEEDED FOR SSC CGL / CHSL BENCHMARK'}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${isSscQualified
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-600 text-white'
                          }`}
                      >
                        Target: 35 WPM @ 95% Acc
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${isSscQualified ? 'text-emerald-800' : 'text-amber-800'
                        }`}
                    >
                      {isSscQualified
                        ? `Congratulations! Your score of ${netWpm} WPM and ${accuracy}% accuracy exceeds the government exam qualification threshold (35 WPM @ 95% accuracy).`
                        : `Current net speed: ${netWpm} WPM with ${accuracy}% accuracy. You are ${Math.max(
                          0,
                          35 - netWpm
                        )} WPM away from the 35 WPM qualifying benchmark. Regular daily typing practice will help build muscle memory.`}
                    </p>
                  </div>
                </div>

                {/* Benchmark Progress Meter */}
                <div className="min-w-[210px] bg-white/90 rounded-xl p-3 border border-slate-200/80 shadow-2xs shrink-0">
                  <div className="flex justify-between text-[11px] font-bold mb-1.5">
                    <span className="text-slate-600">35 WPM Target Progress</span>
                    <span
                      className={
                        netWpm >= 35 ? 'text-emerald-600' : 'text-amber-600'
                      }
                    >
                      {Math.min(100, Math.round((netWpm / 35) * 100))}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${netWpm >= 35
                        ? 'bg-emerald-500'
                        : 'bg-gradient-to-r from-amber-400 to-amber-500'
                        }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(4, Math.round((netWpm / 35) * 100))
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
                    <span>0 WPM</span>
                    <span className="font-bold text-slate-600">35 WPM</span>
                    <span>70+ WPM</span>
                  </div>
                </div>
              </div>
            </div>

            {/* PERFORMANCE SVG GRAPH */}
            <div className="w-full bg-white/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>Performance Over Time</span>
                </h3>
                <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> WPM
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-dashed inline-block" />{' '}
                    Raw WPM
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" /> Errors
                  </span>
                </div>
              </div>

              {/* REFINED SVG GRAPH CANVAS */}
              <div className="relative w-full h-[240px] sm:h-[280px] bg-slate-50/70 rounded-xl p-3 border border-slate-100 overflow-hidden flex flex-col justify-end">
                {historyData.length > 1 ? (
                  <svg
                    className="w-full h-full overflow-visible"
                    viewBox="0 0 1000 300"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="wpmGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {[0, 50, 100, 150].map((val) => {
                      const y = 260 - (val / 150) * 220;
                      return (
                        <g key={val}>
                          <line
                            x1="0"
                            y1={y}
                            x2="1000"
                            y2={y}
                            stroke="#e2e8f0"
                            strokeDasharray="3 3"
                            strokeWidth="1"
                          />
                          <text x="6" y={y - 4} fill="#94a3b8" fontSize="11" fontWeight="bold">
                            {val} wpm
                          </text>
                        </g>
                      );
                    })}

                    {(() => {
                      const maxWpm = Math.max(
                        100,
                        ...historyData.map((d) => Math.max(d.wpm, d.rawWpm))
                      );
                      const pointsWpm = historyData.map((d, idx) => {
                        const x = (idx / (historyData.length - 1)) * 1000;
                        const y = 260 - (d.wpm / maxWpm) * 220;
                        return { x, y, data: d };
                      });

                      const pointsRaw = historyData.map((d, idx) => {
                        const x = (idx / (historyData.length - 1)) * 1000;
                        const y = 260 - (d.rawWpm / maxWpm) * 220;
                        return { x, y };
                      });

                      const pathWpmStr = pointsWpm.reduce((acc, p, i, a) => {
                        if (i === 0) return `M ${p.x} ${p.y}`;
                        const prev = a[i - 1];
                        const cx = (prev.x + p.x) / 2;
                        return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
                      }, '');

                      const pathRawStr = pointsRaw.reduce((acc, p, i, a) => {
                        if (i === 0) return `M ${p.x} ${p.y}`;
                        const prev = a[i - 1];
                        const cx = (prev.x + p.x) / 2;
                        return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
                      }, '');

                      const areaStr = `${pathWpmStr} L 1000 260 L 0 260 Z`;

                      return (
                        <>
                          <path d={areaStr} fill="url(#wpmGradient)" />
                          <path
                            d={pathRawStr}
                            fill="none"
                            stroke="#cbd5e1"
                            strokeWidth="2"
                            strokeDasharray="3 3"
                          />
                          <path
                            d={pathWpmStr}
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />

                          {pointsWpm.map((p, idx) => (
                            <g key={idx}>
                              {p.data.errors > 0 && (
                                <circle cx={p.x} cy="260" r="4" fill="#ef4444" />
                              )}
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r={hoveredGraphPoint?.sec === p.data.sec ? '6' : '3'}
                                fill="#f59e0b"
                                stroke="#ffffff"
                                strokeWidth="2"
                                className="cursor-pointer transition-all"
                                onMouseEnter={() => setHoveredGraphPoint(p.data)}
                              />
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400 font-semibold">
                    Complete test session to view performance graph
                  </div>
                )}

                {hoveredGraphPoint && (
                  <div className="absolute top-3 right-3 bg-slate-900 text-white p-3 rounded-xl text-xs shadow-xl space-y-1 animate-in fade-in duration-150 border border-slate-700">
                    <div className="font-bold text-amber-400">
                      Second {hoveredGraphPoint.sec}s
                    </div>
                    <div>
                      WPM: <span className="font-bold text-white">{hoveredGraphPoint.wpm}</span>
                    </div>
                    <div>
                      Raw WPM:{' '}
                      <span className="font-bold text-slate-300">
                        {hoveredGraphPoint.rawWpm}
                      </span>
                    </div>
                    <div>
                      Errors: <span className="font-bold text-red-400">{hoveredGraphPoint.errors}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* DIAGNOSTIC BREAKDOWN (Keystrokes & Words Cards) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Characters Breakdown */}
              <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center justify-between">
                  <span>Keystroke Analysis</span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Total: <strong className="text-slate-700">{totalTypedCharacters}</strong>
                  </span>
                </h4>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-emerald-50/80 border border-emerald-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-emerald-700 block uppercase">Correct</span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-emerald-600">
                      {correctCharsCount}
                    </span>
                  </div>
                  <div className="bg-red-50/80 border border-red-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-red-700 block uppercase">Incorrect</span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-red-600">
                      {errorCharsCount}
                    </span>
                  </div>
                  <div className="bg-amber-50/80 border border-amber-100 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-amber-700 block uppercase">Extra</span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-amber-600">
                      {extraCharsCount}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                    <span className="text-[10px] font-bold text-slate-600 block uppercase">Missed</span>
                    <span className="text-xl sm:text-2xl font-black font-mono text-slate-600">
                      {missedCharsCount}
                    </span>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Accuracy: <strong className="text-emerald-700 font-bold">{accuracy}%</strong>
                  </span>
                  <span>
                    Error Rate:{' '}
                    <strong className="text-red-600 font-bold">
                      {totalTypedCharacters > 0 ? (100 - accuracy).toFixed(1) : 0}%
                    </strong>
                  </span>
                </div>
              </div>

              {/* Words Breakdown & Session Info */}
              <div className="bg-white/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center justify-between">
                    <span>Word Accuracy &amp; Session</span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      Attempted: <strong className="text-slate-700">{correctWordsCount + incorrectWordsCount} words</strong>
                    </span>
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-emerald-50/80 border border-emerald-100 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-emerald-700 block uppercase">Right Words</span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-emerald-600">
                        {correctWordsCount}
                      </span>
                    </div>
                    <div className="bg-red-50/80 border border-red-100 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-red-700 block uppercase">Wrong Words</span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-red-600">
                        {incorrectWordsCount}
                      </span>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                      <span className="text-[10px] font-bold text-slate-600 block uppercase">Time Taken</span>
                      <span className="text-xl sm:text-2xl font-black font-mono text-slate-700">
                        {actualTimeTaken}s
                      </span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Category: <strong className="text-slate-700">{CATEGORY_LABELS[categoryBank] || 'General'}</strong>
                  </span>
                  <span>
                    Mode:{' '}
                    <strong className="text-slate-700">
                      {mode === 'time' ? `${duration}s Timer` : `${wordCountOption} Words`}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Prominent Action Buttons Toolbar */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3 pb-2">
              <button
                type="button"
                onClick={resetTest}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center gap-2 cursor-pointer group"
                title="Restart Test"
              >
                <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-300" />
                <span>Restart Test</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-black/20 text-white/90 text-[10px] font-mono ml-1">
                  Tab + Enter
                </kbd>
              </button>

              <button
                type="button"
                onClick={handleBack}
                className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-sm px-5 py-3 rounded-xl shadow-2xs hover:shadow-xs transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
                title="Back to Previous Page"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleCaptureAndShare}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center gap-2 cursor-pointer group"
                title="Take Scorecard Shot & Share"
              >
                <Camera className="w-4 h-4 group-hover:scale-110 transition-transform duration-200" />
                <span>Share Shot 📸</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Global Footer - Hidden in Full Screen Mode */}
      {!isFullscreen && <Footer />}

      {/* Navigation Modals */}
      <TypingTestModal isOpen={isTypingModalOpen} onClose={() => setIsTypingModalOpen(false)} />
      <MockTestModal isOpen={isMockModalOpen} onClose={() => setIsMockModalOpen(false)} />

      {/* Visual Camera Shutter Flash Effect */}
      {isShutterFlashing && (
        <div className="fixed inset-0 z-[10000] bg-white/80 pointer-events-none transition-opacity duration-200" />
      )}

      {/* 4. Scorecard Shot Share Modal */}
      {isShareModalOpen && capturedShot && (
        <div
          className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsShareModalOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-500">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                    Scorecard Shot Ready 📸
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    High-resolution score certificate snapshot
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                title="Close Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Captured Shot Preview */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner group">
              <img
                src={capturedShot.dataUrl}
                alt="Typing Test Scorecard Shot"
                className="w-full h-auto object-contain rounded-xl"
              />
              <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-xs text-[10px] text-amber-400 font-bold px-2 py-0.5 rounded-full border border-amber-500/30">
                HD 1200×675
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {/* Download Shot */}
              <button
                type="button"
                onClick={handleDownloadShot}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>

              {/* Copy Image */}
              <button
                type="button"
                onClick={handleCopyShotImage}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition active:scale-95 cursor-pointer"
              >
                {isImageCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{isImageCopied ? 'Copied!' : 'Copy Image'}</span>
              </button>

              {/* Share on WhatsApp */}
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer"
              >
                <WhatsAppIcon size={15} />
                <span>WhatsApp</span>
              </button>

              {/* Copy Text / Native Share */}
              <button
                type="button"
                onClick={handleNativeOrTextShare}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition active:scale-95 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
