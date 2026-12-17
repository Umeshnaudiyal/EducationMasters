'use client';

import React, { useState } from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown, HelpCircle, GripVertical } from 'lucide-react';

/**
 * Reusable FAQ Builder component for Admin forms (Jobs, Blogs, Admit Cards, Results)
 * Allows adding, editing, reordering, and deleting Question & Answer pairs.
 */
export default function FaqBuilder({ faqs = [], onChange }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleAddFaq = () => {
    const updated = [...faqs, { question: '', answer: '' }];
    onChange(updated);
  };

  const handleRemoveFaq = (index) => {
    const updated = faqs.filter((_, idx) => idx !== index);
    onChange(updated);
  };

  const handleChange = (index, field, value) => {
    const updated = faqs.map((item, idx) => {
      if (idx === index) {
        return { ...item, [field]: value };
      }
      return item;
    });
    onChange(updated);
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    const updated = [...faqs];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    onChange(updated);
  };

  const handleMoveDown = (index) => {
    if (index === faqs.length - 1) return;
    const updated = [...faqs];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    onChange(updated);
  };

  return (
    <div className="bg-white border border-slate-300 rounded shadow-2xs overflow-hidden transition-all duration-200">
      {/* Panel Header */}
      <div className="bg-[#f6f7f7] border-b border-slate-300 px-3.5 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HelpCircle size={15} className="text-amber-500 shrink-0" />
          <h3 className="text-xs font-bold text-slate-800">
            Frequently Asked Questions (FAQs)
          </h3>
          <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
            {faqs.length} {faqs.length === 1 ? 'FAQ' : 'FAQs'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAddFaq}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            <Plus size={13} />
            <span>Add FAQ</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-slate-500 hover:text-slate-800 p-1 rounded hover:bg-slate-200/60 transition-colors"
            title={isCollapsed ? 'Expand FAQs' : 'Collapse FAQs'}
          >
            {isCollapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
          </button>
        </div>
      </div>

      {/* Panel Body */}
      {!isCollapsed && (
        <div className="p-3.5 space-y-3 bg-slate-50/40">
          <p className="text-xs text-slate-500 font-normal">
            Add structured Question & Answer pairs. These will display as an interactive accordion on the article page and automatically generate rich Google Search FAQ schema.
          </p>

          {faqs.length === 0 ? (
            <div className="text-center py-7 px-4 border border-dashed border-slate-300 rounded-lg bg-white space-y-2">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
                <HelpCircle size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-700">No FAQs added yet</p>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Click the button below to add your first question and answer for this post.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleAddFaq}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Add First FAQ</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-300 rounded-md p-3.5 shadow-2xs space-y-2.5 transition-all hover:border-slate-400"
                >
                  {/* Item Top Bar */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-5 h-5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {faq.question ? (faq.question.length > 50 ? faq.question.slice(0, 50) + '...' : faq.question) : `FAQ #${idx + 1}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Move Up */}
                      <button
                        type="button"
                        onClick={() => handleMoveUp(idx)}
                        disabled={idx === 0}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                        title="Move Up"
                      >
                        <ChevronUp size={14} />
                      </button>
                      {/* Move Down */}
                      <button
                        type="button"
                        onClick={() => handleMoveDown(idx)}
                        disabled={idx === faqs.length - 1}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed"
                        title="Move Down"
                      >
                        <ChevronDown size={14} />
                      </button>
                      {/* Remove FAQ */}
                      <button
                        type="button"
                        onClick={() => handleRemoveFaq(idx)}
                        className="p-1 rounded text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors ml-1 cursor-pointer"
                        title="Delete FAQ"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* Question Input */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Question <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => handleChange(idx, 'question', e.target.value)}
                      placeholder="e.g. When will the official scorecard or merit list be released?"
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/30"
                    />
                  </div>

                  {/* Answer Input */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Answer <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      value={faq.answer}
                      onChange={(e) => handleChange(idx, 'answer', e.target.value)}
                      placeholder="Write the clear, accurate answer for candidates..."
                      className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/30 resize-y"
                    />
                  </div>
                </div>
              ))}

              <div className="pt-1 flex justify-start">
                <button
                  type="button"
                  onClick={handleAddFaq}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus size={13} className="text-blue-600" />
                  <span>Add Another Question</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
