'use client';

import React from 'react';
import {
  X,
  Edit2,
  CheckCircle2,
  HelpCircle,
  FileText,
  Layers,
  Award,
  Check,
} from 'lucide-react';
import MathRichContent from '@/components/common/MathRichContent';
import { getImageUrl } from '@/utils/image';

export default function MockTestQuestionViewModal({
  isOpen,
  question,
  onClose,
  onEdit,
}) {
  if (!isOpen || !question) return null;

  const correctOptionKey = (question.correct_option || '').toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="w-8 h-8 rounded-lg bg-blue-100 text-[#2271b1] font-black text-sm flex items-center justify-center shrink-0 border border-blue-200">
              Q{question.question_number}
            </span>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-800">
                  Question Details
                </span>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-200 text-slate-700">
                  {question.section_name || 'General'}
                </span>
                {question.sub_section_name && (
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
                    Sub: {question.sub_section_name}
                  </span>
                )}
                <span className="text-[11px] font-semibold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                  +{question.positive_marks ?? 1} | -{question.negative_marks ?? 0.25} Marks
                </span>
              </div>
              {(question.series?.title || question.test?.title) && (
                <p className="text-[11px] text-slate-500 pt-0.5 truncate max-w-md">
                  {question.series?.title ? `Series: ${question.series.title}` : ''}
                  {question.series?.title && question.test?.title ? ' • ' : ''}
                  {question.test?.title ? `Test: ${question.test.title}` : ''}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Optional Passage / Direction */}
          {(question.instruction?.en || question.instruction?.hi) && (
            <div className="bg-amber-50/80 border border-amber-200/90 rounded-xl p-3.5 text-xs text-amber-950 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-amber-800">
                <FileText size={13} />
                <span>Direction / Passage</span>
              </div>
              {question.instruction?.en && (
                <MathRichContent
                  content={question.instruction.en}
                  className="font-medium leading-relaxed"
                />
              )}
              {question.instruction?.hi && (
                <div className="pt-1 border-t border-amber-200/60">
                  <MathRichContent
                    content={question.instruction.hi}
                    className="font-medium text-slate-800 leading-relaxed"
                  />
                </div>
              )}
            </div>
          )}

          {/* Question Text (Bilingual) */}
          <div className="space-y-3 bg-slate-50/60 p-4 rounded-xl border border-slate-100">
            {question.question_text?.en && (
              <div className="flex items-start gap-2.5">
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] rounded font-black shrink-0 mt-0.5">
                  EN
                </span>
                <div className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed min-w-0 flex-1">
                  <MathRichContent content={question.question_text.en} />
                </div>
              </div>
            )}

            {question.question_text?.hi && (
              <div className="flex items-start gap-2.5 pt-1 border-t border-slate-200/60">
                <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 text-[10px] rounded font-black shrink-0 mt-0.5">
                  HI
                </span>
                <div className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed min-w-0 flex-1">
                  <MathRichContent content={question.question_text.hi} />
                </div>
              </div>
            )}
          </div>

          {/* Question Image (if any) */}
          {question.question_image && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <img
                src={getImageUrl(question.question_image)}
                alt={`Question ${question.question_number} diagram`}
                className="max-h-72 mx-auto object-contain rounded-lg border border-slate-200 bg-white"
              />
            </div>
          )}

          {/* Options Grid */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Options (Correct: <span className="text-emerald-700 font-extrabold">{correctOptionKey}</span>)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(question.options || []).map((opt) => {
                const isCorrect = (opt.key || '').toUpperCase() === correctOptionKey;
                return (
                  <div
                    key={opt.key}
                    className={`p-3.5 rounded-xl border transition-all space-y-2 ${
                      isCorrect
                        ? 'border-emerald-500 bg-emerald-50/90 text-emerald-950 font-bold ring-2 ring-emerald-400/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        <span
                          className={`w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0 ${
                            isCorrect
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-slate-100 border border-slate-300 text-slate-700'
                          }`}
                        >
                          {opt.key}
                        </span>

                        <div className="space-y-0.5 min-w-0 text-xs sm:text-sm flex-1">
                          {opt.en && <MathRichContent content={opt.en} className="leading-snug" />}
                          {opt.hi && opt.hi !== opt.en && (
                            <MathRichContent
                              content={opt.hi}
                              className="text-slate-500 text-xs leading-snug"
                            />
                          )}
                        </div>
                      </div>

                      {isCorrect && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md shrink-0">
                          <Check size={11} className="stroke-[3]" />
                          Correct
                        </span>
                      )}
                    </div>

                    {opt.image && (
                      <div className="pl-8">
                        <img
                          src={getImageUrl(opt.image)}
                          alt={`Option ${opt.key} figure`}
                          className="max-h-28 w-auto rounded border border-slate-200 bg-white object-contain p-1"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Solution & Explanation */}
          {(question.explanation?.en || question.explanation?.hi || question.explanation?.image) ? (
            <div className="bg-indigo-50/40 border border-indigo-200/80 rounded-xl p-4 text-xs space-y-2">
              <span className="font-bold text-indigo-900 text-xs flex items-center gap-1.5">
                <HelpCircle size={14} className="text-indigo-600" />
                <span>Solution &amp; Detailed Explanation</span>
              </span>
              {question.explanation?.en && (
                <MathRichContent
                  content={question.explanation.en}
                  className="text-slate-700 leading-relaxed"
                />
              )}
              {question.explanation?.hi && (
                <div className="pt-1.5 border-t border-indigo-100">
                  <MathRichContent
                    content={question.explanation.hi}
                    className="text-slate-700 leading-relaxed"
                  />
                </div>
              )}
              {question.explanation?.image && (
                <div className="pt-1.5">
                  <img
                    src={getImageUrl(question.explanation.image)}
                    alt="Solution figure"
                    className="max-h-56 w-auto rounded-lg border border-indigo-200 bg-white object-contain p-1"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
              No explanation provided for this question.
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500">
            Section: <strong className="text-slate-700">{question.section_name || 'General'}</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              Close
            </button>
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(question);
                }}
                className="px-4 py-2 bg-[#2271b1] hover:bg-[#1a5c91] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              >
                <Edit2 size={13} />
                <span>Edit Question</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

