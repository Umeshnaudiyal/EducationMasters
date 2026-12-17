'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ArrowLeft,
  ExternalLink,
  AlertCircle,
  Trash2,
  MoveUp,
  MoveDown,
  Download,
  BookOpen,
  Link as LinkIcon,
  HelpCircle,
  FileText,
  Sparkles,
  Layers,
  Save,
  Globe,
  CheckCircle2,
  Upload,
} from 'lucide-react';
import { getImageUrl } from '@/utils/image';
import {
  getEffectiveSyllabusDownloadUrl,
  isExplicitSyllabusFileUrl,
  normalizeInsertedLink,
} from '@/utils/syllabusLinks';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import AdminLoader from '@/components/admin/AdminLoader';
import SearchableSelectPanel from '@/components/admin/SearchableSelectPanel';
import FaqBuilder from '@/components/admin/FaqBuilder';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

const DEFAULT_TABLE_ROWS = [
  { particular: 'Conducting authority', details: '', is_link: false, link_url: '' },
  { particular: 'Examination name', details: '', is_link: false, link_url: '' },
  { particular: 'Recruitment level', details: '', is_link: false, link_url: '' },
  { particular: 'Number of tiers', details: '', is_link: false, link_url: '' },
  { particular: 'Examination mode', details: '', is_link: false, link_url: '' },
  { particular: 'Tier-I revised schedule', details: '', is_link: false, link_url: '' },
  { particular: 'Tier-II tentative schedule', details: '', is_link: false, link_url: '' },
  { particular: 'Tier-I purpose', details: '', is_link: false, link_url: '' },
  { particular: 'Final merit', details: '', is_link: false, link_url: '' },
  { particular: 'Official website', details: '', is_link: true, link_url: '' },
];

export default function SyllabusEditorForm({ slugOrId = null, isEdit = false }) {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();

  // Input references for smooth scrolling on validation errors
  const titleRef = useRef(null);
  const slugRef = useRef(null);
  const pdfInputRef = useRef(null);

  // Field-specific validation errors
  const [errors, setErrors] = useState({});

  const clearError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  // Basic Details
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [isCustomSlug, setIsCustomSlug] = useState(false);
  const [status, setStatus] = useState('publish');
  const [actualId, setActualId] = useState(null);

  // 4 Rich Text Editors
  const [description, setDescription] = useState(''); // Editor 1: Overview
  const [examPattern, setExamPattern] = useState(''); // Editor 2: Pattern & Scheme
  const [selectionProcess, setSelectionProcess] = useState(''); // Editor 3: Selection Stages
  const [detailedSyllabus, setDetailedSyllabus] = useState(''); // Editor 4: Subject/Topic Breakdown

  // Overview Table (Image 1 style)
  const [tableHeading, setTableHeading] = useState('Exam Overview');
  const [overviewRows, setOverviewRows] = useState(DEFAULT_TABLE_ROWS);

  // Download Syllabus Box (Image 2 style in dark theme)
  const [downloadBox, setDownloadBox] = useState({
    enabled: true,
    title: 'Direct Download Syllabus',
    subtitle: 'Click the button below to visit the official website and download your syllabus.',
    button_text: 'Download Syllabus',
    button_url: '',
    file_size: '',
  });
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [uploadedPdfInfo, setUploadedPdfInfo] = useState(null);

  // Relatable Links
  const [relatableLinks, setRelatableLinks] = useState([
    { title: 'Official Notification PDF', url: '', is_external: true },
    { title: 'Previous Year Question Papers', url: '', is_external: false },
    { title: 'Admit Card Updates', url: '', is_external: false },
    { title: 'Online Mock Test & Practice Set', url: '', is_external: false },
  ]);

  // FAQs
  const [faqs, setFaqs] = useState([]);

  // Taxonomy & Media References
  const [featuredMedia, setFeaturedMedia] = useState(null);
  const [selectedCountry, setSelectedCountry] = useState('India');
  const [selectedState, setSelectedState] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');

  // SEO Metadata
  const [metaTitle, setMetaTitle] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [allowIndexing, setAllowIndexing] = useState(true);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchingData, setFetchingData] = useState(Boolean(slugOrId));
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaModalTarget, setMediaModalTarget] = useState('featured'); // 'featured' | 'description' | 'examPattern' | 'selectionProcess' | 'detailedSyllabus'
  const [collapseSEO, setCollapseSEO] = useState(false);

  // Live Heading Calculation for Editor Labels & Top Indicators
  const pageYear = title.match(/\b(202[4-9])\b/)?.[1] || String(new Date().getFullYear());
  const rawExamName = overviewRows.find((r) => r.particular === 'Examination name')?.details || title;
  const previewExamName = (rawExamName || '')
    .replace(/\b202[0-5]\b/g, pageYear)
    .replace(/\s*syllabus\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const previewExamPrefix = previewExamName
    ? (/exam\b/i.test(previewExamName) ? previewExamName : `${previewExamName} Exam`)
    : '';
  const previewExamPatternHeading = previewExamName
    ? (/exam\b/i.test(previewExamName)
        ? `${previewExamName} Pattern & Marking Scheme`
        : `${previewExamName} Exam Pattern & Marking Scheme`)
    : 'Exam Pattern & Marking Scheme';

  const handleOpenMediaModal = (target = 'featured') => {
    setMediaModalTarget(target);
    setShowMediaModal(true);
  };

  const handleMediaSelect = (mediaItem) => {
    if (!mediaItem) return;

    if (mediaModalTarget === 'featured') {
      setFeaturedMedia(mediaItem);
    } else {
      const url = getImageUrl(mediaItem);
      const imgHtml = `<p><img src="${url}" alt="${mediaItem.alt || mediaItem.name || 'syllabus-diagram'}" style="max-width:100%; height:auto; border-radius:6px; margin: 12px 0;" /></p>`;

      if (mediaModalTarget === 'description') {
        setDescription((prev) => (prev ? `${prev}${imgHtml}` : imgHtml));
      } else if (mediaModalTarget === 'examPattern') {
        setExamPattern((prev) => (prev ? `${prev}${imgHtml}` : imgHtml));
      } else if (mediaModalTarget === 'selectionProcess') {
        setSelectionProcess((prev) => (prev ? `${prev}${imgHtml}` : imgHtml));
      } else if (mediaModalTarget === 'detailedSyllabus') {
        setDetailedSyllabus((prev) => (prev ? `${prev}${imgHtml}` : imgHtml));
      }
      toast.success('Media image inserted into editor!');
    }
    setShowMediaModal(false);
  };

  // Handle Multer PDF Upload for Download Box
  const handlePdfUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast.error('Please select a valid PDF file (.pdf)');
      return;
    }

    try {
      setIsUploadingPdf(true);
      const formData = new FormData();
      formData.append('file', file);

      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/upload-pdf`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setDownloadBox((prev) => ({
          ...prev,
          button_url: data.data.url,
          file_size: data.data.size || '',
        }));
        setUploadedPdfInfo(data.data);
        toast.success(`PDF uploaded successfully (${data.data.size})`);
      } else {
        toast.error(data.message || 'Failed to upload PDF file.');
      }
    } catch (err) {
      console.error('Error uploading PDF:', err);
      toast.error('Network error uploading PDF file.');
    } finally {
      setIsUploadingPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  // Fetch initial syllabus data for edit mode
  useEffect(() => {
    if (!slugOrId) {
      setFetchingData(false);
      return;
    }

    const fetchSyllabus = async () => {
      try {
        setFetchingData(true);
        const token = getAuthToken(session);
        const res = await fetch(`${BACKEND_URL}/apis/v1/syllabus/${slugOrId}`, {
          cache: 'no-store',
          headers: {
            'x-bypass-cache': '1',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();

        if (data.success && data.data) {
          const s = data.data;
          setActualId(s._id);
          setTitle(s.title || '');
          setSlug(s.slug || '');
          setIsCustomSlug(true);
          setStatus(s.status || 'publish');

          setDescription(s.description || '');
          setExamPattern(s.exam_pattern || '');
          setSelectionProcess(s.selection_process || '');
          setDetailedSyllabus(s.detailed_syllabus || '');

          if (Array.isArray(s.overview_table) && s.overview_table.length > 0) {
            setOverviewRows(s.overview_table);
          }
          if (s.download_box) {
            const effectiveDownloadUrl = getEffectiveSyllabusDownloadUrl(s);
            setDownloadBox({
              enabled: s.download_box.enabled !== false,
              title: s.download_box.title || 'Direct Download Syllabus',
              subtitle: s.download_box.subtitle || 'Click the button below to visit the official website and download your syllabus.',
              button_text: s.download_box.button_text || 'Download Syllabus',
              button_url: effectiveDownloadUrl,
              file_size: effectiveDownloadUrl ? (s.download_box.file_size || '') : '',
            });
            if (effectiveDownloadUrl && (isExplicitSyllabusFileUrl(effectiveDownloadUrl) || s.download_box.file_size)) {
              const filename = effectiveDownloadUrl.split('/').pop();
              setUploadedPdfInfo({
                url: effectiveDownloadUrl,
                filename,
                originalName: filename,
                size: s.download_box.file_size || '',
              });
            }
          }
          if (Array.isArray(s.relatable_links) && s.relatable_links.length > 0) {
            setRelatableLinks(s.relatable_links);
          }
          if (Array.isArray(s.faqs)) {
            setFaqs(s.faqs);
          }

          if (s.featured_media) setFeaturedMedia(s.featured_media);
          if (s.country) setSelectedCountry(typeof s.country === 'object' ? s.country._id : s.country);
          if (s.state) setSelectedState(typeof s.state === 'object' ? s.state._id : s.state);
          if (s.department) setSelectedDepartment(typeof s.department === 'object' ? s.department._id : s.department);

          if (s.metadata) {
            setMetaTitle(s.metadata.m_title || '');
            setMetaKeywords(s.metadata.m_keys || '');
            setMetaDescription(s.metadata.m_desc || '');
            setCanonicalUrl(s.metadata.canonical || '');
            setAllowIndexing(s.metadata.robots !== 0 && s.metadata.robots !== false);
          }
        } else {
          toast.error(data.message || 'Failed to load syllabus post data');
        }
      } catch (err) {
        console.error('Error fetching syllabus:', err);
        toast.error('Network error fetching syllabus data');
      } finally {
        setFetchingData(false);
      }
    };

    fetchSyllabus();
  }, [slugOrId, session]);

  // Overview Table Row Management
  const handleAddOverviewRow = () => {
    setOverviewRows((prev) => [
      ...prev,
      { particular: 'New Parameter', details: 'Detail description', is_link: false, link_url: '' },
    ]);
  };

  const handleUpdateOverviewRow = (idx, field, value) => {
    setOverviewRows((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleDeleteOverviewRow = (idx) => {
    if (overviewRows.length <= 1) {
      toast.warning('Overview table should have at least 1 row.');
      return;
    }
    setOverviewRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleMoveOverviewRow = (idx, direction) => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= overviewRows.length) return;
    setOverviewRows((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  // Relatable Links Management
  const handleAddRelatableLink = () => {
    setRelatableLinks((prev) => [
      ...prev,
      { title: '', url: '', is_external: false },
    ]);
  };

  const handleUpdateRelatableLink = (idx, field, value) => {
    setRelatableLinks((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleDeleteRelatableLink = (idx) => {
    setRelatableLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  // Form Validation
  const validateForm = () => {
    const newErrors = {};
    if (!title.trim()) {
      newErrors.title = 'Syllabus title is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Save / Publish Handler
  const handleSave = async (submitStatus = status) => {
    if (!validateForm()) {
      toast.error('Please resolve highlighted errors before saving.');
      return;
    }

    setIsSubmitting(true);
    try {
      const targetId = actualId || slugOrId;
      const isEditing = Boolean(targetId || isEdit);

      // Derive examination details from overview table if rows are provided
      const getDetail = (regex) => {
        const row = overviewRows.find((r) => regex.test(r.particular));
        return row?.details?.trim() || '';
      };

      const payload = {
        title: title.trim(),
        slug: slug.trim() || undefined,
        status: submitStatus,
        post: getDetail(/recruitment level|post/i) || title.trim(),
        dept: getDetail(/conducting authority|department/i) || '',
        desig: getDetail(/recruitment level|designation/i) || '',
        exam_name: getDetail(/examination name/i) || title.trim(),
        conducting_authority: getDetail(/conducting authority/i) || '',
        official_website: getDetail(/official website/i) || '',
        final_merit: getDetail(/final merit/i) || '',
        total_tiers: getDetail(/number of tiers|tier/i) || '',

        // 4 Editors
        description,
        exam_pattern: examPattern,
        selection_process: selectionProcess,
        detailed_syllabus: detailedSyllabus,

        // Overview Table & Download Box
        overview_table: overviewRows,
        download_box: {
          ...downloadBox,
          button_url: String(downloadBox.button_url || '').trim(),
        },

        // Relatable Links & FAQs (only persist relatable links with valid inserted URLs)
        relatable_links: relatableLinks.filter((l) => Boolean(normalizeInsertedLink(l.url))),
        faqs: faqs.filter((f) => f.question?.trim() || f.answer?.trim()),

        featured_media: featuredMedia?._id || undefined,
        image: featuredMedia?.file || featuredMedia?.url || undefined,
        country: selectedCountry || 'India',
        state: selectedState || null,
        department: selectedDepartment || null,

        metadata: {
          m_title: metaTitle.trim() || title.trim(),
          m_keys: metaKeywords.trim(),
          m_desc: metaDescription.trim(),
          canonical: canonicalUrl.trim(),
          robots: allowIndexing ? 1 : 0,
        },
      };

      const endpoint = isEditing
        ? `${BACKEND_URL}/apis/v1/syllabus/${targetId}`
        : `${BACKEND_URL}/apis/v1/syllabus`;

      const method = isEditing ? 'PUT' : 'POST';
      const token = getAuthToken(session);

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        toast.success(
          isEditing ? 'Syllabus post updated successfully!' : 'Syllabus post created successfully!'
        );
        router.push('/edu-admin/syllabus');
      } else {
        const serverErrors = data.errors || {};
        if (serverErrors && typeof serverErrors === 'object' && Object.keys(serverErrors).length > 0) {
          setErrors(serverErrors);
          if (serverErrors.title && titleRef.current) {
            titleRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            titleRef.current.focus?.();
          } else if (serverErrors.slug && slugRef.current) {
            slugRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            slugRef.current.focus?.();
          }
        }
        toast.error(data.message || 'Failed to save syllabus post.');
      }
    } catch (err) {
      console.error('Error saving syllabus:', err);
      toast.error('Network error saving syllabus post.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (fetchingData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px]">
        <AdminLoader text="Loading syllabus details..." />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-8xl mx-auto pb-16 font-sans text-slate-800">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-300 rounded px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/edu-admin/syllabus')}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition cursor-pointer"
            title="Back to All Syllabuses"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen size={18} className="text-[#2271b1]" />
              <span>{isEdit ? 'Edit Syllabus Post' : 'Add New Syllabus Post'}</span>
            </h1>
            <p className="text-xs text-slate-500">
              Exam overview table, 4 rich text syllabus sections, dark download CTA, and FAQs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {slug && (
            <button
              type="button"
              onClick={() => window.open(`/syllabus/${slug}`, '_blank')}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink size={13} />
              <span>Preview</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSave(status)}
            disabled={isSubmitting}
            className="px-4 py-1.5 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save size={13} />
            <span>{isSubmitting ? 'Saving...' : isEdit ? 'Update Syllabus' : 'Publish Syllabus'}</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Editors (8 cols) & Right Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Title & Permalink Card */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Syllabus Post Title <span className="text-rose-500">*</span>
              </label>
              <div
                ref={titleRef}
                className={`bg-white border rounded shadow-2xs transition-all ${errors.title ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-300 focus-within:border-[#2271b1]'
                  }`}
              >
                <input
                  type="text"
                  required
                  placeholder="e.g. SSC CGL 2026 Syllabus & Exam Pattern: Subject-Wise Topics PDF"
                  value={title}
                  onChange={(e) => {
                    clearError('title');
                    const newTitle = e.target.value;
                    setTitle(newTitle);
                    if (!metaTitle) setMetaTitle(newTitle);
                    if (!isCustomSlug) {
                      const autoSlug = newTitle
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '');
                      setSlug(autoSlug);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 text-sm sm:text-base font-semibold text-slate-900 placeholder-slate-400 focus:outline-none rounded"
                />
              </div>
              {errors.title && (
                <p className="text-xs text-rose-600 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle size={13} />
                  <span>{errors.title}</span>
                </p>
              )}
            </div>

            {/* Permalink */}
            <div
              className={`flex flex-wrap items-center gap-2 text-xs bg-slate-50 border rounded px-3 py-2 transition-all ${errors.slug ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-slate-200'
                }`}
            >
              <span className="font-semibold text-slate-700">Permalink:</span>
              <span className="text-slate-400 font-mono hidden sm:inline">
                https://educationmasters.in/syllabus/
              </span>
              <input
                ref={slugRef}
                type="text"
                value={slug}
                onChange={(e) => {
                  clearError('slug');
                  setIsCustomSlug(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9\-]/g, '-').replace(/-+/g, '-'));
                }}
                placeholder="syllabus-slug"
                className="flex-1 min-w-[200px] px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded text-slate-800 focus:border-[#2271b1] outline-hidden"
              />
            </div>
            {errors.slug && (
              <p className="text-xs text-rose-600 font-medium mt-1 flex items-center gap-1">
                <AlertCircle size={13} />
                <span>{errors.slug}</span>
              </p>
            )}
          </div>

          {/* EDITOR 1: Syllabus Overview & Description */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-2">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText size={15} className="text-[#2271b1]" />
                <span>1. Syllabus Overview &amp; Introduction (Editor 1)</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenMediaModal('description')}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-medium shadow-2xs transition-colors cursor-pointer"
                >
                  <ImageIcon size={13} className="text-[#2271b1]" />
                  <span>Add Media</span>
                </button>
                <span className="text-[11px] text-slate-500 hidden sm:inline">Introductory remarks &amp; summary</span>
              </div>
            </div>
            <JoditEditorWrapper
              value={description}
              onChange={setDescription}
              placeholder="Provide a comprehensive introduction to this examination syllabus, eligibility overview, and important highlights..."
            />
          </div>

          {/* OVERVIEW TABLE BUILDER (Exact Image 1 Design!) */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={14} className="text-[#2271b1]" />
                  <span>Exam Overview Table Builder</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pre-filled with standard rows (Conducting Authority, Exam Name, Tiers, Mode, Merit, Website). Add or remove rows as needed.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddOverviewRow}
                className="px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-xs transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus size={13} />
                <span>Add Row</span>
              </button>
            </div>

            {/* Editable Rows Repeater */}
            <div className="space-y-2.5">
              {overviewRows.map((row, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 text-xs animate-in fade-in duration-150"
                >
                  <div className="w-full sm:w-1/3">
                    <input
                      type="text"
                      value={row.particular}
                      onChange={(e) => handleUpdateOverviewRow(idx, 'particular', e.target.value)}
                      placeholder="Particular (e.g. Conducting authority)"
                      className="w-full px-2.5 py-1.5 font-bold text-slate-800 bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden"
                    />
                  </div>
                  <div className="w-full sm:w-1/2">
                    <input
                      type="text"
                      value={row.details}
                      onChange={(e) => handleUpdateOverviewRow(idx, 'details', e.target.value)}
                      placeholder="Details description"
                      className="w-full px-2.5 py-1.5 text-slate-700 bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdateOverviewRow(idx, 'is_link', !row.is_link)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border transition cursor-pointer ${row.is_link
                        ? 'bg-rose-50 border-rose-300 text-rose-700'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'
                        }`}
                      title="Toggle Button Link"
                    >
                      {row.is_link ? 'Pill Button' : 'Plain Text'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveOverviewRow(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                      title="Move Up"
                    >
                      <MoveUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveOverviewRow(idx, 'down')}
                      disabled={idx === overviewRows.length - 1}
                      className="p-1 text-slate-500 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                      title="Move Down"
                    >
                      <MoveDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteOverviewRow(idx)}
                      className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                      title="Delete Row"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Table Design Preview matching Image 1 */}
            <div className="pt-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Live Table Preview (Exact Public Layout)
              </span>
              <div className="rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#1a1053] text-white">
                      <th className="py-2.5 px-4 font-bold border-r border-[#2d2273] w-[38%]">
                        Particular
                      </th>
                      <th className="py-2.5 px-4 font-bold">
                        {title || 'Exam'} details
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {overviewRows.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4 font-medium text-slate-800 border-r border-slate-200">
                          {r.particular || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">
                          {r.is_link ? (
                            <span className="inline-block px-3 py-1 bg-[#dc2626] text-white font-bold text-[11px] rounded shadow-2xs">
                              {r.details || 'Visit Site'}
                            </span>
                          ) : (
                            r.details || '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* DOWNLOAD SYLLABUS CALL-TO-ACTION BOX (With Multer PDF Upload & Right-Side Preview) */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Download size={14} className="text-[#2271b1]" />
                <span>Direct Download Syllabus Box</span>
              </h3>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={downloadBox.enabled}
                  onChange={(e) => setDownloadBox({ ...downloadBox, enabled: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Enable Box</span>
              </label>
            </div>

            {downloadBox.enabled && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Column: Form Controls & Multer PDF Upload (7 cols) */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Box Title
                      </label>
                      <input
                        type="text"
                        value={downloadBox.title}
                        onChange={(e) => setDownloadBox({ ...downloadBox, title: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Download Button Text
                      </label>
                      <input
                        type="text"
                        value={downloadBox.button_text}
                        onChange={(e) => setDownloadBox({ ...downloadBox, button_text: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Subtitle / Instructions
                    </label>
                    <input
                      type="text"
                      value={downloadBox.subtitle}
                      onChange={(e) => setDownloadBox({ ...downloadBox, subtitle: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                    />
                  </div>

                  {/* Multer PDF Upload Section */}
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                        <Upload size={13} className="text-indigo-600" />
                        <span>Upload Syllabus PDF (Multer)</span>
                      </label>
                      {downloadBox.file_size && (
                        <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                          Size: {downloadBox.file_size}
                        </span>
                      )}
                    </div>

                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handlePdfUpload}
                      className="hidden"
                    />

                    {downloadBox.button_url ? (
                      <div className="bg-white border border-emerald-300 rounded-lg p-2.5 flex items-center justify-between gap-2 shadow-2xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <CheckCircle2 size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {uploadedPdfInfo?.originalName || downloadBox.button_url.split('/').pop()}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono truncate">
                              {downloadBox.button_url} {downloadBox.file_size ? `• ${downloadBox.file_size}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={downloadBox.button_url.startsWith('http') ? downloadBox.button_url : `${BACKEND_URL}${downloadBox.button_url}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 rounded flex items-center gap-1"
                            title="Preview / Download"
                          >
                            <ExternalLink size={12} />
                            <span className="hidden sm:inline">View</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => pdfInputRef.current?.click()}
                            disabled={isUploadingPdf}
                            className="px-2 py-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDownloadBox({ ...downloadBox, button_url: '', file_size: '' });
                              setUploadedPdfInfo(null);
                            }}
                            className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                            title="Remove uploaded file"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => !isUploadingPdf && pdfInputRef.current?.click()}
                        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5 ${isUploadingPdf
                          ? 'border-indigo-400 bg-indigo-50/70 cursor-wait'
                          : 'border-slate-300 hover:border-indigo-400 bg-white hover:bg-indigo-50/30'
                          }`}
                      >
                        {isUploadingPdf ? (
                          <div className="flex flex-col items-center gap-1 py-1">
                            <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                            <span className="text-xs font-bold text-indigo-700">Uploading PDF via Multer...</span>
                            <span className="text-[10px] text-slate-400">Saving file to server uploads</span>
                          </div>
                        ) : (
                          <>
                            <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center">
                              <Upload size={16} />
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-800">
                                Click to Upload Syllabus PDF (Multer)
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Accepts .pdf files up to 50 MB (auto-stored in server /uploads)
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {/* Optional Manual URL override */}
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                        Or Enter Manual Download URL / External Link:
                      </label>
                      <input
                        type="text"
                        value={downloadBox.button_url}
                        onChange={(e) => setDownloadBox({ ...downloadBox, button_url: e.target.value })}
                        placeholder="https://ssc.gov.in/syllabus.pdf or /uploads/..."
                        className="w-full px-2.5 py-1 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column: Live Dark Box Preview (5 cols) */}
                <div className="lg:col-span-5 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                    Live Dark Box Preview
                  </span>
                  <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-xl p-5 text-center shadow-md border border-slate-800 relative overflow-hidden">
                    <h4 className="text-sm sm:text-base font-bold tracking-tight text-white mb-1.5">
                      {downloadBox.title || 'Direct Download Syllabus'}
                    </h4>
                    <p className="text-[11px] text-slate-300 max-w-sm mx-auto mb-4 leading-relaxed font-normal">
                      {downloadBox.subtitle || 'Click the button below to visit the official website and download your syllabus.'}
                    </p>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs tracking-wide shadow-md transition active:scale-95 cursor-pointer mx-auto"
                    >
                      <Download size={14} />
                      <span>{downloadBox.button_text || 'Download Syllabus'}</span>
                      {downloadBox.file_size && (
                        <span className="text-[10px] font-bold opacity-80 ml-0.5">
                          ({downloadBox.file_size})
                        </span>
                      )}
                    </button>
                    {downloadBox.button_url && (
                      <p className="text-[10px] text-slate-400 font-mono truncate max-w-xs mx-auto mt-2">
                        Target: {downloadBox.button_url}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* EDITOR 4: Subject-Wise & Unit-Wise Syllabus (Rendered First on Client Page) */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-2">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText size={15} className="text-[#2271b1]" />
                <span>Subject-Wise &amp; Unit-Wise Syllabus (Editor 4)</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenMediaModal('detailedSyllabus')}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-medium shadow-2xs transition-colors cursor-pointer"
                >
                  <ImageIcon size={13} className="text-[#2271b1]" />
                  <span>Add Media</span>
                </button>
                <span className="text-[11px] text-slate-500 hidden sm:inline">Chapter and unit breakdown for all subjects</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200 flex items-center justify-between">
              <span className="text-slate-500 font-medium">Top Client Heading:</span>
              <span className="font-semibold text-[#2271b1]">
                {previewExamPrefix ? `${previewExamPrefix} ` : ''}Subject-Wise &amp; Unit-Wise Syllabus
              </span>
            </div>
            <JoditEditorWrapper
              value={detailedSyllabus}
              onChange={setDetailedSyllabus}
              placeholder="Detail the subject-wise topics, unit breakdown, core chapters, and scoring sections..."
            />
          </div>

          {/* EDITOR 2: Exam Pattern & Marking Scheme */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-2">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText size={15} className="text-[#2271b1]" />
                <span>Exam Pattern &amp; Marking Scheme (Editor 2)</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenMediaModal('examPattern')}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-medium shadow-2xs transition-colors cursor-pointer"
                >
                  <ImageIcon size={13} className="text-[#2271b1]" />
                  <span>Add Media</span>
                </button>
                <span className="text-[11px] text-slate-500 hidden sm:inline">Tier structure, negative marks &amp; time duration</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200 flex items-center justify-between">
              <span className="text-slate-500 font-medium">Top Client Heading:</span>
              <span className="font-semibold text-[#2271b1]">
                {previewExamPatternHeading}
              </span>
            </div>
            <JoditEditorWrapper
              value={examPattern}
              onChange={setExamPattern}
              placeholder="Detail the exam pattern, subject weightage, total marks, questions per section, negative marking rules, and duration..."
            />
          </div>

          {/* EDITOR 3: Preparation Tips & Conclusion */}
          <div className="bg-white border border-slate-300 rounded p-4 shadow-2xs space-y-2">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <FileText size={15} className="text-[#2271b1]" />
                <span>Preparation Tips &amp; Conclusion (Editor 3)</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenMediaModal('selectionProcess')}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-medium shadow-2xs transition-colors cursor-pointer"
                >
                  <ImageIcon size={13} className="text-[#2271b1]" />
                  <span>Add Media</span>
                </button>
                <span className="text-[11px] text-slate-500 hidden sm:inline">Study strategy, revision advice &amp; concluding remarks</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200 flex items-center justify-between">
              <span className="text-slate-500 font-medium">Top Client Heading:</span>
              <span className="font-semibold text-[#2271b1]">
                {previewExamPrefix ? `${previewExamPrefix} ` : ''}Preparation Tips &amp; Conclusion
              </span>
            </div>
            <JoditEditorWrapper
              value={selectionProcess}
              onChange={setSelectionProcess}
              placeholder="Provide expert preparation strategy, recommended study schedule, revision tips, selection criteria, and concluding guidance..."
            />
          </div>

          {/* Structured FAQ Builder Section */}
          <div className="pt-1">
            <FaqBuilder faqs={faqs} onChange={setFaqs} />
          </div>
        </div>

        {/* Right Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Publish Action Box */}
          <div className="bg-white border border-slate-300 rounded shadow-2xs overflow-hidden">
            <div className="px-4 py-2.5 bg-[#fcfcfc] border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
              <span>Publish Actions</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${status === 'publish'
                ? 'bg-emerald-100 text-emerald-800'
                : status === 'pending'
                  ? 'bg-amber-100 text-amber-800'
                  : status === 'trash'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-slate-100 text-slate-700'
                }`}>
                {status.toUpperCase()}
              </span>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Publication Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:border-[#2271b1] outline-hidden font-medium"
                >
                  <option value="publish">Published (Live to Public)</option>
                  <option value="draft">Draft (Private)</option>
                  <option value="pending">Pending Review</option>
                  <option value="trash">Trash</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleSave('draft')}
                  disabled={isSubmitting}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition cursor-pointer disabled:opacity-50"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleSave(status)}
                  disabled={isSubmitting}
                  className="px-4 py-1.5 text-xs font-bold text-white bg-[#2271b1] hover:bg-[#135e96] rounded transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : isEdit ? 'Update Syllabus' : 'Publish Syllabus'}
                </button>
              </div>
            </div>
          </div>

          {/* Featured Image Box */}
          <div className="bg-white border border-slate-300 rounded shadow-2xs overflow-hidden">
            <div className="px-4 py-2.5 bg-[#fcfcfc] border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
              <span>Featured Image</span>
              <ImageIcon size={14} className="text-slate-500" />
            </div>

            <div className="p-4 text-xs space-y-3">
              {featuredMedia ? (
                <div className="space-y-2">
                  <div className="relative group rounded-lg overflow-hidden border border-slate-200 bg-slate-50 p-1">
                    <img
                      src={getImageUrl(featuredMedia)}
                      alt={featuredMedia.alt || 'Syllabus Featured Image'}
                      className="w-full h-36 object-contain rounded"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleOpenMediaModal('featured')}
                      className="text-[#2271b1] hover:underline font-semibold cursor-pointer"
                    >
                      Replace Image
                    </button>
                    <button
                      type="button"
                      onClick={() => setFeaturedMedia(null)}
                      className="text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-5 border border-dashed border-slate-300 rounded-lg space-y-2">
                  <ImageIcon size={28} className="text-slate-400 mx-auto" />
                  <p className="text-[11px] text-slate-500">
                    Set a featured image for social sharing &amp; cards
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenMediaModal('featured')}
                    className="px-3 py-1 text-xs font-semibold text-[#2271b1] hover:text-white bg-blue-50 hover:bg-[#2271b1] border border-blue-200 rounded transition cursor-pointer"
                  >
                    Select from Media
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* RELATABLE LINKS & IMPORTANT RESOURCES */}
          <div className="bg-white border border-slate-300 rounded shadow-2xs overflow-hidden">
            <div className="px-4 py-2.5 bg-[#fcfcfc] border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <LinkIcon size={14} className="text-[#2271b1]" />
                <span>Relatable Links</span>
              </div>
              <button
                type="button"
                onClick={handleAddRelatableLink}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-white hover:bg-slate-50 text-[#2271b1] border border-blue-200 rounded transition cursor-pointer"
              >
                <Plus size={12} />
                <span>Add Link</span>
              </button>
            </div>

            <div className="p-3.5 space-y-3 text-xs">
              <p className="text-[11px] text-slate-500">
                Quick links to related admit cards, previous year papers, mock tests, and official notifications
              </p>

              {relatableLinks.length === 0 ? (
                <div className="text-center py-4 border border-dashed border-slate-200 rounded text-slate-400 text-xs">
                  No relatable links added. Click &ldquo;+ Add Link&rdquo; above.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {relatableLinks.map((link, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                        <span>Link #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteRelatableLink(idx)}
                          className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer transition"
                          title="Remove Link"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={link.title}
                        onChange={(e) => handleUpdateRelatableLink(idx, 'title', e.target.value)}
                        placeholder="Link Title (e.g. Official Notification PDF)"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 font-medium"
                      />

                      <input
                        type="text"
                        value={link.url}
                        onChange={(e) => handleUpdateRelatableLink(idx, 'url', e.target.value)}
                        placeholder="URL (https://... or /mcq-questions)"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 font-mono"
                      />

                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={link.is_external || false}
                            onChange={(e) => handleUpdateRelatableLink(idx, 'is_external', e.target.checked)}
                            className="rounded border-slate-300 text-blue-600"
                          />
                          <span>Open in New Tab</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Department Selector */}
          <SearchableSelectPanel
            title="Department"
            endpoint="/apis/v1/departments"
            selectedValue={selectedDepartment}
            onSelect={(val, item) => {
              if (val === '— Please Choose —' || val === '-- Please Choose --' || !val) {
                setSelectedDepartment('');
              } else {
                const resolvedName = (typeof item === 'object' && item?.name) ? item.name : val;
                setSelectedDepartment(resolvedName);
              }
            }}
            defaultOption={{ label: '— Select Department —', value: '' }}
            emptyMessage="No departments found"
          />

          {/* Country Selector */}
          <SearchableSelectPanel
            title="Country"
            endpoint="/apis/v1/countries"
            selectedValue={selectedCountry}
            onSelect={(val) => {
              setSelectedCountry(val);
              setSelectedState(val === 'India' ? '' : '');
            }}
            defaultOption={{ label: 'India', value: 'India' }}
            emptyMessage="No countries found"
          />

          {/* State / Region Selector */}
          <SearchableSelectPanel
            title="State / Region"
            endpoint="/apis/v1/states"
            selectedValue={selectedState}
            onSelect={(val) => setSelectedState(val === '-- All India --' || val === '— All India —' ? '' : val)}
            defaultOption={{
              label: selectedCountry === 'India' ? '— All India / Central Exam —' : `— All ${selectedCountry || 'Country'} —`,
              value: '',
            }}
            emptyMessage="No states found"
          />

          {/* SEO & Search Engine Optimization Box */}
          <div className="bg-white border border-slate-300 rounded shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => setCollapseSEO(!collapseSEO)}
              className="w-full px-4 py-2.5 bg-[#fcfcfc] border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <Globe size={14} className="text-[#2271b1]" />
                <span>SEO &amp; Metadata</span>
              </div>
              {collapseSEO ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>

            {!collapseSEO && (
              <div className="p-4 space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Title
                  </label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="Title for Google search results..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    {metaTitle.length}/60 characters
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Description
                  </label>
                  <textarea
                    rows={3}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Concise overview snippet shown in search results..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 resize-none"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    {metaDescription.length}/160 characters
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Keywords
                  </label>
                  <input
                    type="text"
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    placeholder="ssc cgl syllabus, exam pattern, subject topics"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                  />
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Search Engine Indexing</span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowIndexing}
                      onChange={(e) => setAllowIndexing(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Allow Indexing</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* WordPress Media Library Modal */}
      <MediaLibraryModal
        isOpen={showMediaModal}
        onClose={() => setShowMediaModal(false)}
        onSelect={handleMediaSelect}
        targetType={mediaModalTarget === 'featured' ? 'featured' : 'editor'}
      />
    </div>
  );
}

