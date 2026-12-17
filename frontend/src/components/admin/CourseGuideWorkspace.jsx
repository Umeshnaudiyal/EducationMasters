'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  Unlock,
  PencilLine,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  AlertCircle,
  X,
  FolderOpen,
} from 'lucide-react';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import AdminLoader from '@/components/admin/AdminLoader';
import CourseInstituteSelector from '@/components/admin/CourseInstituteSelector';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { stripHtmlToPlainText } from '@/utils/cleanHtml';
import {
  IMAGE_ACCEPT_ATTRIBUTE,
  validateImageFile,
} from '@/utils/imageValidation';
import {
  COURSE_SECTION_PRESETS,
  COURSE_YEAR_TOKEN,
  DEFAULT_COURSE_AGE_ELIGIBILITY,
  formatAgeYearsText,
  insertTokenAtInput,
  normalizeCourseAgeEligibility,
  normalizeCourseSlug,
  shiftYmdYears,
} from '@/utils/courseGuideConfig';

const makeRowId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const emptyFaq = () => ({ clientId: makeRowId(), question: '', answer: '' });

const emptyTableRow = () => ({
  clientId: makeRowId(),
  year: '',
  description: '',
  file: '',
});

const emptyLiveNewsRow = () => {
  const now = new Date();
  const timePart = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const datePart = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return {
    clientId: makeRowId(),
    time: `${timePart} IST • ${datePart}`,
    title: '',
    description: '',
    link: '',
  };
};

const normalizeFaqs = (faqs = []) =>
  (Array.isArray(faqs) ? faqs : []).map((f) => ({
    clientId: f?.clientId || f?._id || makeRowId(),
    question: f?.question || '',
    answer: f?.answer || '',
  }));

const normalizeTableData = (rows = []) =>
  (Array.isArray(rows) ? rows : []).map((r) => ({
    clientId: r?.clientId || r?._id || makeRowId(),
    year: r?.year || r?.label || '',
    description: r?.description || r?.value || '',
    file: r?.file || r?.link || '',
  }));

const normalizeLiveNews = (rows = []) =>
  (Array.isArray(rows) ? rows : []).map((n) => ({
    clientId: n?.clientId || n?._id || makeRowId(),
    time: n?.time || '',
    title: n?.title || '',
    description: n?.description || '',
    link: n?.link || '',
  }));

const createEmptySection = (preset, courseName = '', shared = {}) => ({
  clientId: makeRowId(),
  _id: null,
  courseGroupId: shared.courseGroupId || '',
  sectionType: preset.slug,
  sectionName: preset.label,
  sectionSlug: preset.slug,
  title: courseName ? `${courseName} ${preset.label}`.trim() : preset.label,
  titleTouched: false,
  announcementText: shared.announcementText || '',
  dateRangeText: shared.dateRangeText || '',
  ctaLabel: shared.ctaLabel || '',
  ctaUrl: shared.ctaUrl || '',
  ageEligibility: shared.ageEligibility
    ? { ...DEFAULT_COURSE_AGE_ELIGIBILITY, ...shared.ageEligibility }
    : { ...DEFAULT_COURSE_AGE_ELIGIBILITY },
  summary: '',
  content: '',
  featuredImage: shared.featuredImage || '',
  featuredImagePreview: shared.featuredImage ? getImageUrl(shared.featuredImage, '') : '',
  featuredImageFile: null,
  faqs: [],
  tableData: [],
  liveNews: [],
  selectedInstitutes: [],
  displayOrder: Number(shared.displayOrder ?? 0),
  status: 'draft',
  seo: {
    allowIndexing: true,
    metaTitle: '',
    metaKeywords: '',
    metaDescription: '',
  },
});

const withPublishDefaults = (sec, courseName = '') => {
  const cLabel = String(courseName || '').trim() || 'Course';
  const sLabel = String(sec?.sectionName || 'Overview').trim();
  const baseSummary = stripHtmlToPlainText(sec?.summary || '');
  const nextSummary =
    baseSummary.length >= 15
      ? sec.summary
      : `<p>Explore complete <strong>${cLabel} ${sLabel} ${COURSE_YEAR_TOKEN}</strong> details including official notifications, key highlights, schedule, and preparation links on Education Masters.</p>`;

  const rawMetaTitle = (sec?.seo?.metaTitle || '').trim();
  const fallbackTitle = `${cLabel} ${sLabel} ${COURSE_YEAR_TOKEN}`.slice(0, 70);
  const nextMetaTitle = rawMetaTitle.length >= 10 ? rawMetaTitle : fallbackTitle;

  const rawMetaDesc = (sec?.seo?.metaDescription || '').trim();
  const fallbackDesc =
    `Get ${cLabel} ${sLabel} ${COURSE_YEAR_TOKEN}: latest announcements, important dates, exam details, and verified resources on Education Masters.`.slice(
      0,
      160
    );
  const nextMetaDesc = rawMetaDesc.length >= 40 ? rawMetaDesc : fallbackDesc;

  return {
    ...sec,
    summary: nextSummary,
    seo: {
      ...(sec?.seo || {}),
      allowIndexing: sec?.seo?.allowIndexing ?? true,
      metaTitle: nextMetaTitle,
      metaDescription: nextMetaDesc,
    },
  };
};

const mapSavedSectionToState = (saved, fallbackSec = {}) => ({
  ...fallbackSec,
  clientId: saved._id,
  _id: saved._id,
  courseGroupId: saved.courseGroupId || fallbackSec.courseGroupId || '',
  sectionType: saved.sectionType,
  sectionName: saved.sectionName,
  sectionSlug: saved.sectionSlug,
  title: saved.title,
  titleTouched: true,
  announcementText: saved.announcementText ?? fallbackSec.announcementText ?? '',
  dateRangeText: saved.dateRangeText ?? fallbackSec.dateRangeText ?? '',
  ctaLabel: saved.ctaLabel ?? fallbackSec.ctaLabel ?? '',
  ctaUrl: saved.ctaUrl ?? fallbackSec.ctaUrl ?? '',
  ageEligibility: normalizeCourseAgeEligibility(saved.ageEligibility, saved.details),
  summary: saved.summary || '',
  content: saved.content || '',
  featuredImage: saved.featuredImage || fallbackSec.featuredImage || '',
  featuredImagePreview: getImageUrl(saved.featuredImage || fallbackSec.featuredImage, ''),
  featuredImageFile: null,
  faqs: normalizeFaqs(saved.faqs),
  tableData: normalizeTableData(saved.tableData),
  liveNews: normalizeLiveNews(saved.liveNews),
  selectedInstitutes: Array.isArray(saved.selectedInstitutes) ? saved.selectedInstitutes : [],
  displayOrder: saved.displayOrder ?? fallbackSec.displayOrder ?? 0,
  status: saved.status || 'draft',
  seo: {
    allowIndexing: saved.seo?.allowIndexing ?? true,
    metaTitle: saved.seo?.metaTitle || '',
    metaKeywords: saved.seo?.metaKeywords || '',
    metaDescription: saved.seo?.metaDescription || '',
  },
});

const INITIAL_SECTIONS = [createEmptySection(COURSE_SECTION_PRESETS[0], '')];

export default function CourseGuideWorkspace({ initialCourseSlug = '', initialSectionSlug = '' }) {
  const router = useRouter();
  const { data: session } = useSession();

  const [courseName, setCourseName] = useState('');
  const [courseSlug, setCourseSlug] = useState(() => normalizeCourseSlug(initialCourseSlug));
  const [isSlugLocked, setIsSlugLocked] = useState(!initialCourseSlug);
  const [courseGroupId, setCourseGroupId] = useState(() => normalizeCourseSlug(initialCourseSlug));

  const [sections, setSections] = useState(INITIAL_SECTIONS);
  const [activeClientId, setActiveClientId] = useState(() => INITIAL_SECTIONS[0].clientId);

  const [loading, setLoading] = useState(Boolean(initialCourseSlug));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [mediaModalOpen, setMediaModalOpen] = useState(false);

  // Add Custom / Preset Section Modal
  const [addOpen, setAddOpen] = useState(false);
  const [customSectionName, setCustomSectionName] = useState('');
  const [customSectionSlug, setCustomSectionSlug] = useState('');
  const [customModalError, setCustomModalError] = useState('');

  // Delete Section Confirm Modal
  const [sectionToDelete, setSectionToDelete] = useState(null);
  const [deletingSection, setDeletingSection] = useState(false);

  // Dedicated Field Refs for Error Focus & Scroll
  const serverErrorRef = useRef(null);
  const courseNameRef = useRef(null);
  const courseSlugRef = useRef(null);
  const sectionNameRef = useRef(null);
  const sectionSlugRef = useRef(null);
  const titleRef = useRef(null);
  const summaryWrapRef = useRef(null);
  const liveNewsWrapRef = useRef(null);
  const tableWrapRef = useRef(null);
  const faqWrapRef = useRef(null);
  const ageEligibilityWrapRef = useRef(null);
  const metaTitleRef = useRef(null);
  const metaDescriptionRef = useRef(null);
  const customSectionNameRef = useRef(null);
  const customSectionSlugRef = useRef(null);

  const errorRefMap = useMemo(
    () => ({
      courseName: courseNameRef,
      courseSlug: courseSlugRef,
      sectionName: sectionNameRef,
      sectionSlug: sectionSlugRef,
      title: titleRef,
      summary: summaryWrapRef,
      liveNews: liveNewsWrapRef,
      tableData: tableWrapRef,
      faqs: faqWrapRef,
      ageEligibility: ageEligibilityWrapRef,
      metaTitle: metaTitleRef,
      metaDescription: metaDescriptionRef,
    }),
    []
  );

  const activeSection = useMemo(
    () => sections.find((s) => s.clientId === activeClientId) || sections[0],
    [sections, activeClientId]
  );

  const isLiveUpdatesSection =
    activeSection?.sectionSlug === 'live-updates' ||
    activeSection?.sectionSlug === 'live-news' ||
    activeSection?.sectionType === 'live-updates';

  const isInstitutesSection =
    activeSection?.sectionSlug === 'institutes' ||
    activeSection?.sectionSlug === 'institute' ||
    activeSection?.sectionType === 'institutes' ||
    /institutes?/i.test(String(activeSection?.sectionSlug || '')) ||
    /institutes?/i.test(String(activeSection?.sectionName || ''));

  const focusFieldByKey = useCallback(
    (fieldKey) => {
      const targetRef = errorRefMap[fieldKey];
      const el = targetRef?.current;
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (typeof el.focus === 'function') {
        window.setTimeout(() => el.focus({ preventScroll: true }), 180);
      } else {
        const focusable = el.querySelector('input, textarea, button, [tabindex]');
        if (focusable && typeof focusable.focus === 'function') {
          window.setTimeout(() => focusable.focus({ preventScroll: true }), 180);
        }
      }
    },
    [errorRefMap]
  );

  const clearFieldError = useCallback((field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const loadCourseHub = useCallback(
    async (slugOverride = '') => {
      const targetSlug = normalizeCourseSlug(slugOverride || courseSlug);
      if (!targetSlug) {
        setErrors((prev) => ({ ...prev, courseSlug: 'Enter a valid exam slug before loading.' }));
        focusFieldByKey('courseSlug');
        return;
      }

      try {
        setLoading(true);
        setServerError('');
        const token = getAuthToken(session);
        const res = await fetch(
          `${BACKEND_URL}/apis/v1/course-pages/by-course/${encodeURIComponent(targetSlug)}?all=true`,
          {
            cache: 'no-store',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        const json = await res.json();

        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Failed to load course sections');
        }

        const list = Array.isArray(json.data) ? json.data : [];
        if (list.length === 0) {
          toast.info(`No existing sections found for "/exam/${targetSlug}". Ready to create!`);
          setCourseSlug(targetSlug);
          setCourseGroupId(targetSlug);
          return;
        }

        const first = list[0];
        const sharedAnnouncement =
          list.find((d) => d.announcementText || d.details?.announcementText)?.announcementText ||
          first?.details?.announcementText ||
          '';
        const sharedDateRange =
          list.find((d) => d.dateRangeText || d.details?.dateRangeText)?.dateRangeText ||
          first?.details?.dateRangeText ||
          '';
        const sharedCtaLabel = list.find((d) => d.ctaLabel)?.ctaLabel || '';
        const sharedCtaUrl = list.find((d) => d.ctaUrl)?.ctaUrl || '';
        const sharedImage = list.find((d) => d.featuredImage)?.featuredImage || '';
        const ageDoc =
          list.find(
            (d) =>
              d.ageEligibility?.enabled ||
              d.ageEligibility?.minAgeYears ||
              d.ageEligibility?.maxAgeYears ||
              d.ageEligibility?.minDob ||
              d.ageEligibility?.maxDob
          ) || first;
        const sharedAgeEligibility = normalizeCourseAgeEligibility(
          ageDoc?.ageEligibility,
          ageDoc?.details
        );

        const mapped = list.map((item, index) => ({
          clientId: item._id,
          _id: item._id,
          courseGroupId: item.courseGroupId || item.courseSlug || targetSlug,
          sectionType: item.sectionType || item.sectionSlug,
          sectionName: item.sectionName || '',
          sectionSlug: item.sectionSlug || '',
          title: item.title || '',
          titleTouched: true,
          announcementText: item.announcementText || sharedAnnouncement,
          dateRangeText: item.dateRangeText || sharedDateRange,
          ctaLabel: item.ctaLabel || sharedCtaLabel,
          ctaUrl: item.ctaUrl || sharedCtaUrl,
          ageEligibility: { ...sharedAgeEligibility },
          summary: item.summary || '',
          content: item.content || '',
          featuredImage: item.featuredImage || sharedImage,
          featuredImagePreview: getImageUrl(item.featuredImage || sharedImage, ''),
          featuredImageFile: null,
          faqs: normalizeFaqs(item.faqs),
          tableData: normalizeTableData(item.tableData),
          liveNews: normalizeLiveNews(item.liveNews),
          selectedInstitutes: Array.isArray(item.selectedInstitutes) ? item.selectedInstitutes : [],
          displayOrder: item.displayOrder ?? index,
          status: item.status || 'draft',
          seo: {
            allowIndexing: item.seo?.allowIndexing ?? true,
            metaTitle: item.seo?.metaTitle || '',
            metaKeywords: item.seo?.metaKeywords || '',
            metaDescription: item.seo?.metaDescription || '',
          },
        }));

        setCourseName(first.courseName || '');
        setCourseSlug(first.courseSlug || targetSlug);
        setCourseGroupId(first.courseGroupId || first.courseSlug || targetSlug);
        setIsSlugLocked(false);
        setSections(mapped);

        const preferredSection = initialSectionSlug
          ? mapped.find((m) => m.sectionSlug === normalizeCourseSlug(initialSectionSlug))
          : null;
        setActiveClientId(preferredSection?.clientId || mapped[0].clientId);
        setErrors({});
        toast.success(`Loaded ${mapped.length} section(s) for ${first.courseName}`);
      } catch (err) {
        const msg = err?.message || 'Error loading existing course sections';
        setServerError(msg);
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [courseSlug, initialSectionSlug, session, focusFieldByKey]
  );

  useEffect(() => {
    if (!initialCourseSlug) return undefined;
    const timer = window.setTimeout(() => {
      loadCourseHub(initialCourseSlug);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCourseSlug]);

  const handleCourseNameChange = (val) => {
    clearFieldError('courseName');
    setCourseName(val);
    if (isSlugLocked) {
      clearFieldError('courseSlug');
      setCourseSlug(normalizeCourseSlug(val));
    }
    setSections((prev) =>
      prev.map((sec) =>
        sec.titleTouched
          ? sec
          : {
              ...sec,
              title: val.trim() ? `${val.trim()} ${sec.sectionName}`.trim() : sec.sectionName,
            }
      )
    );
  };

  const updateSharedAgeEligibility = (field, val) => {
    clearFieldError('ageEligibility');
    setSections((prev) =>
      prev.map((sec) => {
        const cur = sec.ageEligibility || { ...DEFAULT_COURSE_AGE_ELIGIBILITY };
        const next = { ...cur, [field]: val };
        if (['minAgeYears', 'maxAgeYears', 'minDob', 'maxDob'].includes(field)) {
          const hasAnyCategory = Array.isArray(next.categoryRules) && next.categoryRules.length > 0;
          const hasAnyRule = Boolean(
            String(next.minAgeYears || '').trim() ||
              String(next.maxAgeYears || '').trim() ||
              String(next.minDob || '').trim() ||
              String(next.maxDob || '').trim() ||
              hasAnyCategory
          );
          if (String(val || '').trim()) {
            next.enabled = true;
          } else if (!hasAnyRule) {
            next.enabled = false;
          }
        }
        return { ...sec, ageEligibility: next };
      })
    );
  };

  const applySharedCategoryRules = (updater) => {
    clearFieldError('ageEligibility');
    setSections((prev) =>
      prev.map((sec) => {
        const cur = sec.ageEligibility || { ...DEFAULT_COURSE_AGE_ELIGIBILITY, categoryRules: [] };
        const currentRules = Array.isArray(cur.categoryRules) ? cur.categoryRules : [];
        const nextRules = updater(currentRules, cur);
        const hasBaseRules = Boolean(
          String(cur.minAgeYears || '').trim() ||
            String(cur.maxAgeYears || '').trim() ||
            String(cur.minDob || '').trim() ||
            String(cur.maxDob || '').trim()
        );
        return {
          ...sec,
          ageEligibility: {
            ...cur,
            enabled: nextRules.length > 0 ? true : hasBaseRules ? cur.enabled : false,
            categoryRules: nextRules,
          },
        };
      })
    );
  };

  const addStandardCategoryPresets = () => {
    applySharedCategoryRules((existing, baseCfg) => {
      const baseMin = String(baseCfg.minAgeYears || '').trim();
      const baseMaxNum = Number(baseCfg.maxAgeYears);
      const hasBaseMax = String(baseCfg.maxAgeYears || '').trim() && Number.isFinite(baseMaxNum);
      const presets = [
        {
          label: 'General / UR',
          minAgeYears: baseMin,
          maxAgeYears: hasBaseMax ? String(baseMaxNum) : '',
          minDob: baseCfg.minDob || '',
          maxDob: baseCfg.maxDob || '',
        },
        {
          label: 'OBC',
          minAgeYears: baseMin,
          maxAgeYears: hasBaseMax ? String(baseMaxNum + 3) : '',
          minDob: baseCfg.minDob ? shiftYmdYears(baseCfg.minDob, -3) : '',
          maxDob: baseCfg.maxDob || '',
        },
        {
          label: 'SC / ST',
          minAgeYears: baseMin,
          maxAgeYears: hasBaseMax ? String(baseMaxNum + 5) : '',
          minDob: baseCfg.minDob ? shiftYmdYears(baseCfg.minDob, -5) : '',
          maxDob: baseCfg.maxDob || '',
        },
      ];
      const next = [...existing];
      for (const p of presets) {
        if (!next.some((item) => item.label?.trim().toLowerCase() === p.label.toLowerCase())) {
          next.push({ key: makeRowId(), ...p });
        }
      }
      return next;
    });
  };

  const addCustomCategoryRule = () => {
    applySharedCategoryRules((existing, baseCfg) => [
      ...existing,
      {
        key: makeRowId(),
        label: '',
        minAgeYears: String(baseCfg.minAgeYears || ''),
        maxAgeYears: String(baseCfg.maxAgeYears || ''),
        minDob: '',
        maxDob: '',
      },
    ]);
  };

  const updateCategoryRuleField = (ruleKey, field, val) => {
    applySharedCategoryRules((existing) =>
      existing.map((row) => (row.key === ruleKey ? { ...row, [field]: val } : row))
    );
  };

  const removeCategoryRule = (ruleKey) => {
    applySharedCategoryRules((existing) => existing.filter((row) => row.key !== ruleKey));
  };

  const updateActiveSection = (field, val) => {
    clearFieldError(field);
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.clientId !== activeClientId) return sec;
        const next = { ...sec, [field]: val };
        if (field === 'title') next.titleTouched = true;
        if (field === 'sectionName' && !sec.titleTouched) {
          next.title = courseName.trim() ? `${courseName.trim()} ${val}`.trim() : val;
        }
        if (field === 'sectionSlug') {
          next.sectionSlug = normalizeCourseSlug(val);
          next.sectionType = next.sectionSlug || sec.sectionType;
        }
        return next;
      })
    );
  };

  const updateActiveSeo = (field, val) => {
    if (field === 'metaTitle' || field === 'metaDescription') {
      clearFieldError(field);
    }
    setSections((prev) =>
      prev.map((sec) =>
        sec.clientId === activeClientId
          ? { ...sec, seo: { ...sec.seo, [field]: val } }
          : sec
      )
    );
  };

  const insertYearIntoField = (ref, field) => {
    const cur = String(activeSection?.[field] || '');
    const next = insertTokenAtInput(ref?.current, COURSE_YEAR_TOKEN, cur);
    updateActiveSection(field, next);
    window.requestAnimationFrame(() => ref?.current?.focus?.());
  };

  const insertYearIntoSeo = (ref, field) => {
    const cur = String(activeSection?.seo?.[field] || '');
    const next = insertTokenAtInput(ref?.current, COURSE_YEAR_TOKEN, cur);
    updateActiveSeo(field, next);
    window.requestAnimationFrame(() => ref?.current?.focus?.());
  };

  const handleFeaturedImageFile = (file) => {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.isValid) {
      toast.error(validation.error);
      setServerError(validation.error);
      return;
    }

    const preview = URL.createObjectURL(file);
    setSections((prev) =>
      prev.map((sec) => ({
        ...sec,
        featuredImageFile: file,
        featuredImagePreview: preview,
      }))
    );
    toast.success(`Selected image "${file.name}" (${validation.formattedSize})`);
  };

  const handleMediaLibrarySelect = (media) => {
    const urlPath = media?.file || media?.url || '';
    if (!urlPath) return;
    setSections((prev) =>
      prev.map((sec) => ({
        ...sec,
        featuredImage: urlPath,
        featuredImagePreview: getImageUrl(urlPath, ''),
        featuredImageFile: null,
      }))
    );
    setMediaModalOpen(false);
    toast.success('Selected banner image from Media Library');
  };

  const handleAddPresetOrCustomSection = (preset = null) => {
    const name = preset ? preset.label : customSectionName.trim();
    const slug = preset
      ? preset.slug
      : normalizeCourseSlug(customSectionSlug || customSectionName);

    if (!name || name.length < 2) {
      setCustomModalError('Section name must be at least 2 characters.');
      customSectionNameRef.current?.focus();
      return;
    }
    if (!slug || slug.length < 2) {
      setCustomModalError('Section slug must be at least 2 URL-safe characters.');
      customSectionSlugRef.current?.focus();
      return;
    }
    if (sections.some((s) => s.sectionSlug === slug)) {
      const msg = `Section "/${slug}" already exists in this exam hub.`;
      if (preset) {
        toast.info(msg);
        const match = sections.find((s) => s.sectionSlug === slug);
        if (match) setActiveClientId(match.clientId);
        setAddOpen(false);
      } else {
        setCustomModalError(msg);
      }
      return;
    }

    const shared = {
      courseGroupId,
      announcementText: activeSection?.announcementText || '',
      dateRangeText: activeSection?.dateRangeText || '',
      ctaLabel: activeSection?.ctaLabel || '',
      ctaUrl: activeSection?.ctaUrl || '',
      ageEligibility: activeSection?.ageEligibility || { ...DEFAULT_COURSE_AGE_ELIGIBILITY },
      featuredImage: activeSection?.featuredImage || '',
      displayOrder: sections.length,
    };

    const nextSection = createEmptySection({ label: name, slug }, courseName.trim(), shared);
    if (activeSection?.featuredImagePreview && !nextSection.featuredImagePreview) {
      nextSection.featuredImagePreview = activeSection.featuredImagePreview;
    }
    if (activeSection?.featuredImageFile) {
      nextSection.featuredImageFile = activeSection.featuredImageFile;
    }

    setSections((prev) => [...prev, nextSection]);
    setActiveClientId(nextSection.clientId);
    setAddOpen(false);
    setCustomSectionName('');
    setCustomSectionSlug('');
    setCustomModalError('');
    setErrors({});
    toast.success(`Added section "${name}"`);
  };

  const confirmRemoveSection = async () => {
    if (!sectionToDelete) return;
    if (sections.length <= 1) {
      toast.error('An exam hub must keep at least one section.');
      setSectionToDelete(null);
      return;
    }

    try {
      setDeletingSection(true);
      if (sectionToDelete._id) {
        const token = getAuthToken(session);
        const res = await fetch(`${BACKEND_URL}/apis/v1/course-pages/${sectionToDelete._id}`, {
          method: 'DELETE',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const json = await res.json();
        if (!res.ok || !json?.success) {
          throw new Error(json?.message || 'Failed to delete section');
        }
      }

      const remaining = sections.filter((s) => s.clientId !== sectionToDelete.clientId);
      setSections(remaining);
      if (activeClientId === sectionToDelete.clientId && remaining[0]) {
        setActiveClientId(remaining[0].clientId);
      }
      setSectionToDelete(null);
      toast.success(`Removed section "${sectionToDelete.sectionName}"`);
    } catch (err) {
      toast.error(err?.message || 'Failed to delete section');
    } finally {
      setDeletingSection(false);
    }
  };

  // Row Builders
  const addFaqRow = () =>
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId ? { ...s, faqs: [...(s.faqs || []), emptyFaq()] } : s
      )
    );

  const updateFaqRow = (rowId, field, val) => {
    clearFieldError('faqs');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? {
              ...s,
              faqs: (s.faqs || []).map((f) => (f.clientId === rowId ? { ...f, [field]: val } : f)),
            }
          : s
      )
    );
  };

  const removeFaqRow = (rowId) => {
    clearFieldError('faqs');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? { ...s, faqs: (s.faqs || []).filter((f) => f.clientId !== rowId) }
          : s
      )
    );
  };

  const addTableRow = () =>
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? { ...s, tableData: [...(s.tableData || []), emptyTableRow()] }
          : s
      )
    );

  const updateTableRow = (rowId, field, val) => {
    clearFieldError('tableData');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? {
              ...s,
              tableData: (s.tableData || []).map((r) =>
                r.clientId === rowId ? { ...r, [field]: val } : r
              ),
            }
          : s
      )
    );
  };

  const removeTableRow = (rowId) => {
    clearFieldError('tableData');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? { ...s, tableData: (s.tableData || []).filter((r) => r.clientId !== rowId) }
          : s
      )
    );
  };

  const addLiveNewsRow = () => {
    clearFieldError('liveNews');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? { ...s, liveNews: [emptyLiveNewsRow(), ...(s.liveNews || [])] }
          : s
      )
    );
  };

  const updateLiveNewsRow = (rowId, field, val) => {
    clearFieldError('liveNews');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? {
              ...s,
              liveNews: (s.liveNews || []).map((n) =>
                n.clientId === rowId ? { ...n, [field]: val } : n
              ),
            }
          : s
      )
    );
  };

  const moveLiveNewsRow = (index, direction) => {
    const targetIdx = index + direction;
    setSections((prev) =>
      prev.map((s) => {
        if (s.clientId !== activeClientId) return s;
        const list = [...(s.liveNews || [])];
        if (targetIdx < 0 || targetIdx >= list.length) return s;
        const [item] = list.splice(index, 1);
        list.splice(targetIdx, 0, item);
        return { ...s, liveNews: list };
      })
    );
  };

  const removeLiveNewsRow = (rowId) => {
    clearFieldError('liveNews');
    setSections((prev) =>
      prev.map((s) =>
        s.clientId === activeClientId
          ? { ...s, liveNews: (s.liveNews || []).filter((n) => n.clientId !== rowId) }
          : s
      )
    );
  };

  const validateSectionTarget = (targetSection, publish = false) => {
    const nextErrors = {};
    const cName = courseName.trim();
    const cSlug = normalizeCourseSlug(courseSlug || cName);

    if (!cName) {
      nextErrors.courseName = 'Exam name is required (e.g., NDA, SSC CGL, UPSC CSE).';
    } else if (cName.length < 2 || cName.length > 100) {
      nextErrors.courseName = 'Exam name must be between 2 and 100 characters.';
    }

    if (!cSlug || cSlug.length < 2) {
      nextErrors.courseSlug = 'Valid URL slug is required (min 2 characters).';
    }

    const sName = (targetSection?.sectionName || '').trim();
    if (!sName || sName.length < 2 || sName.length > 50) {
      nextErrors.sectionName = 'Section name must be between 2 and 50 characters.';
    }

    const sSlug = normalizeCourseSlug(targetSection?.sectionSlug || '');
    if (!sSlug || sSlug.length < 2 || sSlug.length > 50) {
      nextErrors.sectionSlug = 'Section slug must be between 2 and 50 characters.';
    }

    const titleVal = (targetSection?.title || '').trim();
    if (!titleVal) {
      nextErrors.title = 'Page title (H1) is required.';
    } else if (titleVal.length < 4 || titleVal.length > 140) {
      nextErrors.title = 'Page title must be between 4 and 140 characters.';
    }

    const strippedSummary = stripHtmlToPlainText(targetSection?.summary || '');
    const metaTitle = (targetSection?.seo?.metaTitle || '').trim();
    const metaDesc = (targetSection?.seo?.metaDescription || '').trim();

    if (publish) {
      if (!strippedSummary || strippedSummary.length < 15) {
        nextErrors.summary = 'Section summary must be at least 15 characters before publishing.';
      }
      if (!metaTitle || metaTitle.length < 10) {
        nextErrors.metaTitle = 'SEO Meta Title (min 10 chars) is required before publishing.';
      } else if (metaTitle.length > 70) {
        nextErrors.metaTitle = 'SEO Meta Title cannot exceed 70 characters.';
      }
      if (!metaDesc || metaDesc.length < 40) {
        nextErrors.metaDescription =
          'SEO Meta Description (min 40 chars) is required before publishing.';
      } else if (metaDesc.length > 160) {
        nextErrors.metaDescription = 'SEO Meta Description cannot exceed 160 characters.';
      }
    } else {
      if (metaTitle.length > 70) {
        nextErrors.metaTitle = 'SEO Meta Title cannot exceed 70 characters.';
      }
      if (metaDesc.length > 160) {
        nextErrors.metaDescription = 'SEO Meta Description cannot exceed 160 characters.';
      }
    }

    const targetIsLive =
      targetSection?.sectionSlug === 'live-updates' ||
      targetSection?.sectionSlug === 'live-news' ||
      targetSection?.sectionType === 'live-updates';
    if (targetIsLive) {
      const liveRows = targetSection?.liveNews || [];
      const hasIncompleteLive = liveRows.some(
        (n) => (n.description?.trim() || n.link?.trim()) && !n.title?.trim()
      );
      if (hasIncompleteLive) {
        nextErrors.liveNews =
          'Each live update entry must have a headline/title, or remove incomplete items.';
      }
    }

    const tableRows = targetSection?.tableData || [];
    const hasPartialTable = tableRows.some(
      (r) =>
        (r.year?.trim() || r.description?.trim() || r.file?.trim()) &&
        (!r.year?.trim() || !r.description?.trim())
    );
    if (hasPartialTable) {
      nextErrors.tableData =
        'Fill both label/year and description for each table row, or delete incomplete rows.';
    }

    const faqRows = targetSection?.faqs || [];
    const hasPartialFaq = faqRows.some(
      (f) =>
        (f.question?.trim() || stripHtmlToPlainText(f.answer || '')) &&
        (!f.question?.trim() || !stripHtmlToPlainText(f.answer || ''))
    );
    if (hasPartialFaq) {
      nextErrors.faqs = 'Fill both question and answer for each FAQ item, or delete incomplete rows.';
    }

    const ageCfg = targetSection?.ageEligibility || {};
    const minStr = String(ageCfg.minAgeYears || '').trim();
    const maxStr = String(ageCfg.maxAgeYears || '').trim();
    const minDobStr = String(ageCfg.minDob || '').trim();
    const maxDobStr = String(ageCfg.maxDob || '').trim();
    const minNum = minStr ? Number(minStr) : null;
    const maxNum = maxStr ? Number(maxStr) : null;
    const catRules = Array.isArray(ageCfg.categoryRules) ? ageCfg.categoryRules : [];

    if (minStr && (!Number.isFinite(minNum) || minNum < 1 || minNum > 99)) {
      nextErrors.ageEligibility = 'Minimum age must be between 1 and 99 years (decimals like 16.5 allowed).';
    } else if (maxStr && (!Number.isFinite(maxNum) || maxNum < 1 || maxNum > 99)) {
      nextErrors.ageEligibility = 'Maximum age must be between 1 and 99 years (decimals like 19.5 allowed).';
    } else if (minNum !== null && maxNum !== null && minNum > maxNum) {
      nextErrors.ageEligibility = 'Minimum age cannot exceed Maximum age.';
    } else if (minDobStr && maxDobStr && minDobStr > maxDobStr) {
      nextErrors.ageEligibility = 'Earliest DOB cannot be later than Latest DOB.';
    } else {
      for (const row of catRules) {
        const lbl = String(row?.label || '').trim();
        const cMinStr = String(row?.minAgeYears || '').trim();
        const cMaxStr = String(row?.maxAgeYears || '').trim();
        const cMinDob = String(row?.minDob || '').trim();
        const cMaxDob = String(row?.maxDob || '').trim();
        const cMinNum = cMinStr ? Number(cMinStr) : null;
        const cMaxNum = cMaxStr ? Number(cMaxStr) : null;

        if (!lbl || lbl.length < 2) {
          nextErrors.ageEligibility = 'Each category rule must have a Category Name (e.g. OBC, SC / ST) or be removed.';
          break;
        }
        if (cMinStr && (!Number.isFinite(cMinNum) || cMinNum < 1 || cMinNum > 99)) {
          nextErrors.ageEligibility = `Invalid Min Age in "${lbl}".`;
          break;
        }
        if (cMaxStr && (!Number.isFinite(cMaxNum) || cMaxNum < 1 || cMaxNum > 99)) {
          nextErrors.ageEligibility = `Invalid Max Age in "${lbl}".`;
          break;
        }
        if (cMinNum !== null && cMaxNum !== null && cMinNum > cMaxNum) {
          nextErrors.ageEligibility = `Min Age cannot exceed Max Age in "${lbl}".`;
          break;
        }
        if (cMinDob && cMaxDob && cMinDob > cMaxDob) {
          nextErrors.ageEligibility = `Earliest DOB cannot be later than Latest DOB in "${lbl}".`;
          break;
        }
        if (!cMinStr && !cMaxStr && !cMinDob && !cMaxDob) {
          nextErrors.ageEligibility = `Enter at least one age or DOB limit for "${lbl}".`;
          break;
        }
      }
      if (
        !nextErrors.ageEligibility &&
        ageCfg.enabled &&
        !minStr &&
        !maxStr &&
        !minDobStr &&
        !maxDobStr &&
        catRules.length === 0
      ) {
        nextErrors.ageEligibility =
          'Enter Min Age, Max Age, Category rules, or a DOB window to display the Age Calculator on Overview (or uncheck it).';
      }
    }

    return nextErrors;
  };

  const validateActiveSection = (publish = false) => {
    const nextErrors = validateSectionTarget(activeSection, publish);
    setErrors(nextErrors);

    const keys = Object.keys(nextErrors);
    if (keys.length > 0) {
      toast.error(
        publish
          ? 'Please fix the highlighted validation errors before publishing.'
          : 'Please fix the highlighted fields before saving.'
      );
      focusFieldByKey(keys[0]);
      return false;
    }

    return true;
  };

  const persistSectionToApi = async (targetSection, { publish, nextCourseSlug, nextGroupId, sharedImagePath = '' }) => {
    const token = getAuthToken(session);
    const formData = new FormData();
    formData.append('courseName', courseName.trim());
    formData.append('courseSlug', nextCourseSlug);
    formData.append('courseGroupId', nextGroupId);
    formData.append('sectionType', targetSection.sectionType || targetSection.sectionSlug);
    formData.append('sectionName', targetSection.sectionName.trim());
    formData.append('sectionSlug', normalizeCourseSlug(targetSection.sectionSlug));
    formData.append('title', targetSection.title.trim());
    formData.append('announcementText', targetSection.announcementText || '');
    formData.append('dateRangeText', targetSection.dateRangeText || '');
    formData.append('ctaLabel', targetSection.ctaLabel || '');
    formData.append('ctaUrl', targetSection.ctaUrl || '');
    formData.append(
      'ageEligibility',
      JSON.stringify(targetSection.ageEligibility || DEFAULT_COURSE_AGE_ELIGIBILITY)
    );
    formData.append('summary', targetSection.summary || '');
    formData.append('content', targetSection.content || '');
    formData.append('featuredImage', targetSection.featuredImage || sharedImagePath || '');
    formData.append('displayOrder', String(targetSection.displayOrder ?? 0));
    formData.append('status', publish ? 'published' : targetSection.status || 'draft');
    formData.append(
      'faqs',
      JSON.stringify(
        (targetSection.faqs || []).filter(
          (f) => f.question?.trim() && stripHtmlToPlainText(f.answer || '')
        )
      )
    );
    formData.append(
      'tableData',
      JSON.stringify(
        (targetSection.tableData || []).filter((r) => r.year?.trim() && r.description?.trim())
      )
    );
    formData.append(
      'liveNews',
      JSON.stringify(
        (targetSection.liveNews || []).filter(
          (n) => n.title?.trim() || stripHtmlToPlainText(n.description || '')
        )
      )
    );
    formData.append(
      'selectedInstitutes',
      JSON.stringify(
        (targetSection.selectedInstitutes || [])
          .map((inst) => (typeof inst === 'object' ? inst?._id : inst))
          .filter(Boolean)
      )
    );
    formData.append('seo', JSON.stringify(targetSection.seo || {}));
    if (session?.user?.id) formData.append('author', session.user.id);
    if (session?.user?.name) formData.append('authorName', session.user.name);
    if (targetSection.featuredImageFile) {
      formData.append('featuredImage', targetSection.featuredImageFile);
    }

    const isEdit = Boolean(targetSection._id);
    const endpoint = isEdit
      ? `${BACKEND_URL}/apis/v1/course-pages/${targetSection._id}`
      : `${BACKEND_URL}/apis/v1/course-pages`;

    const res = await fetch(endpoint, {
      method: isEdit ? 'PUT' : 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    });

    const json = await res.json();
    if (!res.ok || !json?.success) {
      throw new Error(json?.message || `Failed to save "${targetSection.sectionName}"`);
    }
    return json.data;
  };

  const handleSaveSection = async (publish = false) => {
    setServerError('');
    if (!validateActiveSection(publish)) return;

    try {
      setSaving(true);
      const nextCourseSlug = normalizeCourseSlug(courseSlug || courseName);
      const nextGroupId = courseGroupId || nextCourseSlug;
      const saved = await persistSectionToApi(activeSection, {
        publish,
        nextCourseSlug,
        nextGroupId,
      });

      if (saved) {
        setCourseGroupId(saved.courseGroupId || nextGroupId);
        setCourseSlug(saved.courseSlug || nextCourseSlug);
        setIsSlugLocked(false);

        setSections((prev) =>
          prev.map((sec) => {
            if (sec.clientId !== activeClientId) {
              return {
                ...sec,
                courseGroupId: saved.courseGroupId || nextGroupId,
                ageEligibility: normalizeCourseAgeEligibility(saved.ageEligibility, saved.details),
                featuredImage: saved.featuredImage || sec.featuredImage,
                featuredImagePreview: saved.featuredImage
                  ? getImageUrl(saved.featuredImage, '')
                  : sec.featuredImagePreview,
                featuredImageFile: null,
              };
            }
            return mapSavedSectionToState(saved, sec);
          })
        );
        setActiveClientId(saved._id);
      }

      const remainingUnpublished = sections.filter(
        (sec) => sec.clientId !== activeClientId && (!sec._id || sec.status !== 'published')
      ).length;

      if (publish && remainingUnpublished > 0) {
        toast.info(
          `"${saved?.sectionName || activeSection.sectionName}" published! ${remainingUnpublished} other tab(s) are still Draft/Unsaved — click "Publish All Tabs" to show every menu.`
        );
      } else {
        toast.success(
          publish
            ? `"${saved?.sectionName || activeSection.sectionName}" published successfully!`
            : `"${saved?.sectionName || activeSection.sectionName}" saved as draft.`
        );
      }
    } catch (err) {
      const msg = err?.message || 'Error saving course section';
      setServerError(msg);
      toast.error(msg);
      window.setTimeout(() => serverErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishAllSections = async () => {
    setServerError('');
    const nextCourseSlug = normalizeCourseSlug(courseSlug || courseName);
    const nextGroupId = courseGroupId || nextCourseSlug;

    const preparedSections = sections.map((sec) => withPublishDefaults(sec, courseName));
    for (const sec of preparedSections) {
      const secErrors = validateSectionTarget(sec, true);
      if (Object.keys(secErrors).length > 0) {
        setActiveClientId(sec.clientId);
        setErrors(secErrors);
        toast.error(`Please fix highlighted fields in "${sec.sectionName || 'Section'}" before publishing all.`);
        const firstKey = Object.keys(secErrors)[0];
        window.setTimeout(() => focusFieldByKey(firstKey), 120);
        return;
      }
    }

    try {
      setSaving(true);
      let sharedImagePath =
        preparedSections.find((s) => s.featuredImage)?.featuredImage || '';
      const updatedMap = new Map();
      let nextActiveId = activeClientId;

      for (const sec of preparedSections) {
        const saved = await persistSectionToApi(sec, {
          publish: true,
          nextCourseSlug,
          nextGroupId,
          sharedImagePath,
        });
        if (saved?.featuredImage && !sharedImagePath) {
          sharedImagePath = saved.featuredImage;
        }
        const mapped = mapSavedSectionToState(saved, sec);
        updatedMap.set(sec.clientId, mapped);
        if (sec.clientId === activeClientId && saved?._id) {
          nextActiveId = saved._id;
        }
      }

      setCourseGroupId(nextGroupId);
      setCourseSlug(nextCourseSlug);
      setIsSlugLocked(false);
      setSections(preparedSections.map((sec) => updatedMap.get(sec.clientId) || sec));
      setActiveClientId(nextActiveId);
      setErrors({});
      toast.success(`Published all ${preparedSections.length} section menus for ${courseName.trim()}!`);
    } catch (err) {
      const msg = err?.message || 'Error publishing all course sections';
      setServerError(msg);
      toast.error(msg);
      window.setTimeout(() => serverErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    } finally {
      setSaving(false);
    }
  };

  const quickPresetsToAdd = useMemo(
    () =>
      COURSE_SECTION_PRESETS.filter(
        (p) => !sections.some((s) => s.sectionSlug === p.slug)
      ).slice(0, 6),
    [sections]
  );

  const generatedPublicUrl = useMemo(() => {
    const c = normalizeCourseSlug(courseSlug || courseName);
    const s = normalizeCourseSlug(activeSection?.sectionSlug || '');
    return c && s ? `/exam/${c}/${s}` : '';
  }, [courseSlug, courseName, activeSection]);

  const errorEntries = Object.entries(errors).filter(([, v]) => Boolean(v));
  const unpublishedSectionsCount = sections.filter(
    (s) => !s._id || s.status !== 'published'
  ).length;
  const summaryLen = stripHtmlToPlainText(activeSection?.summary || '').length;
  const metaTitleLen = (activeSection?.seo?.metaTitle || '').trim().length;
  const metaDescLen = (activeSection?.seo?.metaDescription || '').trim().length;

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-5.5rem)] flex items-center justify-center">
        <AdminLoader
          text="Loading Exam Hub Workspace..."
          subtext="Fetching saved exam sections, tables, live updates, and SEO data"
          minHeight="min-h-[420px]"
        />
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-5.5rem)] flex flex-col gap-5 pb-10 text-slate-900">
      {/* Top Server Error Banner */}
      {serverError && (
        <div
          ref={serverErrorRef}
          tabIndex={-1}
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-rose-900 shadow-xs flex items-start justify-between gap-3 outline-none"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-rose-800">
                Action Could Not Be Completed
              </p>
              <p className="text-xs font-medium text-rose-700 mt-0.5">{serverError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setServerError('')}
            className="text-rose-400 hover:text-rose-700 cursor-pointer p-1"
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Validation Summary Alert (Clickable items scroll & focus via refs) */}
      {errorEntries.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50/90 p-4 text-red-900 shadow-xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-red-800">
                Validation Issues ({errorEntries.length}) — Click an issue to jump &amp; fix
              </h4>
              <ul className="mt-1.5 space-y-1 text-xs text-red-700">
                {errorEntries.map(([key, msg]) => (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => focusFieldByKey(key)}
                      className="text-left hover:underline font-medium cursor-pointer"
                    >
                      &bull; {msg}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setErrors({})}
            className="p-1 text-red-400 hover:text-red-700 cursor-pointer"
            aria-label="Clear validation warnings"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Top Sticky Action Header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/edu-admin/exam-pages"
              className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-white p-2.5 text-slate-700 hover:border-blue-300 hover:text-[#0b63b6] transition shrink-0"
              title="Back to Exam Hubs List"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0b63b6]">
                <Sparkles size={13} />
                Superadmin Exam Hub Workspace
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">
                {courseName ? `Exam Hub: ${courseName}` : 'Create / Edit Exam Hub'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure exam overview, admit cards, exam pattern, results, mock tests, institutes, live updates &amp; custom tabs.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadCourseHub()}
              disabled={loading || !courseSlug.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:border-blue-300 hover:text-[#0b63b6] disabled:opacity-50 cursor-pointer transition"
            >
              <RefreshCw size={14} />
              <span>Load Existing</span>
            </button>

            {generatedPublicUrl && activeSection?._id && (
              <Link
                href={generatedPublicUrl}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-white hover:border-emerald-300 hover:text-emerald-700 transition"
              >
                <ExternalLink size={14} />
                <span>View Page</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => handleSaveSection(false)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer transition"
            >
              <Save size={14} />
              <span>{saving ? 'Saving...' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveSection(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50 cursor-pointer transition"
            >
              <CheckCircle2 size={14} />
              <span>{saving ? 'Publishing...' : 'Publish Section'}</span>
            </button>

            {sections.length > 1 && (
              <button
                type="button"
                onClick={handlePublishAllSections}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50 cursor-pointer transition"
              >
                <Layers size={14} />
                <span>
                  {saving ? 'Publishing...' : `Publish All Tabs (${sections.length})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Exam Name & Exam Slug Row */}
        <div className="grid gap-4 md:grid-cols-2 pt-4 border-t border-slate-100">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Exam Name <span className="text-red-500">*</span>
              </label>
              <span className="text-[10.5px] font-semibold text-slate-400">
                {courseName.trim().length}/100
              </span>
            </div>
            <input
              ref={courseNameRef}
              value={courseName}
              onChange={(e) => handleCourseNameChange(e.target.value)}
              maxLength={100}
              placeholder="e.g., NDA, SSC CGL, UPSC CSE, RRB NTPC"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold outline-none transition ${
                errors.courseName
                  ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                  : 'border-slate-300 focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20'
              }`}
            />
            {errors.courseName && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.courseName}</p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700">
                Exam URL Slug <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsSlugLocked((p) => !p)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b63b6] hover:underline cursor-pointer"
              >
                {isSlugLocked ? <Lock size={11} /> : <Unlock size={11} />}
                <span>{isSlugLocked ? 'Auto-sync locked' : 'Custom editable'}</span>
              </button>
            </div>
            <div
              className={`flex items-center rounded-xl border px-3 py-2 font-mono text-xs transition ${
                errors.courseSlug
                  ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                  : isSlugLocked
                    ? 'border-slate-200 bg-slate-50 text-slate-600'
                    : 'border-slate-300 bg-white text-slate-900 focus-within:border-[#0b63b6] focus-within:ring-2 focus-within:ring-[#0b63b6]/20'
              }`}
            >
              <Link2 size={13} className="mr-2 text-slate-400 shrink-0" />
              <span className="text-slate-400 mr-1">/exam/</span>
              <input
                ref={courseSlugRef}
                value={courseSlug}
                readOnly={isSlugLocked}
                onChange={(e) => {
                  clearFieldError('courseSlug');
                  setCourseSlug(normalizeCourseSlug(e.target.value));
                }}
                placeholder="nda"
                className="w-full bg-transparent outline-none font-bold text-slate-900"
              />
            </div>
            {errors.courseSlug && (
              <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.courseSlug}</p>
            )}
          </div>
        </div>

        {/* Age Eligibility Config (Shows Compact Age Calculator in Overview) */}
        <div
          ref={ageEligibilityWrapRef}
          tabIndex={-1}
          className={`rounded-xl border p-4 space-y-3 outline-none transition ${
            errors.ageEligibility
              ? 'border-red-300 bg-red-50/40 ring-2 ring-red-500/15'
              : 'border-blue-200/80 bg-blue-50/35'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Calculator size={15} className="text-[#0b63b6] shrink-0" />
              <span>
                Age Eligibility Criteria (Shows Compact Age Calculator below TOC on{' '}
                <span className="text-[#0b63b6]">Overview</span>)
              </span>
            </div>

            <label className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(activeSection?.ageEligibility?.enabled)}
                onChange={(e) => updateSharedAgeEligibility('enabled', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-[#0b63b6] focus:ring-[#0b63b6]"
              />
              <span>
                {activeSection?.ageEligibility?.enabled
                  ? 'Calculator Visible on Overview'
                  : 'Enable Calculator'}
              </span>
            </label>
          </div>

          {errors.ageEligibility && (
            <p className="text-[11px] font-semibold text-red-600">{errors.ageEligibility}</p>
          )}

          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Min Age (Years)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="99"
                value={activeSection?.ageEligibility?.minAgeYears ?? ''}
                onChange={(e) => updateSharedAgeEligibility('minAgeYears', e.target.value)}
                placeholder="e.g. 16.5 or 18"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Max Age (Years)
              </label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="99"
                value={activeSection?.ageEligibility?.maxAgeYears ?? ''}
                onChange={(e) => updateSharedAgeEligibility('maxAgeYears', e.target.value)}
                placeholder="e.g. 19.5 or 27"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Age Cutoff Date (Optional)
              </label>
              <input
                type="date"
                value={activeSection?.ageEligibility?.asOfDate || ''}
                onChange={(e) => updateSharedAgeEligibility('asOfDate', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Earliest DOB (Optional)
              </label>
              <input
                type="date"
                value={activeSection?.ageEligibility?.minDob || ''}
                onChange={(e) => updateSharedAgeEligibility('minDob', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                Latest DOB (Optional)
              </label>
              <input
                type="date"
                value={activeSection?.ageEligibility?.maxDob || ''}
                onChange={(e) => updateSharedAgeEligibility('maxDob', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <input
              value={activeSection?.ageEligibility?.note || ''}
              onChange={(e) => updateSharedAgeEligibility('note', e.target.value)}
              maxLength={220}
              placeholder="Optional relaxation / eligibility note (e.g., Unmarried candidates; OBC +3 yrs, SC/ST +5 yrs)"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
            />
            {(activeSection?.ageEligibility?.minAgeYears ||
              activeSection?.ageEligibility?.maxAgeYears) && (
              <span className="text-[11px] font-bold text-[#0b63b6] bg-white border border-blue-200 rounded-lg px-2.5 py-1 shrink-0">
                Rule:{' '}
                {[
                  activeSection.ageEligibility.minAgeYears &&
                    `Min ${formatAgeYearsText(activeSection.ageEligibility.minAgeYears)}`,
                  activeSection.ageEligibility.maxAgeYears &&
                    `Max ${formatAgeYearsText(activeSection.ageEligibility.maxAgeYears)}`,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </span>
            )}
          </div>

          {/* Category-Wise Age Filter Rules (General / OBC / SC / ST / Custom) */}
          <div className="pt-2.5 border-t border-blue-200/70 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-bold text-slate-700">
                Category-Wise Age Limits (Optional — adds Category filter like General, OBC, SC / ST)
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={addStandardCategoryPresets}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#0b63b6] cursor-pointer transition"
                >
                  <Plus size={11} />
                  <span>Add General, OBC (+3), SC/ST (+5)</span>
                </button>
                <button
                  type="button"
                  onClick={addCustomCategoryRule}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:border-blue-300 px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer transition"
                >
                  <Plus size={11} />
                  <span>Add Category</span>
                </button>
              </div>
            </div>

            {(activeSection?.ageEligibility?.categoryRules || []).length > 0 && (
              <div className="space-y-2">
                {activeSection.ageEligibility.categoryRules.map((cat) => (
                  <div
                    key={cat.key}
                    className="rounded-lg border border-blue-200/70 bg-white p-2.5 grid gap-2 sm:grid-cols-[1.2fr_0.75fr_0.75fr_1fr_1fr_auto] items-end"
                  >
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                        Category Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        value={cat.label || ''}
                        onChange={(e) => updateCategoryRuleField(cat.key, 'label', e.target.value)}
                        placeholder="e.g. OBC / SC / ST / EWS"
                        maxLength={50}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                        Min Age
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="99"
                        value={cat.minAgeYears ?? ''}
                        onChange={(e) =>
                          updateCategoryRuleField(cat.key, 'minAgeYears', e.target.value)
                        }
                        placeholder="e.g. 18"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs outline-none focus:border-[#0b63b6]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                        Max Age
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="99"
                        value={cat.maxAgeYears ?? ''}
                        onChange={(e) =>
                          updateCategoryRuleField(cat.key, 'maxAgeYears', e.target.value)
                        }
                        placeholder="e.g. 30"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs outline-none focus:border-[#0b63b6]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                        Earliest DOB
                      </label>
                      <input
                        type="date"
                        value={cat.minDob || ''}
                        onChange={(e) => updateCategoryRuleField(cat.key, 'minDob', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold text-slate-600">
                        Latest DOB
                      </label>
                      <input
                        type="date"
                        value={cat.maxDob || ''}
                        onChange={(e) => updateCategoryRuleField(cat.key, 'maxDob', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCategoryRule(cat.key)}
                      className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section Tabs Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers size={15} className="text-[#0b63b6]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Course Sections ({sections.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {quickPresetsToAdd.map((preset) => (
              <button
                key={preset.slug}
                type="button"
                onClick={() => handleAddPresetOrCustomSection(preset)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:text-[#0b63b6] cursor-pointer transition"
              >
                <Plus size={11} />
                <span>{preset.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setCustomModalError('');
                setAddOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 text-xs font-bold text-[#0b63b6] cursor-pointer transition"
            >
              <Plus size={13} />
              <span>Add / Custom Tab</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {sections.map((sec) => {
            const active = sec.clientId === activeClientId;
            return (
              <button
                key={sec.clientId}
                type="button"
                onClick={() => {
                  setErrors({});
                  setActiveClientId(sec.clientId);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-white hover:text-[#0b63b6]'
                }`}
              >
                {(sec.sectionSlug === 'live-updates' || sec.sectionSlug === 'live-news') && (
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                )}
                <span>{sec.sectionName || 'Untitled Section'}</span>
                {sec._id ? (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      sec.status === 'published'
                        ? active
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'bg-emerald-100 text-emerald-700'
                        : active
                          ? 'bg-slate-600 text-slate-200'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {sec.status}
                  </span>
                ) : (
                  <span className="text-[10px] opacity-65">(unsaved)</span>
                )}
              </button>
            );
          })}
        </div>

        {unpublishedSectionsCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2 text-[11px] font-semibold text-amber-900">
            <span>
              {unpublishedSectionsCount} tab{unpublishedSectionsCount > 1 ? 's are' : ' is'} still Draft or Unsaved and won&apos;t show in the public menu until published.
            </span>
            {sections.length > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={handlePublishAllSections}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50 transition"
              >
                Publish All Tabs Now
              </button>
            )}
          </div>
        )}
      </section>

      {/* Main Editor Grid */}
      <div className="grid gap-5 xl:grid-cols-[1.7fr_0.9fr] items-start">
        <div className="space-y-5 min-w-0">
          {/* Active Section Specs */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-extrabold text-[#0b63b6] uppercase tracking-wider">
                  Editing Section
                </span>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {activeSection?.sectionName} Settings
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSectionToDelete(activeSection)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-700 cursor-pointer transition"
              >
                <Trash2 size={13} />
                <span>Remove Section</span>
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Section Tab Name <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {(activeSection?.sectionName || '').trim().length}/50
                  </span>
                </div>
                <input
                  ref={sectionNameRef}
                  value={activeSection?.sectionName || ''}
                  onChange={(e) => updateActiveSection('sectionName', e.target.value)}
                  maxLength={50}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition ${
                    errors.sectionName
                      ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                      : 'border-slate-300 focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20'
                  }`}
                />
                {errors.sectionName && (
                  <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.sectionName}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    Section URL Slug <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {(activeSection?.sectionSlug || '').trim().length}/50
                  </span>
                </div>
                <input
                  ref={sectionSlugRef}
                  value={activeSection?.sectionSlug || ''}
                  onChange={(e) => updateActiveSection('sectionSlug', e.target.value)}
                  maxLength={50}
                  placeholder="overview"
                  className={`w-full rounded-xl border px-3.5 py-2.5 font-mono text-xs outline-none transition ${
                    errors.sectionSlug
                      ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                      : 'border-slate-300 focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20'
                  }`}
                />
                {errors.sectionSlug && (
                  <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.sectionSlug}</p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Page Title (H1) <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] font-semibold text-slate-400">
                      ({(activeSection?.title || '').trim().length}/140)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => insertYearIntoField(titleRef, 'title')}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#0b63b6] hover:bg-blue-100 cursor-pointer"
                  >
                    <Plus size={10} />
                    <span>{COURSE_YEAR_TOKEN}</span>
                  </button>
                </div>
                <input
                  ref={titleRef}
                  value={activeSection?.title || ''}
                  onChange={(e) => updateActiveSection('title', e.target.value)}
                  maxLength={140}
                  placeholder="e.g. NDA {{year}} Overview, Syllabus & Updates"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs outline-none transition ${
                    errors.title
                      ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                      : 'border-slate-300 focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20'
                  }`}
                />
                {errors.title && (
                  <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.title}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  Tab Display Order
                </label>
                <input
                  type="number"
                  min={0}
                  value={activeSection?.displayOrder ?? 0}
                  onChange={(e) => updateActiveSection('displayOrder', Number(e.target.value || 0))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs outline-none focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20"
                />
              </div>
            </div>

            {/* Course Featured Image */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <ImageIcon size={14} className="text-[#0b63b6]" />
                  <span>Course Banner / Thumbnail (Max 200 KB)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMediaModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-[#0b63b6] cursor-pointer transition"
                >
                  <FolderOpen size={13} />
                  <span>Choose from Media Library</span>
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-[1fr_170px] items-center">
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white hover:border-[#0b63b6] px-4 py-4 text-xs font-semibold text-slate-600 cursor-pointer transition">
                  <Upload size={15} className="text-[#0b63b6]" />
                  <span>Upload Image File (PNG, JPG, WEBP &bull; max 200 KB)</span>
                  <input
                    type="file"
                    accept={IMAGE_ACCEPT_ATTRIBUTE}
                    onChange={(e) => handleFeaturedImageFile(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>

                <div className="h-24 rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center">
                  {activeSection?.featuredImagePreview ? (
                    <img
                      src={activeSection.featuredImagePreview}
                      alt="Course preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] text-slate-400">No Image Set</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Summary, Body / Live Updates, Table & FAQs */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <PencilLine size={16} className="text-[#0b63b6]" />
              <h3 className="text-sm font-extrabold text-slate-900">
                {isLiveUpdatesSection ? 'Summary & Live Updates Stream' : 'Summary, Body Content & Builders'}
              </h3>
            </div>

            {/* Section Summary */}
            <div ref={summaryWrapRef} tabIndex={-1} className="outline-none">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Section Intro Summary <span className="text-red-500">* (required to publish)</span>
                  </label>
                  <span className="text-[10px] font-semibold text-slate-400">
                    ({summaryLen} chars)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateActiveSection(
                      'summary',
                      `${activeSection?.summary || ''}${COURSE_YEAR_TOKEN}`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#0b63b6] hover:bg-blue-100 cursor-pointer"
                >
                  <Plus size={10} />
                  <span>Insert {COURSE_YEAR_TOKEN}</span>
                </button>
              </div>

              <div
                className={`overflow-hidden rounded-xl border ${
                  errors.summary ? 'border-red-400 ring-2 ring-red-500/15' : 'border-slate-200'
                }`}
              >
                <JoditEditorWrapper
                  value={activeSection?.summary || ''}
                  onChange={(val) => updateActiveSection('summary', val)}
                  height={240}
                  placeholder="Write an engaging summary shown in the bordered callout box at the top of the page..."
                  showYearToken
                />
              </div>
              {errors.summary && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.summary}</p>
              )}
            </div>

            {isLiveUpdatesSection ? (
              <div
                ref={liveNewsWrapRef}
                tabIndex={-1}
                className="rounded-xl border border-rose-200 bg-rose-50/20 p-4 space-y-4 outline-none"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 pb-3">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-600" />
                      </span>
                      <span>Live News Updates Timeline ({(activeSection?.liveNews || []).length})</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Add breaking updates shown chronologically with expandable details on /exam/{normalizeCourseSlug(courseSlug || 'slug')}/live-updates.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addLiveNewsRow}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs cursor-pointer transition"
                  >
                    <Plus size={14} />
                    <span>Add Live Update</span>
                  </button>
                </div>

                {errors.liveNews && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                    {errors.liveNews}
                  </p>
                )}

                {(activeSection?.liveNews || []).length === 0 ? (
                  <div className="rounded-xl border border-dashed border-rose-200 bg-white p-6 text-center text-xs text-slate-500">
                    No live updates posted yet. Click <strong>Add Live Update</strong> above to publish the first timeline entry.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(activeSection?.liveNews || []).map((item, idx) => (
                      <div
                        key={item.clientId}
                        className="rounded-xl border border-rose-200/90 bg-white p-4 shadow-2xs space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10.5px] font-extrabold text-rose-700 uppercase">
                            Live Entry #{idx + 1}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              value={item.time || ''}
                              onChange={(e) => updateLiveNewsRow(item.clientId, 'time', e.target.value)}
                              placeholder="05:30 PM IST • 05 Dec 2026"
                              className="w-48 rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-rose-400"
                            />
                            <button
                              type="button"
                              onClick={() => moveLiveNewsRow(idx, -1)}
                              disabled={idx === 0}
                              className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveLiveNewsRow(idx, 1)}
                              disabled={idx === (activeSection?.liveNews?.length || 1) - 1}
                              className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLiveNewsRow(item.clientId)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            Headline / Title <span className="text-red-500">*</span>
                          </label>
                          <input
                            value={item.title || ''}
                            onChange={(e) => updateLiveNewsRow(item.clientId, 'title', e.target.value)}
                            placeholder="e.g. NDA {{year}} Application Window Extended — Official Notice Released"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-rose-500"
                          />
                        </div>

                        <div className="grid gap-3 md:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Expandable Details
                            </label>
                            <textarea
                              value={item.description || ''}
                              onChange={(e) =>
                                updateLiveNewsRow(item.clientId, 'description', e.target.value)
                              }
                              placeholder="Detailed explanation revealed when clicking Read more details..."
                              rows={2}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 outline-none focus:border-rose-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Reference / Notification URL (Optional)
                            </label>
                            <input
                              value={item.link || ''}
                              onChange={(e) => updateLiveNewsRow(item.clientId, 'link', e.target.value)}
                              placeholder="https://..."
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 outline-none focus:border-rose-500"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Main Rich Text Content */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">
                      Main Guide Content <span className="text-slate-400 font-medium">(Headings create Table of Contents automatically)</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveSection(
                          'content',
                          `${activeSection?.content || ''}${COURSE_YEAR_TOKEN}`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-[#0b63b6] hover:bg-blue-100 cursor-pointer"
                    >
                      <Plus size={10} />
                      <span>Insert {COURSE_YEAR_TOKEN}</span>
                    </button>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200">
                    <JoditEditorWrapper
                      value={activeSection?.content || ''}
                      onChange={(val) => updateActiveSection('content', val)}
                      height={400}
                      placeholder="Write detailed course highlights, tables, exam pattern, syllabus, and preparation steps..."
                      showYearToken
                    />
                  </div>
                </div>

                {/* Year-wise / Quick Links Table Builder */}
                <div
                  ref={tableWrapRef}
                  tabIndex={-1}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3 outline-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900">
                        Highlights / Year-wise Quick Links Table
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Rendered in State Highlights blue-header table format with download/view links.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addTableRow}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:border-blue-300 hover:text-[#0b63b6] px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer transition"
                    >
                      <Plus size={12} />
                      <span>Add Row</span>
                    </button>
                  </div>

                  {errors.tableData && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                      {errors.tableData}
                    </p>
                  )}

                  <div className="space-y-2.5">
                    {(activeSection?.tableData || []).map((row, idx) => (
                      <div
                        key={row.clientId}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs flex flex-col sm:flex-row gap-3 items-start"
                      >
                        <div className="grid flex-1 gap-3 sm:grid-cols-3 w-full">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                              Year / Particular #{idx + 1}
                            </label>
                            <input
                              value={row.year || ''}
                              onChange={(e) => updateTableRow(row.clientId, 'year', e.target.value)}
                              placeholder="2026 / Conducting Body"
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                              Description / Detail
                            </label>
                            <input
                              value={row.description || ''}
                              onChange={(e) =>
                                updateTableRow(row.clientId, 'description', e.target.value)
                              }
                              placeholder="UPSC / Official Paper PDF"
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                              Link / PDF URL (Optional)
                            </label>
                            <input
                              value={row.file || ''}
                              onChange={(e) => updateTableRow(row.clientId, 'file', e.target.value)}
                              placeholder="https://..."
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeTableRow(row.clientId)}
                          className="sm:mt-6 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* FAQs Builder */}
                <div
                  ref={faqWrapRef}
                  tabIndex={-1}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3 outline-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900">
                        Frequently Asked Questions
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Displayed as an interactive accordion at the bottom of the course section page.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addFaqRow}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:border-blue-300 hover:text-[#0b63b6] px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer transition"
                    >
                      <Plus size={12} />
                      <span>Add FAQ</span>
                    </button>
                  </div>

                  {errors.faqs && (
                    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                      {errors.faqs}
                    </p>
                  )}

                  <div className="space-y-3">
                    {(activeSection?.faqs || []).map((faq, idx) => (
                      <div
                        key={faq.clientId}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                              Question #{idx + 1}
                            </label>
                            <input
                              value={faq.question || ''}
                              onChange={(e) => updateFaqRow(faq.clientId, 'question', e.target.value)}
                              placeholder="Enter question..."
                              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFaqRow(faq.clientId)}
                            className="mt-5 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                            Answer
                          </label>
                          <div className="overflow-hidden rounded-lg border border-slate-200">
                            <JoditEditorWrapper
                              value={faq.answer || ''}
                              onChange={(val) => updateFaqRow(faq.clientId, 'answer', val)}
                              height={150}
                              showYearToken
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Right Column: SEO Meta + Preview Card */}
        <aside className="space-y-5 lg:sticky lg:top-16">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Save size={15} className="text-[#0b63b6]" />
              <h3 className="text-sm font-extrabold text-slate-900">SEO Meta Settings</h3>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={activeSection?.seo?.allowIndexing ?? true}
                onChange={(e) => updateActiveSeo('allowIndexing', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0b63b6] focus:ring-[#0b63b6]"
              />
              <span>Allow Search Engine Indexing</span>
            </label>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Meta Title <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-bold ${
                      metaTitleLen >= 30 && metaTitleLen <= 60
                        ? 'text-emerald-600'
                        : metaTitleLen > 70
                          ? 'text-red-600'
                          : 'text-slate-400'
                    }`}
                  >
                    ({metaTitleLen}/70)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => insertYearIntoSeo(metaTitleRef, 'metaTitle')}
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#0b63b6] hover:bg-blue-100 cursor-pointer"
                >
                  <Plus size={10} />
                  <span>{COURSE_YEAR_TOKEN}</span>
                </button>
              </div>
              <input
                ref={metaTitleRef}
                value={activeSection?.seo?.metaTitle || ''}
                onChange={(e) => updateActiveSeo('metaTitle', e.target.value)}
                maxLength={70}
                placeholder="SEO Meta Title (30–60 chars)"
                className={`w-full rounded-xl border px-3.5 py-2 text-xs outline-none transition ${
                  errors.metaTitle
                    ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                    : 'border-slate-300 focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20'
                }`}
              />
              {errors.metaTitle && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">{errors.metaTitle}</p>
              )}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Meta Description <span className="text-red-500">*</span>
                  </label>
                  <span
                    className={`text-[10px] font-bold ${
                      metaDescLen >= 70 && metaDescLen <= 160
                        ? 'text-emerald-600'
                        : metaDescLen > 160
                          ? 'text-red-600'
                          : 'text-slate-400'
                    }`}
                  >
                    ({metaDescLen}/160)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => insertYearIntoSeo(metaDescriptionRef, 'metaDescription')}
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#0b63b6] hover:bg-blue-100 cursor-pointer"
                >
                  <Plus size={10} />
                  <span>{COURSE_YEAR_TOKEN}</span>
                </button>
              </div>
              <textarea
                ref={metaDescriptionRef}
                value={activeSection?.seo?.metaDescription || ''}
                onChange={(e) => updateActiveSeo('metaDescription', e.target.value)}
                rows={4}
                maxLength={160}
                placeholder="SEO Meta Description (70–160 chars)"
                className={`w-full rounded-xl border px-3.5 py-2 text-xs outline-none transition ${
                  errors.metaDescription
                    ? 'border-red-400 bg-red-50/40 ring-2 ring-red-500/15'
                    : 'border-slate-300 focus:border-[#0b63b6] focus:ring-2 focus:ring-[#0b63b6]/20'
                }`}
              />
              {errors.metaDescription && (
                <p className="mt-1 text-[11px] font-semibold text-red-600">
                  {errors.metaDescription}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700">
                Meta Keywords <span className="text-slate-400 font-medium">(comma-separated)</span>
              </label>
              <input
                value={activeSection?.seo?.metaKeywords || ''}
                onChange={(e) => updateActiveSeo('metaKeywords', e.target.value)}
                placeholder="nda exam, nda admit card, nda live updates"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/70 to-white p-5 shadow-xs space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#0b63b6]">
              Generated Public Route
            </div>
            <div className="font-mono text-xs font-bold text-slate-900 break-all">
              {generatedPublicUrl || '/exam/<exam-slug>/<section-slug>'}
            </div>
            <p className="text-[11px] text-slate-500">
              Each section renders at this URL in the State Portal desktop &amp; mobile layout.
            </p>
          </section>

          {isInstitutesSection && (
            <section className="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs">
              <CourseInstituteSelector
                selectedInstitutes={activeSection?.selectedInstitutes || []}
                onChange={(nextList) => updateActiveSection('selectedInstitutes', nextList)}
                courseName={courseName}
                compactSidebar
              />
            </section>
          )}
        </aside>
      </div>

      {/* Add Preset / Custom Section Dialog */}
      {addOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 px-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Add Course Page Section
                </h3>
                <p className="text-xs text-slate-500">
                  Choose a recommended section tab or create your own custom URL section.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {COURSE_SECTION_PRESETS.map((preset) => {
                const alreadyExists = sections.some((s) => s.sectionSlug === preset.slug);
                return (
                  <button
                    key={preset.slug}
                    type="button"
                    onClick={() => handleAddPresetOrCustomSection(preset)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      alreadyExists
                        ? 'border-emerald-200 bg-emerald-50/50 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/60'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center justify-between gap-1">
                      <span>{preset.label}</span>
                      {alreadyExists && (
                        <span className="text-[9px] uppercase font-extrabold text-emerald-700">
                          Added
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] font-mono text-slate-500">
                      /{preset.slug}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="text-xs font-extrabold text-slate-800">
                Or Create Your Own Custom Section
              </div>
              {customModalError && (
                <p className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
                  {customModalError}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  ref={customSectionNameRef}
                  value={customSectionName}
                  onChange={(e) => {
                    setCustomModalError('');
                    setCustomSectionName(e.target.value);
                  }}
                  placeholder="Section Name (e.g., Physical Test)"
                  maxLength={50}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs outline-none focus:border-[#0b63b6]"
                />
                <input
                  ref={customSectionSlugRef}
                  value={customSectionSlug}
                  onChange={(e) => {
                    setCustomModalError('');
                    setCustomSectionSlug(normalizeCourseSlug(e.target.value));
                  }}
                  placeholder="section-slug (e.g., physical-test)"
                  maxLength={50}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs outline-none focus:border-[#0b63b6]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPresetOrCustomSection(null)}
                  className="rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Add Custom Section
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        onSelect={handleMediaLibrarySelect}
        targetType="featured"
      />

      <DeleteConfirmModal
        isOpen={Boolean(sectionToDelete)}
        onClose={() => setSectionToDelete(null)}
        onConfirm={confirmRemoveSection}
        isLoading={deletingSection}
        title="Remove Course Section?"
        itemName={sectionToDelete?.sectionName || ''}
        description={`Remove this section from "${courseName || 'this course'}"? Saved sections will be moved to trash.`}
      />
    </div>
  );
}
