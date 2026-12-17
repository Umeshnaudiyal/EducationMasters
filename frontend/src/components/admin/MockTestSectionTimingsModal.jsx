'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  Clock,
  Shield,
  Layers,
  AlertCircle,
  CheckCircle2,
  X,
  Loader2,
  Sliders,
  Check,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

export default function MockTestSectionTimingsModal({
  isOpen,
  onClose,
  testId,
  testTitle = 'Mock Test',
  initialSections = [],
  initialHasSectionalTiming = false,
  initialTotalDuration = 60,
  onSuccess,
}) {
  const { data: session } = useSession();
  const [sections, setSections] = useState([]);
  const [hasSectionalTiming, setHasSectionalTiming] = useState(false);
  const [totalDuration, setTotalDuration] = useState(60);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSections(
        (initialSections || []).map((s) => ({
          name: s.name || 'General',
          duration_minutes: Number(s.duration_minutes) || 0,
          marks: Number(s.marks || s.total_marks) || 0,
          question_count: Number(s.question_count) || 0,
        }))
      );
      setHasSectionalTiming(Boolean(initialHasSectionalTiming));
      setTotalDuration(Number(initialTotalDuration) || 60);
    }
  }, [isOpen, initialSections, initialHasSectionalTiming, initialTotalDuration]);

  // Total minutes across sections
  const totalSectionMinutes = useMemo(() => {
    return sections.reduce((sum, s) => sum + (Number(s.duration_minutes) || 0), 0);
  }, [sections]);

  // Duration difference warning
  const durationMismatch = hasSectionalTiming && totalSectionMinutes !== totalDuration && sections.length > 0;

  // Handle single section duration change
  const handleSectionDurationChange = (index, value) => {
    const parsed = Math.max(0, parseInt(value, 10) || 0);
    setSections((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], duration_minutes: parsed };
      return copy;
    });
  };

  // Quick Action: Distribute total duration equally across sections
  const handleAutoDistribute = () => {
    if (sections.length === 0) return;
    const count = sections.length;
    const splitMinutes = Math.floor(totalDuration / count);
    const remainder = totalDuration % count;

    setSections((prev) =>
      prev.map((s, idx) => ({
        ...s,
        duration_minutes: splitMinutes + (idx === 0 ? remainder : 0),
      }))
    );
    toast.info(`Distributed ${totalDuration} mins across ${count} sections.`);
  };

  // Quick Action: Sync test total duration to sum of section minutes
  const handleSyncTotalToSum = () => {
    if (totalSectionMinutes > 0) {
      setTotalDuration(totalSectionMinutes);
      toast.info(`Updated overall test duration to ${totalSectionMinutes} minutes.`);
    }
  };

  // Handle Save
  const handleSave = async () => {
    if (!testId) {
      toast.error('Test ID is required');
      return;
    }

    if (hasSectionalTiming && sections.some((s) => !s.duration_minutes || s.duration_minutes <= 0)) {
      if (!confirm('Some sections have 0 minutes assigned with Strict Timing enabled. Are you sure you want to proceed?')) {
        return;
      }
    }

    try {
      setSaving(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions/test/${testId}/sections`, {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          sections,
          has_sectional_timing: hasSectionalTiming,
          duration_minutes: totalDuration,
        }),
      });

      const data = await res.json();
      if (data.success) {
        toast.success('Section timings and exam pattern saved successfully!');
        if (onSuccess) {
          onSuccess(data.data);
        }
        onClose();
      } else {
        toast.error(data.message || 'Failed to save section timings');
      }
    } catch (err) {
      console.error('Save section timings error:', err);
      toast.error('Network error saving section timings');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 to-indigo-950 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Clock size={18} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <span>Section Timings &amp; Exam Pattern</span>
              </h2>
              <p className="text-[11px] text-indigo-200 truncate max-w-sm sm:max-w-md">
                Configure timing for <span className="font-semibold text-white">{testTitle}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 custom-scrollbar text-xs">
          {/* Pattern Selection Cards */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-800">
              Select Examination Pattern &amp; Navigation Rules
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option 1: Strict Sectional Timing (Banking / CAT) */}
              <div
                onClick={() => setHasSectionalTiming(true)}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  hasSectionalTiming
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-xs ring-1 ring-indigo-400/50'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        hasSectionalTiming ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Shield size={14} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <span>Strict Sectional Timing</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-indigo-100 text-indigo-800">
                          Banking / CAT
                        </span>
                      </h4>
                    </div>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      hasSectionalTiming ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'
                    }`}
                  >
                    {hasSectionalTiming && <Check size={10} strokeWidth={3} />}
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                  Strict countdown per section. Sections <strong>lock &amp; auto-advance</strong> when time runs out. Cross-section navigation is restricted until section finishes.
                </p>
              </div>

              {/* Option 2: Flexible Overall Timing (SSC / UPSC / State) */}
              <div
                onClick={() => setHasSectionalTiming(false)}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                  !hasSectionalTiming
                    ? 'border-[#2271b1] bg-blue-50/50 shadow-xs ring-1 ring-blue-400/50'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        !hasSectionalTiming ? 'bg-[#2271b1] text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Layers size={14} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <span>Flexible Navigation</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-blue-100 text-blue-800">
                          SSC / Railways
                        </span>
                      </h4>
                    </div>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      !hasSectionalTiming ? 'border-[#2271b1] bg-[#2271b1] text-white' : 'border-slate-300'
                    }`}
                  >
                    {!hasSectionalTiming && <Check size={10} strokeWidth={3} />}
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 mt-2 leading-relaxed">
                  Single overall timer. Candidates can freely jump between all sections at any time. Section times act as recommended target benchmarks.
                </p>
              </div>
            </div>
          </div>

          {/* Test Total Duration Field */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-800">Mock Test Overall Duration</label>
              <p className="text-[11px] text-slate-500">The total allotted time for this examination.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                type="number"
                min="1"
                max="600"
                value={totalDuration}
                onChange={(e) => setTotalDuration(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-20 p-2 text-center text-xs font-bold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-500"
              />
              <span className="text-xs font-semibold text-slate-600">Minutes</span>
            </div>
          </div>

          {/* Section Wise Timings Breakdown */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders size={14} className="text-indigo-600" />
                <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                  Section Duration Allocation ({sections.length} Sections)
                </h3>
              </div>
              {sections.length > 0 && (
                <button
                  type="button"
                  onClick={handleAutoDistribute}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 px-2 py-1 rounded-lg border border-indigo-200 hover:bg-indigo-100 transition-colors"
                >
                  <RefreshCw size={11} />
                  <span>Equal Split ({Math.floor(totalDuration / Math.max(sections.length, 1))}m each)</span>
                </button>
              )}
            </div>

            {sections.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl">
                <Layers size={28} className="mx-auto text-slate-400 mb-1" />
                <p className="text-xs font-semibold text-slate-600">No sections found for this test yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Import questions via Excel first to auto-generate exam sections.
                </p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[11px] font-bold text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Section Name</th>
                      <th className="py-2.5 px-3 text-center">Questions</th>
                      <th className="py-2.5 px-3 text-center">Marks</th>
                      <th className="py-2.5 px-3 text-right">Section Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {sections.map((sec, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 text-[11px] font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-800">
                          {sec.name}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-600 font-medium">
                          {sec.question_count} Qs
                        </td>
                        <td className="py-2.5 px-3 text-center text-emerald-700 font-bold">
                          +{sec.marks}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <input
                              type="number"
                              min="0"
                              max="300"
                              value={sec.duration_minutes}
                              onChange={(e) => handleSectionDurationChange(idx, e.target.value)}
                              className="w-16 p-1.5 text-center text-xs font-bold bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-indigo-500"
                            />
                            <span className="text-[11px] font-semibold text-slate-500">Mins</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50/90 border-t border-slate-200 font-bold text-[11px]">
                      <td colSpan={2} className="py-2.5 px-3 text-slate-700">
                        Total Across Sections
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700">
                        {sections.reduce((sum, s) => sum + (s.question_count || 0), 0)} Qs
                      </td>
                      <td className="py-2.5 px-3 text-center text-emerald-700">
                        +{sections.reduce((sum, s) => sum + (s.marks || 0), 0)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-black text-indigo-700">
                        {totalSectionMinutes} Mins
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {/* Mismatch Helper Alert */}
            {durationMismatch && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-[11px] text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertCircle size={15} className="text-amber-600 shrink-0" />
                  <span>
                    Sum of section durations (<strong>{totalSectionMinutes}m</strong>) differs from total test duration (<strong>{totalDuration}m</strong>).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSyncTotalToSum}
                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold shrink-0 shadow-2xs transition-colors flex items-center gap-1"
                >
                  <Zap size={11} />
                  <span>Set Total to {totalSectionMinutes}m</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-500">
            {hasSectionalTiming ? (
              <span className="text-indigo-600 font-bold flex items-center gap-1">
                <Shield size={12} /> Strict Sectional Timer Active
              </span>
            ) : (
              <span className="text-slate-500 font-medium">Flexible Navigation Pattern</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check size={13} strokeWidth={2.5} />
                  <span>Save Section Timings</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

