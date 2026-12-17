'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  HelpCircle,
  Image as ImageIcon,
  Link2,
  Lock,
  Plus,
  Save,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import AdminLoader from '@/components/admin/AdminLoader';
import { toast } from '@/context/ToastContext';
import { getAuthToken } from '@/utils/auth';
import { BACKEND_URL } from '@/utils/api';
import { getImageUrl } from '@/utils/image';
import { CALCULATOR_PRESETS, CALCULATOR_TYPE_OPTIONS } from '@/utils/toolCalculators';

const makeSlug = (val = '') =>
  String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

export default function ToolWorkspaceForm({ toolId = null }) {
  const router = useRouter();
  const { data: session } = useSession();

  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Main form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugLocked, setSlugLocked] = useState(!toolId);
  const [categoryId, setCategoryId] = useState('');
  const [subCategoryId, setSubCategoryId] = useState('');
  const [calculatorType, setCalculatorType] = useState('ppf');
  const [badgeLabel, setBadgeLabel] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [content, setContent] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [status, setStatus] = useState('published');
  const [faqs, setFaqs] = useState([]);
  const [calculatorConfig, setCalculatorConfig] = useState({ ...CALCULATOR_PRESETS.ppf });
  const [seo, setSeo] = useState({
    metaTitle: '',
    metaDescription: '',
    metaKeywords: '',
    allowIndexing: true,
  });

  // Rich Editor Media picker
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const editorMediaCallbackRef = useRef(null);

  const loadWorkspaceData = useCallback(async () => {
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const headers = token ? { Authorization: `Bearer ${token}` } : {};

      const requests = [
        fetch(`${BACKEND_URL}/apis/v1/tools/admin/categories`, { cache: 'no-store', headers }),
        fetch(`${BACKEND_URL}/apis/v1/tools/admin/subcategories`, { cache: 'no-store', headers }),
      ];
      if (toolId) {
        requests.push(
          fetch(`${BACKEND_URL}/apis/v1/tools/admin/items/${toolId}`, { cache: 'no-store', headers })
        );
      }

      const [catRes, subRes, toolRes] = await Promise.all(requests);
      const [catJson, subJson] = await Promise.all([catRes.json(), subRes.json()]);

      const cats = catJson?.success && Array.isArray(catJson.data) ? catJson.data : [];
      const subs = subJson?.success && Array.isArray(subJson.data) ? subJson.data : [];
      setCategories(cats);
      setSubCategories(subs);

      if (toolRes) {
        const toolJson = await toolRes.json();
        if (!toolRes.ok || !toolJson?.success || !toolJson.data) {
          throw new Error(toolJson?.message || 'Tool not found');
        }
        const t = toolJson.data;
        setName(t.name || '');
        setSlug(t.slug || '');
        setSlugLocked(false);
        setCategoryId(String(t.category?._id || t.category || ''));
        setSubCategoryId(String(t.subCategory?._id || t.subCategory || ''));
        const tType = t.calculatorType || 'ppf';
        setCalculatorType(tType);
        setBadgeLabel(t.badgeLabel || '');
        setShortDescription(t.shortDescription || '');
        setFeaturedImage(t.featuredImage || '');
        setContent(t.content || '');
        setDisplayOrder(Number(t.displayOrder) || 0);
        setIsFeatured(Boolean(t.isFeatured));
        setIsActive(t.isActive !== undefined ? Boolean(t.isActive) : true);
        setStatus(t.status || 'published');
        setFaqs(Array.isArray(t.faqs) ? t.faqs : []);
        const preset = CALCULATOR_PRESETS[tType] || CALCULATOR_PRESETS.ppf;
        setCalculatorConfig({
          ...preset,
          ...(t.calculatorConfig || {}),
          extraConfig: {
            ...(preset.extraConfig || {}),
            ...(t.calculatorConfig?.extraConfig || {}),
          },
        });
        setSeo({
          metaTitle: t.seo?.metaTitle || '',
          metaDescription: t.seo?.metaDescription || '',
          metaKeywords: t.seo?.metaKeywords || '',
          allowIndexing: t.seo?.allowIndexing !== undefined ? Boolean(t.seo.allowIndexing) : true,
        });
      } else if (cats.length > 0) {
        setCategoryId((prev) => prev || String(cats[0]._id));
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to load tool workspace');
    } finally {
      setLoading(false);
    }
  }, [session, toolId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadWorkspaceData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspaceData]);

  const filteredSubCategories = useMemo(
    () =>
      subCategories.filter(
        (s) => String(s.category?._id || s.category || '') === String(categoryId || '')
      ),
    [subCategories, categoryId]
  );

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => String(c._id) === String(categoryId)) || null,
    [categories, categoryId]
  );
  const selectedSubCategoryObj = useMemo(
    () => filteredSubCategories.find((s) => String(s._id) === String(subCategoryId)) || null,
    [filteredSubCategories, subCategoryId]
  );

  const generatedPublicUrl = useMemo(() => {
    const catSlug = selectedCategoryObj?.slug || 'calculator';
    const subSlug = selectedSubCategoryObj?.slug || '';
    const tSlug = makeSlug(slug || name);
    if (!tSlug) return '';
    if (subSlug && subSlug !== tSlug) {
      return `/tools/${catSlug}/${subSlug}/${tSlug}`;
    }
    return `/tools/${catSlug}/${tSlug}`;
  }, [selectedCategoryObj, selectedSubCategoryObj, slug, name]);

  const handleNameChange = (val) => {
    setName(val);
    if (slugLocked && !toolId) {
      setSlug(makeSlug(val));
    }
  };

  const handleCalculatorTypeChange = (nextType) => {
    setCalculatorType(nextType);
    const preset = CALCULATOR_PRESETS[nextType] || CALCULATOR_PRESETS.ppf;
    setCalculatorConfig({
      ...preset,
      extraConfig: { ...(preset.extraConfig || {}) },
    });
  };

  const updateCalcField = (key, value) => {
    setCalculatorConfig((prev) => ({ ...prev, [key]: value }));
  };

  const updateExtraField = (key, value) => {
    setCalculatorConfig((prev) => ({
      ...prev,
      extraConfig: { ...(prev.extraConfig || {}), [key]: value },
    }));
  };

  const handleSave = async (nextStatus = status) => {
    if (!name.trim()) {
      toast.error('Please enter a calculator / tool name.');
      return;
    }
    if (!categoryId) {
      toast.error('Please select or create a Tool Category first.');
      return;
    }

    const finalSlug = makeSlug(slug || name);
    if (!finalSlug) {
      toast.error('Please provide a valid URL slug.');
      return;
    }

    try {
      setSaving(true);
      const token = getAuthToken(session);
      const payload = {
        name: name.trim(),
        slug: finalSlug,
        category: categoryId,
        subCategory: subCategoryId || null,
        calculatorType,
        badgeLabel: badgeLabel.trim(),
        shortDescription: shortDescription.trim(),
        featuredImage: featuredImage.trim(),
        content,
        calculatorConfig,
        faqs: faqs
          .map((f) => ({ question: String(f.question || '').trim(), answer: String(f.answer || '').trim() }))
          .filter((f) => f.question && f.answer),
        displayOrder: Number(displayOrder) || 0,
        isFeatured,
        isActive,
        status: nextStatus,
        seo,
      };

      const url = toolId
        ? `${BACKEND_URL}/apis/v1/tools/admin/items/${toolId}`
        : `${BACKEND_URL}/apis/v1/tools/admin/items`;
      const method = toolId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to save tool');
      }

      toast.success(toolId ? 'Tool updated successfully' : 'Tool created successfully');
      if (!toolId && json.data?._id) {
        router.replace(`/edu-admin/tools/edit/${json.data._id}`);
      } else {
        setStatus(nextStatus);
      }
    } catch (err) {
      toast.error(err?.message || 'Error saving tool');
    } finally {
      setSaving(false);
    }
  };

  const handleMediaSelect = (media) => {
    const rawPath = media?.file || media?.url || media?.img_url || '';
    if (!rawPath) return;
    const fullUrl = getImageUrl(rawPath, '');
    if (typeof editorMediaCallbackRef.current === 'function') {
      editorMediaCallbackRef.current(fullUrl, { alt: media?.title || name || 'Tool graphic' });
      editorMediaCallbackRef.current = null;
    } else {
      setFeaturedImage(rawPath);
    }
    setMediaModalOpen(false);
  };

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-5.5rem)] flex items-center justify-center">
        <AdminLoader text="Loading Tool Workspace..." minHeight="min-h-[360px]" />
      </div>
    );
  }

  return (
    <div className="w-full pb-10 space-y-5 text-slate-900">
      {/* Top Action Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/edu-admin/tools"
            className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-white p-2.5 text-slate-700 hover:border-blue-300 hover:text-[#0b63b6] transition shrink-0"
            title="Back to Tools Master"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0b63b6]">
              <Sparkles size={13} />
              <span>Tools &amp; Calculators Master</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">
              {toolId ? `Edit Tool: ${name || 'Calculator'}` : 'Create New Calculator / Tool'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {generatedPublicUrl && toolId && (
            <Link
              href={generatedPublicUrl}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-white hover:border-emerald-300 hover:text-emerald-700 transition"
            >
              <ExternalLink size={14} />
              <span>Open Live Tool</span>
            </Link>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50 cursor-pointer transition"
          >
            <Save size={14} />
            <span>Save Draft</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('published')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b63b6] hover:bg-[#095195] px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-50 cursor-pointer transition"
          >
            <CheckCircle2 size={14} />
            <span>{saving ? 'Saving...' : 'Publish Tool'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Main Editor (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Core Identity & Hierarchy */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Calculator size={16} className="text-[#0b63b6]" />
              <span>Tool Identity &amp; Category Hierarchy</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Calculator / Tool Name <span className="text-rose-500">*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g., SBI PPF Calculator"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#0b63b6]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    URL Slug <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setSlugLocked((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0b63b6] hover:underline cursor-pointer"
                  >
                    {slugLocked ? <Lock size={11} /> : <Unlock size={11} />}
                    <span>{slugLocked ? 'Auto-sync' : 'Custom'}</span>
                  </button>
                </div>
                <div className="flex items-center rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs bg-slate-50/50">
                  <Link2 size={13} className="mr-1.5 text-slate-400 shrink-0" />
                  <input
                    value={slug}
                    readOnly={slugLocked}
                    onChange={(e) => setSlug(makeSlug(e.target.value))}
                    placeholder="sbi-ppf-calculator"
                    className="w-full bg-transparent outline-none font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Parent Category <span className="text-rose-500">*</span>
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setSubCategoryId('');
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:border-[#0b63b6]"
                >
                  <option value="">-- Select Category --</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} {!c.isActive ? '(Hidden)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sub-Category (Optional — e.g. PPF, EMI, Home Loan)
                </label>
                <select
                  value={subCategoryId}
                  onChange={(e) => setSubCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:border-[#0b63b6]"
                >
                  <option value="">-- None (Direct under Category) --</option>
                  {filteredSubCategories.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} {!s.isActive ? '(Hidden)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Calculator Engine Type
                </label>
                <select
                  value={calculatorType}
                  onChange={(e) => handleCalculatorTypeChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold outline-none focus:border-[#0b63b6]"
                >
                  {CALCULATOR_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Badge / Bank Tag (Optional)
                </label>
                <input
                  value={badgeLabel}
                  onChange={(e) => setBadgeLabel(e.target.value)}
                  placeholder="e.g., SBI, HDFC, Govt Scheme, Popular"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-[#0b63b6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Short Intro Description
              </label>
              <textarea
                rows={2}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Concise 1-2 line summary shown on hub cards and below the calculator heading..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs sm:text-sm outline-none focus:border-[#0b63b6]"
              />
            </div>
          </section>

          {/* Dynamic Calculator Defaults & Configuration */}
          <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/25 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Sliders size={16} className="text-emerald-600" />
                <span>Calculator Default Inputs, Interest Rate &amp; Bounds</span>
              </h2>
              <button
                type="button"
                onClick={() => handleCalculatorTypeChange(calculatorType)}
                className="rounded-lg border border-emerald-200 bg-white px-3 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 cursor-pointer transition"
              >
                Reset to {calculatorType.toUpperCase()} Preset Defaults
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 bg-white rounded-xl border border-slate-200 p-3.5">
              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Primary Amount Input
                </p>
                <input
                  value={calculatorConfig.amountLabel}
                  onChange={(e) => updateCalcField('amountLabel', e.target.value)}
                  placeholder="Amount label"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Default Value</label>
                    <input
                      type="number"
                      value={calculatorConfig.defaultAmount}
                      onChange={(e) => updateCalcField('defaultAmount', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Step</label>
                    <input
                      type="number"
                      value={calculatorConfig.stepAmount}
                      onChange={(e) => updateCalcField('stepAmount', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Min</label>
                    <input
                      type="number"
                      value={calculatorConfig.minAmount}
                      onChange={(e) => updateCalcField('minAmount', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Max</label>
                    <input
                      type="number"
                      value={calculatorConfig.maxAmount}
                      onChange={(e) => updateCalcField('maxAmount', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Interest / Rate (%)
                </p>
                <input
                  value={calculatorConfig.rateLabel}
                  onChange={(e) => updateCalcField('rateLabel', e.target.value)}
                  placeholder="Rate label"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Default Rate %</label>
                    <input
                      type="number"
                      step="0.05"
                      value={calculatorConfig.defaultRate}
                      onChange={(e) => updateCalcField('defaultRate', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Step</label>
                    <input
                      type="number"
                      step="0.05"
                      value={calculatorConfig.stepRate}
                      onChange={(e) => updateCalcField('stepRate', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Min %</label>
                    <input
                      type="number"
                      step="0.1"
                      value={calculatorConfig.minRate}
                      onChange={(e) => updateCalcField('minRate', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Max %</label>
                    <input
                      type="number"
                      step="0.1"
                      value={calculatorConfig.maxRate}
                      onChange={(e) => updateCalcField('maxRate', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={calculatorConfig.isRateEditable}
                    onChange={(e) => updateCalcField('isRateEditable', e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Allow user to edit rate</span>
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Tenure / Duration
                </p>
                <input
                  value={calculatorConfig.tenureLabel}
                  onChange={(e) => updateCalcField('tenureLabel', e.target.value)}
                  placeholder="Tenure label"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Default</label>
                    <input
                      type="number"
                      value={calculatorConfig.defaultTenure}
                      onChange={(e) => updateCalcField('defaultTenure', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Unit</label>
                    <select
                      value={calculatorConfig.tenureUnit}
                      onChange={(e) => updateCalcField('tenureUnit', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                    >
                      <option value="years">Years</option>
                      <option value="months">Months</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Min</label>
                    <input
                      type="number"
                      value={calculatorConfig.minTenure}
                      onChange={(e) => updateCalcField('minTenure', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500">Max</label>
                    <input
                      type="number"
                      value={calculatorConfig.maxTenure}
                      onChange={(e) => updateCalcField('maxTenure', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {calculatorType === 'epf' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white rounded-xl border border-slate-200 p-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Default Salary Hike (% p.a)</label>
                  <input
                    type="number"
                    value={calculatorConfig.extraConfig?.annualSalaryHikePct ?? 5}
                    onChange={(e) => updateExtraField('annualSalaryHikePct', Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#0b63b6]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Employee Contrib (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={calculatorConfig.extraConfig?.employeeContribPct ?? 12}
                    onChange={(e) => updateExtraField('employeeContribPct', Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#0b63b6]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600">Employer EPF Share (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={calculatorConfig.extraConfig?.employerContribPct ?? 3.67}
                    onChange={(e) => updateExtraField('employerContribPct', Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#0b63b6]"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Rich Content Editor */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  Calculator Guide, Formula &amp; Benefits Content
                </h2>
                <p className="text-[11px] text-slate-500">
                  Rendered right beneath the interactive calculator widget (tables, formulas, advantages, how to use).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 px-3 py-1.5 text-[11px] font-bold text-[#0b63b6] cursor-pointer transition"
              >
                <FolderOpen size={13} />
                <span>Media Library</span>
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200">
              <JoditEditorWrapper
                value={content}
                onChange={(val) => setContent(val)}
                height={380}
                placeholder="Write formula, explanation, variables table, how to use, and advantages..."
                onMediaPick={(cb) => {
                  editorMediaCallbackRef.current = cb;
                  setMediaModalOpen(true);
                }}
              />
            </div>
          </section>

          {/* FAQs Accordion Builder */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <HelpCircle size={16} className="text-[#0b63b6]" />
                <span>FAQs ({faqs.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => setFaqs((prev) => [...prev, { question: '', answer: '' }])}
                className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 text-xs font-bold text-[#0b63b6] cursor-pointer transition"
              >
                <Plus size={13} />
                <span>Add FAQ</span>
              </button>
            </div>

            {faqs.length === 0 ? (
              <p className="text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl p-4 text-center">
                No FAQs added yet. Click &ldquo;Add FAQ&rdquo; to add helpful Q&amp;A items for users and SEO.
              </p>
            ) : (
              <div className="space-y-3">
                {faqs.map((f, idx) => (
                  <div
                    key={f._id || idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">FAQ #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                        title="Remove FAQ"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      value={f.question}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, question: e.target.value } : row))
                        )
                      }
                      placeholder="Question (e.g., How is PPF interest calculated?)"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold outline-none focus:border-[#0b63b6]"
                    />
                    <textarea
                      rows={2}
                      value={f.answer}
                      onChange={(e) =>
                        setFaqs((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, answer: e.target.value } : row))
                        )
                      }
                      placeholder="Clear answer shown in the FAQ accordion..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#0b63b6]"
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Settings & SEO Sidebar (4 cols) */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          {/* Visibility & Order */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5">
            <h2 className="text-sm font-extrabold text-slate-900">Visibility &amp; Placement</h2>

            <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-900">Show Calculator on Site</div>
                <div className="text-[11px] text-slate-500">Toggle public visibility immediately</div>
              </div>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0b63b6]"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-900">Featured / Popular Tool</div>
                <div className="text-[11px] text-slate-500">Prioritize in hub &amp; useful sidebar</div>
              </div>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0b63b6]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-[#0b63b6]"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Display Order</label>
                <input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold outline-none focus:border-[#0b63b6]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 space-y-1">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#0b63b6]">
                Generated Public URL
              </div>
              <div className="font-mono text-xs font-bold text-slate-900 break-all">
                {generatedPublicUrl || '/tools/<category>/<slug>'}
              </div>
            </div>
          </section>

          {/* Featured / OG Share Image */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ImageIcon size={15} className="text-[#0b63b6]" />
                <h2 className="text-sm font-extrabold text-slate-900">Featured / OG Image</h2>
              </div>
              {featuredImage ? (
                <button
                  type="button"
                  onClick={() => setFeaturedImage('')}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              ) : null}
            </div>

            <p className="text-[11px] text-slate-500">
              Used as the OpenGraph &amp; WhatsApp/Social preview card when sharing this calculator.
            </p>

            {featuredImage ? (
              <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50 aspect-[16/9]">
                <img
                  src={getImageUrl(featuredImage)}
                  alt={`${name || 'Calculator'} OG preview`}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-6 px-3 text-center">
                <ImageIcon size={24} className="mx-auto text-slate-300 mb-1.5" />
                <span className="text-xs font-medium text-slate-500">No featured image selected</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                editorMediaCallbackRef.current = null;
                setMediaModalOpen(true);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <FolderOpen size={14} className="text-[#0b63b6]" />
              {featuredImage ? 'Change Featured Image' : 'Select from Media Library'}
            </button>

            <input
              type="text"
              value={featuredImage}
              onChange={(e) => setFeaturedImage(e.target.value)}
              placeholder="Or paste /uploads/... or https://... image URL"
              className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-[11px] font-mono outline-none focus:border-[#0b63b6]"
            />
          </section>

          {/* SEO Meta Settings */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3.5">
            <h2 className="text-sm font-extrabold text-slate-900">SEO Meta Settings</h2>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={seo.allowIndexing}
                onChange={(e) => setSeo((p) => ({ ...p, allowIndexing: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Allow Search Engine Indexing</span>
            </label>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-bold text-slate-700">Meta Title</label>
                <span className="text-[10.5px] text-slate-400">{seo.metaTitle.length}/70</span>
              </div>
              <input
                value={seo.metaTitle}
                onChange={(e) => setSeo((p) => ({ ...p, metaTitle: e.target.value }))}
                placeholder={`${name || 'Calculator'} - Online Calculator`}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-bold text-slate-700">Meta Description</label>
                <span className="text-[10.5px] text-slate-400">{seo.metaDescription.length}/160</span>
              </div>
              <textarea
                rows={3}
                value={seo.metaDescription}
                onChange={(e) => setSeo((p) => ({ ...p, metaDescription: e.target.value }))}
                placeholder="SEO meta description shown in Google search snippets..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Meta Keywords (comma-separated)
              </label>
              <input
                value={seo.metaKeywords}
                onChange={(e) => setSeo((p) => ({ ...p, metaKeywords: e.target.value }))}
                placeholder="ppf calculator, sbi ppf calculator, maturity value"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-[#0b63b6]"
              />
            </div>

            {/* Live Search Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Google Snippet Preview
              </div>
              <div className="text-[11px] font-mono text-emerald-700 truncate">
                https://educationmasters.in{generatedPublicUrl || '/tools/calculator'}
              </div>
              <div className="text-sm font-bold text-[#1a0dab] line-clamp-1">
                {seo.metaTitle || `${name || 'Calculator'} - Online Calculator`}
              </div>
              <div className="text-xs text-slate-600 line-clamp-2">
                {seo.metaDescription ||
                  shortDescription ||
                  'Use this interactive online calculator for accurate results and detailed breakdown schedules.'}
              </div>
            </div>
          </section>
        </div>
      </div>

      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => {
          editorMediaCallbackRef.current = null;
          setMediaModalOpen(false);
        }}
        onSelect={handleMediaSelect}
      />
    </div>
  );
}

