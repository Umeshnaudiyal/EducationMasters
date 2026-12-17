'use client';

import React, { useState, useRef, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  X,
  Loader2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Eye,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';
import MathRichContent from '@/components/common/MathRichContent';
import MockTestImagePicker from './MockTestImagePicker';
import MathFormulaToolbar from './MathFormulaToolbar';

/**
 * Shared Add / Edit Question Modal for Mock Tests.
 * Features:
 * - Section & Sub-Section autocomplete + Marks
 * - Reading Comprehension / Direction passage (EN & HI) with 1-click "Reuse Passage from this Test"
 * - Image upload / Media Library / Ctrl+V screenshot paste for Question Diagram, Option A-D Images, & Solution Image
 * - LaTeX Math Formula Toolbar & live Preview
 * - "Save & Add Next in Passage" button to chain comprehension/direction questions effortlessly
 */
export default function MockTestQuestionFormModal({
  isOpen,
  onClose,
  testId,
  existingQuestion = null,
  availableSections = [],
  existingQuestions = [],
  onSuccess,
}) {
  const { data: session } = useSession();
  const [submitting, setSubmitting] = useState(false);

  const [sectionName, setSectionName] = useState(
    existingQuestion?.section_name || availableSections[0] || 'General'
  );
  const [subSectionName, setSubSectionName] = useState(existingQuestion?.sub_section_name || '');
  const [positiveMarks, setPositiveMarks] = useState(existingQuestion?.positive_marks ?? 1);
  const [negativeMarks, setNegativeMarks] = useState(existingQuestion?.negative_marks ?? 0.25);

  const [instructionEn, setInstructionEn] = useState(existingQuestion?.instruction?.en || '');
  const [instructionHi, setInstructionHi] = useState(existingQuestion?.instruction?.hi || '');
  const [showPassageBox, setShowPassageBox] = useState(
    Boolean(existingQuestion?.instruction?.en || existingQuestion?.instruction?.hi)
  );

  const [questionEn, setQuestionEn] = useState(existingQuestion?.question_text?.en || '');
  const [questionHi, setQuestionHi] = useState(existingQuestion?.question_text?.hi || '');
  const [questionImage, setQuestionImage] = useState(existingQuestion?.question_image || '');

  const getOpt = (key) => existingQuestion?.options?.find((o) => o.key === key) || {};
  const [optA_En, setOptA_En] = useState(getOpt('A').en || '');
  const [optA_Hi, setOptA_Hi] = useState(getOpt('A').hi || '');
  const [optA_Img, setOptA_Img] = useState(getOpt('A').image || '');

  const [optB_En, setOptB_En] = useState(getOpt('B').en || '');
  const [optB_Hi, setOptB_Hi] = useState(getOpt('B').hi || '');
  const [optB_Img, setOptB_Img] = useState(getOpt('B').image || '');

  const [optC_En, setOptC_En] = useState(getOpt('C').en || '');
  const [optC_Hi, setOptC_Hi] = useState(getOpt('C').hi || '');
  const [optC_Img, setOptC_Img] = useState(getOpt('C').image || '');

  const [optD_En, setOptD_En] = useState(getOpt('D').en || '');
  const [optD_Hi, setOptD_Hi] = useState(getOpt('D').hi || '');
  const [optD_Img, setOptD_Img] = useState(getOpt('D').image || '');

  const [correctOption, setCorrectOption] = useState(existingQuestion?.correct_option || 'A');

  const [explanationEn, setExplanationEn] = useState(existingQuestion?.explanation?.en || '');
  const [explanationHi, setExplanationHi] = useState(existingQuestion?.explanation?.hi || '');
  const [explanationImage, setExplanationImage] = useState(existingQuestion?.explanation?.image || '');

  const [showMathPreview, setShowMathPreview] = useState(false);

  // Track active input element and setter key for cursor-aware math snippet insertion
  const activeFieldRef = useRef({ el: null, fieldKey: 'questionEn' });

  const FIELD_MAP = {
    instructionEn: [instructionEn, setInstructionEn],
    instructionHi: [instructionHi, setInstructionHi],
    questionEn: [questionEn, setQuestionEn],
    questionHi: [questionHi, setQuestionHi],
    optA_En: [optA_En, setOptA_En],
    optA_Hi: [optA_Hi, setOptA_Hi],
    optB_En: [optB_En, setOptB_En],
    optB_Hi: [optB_Hi, setOptB_Hi],
    optC_En: [optC_En, setOptC_En],
    optC_Hi: [optC_Hi, setOptC_Hi],
    optD_En: [optD_En, setOptD_En],
    optD_Hi: [optD_Hi, setOptD_Hi],
    explanationEn: [explanationEn, setExplanationEn],
    explanationHi: [explanationHi, setExplanationHi],
  };

  const handleInsertSnippet = (snippet) => {
    const { el, fieldKey } = activeFieldRef.current || {};
    const pair = FIELD_MAP[fieldKey] || [questionEn, setQuestionEn];
    const [currentVal, setter] = pair;
    if (el && typeof el.selectionStart === 'number') {
      const start = el.selectionStart;
      const end = el.selectionEnd ?? start;
      const valStr = String(currentVal || '');
      setter(`${valStr.slice(0, start)}${snippet}${valStr.slice(end)}`);
      requestAnimationFrame(() => {
        el.focus();
        const cursor = start + snippet.length;
        el.setSelectionRange(cursor, cursor);
      });
    } else {
      setter((prev) => `${prev || ''}${snippet}`);
    }
  };

  // Distinct sub-sections present in existingQuestions for quick autocomplete
  const availableSubSections = useMemo(() => {
    const set = new Set();
    (existingQuestions || []).forEach((q) => {
      if (q.sub_section_name && q.sub_section_name.trim()) {
        set.add(q.sub_section_name.trim());
      }
    });
    return Array.from(set);
  }, [existingQuestions]);

  // Distinct existing passages from this test so author can link Q2..Q5 in 1 click
  const savedPassages = useMemo(() => {
    const seen = new Set();
    const list = [];
    (existingQuestions || []).forEach((q) => {
      const en = (q.instruction?.en || '').trim();
      const hi = (q.instruction?.hi || '').trim();
      const key = `${en}::${hi}`;
      if ((en || hi) && !seen.has(key)) {
        seen.add(key);
        list.push({
          label: `Q${q.question_number} (${q.section_name}): ${(en || hi).slice(0, 75)}${(en || hi).length > 75 ? '...' : ''}`,
          en,
          hi,
        });
      }
    });
    return list;
  }, [existingQuestions]);

  if (!isOpen) return null;

  const submitQuestion = async (addAnotherInPassage = false) => {
    if (!questionEn.trim() && !questionHi.trim() && !questionImage.trim()) {
      toast.error('Please enter Question text or attach a Question diagram image.');
      return;
    }

    if (!optA_En.trim() && !optA_Hi.trim() && !optA_Img.trim()) {
      toast.error('Option A (text or image) is required.');
      return;
    }
    if (!optB_En.trim() && !optB_Hi.trim() && !optB_Img.trim()) {
      toast.error('Option B (text or image) is required.');
      return;
    }

    const effectiveTestId = testId || existingQuestion?.test?._id || existingQuestion?.test;

    try {
      setSubmitting(true);
      const token = getAuthToken(session);

      const payload = {
        section_name: sectionName.trim() || 'General',
        sub_section_name: subSectionName.trim() || '',
        positive_marks: Number(positiveMarks) || 1,
        negative_marks: Number(negativeMarks) >= 0 ? Number(negativeMarks) : 0,
        instruction: { en: instructionEn.trim(), hi: instructionHi.trim() },
        question_text: { en: questionEn.trim(), hi: questionHi.trim() },
        question_image: questionImage.trim(),
        options: [
          { key: 'A', en: optA_En.trim(), hi: optA_Hi.trim(), image: optA_Img.trim() },
          { key: 'B', en: optB_En.trim(), hi: optB_Hi.trim(), image: optB_Img.trim() },
          { key: 'C', en: optC_En.trim(), hi: optC_Hi.trim(), image: optC_Img.trim() },
          { key: 'D', en: optD_En.trim(), hi: optD_Hi.trim(), image: optD_Img.trim() },
        ],
        correct_option: correctOption.toUpperCase().trim(),
        explanation: {
          en: explanationEn.trim(),
          hi: explanationHi.trim(),
          image: explanationImage.trim(),
        },
      };

      const url = existingQuestion
        ? `${BACKEND_URL}/apis/v1/mock-test-questions/${existingQuestion._id}`
        : `${BACKEND_URL}/apis/v1/mock-test-questions/test/${effectiveTestId}`;
      const method = existingQuestion ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(
          existingQuestion
            ? 'Question updated successfully!'
            : addAnotherInPassage
              ? 'Question saved! Ready for next question in same section/passage.'
              : 'Question added successfully!'
        );
        if (addAnotherInPassage && !existingQuestion) {
          // Reset question fields while keeping Section, Sub-Section, Marks, & Passage!
          setQuestionEn('');
          setQuestionHi('');
          setQuestionImage('');
          setOptA_En('');
          setOptA_Hi('');
          setOptA_Img('');
          setOptB_En('');
          setOptB_Hi('');
          setOptB_Img('');
          setOptC_En('');
          setOptC_Hi('');
          setOptC_Img('');
          setOptD_En('');
          setOptD_Hi('');
          setOptD_Img('');
          setCorrectOption('A');
          setExplanationEn('');
          setExplanationHi('');
          setExplanationImage('');
          if (onSuccess) onSuccess(true); // keepOpen = true
        } else if (onSuccess) {
          onSuccess(false);
        }
      } else {
        toast.error(data.message || 'Failed to save question.');
      }
    } catch (err) {
      console.error('Save question error:', err);
      toast.error('Network error saving question.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {existingQuestion
                ? `Edit Mock Question Q${existingQuestion.question_number || ''}`
                : 'Add Single Question to Mock Test'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Supports Comprehension Passages, Direction sets, Math formulas ($...$), &amp; Question/Option Images
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(false);
          }}
          className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 text-xs"
        >
          {/* Section, Sub-Section & Marks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Section Name *</label>
              <input
                type="text"
                list="mock-q-sections-list"
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
                placeholder="e.g. Reasoning, Quant..."
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                required
              />
              <datalist id="mock-q-sections-list">
                {availableSections.map((s, idx) => (
                  <option key={idx} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Sub-Section (Dropdown Item)</label>
              <input
                type="text"
                list="mock-q-subsections-list"
                value={subSectionName}
                onChange={(e) => setSubSectionName(e.target.value)}
                placeholder="e.g. Indian Polity, Trigonometry..."
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
              <datalist id="mock-q-subsections-list">
                {availableSubSections.map((s, idx) => (
                  <option key={idx} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Marks (+)</label>
              <input
                type="number"
                step="0.25"
                value={positiveMarks}
                onChange={(e) => setPositiveMarks(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Negative Marking (-)</label>
              <input
                type="number"
                step="0.05"
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(e.target.value)}
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          {/* Math Toolbar & Preview Toggle */}
          <MathFormulaToolbar
            onInsertSnippet={handleInsertSnippet}
            showPreview={showMathPreview}
            onTogglePreview={() => setShowMathPreview((p) => !p)}
          />

          {/* Collapsible Comprehension Passage / Direction Section */}
          <div className="border border-amber-200 rounded-xl overflow-hidden bg-amber-50/40">
            <button
              type="button"
              onClick={() => setShowPassageBox((p) => !p)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left bg-amber-50 hover:bg-amber-100/70 transition-colors cursor-pointer"
            >
              <span className="font-bold text-amber-950 flex items-center gap-1.5">
                <BookOpen size={14} className="text-amber-700" />
                <span>
                  Reading Comprehension Passage / Direction / DI Table{' '}
                  {(instructionEn || instructionHi) ? '(Attached)' : '(Optional)'}
                </span>
              </span>
              {showPassageBox ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>

            {showPassageBox && (
              <div className="p-3.5 space-y-2.5 border-t border-amber-200/80 bg-white/80">
                {savedPassages.length > 0 && (
                  <div>
                    <label className="block text-[11px] font-bold text-amber-900 mb-1">
                      Quick Reuse Passage / Direction Already Added in This Test:
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        const chosen = savedPassages[Number(e.target.value)];
                        if (chosen) {
                          setInstructionEn(chosen.en);
                          setInstructionHi(chosen.hi);
                        }
                      }}
                      className="w-full p-1.5 bg-white border border-amber-300 rounded-lg text-xs text-slate-800"
                    >
                      <option value="">-- Select an existing passage to reuse for Q2/Q3/Q4... --</option>
                      {savedPassages.map((p, idx) => (
                        <option key={idx} value={idx}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Passage / Direction (English)</label>
                    <textarea
                      rows={3}
                      value={instructionEn}
                      onFocus={(e) => {
                        activeFieldRef.current = { el: e.target, fieldKey: 'instructionEn' };
                      }}
                      onChange={(e) => setInstructionEn(e.target.value)}
                      placeholder="Enter comprehension passage, direction statement, or <table>..."
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Passage / Direction (Hindi)</label>
                    <textarea
                      rows={3}
                      value={instructionHi}
                      onFocus={(e) => {
                        activeFieldRef.current = { el: e.target, fieldKey: 'instructionHi' };
                      }}
                      onChange={(e) => setInstructionHi(e.target.value)}
                      placeholder="गद्यांश या निर्देश हिंदी में..."
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Question Text EN/HI */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Question Text (English)</label>
              <textarea
                rows={3}
                value={questionEn}
                onFocus={(e) => {
                  activeFieldRef.current = { el: e.target, fieldKey: 'questionEn' };
                }}
                onChange={(e) => setQuestionEn(e.target.value)}
                placeholder="e.g. Simplify: $\frac{(\sin x - \cos x)^2}{1 - \sin x \cos x}$"
                className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Question Text (Hindi)</label>
              <textarea
                rows={3}
                value={questionHi}
                onFocus={(e) => {
                  activeFieldRef.current = { el: e.target, fieldKey: 'questionHi' };
                }}
                onChange={(e) => setQuestionHi(e.target.value)}
                placeholder="हिंदी में प्रश्न दर्ज करें..."
                className="w-full p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>
          </div>

          {/* Question Image Upload / Picker */}
          <MockTestImagePicker
            label="Question Diagram / Figure Image (Optional)"
            value={questionImage}
            onChange={setQuestionImage}
          />

          {/* Live Math & Passage Preview */}
          {showMathPreview && (instructionEn || questionEn || optA_En || optB_En) && (
            <div className="p-3.5 bg-blue-50/50 border border-blue-200 rounded-xl space-y-2">
              <span className="font-bold text-[#2271b1] flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                <Eye size={13} />
                <span>Student View Preview (Math &amp; Formatting)</span>
              </span>
              {instructionEn && (
                <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-slate-800">
                  <MathRichContent content={instructionEn} />
                </div>
              )}
              {questionEn && (
                <div className="text-sm font-semibold text-slate-900">
                  <MathRichContent content={questionEn} />
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {[
                  { key: 'A', txt: optA_En },
                  { key: 'B', txt: optB_En },
                  { key: 'C', txt: optC_En },
                  { key: 'D', txt: optD_En },
                ]
                  .filter((o) => o.txt)
                  .map((o) => (
                    <div key={o.key} className="p-2 bg-white border border-slate-200 rounded-lg">
                      <span className="font-bold mr-1.5">{o.key}.</span>
                      <MathRichContent content={o.txt} inline />
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Options A, B, C, D (with optional diagram image per option) */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h4 className="font-bold text-slate-800">Answer Options (Text &amp; Optional Diagram per Option)</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'A', en: optA_En, setEn: setOptA_En, hi: optA_Hi, setHi: setOptA_Hi, img: optA_Img, setImg: setOptA_Img },
                { key: 'B', en: optB_En, setEn: setOptB_En, hi: optB_Hi, setHi: setOptB_Hi, img: optB_Img, setImg: setOptB_Img },
                { key: 'C', en: optC_En, setEn: setOptC_En, hi: optC_Hi, setHi: setOptC_Hi, img: optC_Img, setImg: setOptC_Img },
                { key: 'D', en: optD_En, setEn: setOptD_En, hi: optD_Hi, setHi: setOptD_Hi, img: optD_Img, setImg: setOptD_Img },
              ].map((o) => (
                <div key={o.key} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <span className="font-bold text-[#2271b1]">Option {o.key}</span>
                  <input
                    type="text"
                    placeholder={`Option ${o.key} (English)`}
                    value={o.en}
                    onFocus={(e) => {
                      activeFieldRef.current = { el: e.target, fieldKey: `opt${o.key}_En` };
                    }}
                    onChange={(e) => o.setEn(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-slate-800 text-xs"
                  />
                  <input
                    type="text"
                    placeholder={`विकल्प ${o.key} (हिंदी)`}
                    value={o.hi}
                    onFocus={(e) => {
                      activeFieldRef.current = { el: e.target, fieldKey: `opt${o.key}_Hi` };
                    }}
                    onChange={(e) => o.setHi(e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-slate-800 text-xs"
                  />
                  <MockTestImagePicker compact value={o.img} onChange={o.setImg} />
                </div>
              ))}
            </div>

            {/* Select Correct Option */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
              <span className="font-bold text-emerald-900">Select Correct Option Key:</span>
              <div className="flex items-center gap-2">
                {['A', 'B', 'C', 'D'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCorrectOption(key)}
                    className={`w-9 h-9 rounded-lg font-bold text-xs flex items-center justify-center cursor-pointer transition-all ${
                      correctOption === key
                        ? 'bg-emerald-600 text-white shadow-2xs ring-2 ring-emerald-400'
                        : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Explanation (Text + Image) */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <label className="block font-bold text-slate-700">Explanation / Solution (Optional)</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <textarea
                rows={2}
                value={explanationEn}
                onFocus={(e) => {
                  activeFieldRef.current = { el: e.target, fieldKey: 'explanationEn' };
                }}
                onChange={(e) => setExplanationEn(e.target.value)}
                placeholder="Explanation in English..."
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
              <textarea
                rows={2}
                value={explanationHi}
                onFocus={(e) => {
                  activeFieldRef.current = { el: e.target, fieldKey: 'explanationHi' };
                }}
                onChange={(e) => setExplanationHi(e.target.value)}
                placeholder="हिंदी में व्याख्या..."
                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <MockTestImagePicker
              label="Explanation / Solution Diagram Image (Optional)"
              value={explanationImage}
              onChange={setExplanationImage}
            />
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-semibold cursor-pointer"
            >
              Cancel
            </button>

            {!existingQuestion && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitQuestion(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
                title="Save this question and stay open with the same Section, Sub-Section & Passage for fast sequential entry"
              >
                <PlusCircle size={14} />
                <span>Save &amp; Add Next in Passage</span>
              </button>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {submitting && <Loader2 size={14} className="animate-spin" />}
              <span>{existingQuestion ? 'Save Changes' : 'Save & Close'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

