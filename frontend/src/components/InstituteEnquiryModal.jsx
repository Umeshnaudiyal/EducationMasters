'use client';

import React from 'react';
import { X, CheckCircle2, PhoneCall, ShieldCheck, Sparkles } from 'lucide-react';

export default function InstituteEnquiryModal({ isOpen, onClose, institute }) {
  if (!isOpen || !institute) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in zoom-in-95 duration-150">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative text-center space-y-5">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Green Success Badge Icon */}
        <div className="w-16 h-16 bg-gradient-to-tr from-emerald-500 to-teal-400 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
          <CheckCircle2 size={32} />
        </div>

        {/* Header */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
            <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>Enquiry Registered</span>
          </div>
          <h3 className="text-xl font-black text-slate-900 leading-tight">
            Thank You for Registering!
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-blue-600 line-clamp-1" title={institute.name}>
            {institute.name}
          </p>
        </div>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
          Your registration is complete and your direct admission enquiry has been recorded for{' '}
          <span className="font-bold text-slate-900">{institute.name}</span>. An official admission counselor will get in touch with you shortly with batch schedules and fee structures.
        </p>

        {/* Key Features Pill */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            <PhoneCall size={12} className="text-blue-600" /> Direct Callback
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            <ShieldCheck size={12} className="text-emerald-600" /> Verified Institute
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
            <Sparkles size={12} className="text-amber-500" /> 100% Free
          </span>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm py-3 rounded-xl transition shadow-sm hover:shadow cursor-pointer"
        >
          Continue Browsing
        </button>
      </div>
    </div>
  );
}
