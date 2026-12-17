'use client';

import React, { useState, useRef, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  FileText,
  FileUp,
  Sparkles,
  BookOpenCheck,
  X,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Copy,
  Eye,
  EyeOff,
  Layers,
  Image as ImageIcon,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';
import { MAX_IMAGE_SIZE_KB } from '@/utils/imageValidation';
import { resolveMediaItemUrl } from '@/utils/tinymceMedia';
import {
  parseDocxArrayBuffer,
  parseSmartQuestionText,
  SMART_PASTE_SAMPLE,
  AI_PROMPT_TEMPLATE,
} from '@/utils/mockQuestionParser';
import MathRichContent from '@/components/common/MathRichContent';
import MockTestImagePicker from './MockTestImagePicker';
import MathFormulaToolbar from './MathFormulaToolbar';

const createEmptyBatchQuestion = () => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  question_en: '',
  question_hi: '',
  question_image: '',
  options: [
    { key: 'A', en: '', hi: '', image: '' },
    { key: 'B', en: '', hi: '', image: '' },
    { key: 'C', en: '', hi: '', image: '' },
    { key: 'D', en: '', hi: '', image: '' },
  ],
  correct_option: 'A',
  explanation_en: '',
  explanation_hi: '',
  explanation_image: '',
});

/**
 * 3-Mode Fast Authoring & Import Modal for Reading Passages, Directions, Math Formulas & Diagrams:
 * 1) Smart Paste (PDF / Docs / ChatGPT / Notes)
 * 2) Word (.docx) Upload with automatic OMML Equation -> LaTeX conversion & diagram upload
 * 3) Passage / Direction Batch Builder (1 shared Passage + N questions saved in 1 click)
 */
export default function MockTestSmartImportModal({
  isOpen,
  onClose,
  testId,
  testTitle = 'Mock Test',
  availableSections = [],
  onSuccess,
}) {
  const { data: session } = useSession();
  const docxInputRef = useRef(null);
  const textAreaRef = useRef(null);

  const [activeTab, setActiveTab] = useState('smart_paste'); // 'smart_paste' | 'docx' | 'passage_batch'
  const [defaultSection, setDefaultSection] = useState(availableSections[0] || 'General');
  const [defaultSubSection, setDefaultSubSection] = useState('');
  const [defaultMarks, setDefaultMarks] = useState(1);
  const [defaultNegative, setDefaultNegative] = useState(0.25);
  const [replaceAll, setReplaceAll] = useState(false);

  // Mode 1 & 2: Raw parsed text + live parsed questions preview
  const [rawText, setRawText] = useState('');
  const [docxFileName, setDocxFileName] = useState('');
  const [docxWarnings, setDocxWarnings] = useState([]);
  const [parsingDocx, setParsingDocx] = useState(false);
  const [uploadedDocImages, setUploadedDocImages] = useState({});
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const [previewEdits, setPreviewEdits] = useState([]);

  // Mode 3: Dedicated Shared Passage / Direction Batch Builder
  const [batchSection, setBatchSection] = useState(availableSections[0] || 'English Comprehension');
  const [batchSubSection, setBatchSubSection] = useState('Reading Comprehension');
  const [batchPassageEn, setBatchPassageEn] = useState('');
  const [batchPassageHi, setBatchPassageHi] = useState('');
  const [batchQuestions, setBatchQuestions] = useState([
    createEmptyBatchQuestion(),
    createEmptyBatchQuestion(),
  ]);
  const [showBatchPreview, setShowBatchPreview] = useState(false);
  const [activeBatchFieldSetter, setActiveBatchFieldSetter] = useState(null);

  const [submitting, setSubmitting] = useState(false);

  // Sync live parse whenever rawText or defaults change
  const parsedOutput = useMemo(() => {
    return parseSmartQuestionText(
      rawText,
      {
        defaultSection,
        defaultSubSection,
        defaultMarks: Number(defaultMarks) || 1,
        defaultNegative: Number(defaultNegative) >= 0 ? Number(defaultNegative) : 0.25,
      },
      uploadedDocImages
    );
  }, [rawText, defaultSection, defaultSubSection, defaultMarks, defaultNegative, uploadedDocImages]);

  // Effective editable questions list (either edited copy or freshly parsed)
  const effectiveQuestions = previewEdits.length > 0 ? previewEdits : parsedOutput.questions;

  if (!isOpen) return null;

  const insertSnippetIntoRawText = (snippet) => {
    const el = textAreaRef.current;
    if (!el) {
      setRawText((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart ?? rawText.length;
    const end = el.selectionEnd ?? rawText.length;
    const next = `${rawText.slice(0, start)}${snippet}${rawText.slice(end)}`;
    setRawText(next);
    setPreviewEdits([]);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleLoadSample = () => {
    setRawText(SMART_PASTE_SAMPLE);
    setPreviewEdits([]);
    toast.info('Loaded sample Math + Direction set!');
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
    toast.success('AI formatting prompt copied to clipboard!');
  };

  const handleDocxSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.docx')) {
      toast.error('Please upload a Microsoft Word (.docx) file.');
      return;
    }

    try {
      setParsingDocx(true);
      setDocxFileName(file.name);
      setDocxWarnings([]);
      setPreviewEdits([]);

      const arrayBuffer = await file.arrayBuffer();
      const { text, images } = await parseDocxArrayBuffer(arrayBuffer);

      const imageEntries = Object.values(images || {});
      const nextUrlMap = { ...uploadedDocImages };
      const warnings = [];
      const token = getAuthToken(session);

      // Automatically upload valid (<= 200 KB) embedded diagrams to Media Library
      for (const imgObj of imageEntries) {
        if (imgObj.sizeBytes > MAX_IMAGE_SIZE_KB * 1024) {
          warnings.push(
            `Skipped embedded image "${imgObj.filename}" (${(imgObj.sizeBytes / 1024).toFixed(1)} KB exceeds ${MAX_IMAGE_SIZE_KB} KB limit). You can attach a compressed version in preview cards below.`
          );
          continue;
        }

        try {
          const uploadFile = new File([imgObj.blob], imgObj.filename, { type: imgObj.mimeType });
          const formData = new FormData();
          formData.append('image', uploadFile);
          const res = await fetch(`${BACKEND_URL}/apis/v1/media/upload`, {
            method: 'POST',
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: formData,
          });
          const data = await res.json();
          if (data.success && data.data) {
            nextUrlMap[imgObj.key] = resolveMediaItemUrl(data.data) || data.data.file;
          } else {
            warnings.push(`Could not upload "${imgObj.filename}": ${data.message || 'Server error'}`);
          }
        } catch (err) {
          warnings.push(`Failed uploading "${imgObj.filename}"`);
        }
      }

      setUploadedDocImages(nextUrlMap);
      setDocxWarnings(warnings);
      setRawText(text);
      setActiveTab('smart_paste');
      toast.success(
        `Extracted ${file.name}${imageEntries.length > 0 ? ` with ${Object.keys(nextUrlMap).length} diagram(s)` : ''}! Review parsed questions below.`
      );
    } catch (err) {
      console.error('DOCX parse error:', err);
      toast.error(err.message || 'Failed to parse .docx file.');
    } finally {
      setParsingDocx(false);
      if (docxInputRef.current) docxInputRef.current.value = '';
    }
  };

  // Clone parsed output into editable state before mutating an item card
  const updateQuestionField = (qIdx, updater) => {
    const base = (previewEdits.length > 0 ? previewEdits : parsedOutput.questions).map((item) => ({
      ...item,
      instruction: { ...item.instruction },
      question_text: { ...item.question_text },
      explanation: { ...item.explanation },
      options: (item.options || []).map((o) => ({ ...o })),
    }));
    if (!base[qIdx]) return;
    updater(base[qIdx]);
    setPreviewEdits(base);
  };

  const handleSubmitBulk = async () => {
    let payloadQuestions = [];

    if (activeTab === 'passage_batch') {
      if (!batchPassageEn.trim() && !batchPassageHi.trim()) {
        toast.error('Please enter the shared Reading Passage or Direction first.');
        return;
      }
      const validItems = batchQuestions.filter((bq) => bq.question_en.trim() || bq.question_hi.trim() || bq.question_image);
      if (validItems.length === 0) {
        toast.error('Add at least 1 question below the passage.');
        return;
      }
      payloadQuestions = validItems.map((bq) => ({
        section_name: batchSection.trim() || 'General',
        sub_section_name: batchSubSection.trim() || '',
        positive_marks: Number(defaultMarks) || 1,
        negative_marks: Number(defaultNegative) >= 0 ? Number(defaultNegative) : 0.25,
        instruction: {
          en: batchPassageEn.trim(),
          hi: batchPassageHi.trim(),
        },
        question_text: {
          en: bq.question_en.trim() || bq.question_hi.trim(),
          hi: bq.question_hi.trim() || bq.question_en.trim(),
        },
        question_image: bq.question_image || '',
        options: bq.options.map((o) => ({
          key: o.key,
          en: o.en.trim() || o.hi.trim(),
          hi: o.hi.trim() || o.en.trim(),
          image: o.image || '',
        })),
        correct_option: bq.correct_option || 'A',
        explanation: {
          en: bq.explanation_en.trim(),
          hi: bq.explanation_hi.trim(),
          image: bq.explanation_image || '',
        },
      }));
    } else {
      if (!effectiveQuestions || effectiveQuestions.length === 0) {
        toast.error('No parsed questions found. Check formatting or click "Load Math + Direction Sample".');
        return;
      }
      payloadQuestions = effectiveQuestions.map((q) => ({
        ...q,
        // Strip unresolved [[DOCX_IMG:...]] tokens if any failed upload
        question_image: String(q.question_image || '').startsWith('[[DOCX_IMG:') ? '' : q.question_image,
      }));
    }

    try {
      setSubmitting(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions/test/${testId}/import-bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          questions: payloadQuestions,
          replace_all: replaceAll,
          default_section: defaultSection,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(data.message || `Imported ${payloadQuestions.length} questions!`);
        if (onSuccess) onSuccess(data.data);
        onClose();
      } else {
        toast.error(data.message || 'Bulk import failed.');
      }
    } catch (err) {
      console.error('Bulk import error:', err);
      toast.error('Network error during bulk import.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl shrink-0">
              <Sparkles size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Smart Bulk Importer — Passages, Directions, Math &amp; Images
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Faster alternative to Excel for Reading Comprehension, Math Equations &amp; Diagrams ({testTitle})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('smart_paste')}
              className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'smart_paste'
                  ? 'border-[#2271b1] text-[#2271b1] bg-white rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText size={14} />
              <span>1. Smart Paste (PDF / Notes / Math)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('docx')}
              className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'docx'
                  ? 'border-[#2271b1] text-[#2271b1] bg-white rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileUp size={14} />
              <span>2. Word (.docx) with Equations &amp; Images</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('passage_batch')}
              className={`px-3.5 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'passage_batch'
                  ? 'border-[#2271b1] text-[#2271b1] bg-white rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpenCheck size={14} />
              <span>3. Reading Passage / Direction Set</span>
            </button>
          </div>

          <div className="flex items-center gap-2 pb-1.5 text-[11px]">
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceAll}
                onChange={(e) => setReplaceAll(e.target.checked)}
                className="rounded text-[#2271b1]"
              />
              <span>Replace existing questions</span>
            </label>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* Global Defaults Row */}
          {activeTab !== 'docx' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 border border-slate-200 p-3 rounded-xl">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Default Section</label>
                <input
                  type="text"
                  list="smart-import-sections"
                  value={activeTab === 'passage_batch' ? batchSection : defaultSection}
                  onChange={(e) => {
                    if (activeTab === 'passage_batch') setBatchSection(e.target.value);
                    else {
                      setDefaultSection(e.target.value);
                      setPreviewEdits([]);
                    }
                  }}
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                />
                <datalist id="smart-import-sections">
                  {availableSections.map((s, idx) => (
                    <option key={idx} value={s} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Default Sub-Section</label>
                <input
                  type="text"
                  value={activeTab === 'passage_batch' ? batchSubSection : defaultSubSection}
                  onChange={(e) => {
                    if (activeTab === 'passage_batch') setBatchSubSection(e.target.value);
                    else {
                      setDefaultSubSection(e.target.value);
                      setPreviewEdits([]);
                    }
                  }}
                  placeholder="e.g. Trigonometry, Reading..."
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Marks (+)</label>
                <input
                  type="number"
                  step="0.25"
                  value={defaultMarks}
                  onChange={(e) => {
                    setDefaultMarks(e.target.value);
                    setPreviewEdits([]);
                  }}
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Negative (-)</label>
                <input
                  type="number"
                  step="0.05"
                  value={defaultNegative}
                  onChange={(e) => {
                    setDefaultNegative(e.target.value);
                    setPreviewEdits([]);
                  }}
                  className="w-full p-1.5 bg-white border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
            </div>
          )}

          {/* TAB 2: WORD DOCX UPLOADER */}
          {activeTab === 'docx' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl text-blue-900 space-y-1">
                <p className="font-bold">Direct Microsoft Word (.docx) Converter</p>
                <p className="text-[11px] text-slate-700 leading-relaxed">
                  Unlike Excel, uploading a <strong>.docx Word document</strong> preserves{' '}
                  <strong>Word Math Equations</strong> (fractions, roots, powers converted directly into LaTeX),{' '}
                  <strong>Reading Passages / Tables</strong>, and automatically uploads embedded{' '}
                  <strong>diagrams &amp; figures</strong> (&le; {MAX_IMAGE_SIZE_KB} KB each) into your Media Library!
                </p>
              </div>

              <div
                onClick={() => !parsingDocx && docxInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-[#2271b1] rounded-2xl p-8 text-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/20 transition-all"
              >
                <input
                  ref={docxInputRef}
                  type="file"
                  accept=".docx"
                  onChange={handleDocxSelect}
                  className="hidden"
                />
                {parsingDocx ? (
                  <div className="space-y-2 py-2">
                    <Loader2 size={28} className="animate-spin text-[#2271b1] mx-auto" />
                    <p className="font-bold text-slate-800">Extracting Word equations, passages &amp; images...</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="inline-flex p-3 bg-indigo-100 text-indigo-700 rounded-xl">
                      <FileUp size={26} />
                    </div>
                    <p className="font-bold text-slate-800 text-sm">
                      {docxFileName ? `Loaded: ${docxFileName} — click to replace` : 'Click to upload Word (.docx) question paper'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Format questions with <code>Q1.</code>, options <code>(A)-(D)</code>, <code>Answer: A</code>, and <code>Direction:</code> / <code>Passage:</code> above comprehension sets.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: SMART PASTE & EDIT PREVIEW */}
          {activeTab === 'smart_paste' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-slate-600">
                  Paste from Word / PDF / ChatGPT. Use <code>Passage:</code> or <code>Direction:</code> before comprehension groups and <code>---</code> after them. Wrap math in <code>$...$</code>.
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg font-bold cursor-pointer"
                  >
                    Load Math + Direction Sample
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy size={11} />
                    <span>Copy PDF-to-Text AI Prompt</span>
                  </button>
                </div>
              </div>

              {docxWarnings.length > 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-1 text-[11px] text-amber-900">
                  {docxWarnings.map((w, idx) => (
                    <p key={idx} className="flex items-start gap-1.5">
                      <AlertCircle size={13} className="shrink-0 mt-0.5 text-amber-600" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}

              <MathFormulaToolbar onInsertSnippet={insertSnippetIntoRawText} />

              <textarea
                ref={textAreaRef}
                rows={9}
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setPreviewEdits([]);
                }}
                placeholder={`Example:\nSection: Quantitative Aptitude\nSub-Section: Trigonometry\n\nQ1. Simplify: $\\frac{(\\sin x - \\cos x)^2}{1 - \\sin x \\cos x}$\n(A) $\\frac{1 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$\n(B) $\\frac{1 + 2\\sin x\\cos x}{1 - \\sin x\\cos x}$\n(C) ...\n(D) ...\nAnswer: A`}
                className="w-full p-3 bg-white border border-slate-300 rounded-xl font-mono text-xs text-slate-800 focus:outline-none focus:border-[#2271b1]"
              />

              {/* Live Parsed Preview Cards + Quick Image / Sub-Section Attach */}
              {effectiveQuestions.length > 0 && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-emerald-50/70 border-b border-emerald-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CheckCircle2 size={15} className="text-emerald-600" />
                      <span className="font-bold text-slate-800">
                        Parsed {effectiveQuestions.length} Question(s)
                      </span>
                      {parsedOutput.detectedSections.map((sec, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2 py-0.5 bg-white border border-emerald-200 rounded-md text-[10.5px] font-bold text-slate-700"
                        >
                          {sec.name} ({sec.count})
                          {sec.subSections.length > 0 ? ` • ${sec.subSections.join(', ')}` : ''}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewExpanded((p) => !p)}
                      className="text-[11px] font-bold text-[#2271b1] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {previewExpanded ? <EyeOff size={12} /> : <Eye size={12} />}
                      <span>{previewExpanded ? 'Collapse Cards' : 'Inspect & Attach Images'}</span>
                    </button>
                  </div>

                  {previewExpanded && (
                    <div className="p-3 space-y-3 max-h-[380px] overflow-y-auto bg-slate-50/50">
                      {effectiveQuestions.map((q, qIdx) => (
                        <div
                          key={qIdx}
                          className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-blue-100 text-[#2271b1] font-black text-[11px]">
                                Q{qIdx + 1}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10.5px]">
                                {q.section_name}
                              </span>
                              {q.sub_section_name && (
                                <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 font-semibold text-[10.5px]">
                                  {q.sub_section_name}
                                </span>
                              )}
                              {(q.instruction?.en || q.instruction?.hi) && (
                                <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[10.5px]">
                                  Has Passage/Direction
                                </span>
                              )}
                            </div>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10.5px]">
                              Ans: {q.correct_option}
                            </span>
                          </div>

                          {(q.instruction?.en || q.instruction?.hi) && (
                            <div className="p-2 bg-amber-50/60 border border-amber-200/70 rounded-lg text-[11px] text-amber-950">
                              <span className="font-bold text-amber-800 block mb-0.5">Passage / Direction:</span>
                              <MathRichContent content={q.instruction.en || q.instruction.hi} />
                            </div>
                          )}

                          <div className="text-slate-900 font-medium">
                            <MathRichContent content={q.question_text?.en || q.question_text?.hi} />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {(q.options || []).map((opt) => (
                              <div
                                key={opt.key}
                                className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 ${
                                  opt.key === q.correct_option
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-semibold'
                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                }`}
                              >
                                <span className="font-black shrink-0">{opt.key}.</span>
                                <div className="min-w-0 flex-1">
                                  <MathRichContent content={opt.en || opt.hi} inline />
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Attach / Edit Question Diagram inside Preview */}
                          <MockTestImagePicker
                            compact
                            value={q.question_image || ''}
                            onChange={(url) =>
                              updateQuestionField(qIdx, (draft) => {
                                draft.question_image = url;
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DEDICATED SHARED READING PASSAGE / DIRECTION BATCH BUILDER */}
          {activeTab === 'passage_batch' && (
            <div className="space-y-4">
              <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-950 flex items-center gap-1.5">
                    <BookOpenCheck size={15} className="text-amber-700" />
                    <span>Shared Reading Passage / Direction / DI Table (Applies to all questions below)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBatchPreview((p) => !p)}
                    className="px-2.5 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg text-[11px] font-bold text-amber-900 cursor-pointer"
                  >
                    {showBatchPreview ? 'Edit Mode' : 'Preview Rendered Math & Tables'}
                  </button>
                </div>

                <MathFormulaToolbar
                  onInsertSnippet={(snippet) => {
                    if (activeBatchFieldSetter) activeBatchFieldSetter(snippet);
                    else setBatchPassageEn((prev) => `${prev}${snippet}`);
                  }}
                />

                {showBatchPreview ? (
                  <div className="p-3 bg-white border border-amber-200 rounded-lg space-y-2 text-xs text-slate-800">
                    {batchPassageEn && <MathRichContent content={batchPassageEn} />}
                    {batchPassageHi && (
                      <div className="pt-2 border-t border-slate-200">
                        <MathRichContent content={batchPassageHi} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <textarea
                      rows={5}
                      value={batchPassageEn}
                      onFocus={() =>
                        setActiveBatchFieldSetter(() => (s) => setBatchPassageEn((p) => `${p}${s}`))
                      }
                      onChange={(e) => setBatchPassageEn(e.target.value)}
                      placeholder="Paste Reading Passage, Seating Puzzle, or Direction text in English (supports $...$ math and <table> HTML)..."
                      className="w-full p-2.5 bg-white border border-amber-200 rounded-lg text-xs text-slate-800"
                    />
                    <textarea
                      rows={5}
                      value={batchPassageHi}
                      onFocus={() =>
                        setActiveBatchFieldSetter(() => (s) => setBatchPassageHi((p) => `${p}${s}`))
                      }
                      onChange={(e) => setBatchPassageHi(e.target.value)}
                      placeholder="वैकल्पिक: हिंदी में गद्यांश या निर्देश यहाँ पेस्ट करें..."
                      className="w-full p-2.5 bg-white border border-amber-200 rounded-lg text-xs text-slate-800"
                    />
                  </div>
                )}
              </div>

              {/* Stacked Questions under this Passage */}
              <div className="space-y-3">
                {batchQuestions.map((bq, idx) => (
                  <div
                    key={bq.id}
                    className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-3 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-[#2271b1] font-black text-xs">
                        Passage Question #{idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-600">Correct:</span>
                        {['A', 'B', 'C', 'D'].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() =>
                              setBatchQuestions((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, correct_option: k } : it))
                              )
                            }
                            className={`w-6 h-6 rounded font-bold text-[11px] cursor-pointer ${
                              bq.correct_option === k
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                            }`}
                          >
                            {k}
                          </button>
                        ))}
                        {batchQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setBatchQuestions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            title="Remove this question"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <textarea
                        rows={2}
                        value={bq.question_en}
                        onFocus={() =>
                          setActiveBatchFieldSetter(() => (s) =>
                            setBatchQuestions((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, question_en: `${it.question_en}${s}` } : it))
                            )
                          )
                        }
                        onChange={(e) =>
                          setBatchQuestions((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, question_en: e.target.value } : it))
                          )
                        }
                        placeholder="Question text (English)..."
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                      <textarea
                        rows={2}
                        value={bq.question_hi}
                        onChange={(e) =>
                          setBatchQuestions((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, question_hi: e.target.value } : it))
                          )
                        }
                        placeholder="प्रश्न (हिंदी - Optional)..."
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>

                    <MockTestImagePicker
                      compact
                      value={bq.question_image}
                      onChange={(url) =>
                        setBatchQuestions((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, question_image: url } : it))
                        )
                      }
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {bq.options.map((opt, oIdx) => (
                        <div key={opt.key} className="flex items-center gap-1.5">
                          <span className="font-bold text-[#2271b1] w-4">{opt.key}.</span>
                          <input
                            type="text"
                            value={opt.en}
                            onChange={(e) =>
                              setBatchQuestions((prev) =>
                                prev.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        options: it.options.map((o, oi) =>
                                          oi === oIdx ? { ...o, en: e.target.value } : o
                                        ),
                                      }
                                    : it
                                )
                              )
                            }
                            placeholder={`Option ${opt.key} (EN)`}
                            className="flex-1 p-1.5 bg-white border border-slate-300 rounded text-xs"
                          />
                        </div>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={bq.explanation_en}
                      onChange={(e) =>
                        setBatchQuestions((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, explanation_en: e.target.value } : it))
                        )
                      }
                      placeholder="Optional explanation / solution..."
                      className="w-full p-1.5 bg-slate-50 border border-slate-200 rounded text-xs"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setBatchQuestions((prev) => [...prev, createEmptyBatchQuestion()])}
                  className="w-full py-2.5 border-2 border-dashed border-slate-300 hover:border-[#2271b1] rounded-xl text-xs font-bold text-[#2271b1] hover:bg-blue-50/40 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Add Another Question to This Passage</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-500">
            {activeTab === 'passage_batch'
              ? `${batchQuestions.filter((q) => q.question_en.trim() || q.question_hi.trim() || q.question_image).length} question(s) ready under passage`
              : `${effectiveQuestions.length} parsed question(s) ready`}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting || (activeTab !== 'passage_batch' && effectiveQuestions.length === 0)}
              onClick={handleSubmitBulk}
              className="px-5 py-2 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              <span>
                {activeTab === 'passage_batch'
                  ? 'Save All Passage Questions'
                  : `Import ${effectiveQuestions.length} Questions`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

