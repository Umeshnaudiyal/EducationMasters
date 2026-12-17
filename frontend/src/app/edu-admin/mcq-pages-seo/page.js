'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  Globe,
  HelpCircle,
  FileText,
  SlidersHorizontal,
  X,
  Check,
  Loader2,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { STATES_LIST, EXAMS_LIST, SUBJECTS_LIST } from '@/utils/mcqTaxonomies';

export default function McqPagesSeoAdminPage() {
  const { data: session } = useSession();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Modal / Drawer state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeItem, setActiveItem] = useState(null);

  // Form State
  const [formType, setFormType] = useState('state_exam');
  const [formLanguage, setFormLanguage] = useState('English');
  const [selectedState, setSelectedState] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedTopicName, setSelectedTopicName] = useState('');
  const [customH1, setCustomH1] = useState('');
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [topContentHtml, setTopContentHtml] = useState('');
  const [bottomContentHtml, setBottomContentHtml] = useState('');
  const [faqs, setFaqs] = useState([]);
  const [isActive, setIsActive] = useState(true);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });
      if (search.trim()) params.set('search', search.trim());
      if (typeFilter !== 'all') params.set('type', typeFilter);

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/mcq-page-seo?${params.toString()}`,
        {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );
      const data = await res.json();
      if (data.success) {
        setItems(data.data || []);
        setTotalPages(data.pages || 1);
        setTotalCount(data.total || 0);
      }
    } catch (err) {
      console.error('Error fetching MCQ Page SEO overrides:', err);
    } finally {
      setLoading(false);
    }
  }, [session, page, search, typeFilter]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const openCreateModal = () => {
    setActiveItem(null);
    setFormType('state_exam');
    setFormLanguage('English');
    setSelectedState('uttarakhand');
    setSelectedExam('ukpsc');
    setSelectedSubject('');
    setSelectedTopic('');
    setSelectedTopicName('');
    setCustomH1('');
    setMetaTitle('');
    setMetaDescription('');
    setMetaKeywords('');
    setCanonicalUrl('');
    setTopContentHtml('');
    setBottomContentHtml('');
    setFaqs([{ question: '', answer: '' }]);
    setIsActive(true);
    setIsEditorOpen(true);
  };

  const openEditModal = (item) => {
    setActiveItem(item);
    setFormType(item.page_type || 'state_exam');
    setFormLanguage(item.page_key?.endsWith(':hindi') ? 'Hindi' : 'English');
    setSelectedState(item.state_slug || '');
    setSelectedExam(item.exam_slug || '');
    setSelectedSubject(item.subject_slug || '');
    setSelectedTopic(item.topic_slug || '');
    setSelectedTopicName(item.topic_name || item.topic_slug || '');
    setCustomH1(item.custom_h1 || '');
    setMetaTitle(item.meta_title || '');
    setMetaDescription(item.meta_description || '');
    setMetaKeywords(item.meta_keywords || '');
    setCanonicalUrl(item.canonical_url || '');
    setTopContentHtml(item.top_content_html || '');
    setBottomContentHtml(item.bottom_content_html || '');
    setFaqs(Array.isArray(item.faqs) && item.faqs.length > 0 ? item.faqs : [{ question: '', answer: '' }]);
    setIsActive(item.is_active !== false);
    setIsEditorOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = getAuthToken(session);

      // Compute page_key and names
      let pageKey = '';
      let stateName = '';
      let examName = '';
      let subjectName = '';

      if (formType === 'state_exam') {
        pageKey = `state_exam:${selectedState}:${selectedExam}`;
        stateName = STATES_LIST.find((s) => s.slug === selectedState)?.name || selectedState;
        examName = EXAMS_LIST.find((e) => e.slug === selectedExam)?.name || selectedExam;
      } else if (formType === 'state_topic') {
        const cleanTopicSlug = (selectedTopic || '')
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9_-]/g, '-')
          .replace(/-+/g, '-')
          .replace(/^-|-$/g, '');
        if (!cleanTopicSlug) {
          toast.error('Please enter a valid Topic Slug (e.g. river)');
          setSaving(false);
          return;
        }
        pageKey = `state_topic:${selectedState}:${cleanTopicSlug}`;
        stateName = STATES_LIST.find((s) => s.slug === selectedState)?.name || selectedState;
      } else if (formType === 'state') {
        pageKey = `state:${selectedState}`;
        stateName = STATES_LIST.find((s) => s.slug === selectedState)?.name || selectedState;
      } else if (formType === 'exam') {
        pageKey = `exam:${selectedExam}`;
        examName = EXAMS_LIST.find((e) => e.slug === selectedExam)?.name || selectedExam;
      } else if (formType === 'subject') {
        pageKey = `subject:${selectedSubject}`;
        subjectName = SUBJECTS_LIST.find((s) => s.slug === selectedSubject)?.name || selectedSubject;
      }

      if (formLanguage === 'Hindi') {
        pageKey = `${pageKey}:hindi`;
      }

      const cleanTopicSlug = (selectedTopic || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      const topicDisplayName = selectedTopicName.trim() ||
        cleanTopicSlug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      const payload = {
        page_type: formType,
        page_key: pageKey,
        state_slug: selectedState,
        state_name: stateName,
        exam_slug: selectedExam,
        exam_name: examName,
        topic_slug: formType === 'state_topic' ? cleanTopicSlug : undefined,
        topic_name: formType === 'state_topic' ? topicDisplayName : undefined,
        subject_slug: selectedSubject,
        subject_name: subjectName,
        custom_h1: customH1,
        meta_title: metaTitle,
        meta_description: metaDescription,
        meta_keywords: metaKeywords,
        canonical_url: canonicalUrl,
        top_content_html: topContentHtml,
        bottom_content_html: bottomContentHtml,
        faqs: faqs.filter((f) => f.question?.trim() && f.answer?.trim()),
        is_active: isActive,
      };

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/mcq-page-seo`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('MCQ Page SEO & Content saved successfully!');
        setIsEditorOpen(false);
        fetchItems();
      } else {
        toast.error(data.message || 'Failed to save MCQ Page SEO override');
      }
    } catch (err) {
      toast.error('An unexpected error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this SEO override? The page will revert to its dynamic fallback.')) {
      return;
    }
    try {
      const token = getAuthToken(session);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/mcq-page-seo/${id}`,
        {
          method: 'DELETE',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );
      if (res.ok) {
        toast.success('Override removed successfully');
        fetchItems();
      } else {
        toast.error('Failed to delete override');
      }
    } catch (err) {
      toast.error('Error deleting override');
    }
  };

  const getPublicUrl = (item) => {
    const isHindi = item.page_key?.endsWith(':hindi');
    if (item.page_type === 'state_topic') {
      return isHindi
        ? `/state/${item.state_slug}/${item.topic_slug}/hindi-language/mcq-questions`
        : `/state/${item.state_slug}/${item.topic_slug}/mcq-questions`;
    }
    if (item.page_type === 'state_exam') {
      return isHindi
        ? `/state/${item.state_slug}/${item.exam_slug}/hindi-language/mcq-questions`
        : `/state/${item.state_slug}/${item.exam_slug}/mcq-questions`;
    }
    if (item.page_type === 'state') {
      return isHindi
        ? `/state/${item.state_slug}/hindi-language/mcq-questions`
        : `/state/${item.state_slug}/mcq-questions`;
    }
    if (item.page_type === 'exam') {
      return isHindi
        ? `/${item.exam_slug}/hindi-language/mcq-questions`
        : `/${item.exam_slug}/mcq-questions`;
    }
    return isHindi
      ? `/${item.subject_slug}/hindi-language/mcq-questions`
      : `/${item.subject_slug}/mcq-questions`;
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Globe className="text-blue-600" size={24} />
            MCQ Pages &amp; SEO Content Manager
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manually customize dynamic SEO titles, descriptions, custom H1s, top introductory notes, bottom syllabus guides, and FAQ schemas for State, State-Exam, and Subject MCQ pages.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-xs transition-colors shrink-0 cursor-pointer active:scale-95"
        >
          <Plus size={16} />
          <span>Add Page Override</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <SlidersHorizontal size={13} /> Filter:
          </span>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs font-medium border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50 focus:border-blue-500 outline-hidden text-slate-700 cursor-pointer"
          >
            <option value="all">All Page Types</option>
            <option value="state_topic">State + Topic Pages</option>
            <option value="state_exam">State + Exam Pages</option>
            <option value="state">State Pages</option>
            <option value="subject">Subject Pages</option>
            <option value="exam">Exam Pages</option>
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by page key or title..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:border-blue-500 outline-hidden"
          />
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Overrides Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-3.5">Page Key &amp; Type</th>
                <th className="p-3.5">Target Public Page</th>
                <th className="p-3.5">Custom Title / H1</th>
                <th className="p-3.5 text-center">Rich Content</th>
                <th className="p-3.5 text-center">FAQs</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2 text-blue-600" />
                    <span>Loading page SEO overrides...</span>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center text-slate-400">
                    No custom SEO overrides found. Dynamic fallback titles and descriptions are being automatically served.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const publicUrl = getPublicUrl(item);
                  return (
                    <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 font-mono text-[11px]">
                          {item.page_key}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                            {item.page_type.replace('_', ' + ')}
                          </span>
                          {item.page_key?.endsWith(':hindi') ? (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              Hindi
                            </span>
                          ) : (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              English
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <Link
                          href={publicUrl}
                          target="_blank"
                          className="text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1 text-[11px] hover:underline"
                        >
                          <span className="truncate max-w-[180px]">{publicUrl}</span>
                          <ExternalLink size={12} className="shrink-0" />
                        </Link>
                      </td>
                      <td className="p-3.5 max-w-[240px]">
                        <div className="font-semibold text-slate-800 truncate" title={item.meta_title || item.custom_h1}>
                          {item.meta_title || item.custom_h1 || '—'}
                        </div>
                        {item.meta_description && (
                          <div className="text-[10.5px] text-slate-500 truncate mt-0.5" title={item.meta_description}>
                            {item.meta_description}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {item.top_content_html && (
                            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Top Intro
                            </span>
                          )}
                          {item.bottom_content_html && (
                            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Bottom Guide
                            </span>
                          )}
                          {!item.top_content_html && !item.bottom_content_html && <span className="text-slate-400">—</span>}
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        {Array.isArray(item.faqs) && item.faqs.length > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                            <HelpCircle size={10} /> {item.faqs.length} FAQs
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditModal(item)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition cursor-pointer"
                            title="Edit SEO & Content"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(item._id)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition cursor-pointer"
                            title="Remove Override"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editor Modal / Drawer */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <Globe size={18} className="text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {activeItem ? `Edit SEO & Content Override: ${activeItem.page_key}` : 'Create New MCQ Page SEO Override'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar text-xs">
              {/* Row 1: Page Type, Language & Taxonomy Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Page Type</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    disabled={!!activeItem}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                  >
                    <option value="state_topic">State + Topic Page (e.g. River, Geography)</option>
                    <option value="state_exam">State + Exam Page</option>
                    <option value="state">State Page</option>
                    <option value="exam">Exam Page</option>
                    <option value="subject">Subject Page</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Target Language</label>
                  <select
                    value={formLanguage}
                    onChange={(e) => setFormLanguage(e.target.value)}
                    disabled={!!activeItem}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden font-semibold text-blue-700"
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                  </select>
                </div>

                {(formType === 'state' || formType === 'state_exam' || formType === 'state_topic') && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Select State</label>
                    <select
                      value={selectedState}
                      onChange={(e) => setSelectedState(e.target.value)}
                      disabled={!!activeItem}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                    >
                      {STATES_LIST.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formType === 'state_topic' && (
                  <div className="sm:col-span-2 md:col-span-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Topic Slug <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={selectedTopic}
                        onChange={(e) => setSelectedTopic(e.target.value)}
                        placeholder="e.g. river"
                        disabled={!!activeItem}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Topic Display Name
                      </label>
                      <input
                        type="text"
                        value={selectedTopicName}
                        onChange={(e) => setSelectedTopicName(e.target.value)}
                        placeholder="e.g. Rivers & Lakes"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                      />
                    </div>
                  </div>
                )}

                {(formType === 'exam' || formType === 'state_exam') && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Select Examination</label>
                    <select
                      value={selectedExam}
                      onChange={(e) => setSelectedExam(e.target.value)}
                      disabled={!!activeItem}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                    >
                      {EXAMS_LIST.map((ex) => (
                        <option key={ex.slug} value={ex.slug}>
                          {ex.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {formType === 'subject' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Select Subject</label>
                    <select
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      disabled={!!activeItem}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                    >
                      {SUBJECTS_LIST.map((sub) => (
                        <option key={sub.slug} value={sub.slug}>
                          {sub.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Row 2: Custom H1 & Meta Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Custom Page H1 Title <span className="font-normal text-slate-400">(Optional override)</span>
                  </label>
                  <input
                    type="text"
                    value={customH1}
                    onChange={(e) => setCustomH1(e.target.value)}
                    placeholder="e.g. UKPSC GK Questions & Solved Papers in Hindi"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Title (Google Browser Tab)
                  </label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder="e.g. 500+ Uttarakhand UKPSC MCQ Questions with Answers (2026)"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Row 3: Meta Description & Keywords */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Description (SEO Snippet)
                  </label>
                  <textarea
                    rows="2"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Brief description for Google search snippets..."
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Meta Keywords <span className="font-normal text-slate-400">(comma-separated)</span>
                  </label>
                  <input
                    type="text"
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    placeholder="ukpsc mcq, uttarakhand gk questions, ukpsc previous year paper"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Row 4: Top Content HTML (Before questions) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Top Introductory Content HTML <span className="font-normal text-slate-400">(Rendered above questions list)</span>
                </label>
                <textarea
                  rows="3"
                  value={topContentHtml}
                  onChange={(e) => setTopContentHtml(e.target.value)}
                  placeholder="<p>Special preparation notes, syllabus highlights, or exam notification updates...</p>"
                  className="w-full font-mono text-[11px] px-3 py-1.5 border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                />
              </div>

              {/* Row 5: Bottom Content HTML (After questions) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Bottom Guide / Syllabus Notes HTML <span className="font-normal text-slate-400">(Rendered below questions list)</span>
                </label>
                <textarea
                  rows="4"
                  value={bottomContentHtml}
                  onChange={(e) => setBottomContentHtml(e.target.value)}
                  placeholder="<h3>Exam Pattern & Marking Scheme</h3><p>Detailed guide on how to prepare...</p>"
                  className="w-full font-mono text-[11px] px-3 py-1.5 border border-slate-300 rounded-lg focus:border-blue-500 outline-hidden"
                />
              </div>

              {/* Row 6: Interactive FAQs Builder */}
              <div className="bg-purple-50/60 border border-purple-200 rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-950 flex items-center gap-1.5">
                    <HelpCircle size={14} className="text-purple-700" />
                    Interactive FAQ Section (Schema.org FAQPage Included)
                  </span>
                  <button
                    type="button"
                    onClick={() => setFaqs([...faqs, { question: '', answer: '' }])}
                    className="px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded text-[11px] font-bold transition cursor-pointer"
                  >
                    + Add FAQ
                  </button>
                </div>

                <div className="space-y-2">
                  {faqs.map((faq, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-lg border border-purple-200 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={faq.question}
                          onChange={(e) => {
                            const newF = [...faqs];
                            newF[idx].question = e.target.value;
                            setFaqs(newF);
                          }}
                          placeholder={`FAQ Question #${idx + 1}`}
                          className="w-full px-2 py-1 text-xs font-semibold border border-slate-200 rounded outline-hidden focus:border-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer shrink-0"
                          title="Remove FAQ"
                        >
                          <X size={13} />
                        </button>
                      </div>
                      <textarea
                        rows="2"
                        value={faq.answer}
                        onChange={(e) => {
                          const newF = [...faqs];
                          newF[idx].answer = e.target.value;
                          setFaqs(newF);
                        }}
                        placeholder="FAQ Answer..."
                        className="w-full px-2 py-1 text-[11px] border border-slate-200 rounded outline-hidden focus:border-purple-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveToggle"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="isActiveToggle" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Activate this override on public page
                </label>
              </div>

              {/* Modal Footer Buttons */}
              <div className="p-3 bg-slate-50 border-t border-slate-200 -mx-5 -mb-5 flex items-center justify-end gap-2.5 sticky bottom-0">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-700 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-75"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  <span>{saving ? 'Saving...' : 'Save Override'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

