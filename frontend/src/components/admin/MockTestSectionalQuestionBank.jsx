'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  BookOpen,
  Plus,
  Trash2,
  Edit2,
  FileSpreadsheet,
  Download,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layers,
  ChevronRight,
  Globe,
  HelpCircle,
  Info,
  X,
  Check,
  RotateCcw,
  Clock,
  Shield,
  Eye,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import MockTestExcelImportModal from './MockTestExcelImportModal';
import MockTestSmartImportModal from './MockTestSmartImportModal';
import MockTestQuestionFormModal from './MockTestQuestionFormModal';
import MockTestSectionTimingsModal from './MockTestSectionTimingsModal';
import MockTestQuestionViewModal from './MockTestQuestionViewModal';
import { summarizeMathText } from '@/utils/mathContent';
import { BACKEND_URL } from '@/utils/api';

export default function MockTestSectionalQuestionBank({
  testId,
  testTitle = 'Mock Test',
  onCountChange,
}) {
  const { data: session } = useSession();

  const [questions, setQuestions] = useState([]);
  const [sections, setSections] = useState([]);
  const [testMeta, setTestMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('all');
  const [activeSubSection, setActiveSubSection] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isSmartImportOpen, setIsSmartImportOpen] = useState(false);
  const [isTimingsModalOpen, setIsTimingsModalOpen] = useState(false);

  // Edit / Add Question Modal State
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [viewingQuestion, setViewingQuestion] = useState(null);
  const [savingQuestion, setSavingQuestion] = useState(false);

  // Delete modal state
  const [deletingId, setDeletingId] = useState(null);

  // Fetch Questions from dedicated MockTestQuestion endpoint
  const fetchQuestions = useCallback(async () => {
    if (!testId) return;
    try {
      setLoading(true);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions/test/${testId}`, {
        cache: 'no-store',
        headers: {
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();
      if (data.success && data.data) {
        setQuestions(data.data.questions || []);
        setSections(data.data.sections || []);
        setTestMeta(data.data.test || null);
        if (onCountChange) {
          onCountChange((data.data.questions || []).length);
        }
      } else {
        toast.error(data.message || 'Failed to load sectional questions.');
      }
    } catch (err) {
      console.error('Fetch questions error:', err);
      toast.error('Network error loading mock test questions.');
    } finally {
      setLoading(false);
    }
  }, [testId, session, onCountChange]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // Available sub-sections for the currently selected section
  const availableSubSections = useMemo(() => {
    const subSet = new Set();
    questions.forEach((q) => {
      const matchSec =
        activeSection === 'all' ||
        (q.section_name || 'General').toLowerCase() === activeSection.toLowerCase();
      if (matchSec && q.sub_section_name && q.sub_section_name.trim()) {
        subSet.add(q.sub_section_name.trim());
      }
    });
    return Array.from(subSet);
  }, [questions, activeSection]);

  // Filter questions based on active section, sub-section, and search
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchSection =
        activeSection === 'all' ||
        (q.section_name || 'General').toLowerCase() === activeSection.toLowerCase();

      if (!matchSection) return false;

      const matchSubSection =
        activeSubSection === 'all' ||
        (q.sub_section_name || '').toLowerCase() === activeSubSection.toLowerCase();

      if (!matchSubSection) return false;

      if (!searchQuery.trim()) return true;

      const qTerm = searchQuery.toLowerCase().trim();
      const enText = (q.question_text?.en || '').toLowerCase();
      const hiText = (q.question_text?.hi || '').toLowerCase();
      const secName = (q.section_name || '').toLowerCase();
      const subSecName = (q.sub_section_name || '').toLowerCase();

      return (
        enText.includes(qTerm) ||
        hiText.includes(qTerm) ||
        secName.includes(qTerm) ||
        subSecName.includes(qTerm) ||
        String(q.question_number) === qTerm
      );
    });
  }, [questions, activeSection, activeSubSection, searchQuery]);

  // Handle Delete Question
  const handleDelete = async (questionId) => {
    if (!confirm('Are you sure you want to delete this question? Questions will be automatically renumbered.')) {
      return;
    }

    try {
      setDeletingId(questionId);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions/${questionId}`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();
      if (data.success) {
        toast.success('Question deleted successfully!');
        fetchQuestions();
      } else {
        toast.error(data.message || 'Failed to delete question.');
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Network error deleting question.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Informative Header / Advantage Card */}
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200/80 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white">
              Dedicated Sectional Bank
            </span>
            <span className="text-xs text-slate-500 font-semibold">
              Testbook / TCS iON Architecture
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Professional Section-Wise Question Bank
          </h2>
          <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
            All questions below are <strong>100% isolated to this test</strong>. Zero duplicate detection interference, bilingual English &amp; Hindi in unified cards, and real-time sectional grouping.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsTimingsModalOpen(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            title="Configure individual section durations and timing pattern"
          >
            <Clock size={15} />
            <span>⏱️ Section Timings &amp; Pattern</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={15} />
            <span>Import Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSmartImportOpen(true)}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
            title="Fast paste from PDF/Word (.docx), Reading Passages, Directions & Math Equations"
          >
            <Sparkles size={15} />
            <span>Word / Smart Paste / Passages</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingQuestion(null);
              setIsQuestionModalOpen(true);
            }}
            className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} />
            <span>Add Single Question</span>
          </button>
        </div>
      </div>

      {/* Section Tabs Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 custom-scrollbar">
        {testMeta?.has_sectional_timing && (
          <div className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center gap-1 shrink-0">
            <Shield size={11} />
            <span>Strict Section Timing ({testMeta?.duration_minutes || 60}m)</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setActiveSection('all');
            setActiveSubSection('all');
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${activeSection === 'all'
              ? 'bg-[#2271b1] text-white shadow-2xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
        >
          <Layers size={13} />
          <span>All Sections</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${activeSection === 'all' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}
          >
            {questions.length}
          </span>
        </button>

        {sections.map((sec, idx) => {
          const isSelected = activeSection.toLowerCase() === sec.name.toLowerCase();
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setActiveSection(sec.name);
                setActiveSubSection('all');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${isSelected
                  ? 'bg-[#2271b1] text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
            >
              <span>{sec.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
              >
                {sec.question_count} Qs{sec.duration_minutes > 0 ? ` • ${sec.duration_minutes}m` : ''}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sub-Section Filter Chips (When present in active section or test) */}
      {availableSubSections.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap bg-teal-50/60 border border-teal-200/80 rounded-xl p-2 text-xs">
          <span className="text-[11px] font-bold text-teal-800 uppercase tracking-wider px-1">
            Sub-Section:
          </span>
          <button
            type="button"
            onClick={() => setActiveSubSection('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeSubSection === 'all'
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'bg-white text-slate-700 hover:bg-teal-100/50 border border-teal-200'
            }`}
          >
            All Sub-Sections ({questions.filter((q) => activeSection === 'all' || (q.section_name || 'General').toLowerCase() === activeSection.toLowerCase()).length})
          </button>
          {availableSubSections.map((sub, sIdx) => {
            const isSubSelected = activeSubSection.toLowerCase() === sub.toLowerCase();
            const subCount = questions.filter(
              (q) =>
                (activeSection === 'all' || (q.section_name || 'General').toLowerCase() === activeSection.toLowerCase()) &&
                (q.sub_section_name || '').toLowerCase() === sub.toLowerCase()
            ).length;
            return (
              <button
                key={sIdx}
                type="button"
                onClick={() => setActiveSubSection(sub)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
                  isSubSelected
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'bg-white text-teal-900 hover:bg-teal-100/50 border border-teal-200'
                }`}
              >
                <span>{sub}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isSubSelected ? 'bg-white/20 text-white' : 'bg-teal-100 text-teal-800'
                  }`}
                >
                  {subCount}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by question text or section..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2271b1]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={fetchQuestions}
            className="p-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            title="Refresh Questions"
          >
            <RotateCcw size={14} />
          </button>
        </div>

        <div className="text-xs text-slate-500 font-semibold flex items-center gap-2">
          <span>Showing: <strong className="text-slate-800">{filteredQuestions.length}</strong> of {questions.length} Questions</span>
        </div>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-2xl border border-slate-200">
          <Loader2 size={24} className="animate-spin text-[#2271b1] mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-500">Loading sectional questions...</p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-2xl border border-slate-200 space-y-3 p-6">
          <BookOpen size={36} className="mx-auto text-slate-300" />
          <h3 className="text-sm font-bold text-slate-800">No Questions Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {questions.length === 0
              ? 'This mock test does not have any questions in its dedicated bank yet. Use the buttons above to import an Excel sheet or add questions manually.'
              : 'No questions match your current section or search filter.'}
          </p>
          {questions.length === 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet size={15} />
                <span>Import Excel Now</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredQuestions.map((q) => (
            <div
              key={q._id}
              className="w-full bg-white hover:bg-slate-50/90 border border-slate-200 hover:border-blue-300 rounded-xl px-3.5 py-2.5 shadow-2xs hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-2.5 group"
            >
              {/* Left: Q Number + Section + Preview text */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <span className="w-7 h-7 rounded-lg bg-blue-100 text-[#2271b1] font-black text-xs flex items-center justify-center shrink-0 border border-blue-200">
                  Q{q.question_number}
                </span>

                <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                  {q.section_name || 'General'}
                </span>

                {q.sub_section_name && (
                  <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 shrink-0 flex items-center gap-1">
                    <span className="text-[9px] text-teal-500 font-normal">Sub:</span>
                    <span>{q.sub_section_name}</span>
                  </span>
                )}

                {/* Question Text preview (clickable to view full modal) */}
                <div
                  onClick={() => setViewingQuestion(q)}
                  className="min-w-0 flex-1 cursor-pointer flex items-center gap-2"
                  title="Click to view question details & solution"
                >
                  <p className="truncate text-xs sm:text-sm font-semibold text-slate-900 group-hover:text-[#2271b1] transition-colors">
                    {summarizeMathText(q.question_text?.en || q.question_text?.hi || '') || 'Untitled Question'}
                  </p>

                  {q.question_text?.hi && q.question_text?.en && (
                    <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1 py-0.2 rounded font-bold shrink-0">
                      HI
                    </span>
                  )}

                  {(q.instruction?.en || q.instruction?.hi) && (
                    <span className="hidden sm:inline-block text-[10px] bg-amber-100/70 text-amber-900 border border-amber-200 px-1.5 py-0.2 rounded font-semibold shrink-0">
                      Passage
                    </span>
                  )}

                  {(q.question_image || q.options?.some((o) => o.image) || q.explanation?.image) && (
                    <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] bg-blue-50 text-blue-700 border border-blue-200 px-1.5 py-0.2 rounded font-semibold shrink-0">
                      <ImageIcon size={10} />
                      <span>Img</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Answer badge + Marks + Action icons (Single Line) */}
              <div className="flex items-center justify-between md:justify-end gap-2.5 shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-slate-100">
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold shrink-0">
                  Ans: {q.correct_option || '-'}
                </span>

                <span className="text-[11px] font-semibold text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 shrink-0">
                  +{q.positive_marks ?? 1} | -{q.negative_marks ?? 0.25}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewingQuestion(q)}
                    className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                    title="View Question & Solution"
                  >
                    <Eye size={15} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingQuestion(q);
                      setIsQuestionModalOpen(true);
                    }}
                    className="p-1.5 text-slate-500 hover:text-[#2271b1] hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                    title="Edit Question"
                  >
                    <Edit2 size={14} />
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === q._id}
                    onClick={() => handleDelete(q._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                    title="Delete Question"
                  >
                    {deletingId === q._id ? (
                      <Loader2 size={14} className="animate-spin text-rose-600" />
                    ) : (
                      <Trash2 size={14} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal 0: View Question Details Modal */}
      {viewingQuestion && (
        <MockTestQuestionViewModal
          isOpen={!!viewingQuestion}
          question={viewingQuestion}
          onClose={() => setViewingQuestion(null)}
          onEdit={(q) => {
            setViewingQuestion(null);
            setEditingQuestion(q);
            setIsQuestionModalOpen(true);
          }}
        />
      )}

      {/* Modal 1: Excel Import Modal */}
      <MockTestExcelImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        testId={testId}
        testTitle={testTitle}
        onSuccess={() => fetchQuestions()}
      />

      {/* Modal 1B: Smart Paste / Word (.docx) / Passage Batch Import Modal */}
      {isSmartImportOpen && (
        <MockTestSmartImportModal
          isOpen={isSmartImportOpen}
          onClose={() => setIsSmartImportOpen(false)}
          testId={testId}
          testTitle={testTitle}
          availableSections={sections.map((s) => s.name)}
          onSuccess={() => fetchQuestions()}
        />
      )}

      {/* Modal 2: Section Timings & Exam Rules Modal */}
      <MockTestSectionTimingsModal
        isOpen={isTimingsModalOpen}
        onClose={() => setIsTimingsModalOpen(false)}
        testId={testId}
        testTitle={testTitle}
        initialSections={sections}
        initialHasSectionalTiming={Boolean(testMeta?.has_sectional_timing)}
        initialTotalDuration={testMeta?.duration_minutes || 60}
        onSuccess={() => fetchQuestions()}
      />

      {/* Modal 3: Single Question Add / Edit Modal (Shared Form with Images, Passages & Math) */}
      {isQuestionModalOpen && (
        <MockTestQuestionFormModal
          isOpen={isQuestionModalOpen}
          onClose={() => setIsQuestionModalOpen(false)}
          testId={testId}
          existingQuestion={editingQuestion}
          availableSections={sections.map((s) => s.name)}
          existingQuestions={questions}
          onSuccess={(keepOpen) => {
            if (!keepOpen) setIsQuestionModalOpen(false);
            fetchQuestions();
          }}
        />
      )}
    </div>
  );
}



