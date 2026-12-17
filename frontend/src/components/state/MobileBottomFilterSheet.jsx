'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SlidersHorizontal, X, CheckCircle2, RotateCcw } from 'lucide-react';

/**
 * Animated Mobile Bottom-Sheet Filter Drawer.
 * Slides up smoothly from the bottom of the screen when opened and animates down on close.
 */
export default function MobileBottomFilterSheet({
  isOpen = false,
  onClose,
  title = 'Filter by Department',
  subtitle = 'Choose a department or category to narrow results',
  options = [],
  selectedValue = 'all',
  defaultValue = 'all',
  onApply,
  itemLabel = 'results',
}) {
  const [rendered, setRendered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [draftValue, setDraftValue] = useState(selectedValue);

  useEffect(() => {
    if (isOpen) {
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        setDraftValue(selectedValue);
        setRendered(true);
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    const rafClose = requestAnimationFrame(() => setVisible(false));
    const timer = setTimeout(() => setRendered(false), 280);
    return () => {
      cancelAnimationFrame(rafClose);
      clearTimeout(timer);
    };
  }, [isOpen, selectedValue]);

  useEffect(() => {
    if (!rendered) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [rendered, onClose]);

  if (!rendered || typeof document === 'undefined') return null;

  const activeDraftOption = options.find((opt) => opt.id === draftValue);

  const handleConfirm = () => {
    onApply?.(draftValue);
    onClose?.();
  };

  const handleReset = () => {
    setDraftValue(defaultValue);
    onApply?.(defaultValue);
    onClose?.();
  };

  return createPortal(
    <div
      className="fixed inset-0 m-0! z-50 flex items-end justify-center sm:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <div
        onClick={() => onClose?.()}
        className={`fixed inset-0 m-0! bg-slate-900/50 backdrop-blur-[1.5px] transition-opacity duration-300 ease-out ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Sliding Sheet Panel */}
      <div
        className={`relative z-10 w-full bg-white rounded-t-3xl shadow-2xl border-t border-slate-200 flex flex-col max-h-[85vh] transition-transform duration-300 ease-out transform ${
          visible ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        {/* Top Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-11 h-1.5 rounded-full bg-slate-300/90" />
        </div>

        {/* Sticky Sheet Header */}
        <div className="px-5 pt-2 pb-3 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0b63b6] flex items-center justify-center shrink-0">
              <SlidersHorizontal size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">{title}</h3>
              {subtitle && (
                <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {draftValue !== defaultValue && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors"
              >
                <RotateCcw size={11} />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => onClose?.()}
              aria-label="Close filter drawer"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Filter Options */}
        <div className="px-4 py-3 overflow-y-auto space-y-2">
          {options.map((option) => {
            const isSelected = draftValue === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setDraftValue(option.id)}
                className={`w-full px-3.5 py-3 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/80 border-[#0b63b6] text-[#0b63b6] shadow-2xs'
                    : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#0b63b6] text-white'
                        : 'border-2 border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <CheckCircle2 size={13} />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-bold truncate ${
                        isSelected ? 'text-[#0b63b6]' : 'text-slate-900'
                      }`}
                    >
                      {option.label}
                    </div>
                    {option.description && (
                      <div className="text-[10.5px] text-slate-500 truncate mt-0.5">
                        {option.description}
                      </div>
                    )}
                  </div>
                </div>

                {typeof option.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                      isSelected
                        ? 'bg-[#0b63b6] text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {option.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Sticky CTA */}
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center gap-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => onClose?.()}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 py-2.5 px-4 rounded-xl bg-[#0b63b6] hover:bg-[#095195] text-white text-xs font-bold shadow-sm cursor-pointer transition-colors text-center"
          >
            {typeof activeDraftOption?.count === 'number'
              ? `Show ${activeDraftOption.count} ${itemLabel}`
              : 'Apply Filter'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
