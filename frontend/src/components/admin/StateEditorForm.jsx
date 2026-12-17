'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  ArrowLeft,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  Trash2,
  Globe,
  Landmark,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Building2,
  Layers,
} from 'lucide-react';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import RichEditorWithMedia from '@/components/admin/RichEditorWithMedia';
import StateTabSectionEditor, {
  STATE_PORTAL_TAB_CONFIGS,
} from '@/components/admin/StateTabSectionEditor';
import { getImageUrl } from '@/utils/image';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { cleanHtmlContent, stripHtmlToPlainText } from '@/utils/cleanHtml';
import { BACKEND_URL } from '@/utils/api';

const SECTION_TABS = [
  { id: 'all', label: 'All Sections', icon: Layers },
  { id: 'general', label: 'Overview', icon: Landmark },
  ...STATE_PORTAL_TAB_CONFIGS.map((cfg) => ({
    id: cfg.sectionId,
    label: cfg.tabLabel,
    icon: cfg.icon,
  })),
  { id: 'institute', label: 'Institutes', icon: Building2 },
];

const normalizeSectionQuery = (raw = 'all') => {
  const val = String(raw || 'all').trim().toLowerCase();
  if (val === 'admit-cards' || val === 'admit-card') return 'admit_cards';
  if (val === 'mcq-question' || val === 'mcq-questions' || val === 'mcqs') return 'mcq';
  if (val === 'exam-calendar' || val === 'exam-calander' || val === 'calendar') return 'exam_calendar';
  if (val === 'overview') return 'general';
  if (val === 'institutes') return 'institute';
  return SECTION_TABS.some((t) => t.id === val) ? val : 'all';
};

const createEmptySeo = () => ({
  allow_indexing: true,
  custom_h1: '',
  meta_title: '',
  meta_keywords: '',
  meta_description: '',
});

const createEmptyTabData = () => ({
  title: '',
  subtitle: '',
  featured_image: '',
  top_description: '',
  bottom_description: '',
  title_hi: '',
  top_description_hi: '',
  bottom_description_hi: '',
  seo: createEmptySeo(),
  seo_hi: createEmptySeo(),
});

const createInitialTabContents = () => ({
  overview: createEmptyTabData(),
  jobs: createEmptyTabData(),
  admit_cards: createEmptyTabData(),
  results: createEmptyTabData(),
  mcq: createEmptyTabData(),
  articles: createEmptyTabData(),
  news: createEmptyTabData(),
  syllabus: createEmptyTabData(),
  exam_calendar: createEmptyTabData(),
  institute: createEmptyTabData(),
});

const hydrateTabContentsFromState = (item = {}) => {
  const rawTabs = item.tab_contents || {};
  const hydrateGeneric = (key) => {
    const src = rawTabs[key] || {};
    return {
      ...createEmptyTabData(),
      title: src.title || '',
      subtitle: src.subtitle || '',
      featured_image: src.featured_image || '',
      top_description: cleanHtmlContent(src.top_description || ''),
      bottom_description: cleanHtmlContent(src.bottom_description || ''),
      title_hi: src.title_hi || '',
      top_description_hi: cleanHtmlContent(src.top_description_hi || ''),
      bottom_description_hi: cleanHtmlContent(src.bottom_description_hi || ''),
      seo: {
        ...createEmptySeo(),
        ...(src.seo || {}),
      },
      seo_hi: {
        ...createEmptySeo(),
        ...(src.seo_hi || {}),
      },
    };
  };

  const overviewBase = hydrateGeneric('overview');
  const jobsBase = hydrateGeneric('jobs');
  const mcqBase = hydrateGeneric('mcq');
  const instituteBase = hydrateGeneric('institute');

  return {
    overview: {
      ...overviewBase,
      seo: {
        ...overviewBase.seo,
        allow_indexing: rawTabs.overview?.seo?.allow_indexing ?? item.seo?.allow_indexing ?? true,
        meta_title: rawTabs.overview?.seo?.meta_title || item.seo?.meta_title || '',
        meta_keywords: rawTabs.overview?.seo?.meta_keywords || item.seo?.meta_keywords || '',
        meta_description: rawTabs.overview?.seo?.meta_description || item.seo?.meta_description || '',
      },
    },
    jobs: {
      ...jobsBase,
      title: jobsBase.title || item.jobs_title || '',
      subtitle: jobsBase.subtitle || item.jobs_subtitle || '',
      bottom_description: jobsBase.bottom_description || cleanHtmlContent(item.job_description || ''),
      seo: {
        ...jobsBase.seo,
        allow_indexing: rawTabs.jobs?.seo?.allow_indexing ?? item.jobs_seo?.allow_indexing ?? true,
        meta_title: jobsBase.seo.meta_title || item.jobs_seo?.meta_title || '',
        meta_keywords: jobsBase.seo.meta_keywords || item.jobs_seo?.meta_keywords || '',
        meta_description: jobsBase.seo.meta_description || item.jobs_seo?.meta_description || '',
      },
    },
    admit_cards: hydrateGeneric('admit_cards'),
    results: hydrateGeneric('results'),
    mcq: {
      ...mcqBase,
      title: mcqBase.title || item.mcq_title || item.seo?.custom_h1 || '',
      title_hi: mcqBase.title_hi || item.mcq_title_hi || item.seo_hi?.custom_h1 || '',
      top_description: mcqBase.top_description || cleanHtmlContent(item.description || ''),
      top_description_hi: mcqBase.top_description_hi || cleanHtmlContent(item.description_hi || ''),
      seo: {
        ...mcqBase.seo,
        allow_indexing: rawTabs.mcq?.seo?.allow_indexing ?? item.seo?.allow_indexing ?? true,
        custom_h1: mcqBase.seo.custom_h1 || item.mcq_title || item.seo?.custom_h1 || '',
        meta_title: mcqBase.seo.meta_title || item.seo?.meta_title || '',
        meta_keywords: mcqBase.seo.meta_keywords || item.seo?.meta_keywords || '',
        meta_description: mcqBase.seo.meta_description || item.seo?.meta_description || '',
      },
      seo_hi: {
        ...mcqBase.seo_hi,
        allow_indexing: rawTabs.mcq?.seo_hi?.allow_indexing ?? true,
        custom_h1: mcqBase.seo_hi.custom_h1 || item.mcq_title_hi || item.seo_hi?.custom_h1 || '',
        meta_title: mcqBase.seo_hi.meta_title || item.seo_hi?.meta_title || '',
        meta_keywords: mcqBase.seo_hi.meta_keywords || item.seo_hi?.meta_keywords || '',
        meta_description: mcqBase.seo_hi.meta_description || item.seo_hi?.meta_description || '',
      },
    },
    articles: hydrateGeneric('articles'),
    news: hydrateGeneric('news'),
    syllabus: hydrateGeneric('syllabus'),
    exam_calendar: hydrateGeneric('exam_calendar'),
    institute: {
      ...instituteBase,
      bottom_description:
        instituteBase.bottom_description || cleanHtmlContent(item.institute_description || ''),
    },
  };
};

const hasTabSavedContent = (tab = {}) =>
  Boolean(
    tab.title?.trim() ||
      tab.featured_image?.trim() ||
      stripHtmlToPlainText(tab.top_description || '') ||
      stripHtmlToPlainText(tab.bottom_description || '') ||
      stripHtmlToPlainText(tab.top_description_hi || '') ||
      stripHtmlToPlainText(tab.bottom_description_hi || '') ||
      tab.seo?.meta_title?.trim() ||
      tab.seo_hi?.meta_title?.trim()
  );

export default function StateEditorForm({ stateId = null, isEdit = false, initialSection = 'all' }) {
  const router = useRouter();
  const { data: session } = useSession();

  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [serverMessage, setServerMessage] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  const [activeSection, setActiveSection] = useState(() => normalizeSectionQuery(initialSection));
  const [isOverviewSeoOpen, setIsOverviewSeoOpen] = useState(false);

  // Unified Media Library request state (supports image pickers, Add Media bar, and TinyMCE toolbar picker)
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaModalType, setMediaModalType] = useState('featured');
  const pendingMediaRequestRef = useRef(null);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    state_number: '',
    capital: '',
    governor: '',
    chief_minister: '',
    land_area: '',
    population: '',
    image: '',
    about_state: '',
    overview_content: '',
    tab_contents: createInitialTabContents(),
  });

  const [isCustomSlug, setIsCustomSlug] = useState(false);

  const getActiveToken = useCallback(() => getAuthToken(session), [session]);

  const slugify = (text) =>
    String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');

  useEffect(() => {
    if (!isEdit || !stateId) return;

    let isMounted = true;
    const fetchStateData = async () => {
      try {
        setInitialLoading(true);
        const token = getActiveToken();
        const res = await fetch(`${BACKEND_URL}/apis/v1/states/${stateId}`, {
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();

        if (isMounted && data.success && data.data) {
          const item = data.data;
          setFormData({
            name: item.name || '',
            slug: item.slug || '',
            state_number: item.state_number || '',
            capital: item.capital || '',
            governor: item.governor || '',
            chief_minister: item.chief_minister || '',
            land_area: item.land_area || '',
            population: item.population || '',
            image: item.image || '',
            about_state: cleanHtmlContent(item.about_state || ''),
            overview_content: cleanHtmlContent(item.overview_content || ''),
            tab_contents: hydrateTabContentsFromState(item),
          });
          setIsCustomSlug(true);
        } else if (isMounted) {
          setServerMessage({ type: 'error', text: data.message || 'Failed to load state details' });
        }
      } catch (err) {
        console.error('Error fetching state:', err);
        if (isMounted) {
          setServerMessage({ type: 'error', text: 'Error connecting to server. Please try again.' });
        }
      } finally {
        if (isMounted) setInitialLoading(false);
      }
    };

    fetchStateData();
    return () => {
      isMounted = false;
    };
  }, [isEdit, stateId, getActiveToken]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === 'name' && !isCustomSlug) {
        updated.slug = slugify(value);
      }
      return updated;
    });

    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleTabFieldChange = (tabKey, field, value) => {
    setFormData((prev) => ({
      ...prev,
      tab_contents: {
        ...prev.tab_contents,
        [tabKey]: {
          ...prev.tab_contents[tabKey],
          [field]: value,
        },
      },
    }));
  };

  const handleTabSeoChange = (tabKey, lang, field, value) => {
    const seoKey = lang === 'hi' ? 'seo_hi' : 'seo';
    setFormData((prev) => ({
      ...prev,
      tab_contents: {
        ...prev.tab_contents,
        [tabKey]: {
          ...prev.tab_contents[tabKey],
          [seoKey]: {
            ...(prev.tab_contents[tabKey]?.[seoKey] || {}),
            [field]: value,
          },
        },
      },
    }));
  };

  const handleAutoSuggestTab = (cfg) => {
    const stateName = formData.name?.trim() || 'State';
    setFormData((prev) => {
      const current = prev.tab_contents[cfg.key] || createEmptyTabData();
      const next = {
        ...current,
        title: current.title || cfg.defaults.title(stateName),
        subtitle: current.subtitle || cfg.defaults.subtitle(stateName),
        seo: {
          ...current.seo,
          allow_indexing: current.seo?.allow_indexing ?? true,
          meta_title: current.seo?.meta_title || cfg.defaults.metaTitle(stateName),
          meta_keywords: current.seo?.meta_keywords || cfg.defaults.metaKeywords(stateName),
          meta_description: current.seo?.meta_description || cfg.defaults.metaDesc(stateName),
        },
      };
      if (cfg.supportsHindi) {
        next.title_hi = current.title_hi || cfg.defaults.titleHi?.(stateName) || '';
        next.seo_hi = {
          ...current.seo_hi,
          allow_indexing: current.seo_hi?.allow_indexing ?? true,
          meta_title: current.seo_hi?.meta_title || cfg.defaults.metaTitleHi?.(stateName) || '',
          meta_keywords:
            current.seo_hi?.meta_keywords || cfg.defaults.metaKeywordsHi?.(stateName) || '',
          meta_description:
            current.seo_hi?.meta_description || cfg.defaults.metaDescHi?.(stateName) || '',
        };
      }
      return {
        ...prev,
        tab_contents: {
          ...prev.tab_contents,
          [cfg.key]: next,
        },
      };
    });
    toast.success(`Generated recommended ${cfg.tabLabel} Title & SEO suggestions!`);
  };

  const handleAutoSuggestOverviewSeo = () => {
    const stateName = formData.name?.trim() || 'State';
    setFormData((prev) => {
      const current = prev.tab_contents.overview || createEmptyTabData();
      return {
        ...prev,
        tab_contents: {
          ...prev.tab_contents,
          overview: {
            ...current,
            seo: {
              ...current.seo,
              allow_indexing: current.seo?.allow_indexing ?? true,
              meta_title:
                current.seo?.meta_title ||
                `${stateName} Overview & Govt Jobs 2026 - GK MCQs, Admit Cards & Syllabus`,
              meta_keywords:
                current.seo?.meta_keywords ||
                `${stateName} overview, ${stateName} government jobs, ${stateName} GK MCQs, ${stateName} admit card, ${stateName} results`,
              meta_description:
                current.seo?.meta_description ||
                `Complete ${stateName} government exam guide 2026: latest recruitment jobs, subject-wise GK MCQs, admit cards, results, articles, districts, and official syllabus.`,
            },
          },
        },
      };
    });
    toast.success('Generated default Overview SEO metadata!');
  };

  const handleRequestMedia = useCallback((request) => {
    pendingMediaRequestRef.current = request;
    setMediaModalType(request?.mode === 'featured' ? 'featured' : 'editor');
    setMediaModalOpen(true);
  }, []);

  const handleCloseMediaModal = () => {
    pendingMediaRequestRef.current = null;
    setMediaModalOpen(false);
  };

  const handleImageSelect = (mediaItem) => {
    if (!mediaItem) return;
    const rawUrl =
      mediaItem.file ||
      mediaItem.url ||
      mediaItem.img_url ||
      (mediaItem.path && mediaItem.name
        ? `${mediaItem.path.replace(/\/$/, '')}/${mediaItem.name}`
        : mediaItem.path) ||
      '';
    if (!rawUrl) return;

    const resolvedUrl = getImageUrl(mediaItem, '') || getImageUrl(rawUrl, rawUrl) || rawUrl;
    const altText = mediaItem.alt || mediaItem.title || mediaItem.name || 'image';
    const req = pendingMediaRequestRef.current;

    if (req?.mode === 'featured' && typeof req.onSelectUrl === 'function') {
      req.onSelectUrl(rawUrl);
    } else if (req?.mode === 'picker_callback' && typeof req.pickerCallback === 'function') {
      req.pickerCallback(resolvedUrl, { alt: altText });
    } else if (req?.mode === 'insert_html' && typeof req.insertHtml === 'function') {
      const safeAlt = String(altText).replace(/"/g, '&quot;');
      const imgHtml = `<p><img src="${resolvedUrl}" alt="${safeAlt}" style="max-width:100%; height:auto; border-radius:6px; margin:12px 0;" /></p>`;
      req.insertHtml(imgHtml);
    }

    pendingMediaRequestRef.current = null;
    setMediaModalOpen(false);
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setServerMessage(null);

    const errors = {};
    if (!formData.name?.trim()) {
      errors.name = 'State name is required';
    }
    if (!formData.slug?.trim()) {
      errors.slug = 'State slug is required';
    } else if (!/^[a-z0-9-]+$/.test(formData.slug.trim())) {
      errors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setServerMessage({ type: 'error', text: 'Please correct the highlighted errors before saving.' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      setSaving(true);
      const token = getActiveToken();
      const endpoint = isEdit
        ? `${BACKEND_URL}/apis/v1/states/${stateId}`
        : `${BACKEND_URL}/apis/v1/states`;
      const method = isEdit ? 'PUT' : 'POST';

      const sanitizedTabs = {};
      for (const key of Object.keys(formData.tab_contents)) {
        const t = formData.tab_contents[key] || {};
        sanitizedTabs[key] = {
          title: stripHtmlToPlainText(t.title || ''),
          subtitle: stripHtmlToPlainText(t.subtitle || ''),
          featured_image: String(t.featured_image || '').trim(),
          top_description: cleanHtmlContent(t.top_description || ''),
          bottom_description: cleanHtmlContent(t.bottom_description || ''),
          title_hi: stripHtmlToPlainText(t.title_hi || ''),
          top_description_hi: cleanHtmlContent(t.top_description_hi || ''),
          bottom_description_hi: cleanHtmlContent(t.bottom_description_hi || ''),
          seo: {
            allow_indexing: t.seo?.allow_indexing ?? true,
            custom_h1: stripHtmlToPlainText(t.seo?.custom_h1 || t.title || ''),
            meta_title: stripHtmlToPlainText(t.seo?.meta_title || ''),
            meta_keywords: stripHtmlToPlainText(t.seo?.meta_keywords || ''),
            meta_description: stripHtmlToPlainText(t.seo?.meta_description || ''),
          },
          seo_hi: {
            allow_indexing: t.seo_hi?.allow_indexing ?? true,
            custom_h1: stripHtmlToPlainText(t.seo_hi?.custom_h1 || t.title_hi || ''),
            meta_title: stripHtmlToPlainText(t.seo_hi?.meta_title || ''),
            meta_keywords: stripHtmlToPlainText(t.seo_hi?.meta_keywords || ''),
            meta_description: stripHtmlToPlainText(t.seo_hi?.meta_description || ''),
          },
        };
      }

      const jobsTab = sanitizedTabs.jobs;
      const mcqTab = sanitizedTabs.mcq;
      const instituteTab = sanitizedTabs.institute;

      const payload = {
        name: formData.name,
        slug: formData.slug,
        state_number: formData.state_number,
        capital: formData.capital,
        governor: formData.governor,
        chief_minister: formData.chief_minister,
        land_area: formData.land_area,
        population: formData.population,
        image: formData.image,
        about_state: cleanHtmlContent(formData.about_state),
        overview_content: cleanHtmlContent(formData.overview_content),
        // Synced legacy fields + complete tab_contents map
        jobs_title: jobsTab.title,
        jobs_subtitle: jobsTab.subtitle,
        jobs_seo: {
          allow_indexing: jobsTab.seo.allow_indexing,
          meta_title: jobsTab.seo.meta_title,
          meta_keywords: jobsTab.seo.meta_keywords,
          meta_description: jobsTab.seo.meta_description,
        },
        job_description: jobsTab.bottom_description,
        mcq_title: mcqTab.title,
        mcq_title_hi: mcqTab.title_hi,
        description: mcqTab.top_description,
        description_hi: mcqTab.top_description_hi,
        seo: {
          allow_indexing: mcqTab.seo.allow_indexing,
          custom_h1: mcqTab.title,
          meta_title: mcqTab.seo.meta_title,
          meta_keywords: mcqTab.seo.meta_keywords,
          meta_description: mcqTab.seo.meta_description,
        },
        seo_hi: {
          custom_h1: mcqTab.title_hi,
          meta_title: mcqTab.seo_hi.meta_title,
          meta_keywords: mcqTab.seo_hi.meta_keywords,
          meta_description: mcqTab.seo_hi.meta_description,
        },
        institute_description: instituteTab.bottom_description,
        tab_contents: sanitizedTabs,
      };

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        const msg = isEdit ? 'State updated successfully!' : 'State created successfully!';
        setServerMessage({ type: 'success', text: msg });
        toast.success(msg);
        setTimeout(() => {
          router.push('/edu-admin/states');
        }, 1000);
      } else {
        const errMsg = data.message || (isEdit ? 'Failed to update state' : 'Failed to create state');
        setServerMessage({ type: 'error', text: errMsg });
        toast.error(errMsg);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      console.error('Error saving state:', err);
      const errMsg = 'Network error occurred. Please try again.';
      setServerMessage({ type: 'error', text: errMsg });
      toast.error(errMsg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="w-full bg-white rounded-xl p-12 border border-slate-200 flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-[#2271b1] animate-spin mb-3" />
        <p className="text-sm font-semibold text-slate-700">Loading state data...</p>
      </div>
    );
  }

  const overviewTab = formData.tab_contents.overview || createEmptyTabData();
  const instituteTab = formData.tab_contents.institute || createEmptyTabData();

  return (
    <div className="w-full space-y-5 pb-16">
      {/* Top Navigation & Action Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/edu-admin/states"
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shadow-2xs shrink-0"
              title="Back to States list"
            >
              <ArrowLeft size={16} />
            </Link>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
                <Landmark size={20} className="text-[#2271b1]" />
                <span>{isEdit ? `Edit State: ${formData.name || 'Untitled'}` : 'Add New State'}</span>
                {activeSection !== 'all' && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {SECTION_TABS.find((t) => t.id === activeSection)?.label}
                  </span>
                )}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEdit
                  ? 'Manage Overview, Jobs, Admit Cards, Results, MCQs, Articles, News, Syllabus & Institutes content, featured images, and SEO.'
                  : 'Create a new state portal with tab content editors, featured images, and SEO metadata.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {formData.slug && (
              <>
                <a
                  href={`/state/${formData.slug}/overview`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <ExternalLink size={12} />
                  <span>State Portal</span>
                </a>
                <a
                  href={`/state/${formData.slug}/jobs`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <ExternalLink size={12} />
                  <span>Jobs Page</span>
                </a>
                <a
                  href={`/state/${formData.slug}/mcq-question`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-2 text-xs font-semibold text-orange-700 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <ExternalLink size={12} />
                  <span>MCQs Tab</span>
                </a>
              </>
            )}
            <Link
              href="/edu-admin/states"
              className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : isEdit ? 'Update State' : 'Publish State'}</span>
            </button>
          </div>
        </div>

        {/* Section Switcher Bar Covering ALL State Portal Tabs */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-50/90 border-t border-slate-200/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            const hasSavedContent =
              tab.id === 'general'
                ? Boolean(
                    formData.name ||
                      formData.about_state ||
                      stripHtmlToPlainText(formData.overview_content)
                  )
                : tab.id === 'all'
                  ? false
                  : hasTabSavedContent(formData.tab_contents[tab.id]);

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#2271b1] border-[#2271b1] text-white shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon size={13} className={isActive ? 'text-white' : 'text-slate-400'} />
                <span>{tab.label}</span>
                {hasSavedContent && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-emerald-300' : 'bg-emerald-500'
                    }`}
                    title="Has saved content"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Server Alerts */}
      {serverMessage && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 text-xs sm:text-sm animate-in fade-in duration-200 ${
            serverMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {serverMessage.type === 'success' ? (
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="font-medium">{serverMessage.text}</div>
        </div>
      )}

      {/* 1. Overview / General & Administrative Details */}
      {(activeSection === 'all' || activeSection === 'general') && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="bg-slate-50/80 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Landmark size={15} className="text-[#2271b1]" />
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                State Overview &amp; Administrative Details
              </h2>
            </div>
            {formData.slug && (
              <a
                href={`/state/${formData.slug}/overview`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#2271b1] hover:underline inline-flex items-center gap-1"
              >
                <span>Preview Overview</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Row 1: Name & Slug */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  State Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="e.g. Uttarakhand, Maharashtra, Assam..."
                  className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-white border rounded-lg focus:outline-none transition-colors ${
                    formErrors.name
                      ? 'border-rose-400 focus:border-rose-500 ring-1 ring-rose-400'
                      : 'border-slate-300 focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]'
                  }`}
                />
                {formErrors.name && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Slug <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => {
                    setIsCustomSlug(true);
                    handleInputChange('slug', e.target.value);
                  }}
                  placeholder="e.g. uttarakhand, maharashtra, assam..."
                  className={`w-full px-3.5 py-2 text-xs sm:text-sm bg-white border rounded-lg font-mono focus:outline-none transition-colors ${
                    formErrors.slug
                      ? 'border-rose-400 focus:border-rose-500 ring-1 ring-rose-400'
                      : 'border-slate-300 focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]'
                  }`}
                />
                {formErrors.slug && (
                  <p className="text-[11px] text-rose-600 font-medium mt-1">{formErrors.slug}</p>
                )}
              </div>
            </div>

            {/* Row 2: State No, Capital, Governor, Chief Minister */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  State Number
                </label>
                <input
                  type="text"
                  value={formData.state_number}
                  onChange={(e) => handleInputChange('state_number', e.target.value)}
                  placeholder="e.g. 27th, 05"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Capital</label>
                <input
                  type="text"
                  value={formData.capital}
                  onChange={(e) => handleInputChange('capital', e.target.value)}
                  placeholder="e.g. Dehradun / Gairsain"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Governor</label>
                <input
                  type="text"
                  value={formData.governor}
                  onChange={(e) => handleInputChange('governor', e.target.value)}
                  placeholder="Current Governor Name"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Chief Minister
                </label>
                <input
                  type="text"
                  value={formData.chief_minister}
                  onChange={(e) => handleInputChange('chief_minister', e.target.value)}
                  placeholder="Current Chief Minister"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
              </div>
            </div>

            {/* Row 3: Land Area, Population, Featured Image */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Land Area
                </label>
                <input
                  type="text"
                  value={formData.land_area}
                  onChange={(e) => handleInputChange('land_area', e.target.value)}
                  placeholder="e.g. 53,483 km²"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Population
                </label>
                <input
                  type="text"
                  value={formData.population}
                  onChange={(e) => handleInputChange('population', e.target.value)}
                  placeholder="e.g. 1.01 Crores"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Featured Image / Emblem / Map
                </label>
                <div className="flex items-center gap-3">
                  {formData.image ? (
                    <div className="relative w-14 h-14 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden shrink-0 shadow-2xs group">
                      <img
                        src={getImageUrl(formData.image)}
                        alt="State thumbnail"
                        className="w-full h-full object-contain p-1"
                      />
                      <button
                        type="button"
                        onClick={() => handleInputChange('image', '')}
                        className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-14 h-14 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-400 shrink-0">
                      <ImageIcon size={20} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleRequestMedia({
                          mode: 'featured',
                          onSelectUrl: (url) => handleInputChange('image', url),
                        })
                      }
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <ImageIcon size={13} />
                      <span>{formData.image ? 'Change Image' : 'Select Image'}</span>
                    </button>
                    {formData.image && (
                      <span className="text-[10px] text-slate-400 truncate block mt-1">
                        {formData.image}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 4: About State Textarea */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                About State (Short Overview / Key Highlights)
              </label>
              <textarea
                rows={3}
                value={formData.about_state}
                onChange={(e) => handleInputChange('about_state', e.target.value)}
                placeholder="Key facts, geographic importance, history, and brief summary about this state..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none resize-y"
              />
            </div>

            {/* Row 5: Overview Rich Content Editor */}
            <div className="pt-2 border-t border-slate-100">
              <RichEditorWithMedia
                key="overview-content-editor"
                label={`About ${formData.name || 'State'} Content (State Overview Rich Editor)`}
                placementBadge="Overview Bottom Section"
                hint={`Displayed in About ${formData.name || 'State'} on /state/${formData.slug || 'state'}/overview`}
                value={formData.overview_content}
                onChange={(val) => handleInputChange('overview_content', val)}
                height={400}
                placeholder={`Write rich About ${formData.name || 'State'} overview, history, geography, economy, administration, and highlights...`}
                onRequestMedia={handleRequestMedia}
              />
            </div>

            {/* Overview SEO Accordion */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div
                onClick={() => setIsOverviewSeoOpen((p) => !p)}
                className="bg-slate-50/90 px-4 py-3 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <Globe size={14} className="text-[#2271b1]" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Overview Page Heading &amp; SEO Metadata
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAutoSuggestOverviewSeo();
                      setIsOverviewSeoOpen(true);
                    }}
                    className="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles size={11} />
                    <span>Auto-Suggest</span>
                  </button>
                  {isOverviewSeoOpen ? (
                    <ChevronUp size={15} className="text-slate-500" />
                  ) : (
                    <ChevronDown size={15} className="text-slate-500" />
                  )}
                </div>
              </div>

              {isOverviewSeoOpen && (
                <div className="p-4 space-y-4 bg-white border-t border-slate-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Custom Overview H1 Title (Optional)
                      </label>
                      <input
                        type="text"
                        value={overviewTab.title || ''}
                        onChange={(e) => handleTabFieldChange('overview', 'title', e.target.value)}
                        placeholder={`${formData.name || 'State'} State Overview 2026`}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Overview Subtitle (Optional)
                      </label>
                      <input
                        type="text"
                        value={overviewTab.subtitle || ''}
                        onChange={(e) => handleTabFieldChange('overview', 'subtitle', e.target.value)}
                        placeholder={`Complete ${formData.name || 'State'} Govt Jobs, GK MCQs & Exam Updates`}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Overview Meta Title
                      </label>
                      <input
                        type="text"
                        value={overviewTab.seo?.meta_title || ''}
                        onChange={(e) => handleTabSeoChange('overview', 'en', 'meta_title', e.target.value)}
                        placeholder={`${formData.name || 'State'} Overview & Govt Jobs 2026`}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Overview Meta Keywords
                      </label>
                      <input
                        type="text"
                        value={overviewTab.seo?.meta_keywords || ''}
                        onChange={(e) =>
                          handleTabSeoChange('overview', 'en', 'meta_keywords', e.target.value)
                        }
                        placeholder={`${formData.name || 'state'} govt jobs, overview, admit card, syllabus`}
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Overview Meta Description
                    </label>
                    <textarea
                      rows={2}
                      value={overviewTab.seo?.meta_description || ''}
                      onChange={(e) =>
                        handleTabSeoChange('overview', 'en', 'meta_description', e.target.value)
                      }
                      placeholder={`Complete ${formData.name || 'State'} government exam portal guide...`}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:border-[#2271b1] focus:outline-none resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Parameterized State Portal Tabs: Jobs, Admit Cards, Results, MCQs, Articles, News, Syllabus */}
      {STATE_PORTAL_TAB_CONFIGS.filter(
        (cfg) => activeSection === 'all' || activeSection === cfg.sectionId
      ).map((cfg) => (
        <StateTabSectionEditor
          key={cfg.key}
          config={cfg}
          stateName={formData.name}
          stateSlug={formData.slug}
          tabData={formData.tab_contents[cfg.key] || createEmptyTabData()}
          onFieldChange={(field, val) => handleTabFieldChange(cfg.key, field, val)}
          onSeoChange={(lang, field, val) => handleTabSeoChange(cfg.key, lang, field, val)}
          onAutoSuggest={() => handleAutoSuggestTab(cfg)}
          onRequestMedia={handleRequestMedia}
        />
      ))}

      {/* 3. State Institute Directory Content */}
      {(activeSection === 'all' || activeSection === 'institute') && (
        <div className="bg-white rounded-xl border border-orange-200/90 shadow-xs overflow-hidden">
          <div className="bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-slate-50 px-5 py-3.5 border-b border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-500 text-white flex items-center justify-center shadow-2xs shrink-0">
                <Building2 size={16} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    State Institute Directory Content
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">
                    /institutes/{formData.slug || 'state'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Coaching institute directory description rendered on /institutes/{formData.slug || 'state'}.
                </p>
              </div>
            </div>

            {formData.slug && (
              <a
                href={`/institutes/${formData.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer self-start sm:self-auto"
              >
                <ExternalLink size={13} />
                <span>Preview Institutes Page</span>
              </a>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <RichEditorWithMedia
              key="institute-bottom-editor"
              label="State Coaching Institutes Bottom Content (Rich Editor)"
              placementBadge="After Institute Cards"
              badgeClass="bg-emerald-50 text-emerald-700 border-emerald-200"
              hint="Independent from other State Portal tabs"
              accentClass="text-orange-600"
              value={instituteTab.bottom_description || ''}
              onChange={(val) => handleTabFieldChange('institute', 'bottom_description', val)}
              height={380}
              placeholder={`Write coaching hub highlights, major exams prepared in ${formData.name || 'this state'}, fee guidance, and institute directory overview...`}
              onRequestMedia={handleRequestMedia}
            />
          </div>
        </div>
      )}

      {/* Floating Bottom Action Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
        <Link
          href="/edu-admin/states"
          className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
        >
          Back to States List
        </Link>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={saving}
          className="px-5 py-2.5 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          <span>{saving ? 'Saving State...' : isEdit ? 'Update State Data' : 'Save & Publish State'}</span>
        </button>
      </div>

      {/* Media Library Modal */}
      {mediaModalOpen && (
        <MediaLibraryModal
          isOpen={mediaModalOpen}
          onClose={handleCloseMediaModal}
          onSelect={handleImageSelect}
          targetType={mediaModalType}
        />
      )}
    </div>
  );
}
