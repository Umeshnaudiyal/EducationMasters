'use client';

import React from 'react';
import { Calculator, Eye, EyeOff, Table2 } from 'lucide-react';

const MATH_SNIPPETS = [
  { label: 'a/b', title: 'Fraction', snippet: '$\\frac{a}{b}$' },
  { label: '√x', title: 'Square root', snippet: '$\\sqrt{x}$' },
  { label: 'x²', title: 'Power / Exponent', snippet: '$x^{2}$' },
  { label: 'x₁', title: 'Subscript', snippet: '$x_{1}$' },
  { label: 'θ', title: 'Theta', snippet: '$\\theta$' },
  { label: 'π', title: 'Pi', snippet: '$\\pi$' },
  { label: '°', title: 'Degree symbol', snippet: '$^{\\circ}$' },
  { label: '×', title: 'Multiply', snippet: '$\\times$' },
  { label: '÷', title: 'Divide', snippet: '$\\div$' },
  { label: '±', title: 'Plus/Minus', snippet: '$\\pm$' },
  { label: '≤', title: 'Less or equal', snippet: '$\\leq$' },
  { label: '≥', title: 'Greater or equal', snippet: '$\\geq$' },
  { label: '≠', title: 'Not equal', snippet: '$\\neq$' },
  { label: 'sin x', title: 'Trig function', snippet: '$\\sin x$' },
  { label: 'cos x', title: 'Cosine', snippet: '$\\cos x$' },
  { label: '∑', title: 'Summation', snippet: '$\\sum_{i=1}^{n}$' },
];

const SAMPLE_TABLE_SNIPPET =
  '\n<table><tr><th>Item</th><th>2024</th><th>2025</th></tr><tr><td>Sales</td><td>120</td><td>150</td></tr></table>\n';

/**
 * Compact formula & table insertion toolbar for Admin mock-test editors.
 * Inserts snippets at the active field cursor if a getter/setter is passed.
 */
export default function MathFormulaToolbar({
  onInsertSnippet,
  showPreview = false,
  onTogglePreview,
  allowTable = true,
}) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-1">
        <span className="inline-flex items-center gap-1 font-bold text-slate-600 pr-1.5 mr-1 border-r border-slate-300">
          <Calculator size={12} className="text-[#2271b1]" />
          <span>Math / Symbols:</span>
        </span>

        {MATH_SNIPPETS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onInsertSnippet && onInsertSnippet(item.snippet)}
            title={`Insert ${item.title}: ${item.snippet}`}
            className="px-1.5 py-0.5 bg-white hover:bg-blue-50 hover:text-[#2271b1] hover:border-blue-300 border border-slate-200 rounded font-semibold text-slate-700 cursor-pointer transition-colors"
          >
            {item.label}
          </button>
        ))}

        {allowTable && (
          <button
            type="button"
            onClick={() => onInsertSnippet && onInsertSnippet(SAMPLE_TABLE_SNIPPET)}
            title="Insert DI / Reasoning HTML Table"
            className="px-2 py-0.5 bg-white hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 border border-slate-200 rounded font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer ml-1"
          >
            <Table2 size={11} />
            <span>+ Table</span>
          </button>
        )}
      </div>

      {onTogglePreview && (
        <button
          type="button"
          onClick={onTogglePreview}
          className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
            showPreview
              ? 'bg-[#2271b1] text-white'
              : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-100'
          }`}
        >
          {showPreview ? <EyeOff size={12} /> : <Eye size={12} />}
          <span>{showPreview ? 'Hide Preview' : 'Math Preview'}</span>
        </button>
      )}
    </div>
  );
}

