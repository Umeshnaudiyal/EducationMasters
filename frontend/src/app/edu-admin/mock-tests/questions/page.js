'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Layers,
  Search,
  Filter,
  FileSpreadsheet,
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  BookOpen,
  ArrowLeft,
  ExternalLink,
  Sparkles,
  HelpCircle,
  X,
  Check,
  Clock,
  Eye,
} from 'lucide-react';
import MockTestExcelImportModal from '@/components/admin/MockTestExcelImportModal';
import MockTestSectionTimingsModal from '@/components/admin/MockTestSectionTimingsModal';
import MockTestQuestionViewModal from '@/components/admin/MockTestQuestionViewModal';
import MockTestQuestionFormModal from '@/components/admin/MockTestQuestionFormModal';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';
import { BACKEND_URL } from '@/utils/api';

export default function MockTestQuestionBankPage() {
  const { data: session, status: sessionStatus } = useSession();

  // Data & Pagination
  const [questions, setQuestions] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [seriesList, setSeriesList] = useState([]);
  const [selectedSeries, setSelectedSeries] = useState('all');
  const [testsList, setTestsList] = useState([]);
  const [selectedTest, setSelectedTest] = useState('all');
  const [availableSections, setAvailableSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Modals State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importTargetTest, setImportTargetTest] = useState(null);
  const [isTimingsModalOpen, setIsTimingsModalOpen] = useState(false);

  const activeSelectedTestObj = useMemo(() => {
    if (selectedTest && selectedTest !== 'all') {
      return testsList.find((t) => t._id === selectedTest) || null;
    }
    return null;
  }, [selectedTest, testsList]);

  // Question Edit & View Modal State
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [viewingQuestion, setViewingQuestion] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Fetch Series list for filter
  useEffect(() => {
    const fetchSeries = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-series?limit=300&status=all`, {
          credentials: 'include',
        });
        const data = await res.json();
        if (data.success && data.data) {
          setSeriesList(data.data.series || data.data || []);
        }
      } catch (err) {
        console.error('Fetch series error:', err);
      }
    };
    fetchSeries();
  }, []);

  // Fetch Tests under selected series
  useEffect(() => {
    if (!selectedSeries || selectedSeries === 'all') {
      setTestsList([]);
      setSelectedTest('all');
      return;
    }

    const fetchSeriesTests = async () => {
      try {
        const token = getAuthToken(session);
        const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-series/${selectedSeries}`, {
          cache: 'no-store',
          credentials: 'include',
          headers: {
            'x-bypass-cache': '1',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();
        if (data.success && data.data) {
          setTestsList(data.data.tests || []);
        }
      } catch (err) {
        console.error('Fetch series tests error:', err);
      }
    };

    fetchSeriesTests();
  }, [selectedSeries, session]);

  // Fetch Mock Test Questions
  const fetchQuestions = useCallback(async () => {
    if (sessionStatus === 'loading') return;
    try {
      setLoading(true);
      const token = getAuthToken(session);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort: sortBy,
      });

      if (selectedSeries && selectedSeries !== 'all') {
        params.append('series', selectedSeries);
      }
      if (selectedTest && selectedTest !== 'all') {
        params.append('test', selectedTest);
      }
      if (selectedSection && selectedSection !== 'all') {
        params.append('section', selectedSection);
      }
      if (activeSearch) {
        params.append('search', activeSearch);
      }

      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions?${params.toString()}`, {
        cache: 'no-store',
        credentials: 'include',
        headers: {
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();
      if (data.success && data.data) {
        setQuestions(data.data.questions || []);
        setTotalCount(data.data.total || 0);
        setTotalPages(data.data.totalPages || 1);
        if (Array.isArray(data.data.sections)) {
          setAvailableSections(data.data.sections);
        }
      } else {
        toast.error(data.message || 'Failed to load mock test questions');
      }
    } catch (err) {
      console.error('Fetch questions error:', err);
      toast.error('Network error loading mock test questions.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, selectedSeries, selectedTest, selectedSection, activeSearch, sortBy, session, sessionStatus]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // Handle Search Submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchQuery.trim());
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSelectedSeries('all');
    setSelectedTest('all');
    setSelectedSection('all');
    setSearchQuery('');
    setActiveSearch('');
    setSortBy('newest');
    setPage(1);
  };

  // Handle Delete Question
  const handleDeleteQuestion = async (qId) => {
    if (!confirm('Are you sure you want to delete this question from the mock test bank? Questions will be automatically re-numbered.')) {
      return;
    }

    try {
      setDeletingId(qId);
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-questions/${qId}`, {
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

  // Open Import Modal
  const handleOpenImport = () => {
    let target = null;
    if (selectedTest && selectedTest !== 'all') {
      const foundTest = testsList.find((t) => t._id === selectedTest);
      if (foundTest) target = foundTest;
    }
    setImportTargetTest(target);
    setIsImportModalOpen(true);
  };

  return (
    <div className="w-full min-h-[calc(100vh-100px)] flex flex-col space-y-4 text-slate-800 font-sans select-none">
      {/* Page Title & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-0.5">
            <Link href="/edu-admin/mock-tests" className="hover:text-[#2271b1] transition-colors">
              Mock Tests
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">Question Bank</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#2271b1] text-white rounded-xl shadow-xs">
              <Layers size={20} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                Mock Test Question Bank
              </h1>
              <p className="text-[11px] text-slate-500">
                Dedicated, isolated question bank for mock tests with section segregation and bilingual display.
              </p>
            </div>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          {activeSelectedTestObj && (
            <button
              type="button"
              onClick={() => setIsTimingsModalOpen(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              title="Configure Section Timings & Exam Pattern"
            >
              <Clock size={14} />
              <span>Section Timings</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleOpenImport}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            <span>Import Sectional Excel</span>
          </button>

          <button
            type="button"
            onClick={fetchQuestions}
            className="p-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            title="Refresh Question Bank"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>


      {/* Filter Toolbar Card (Full Width) */}
      <div className="w-full bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* 1. Series Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Filter by Series</label>
            <select
              value={selectedSeries}
              onChange={(e) => {
                setSelectedSeries(e.target.value);
                setSelectedTest('all');
                setPage(1);
              }}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#2271b1]"
            >
              <option value="all">All Mock Test Series ({seriesList.length})</option>
              {seriesList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Test Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Filter by Specific Test</label>
            <select
              value={selectedTest}
              onChange={(e) => {
                setSelectedTest(e.target.value);
                setPage(1);
              }}
              disabled={selectedSeries === 'all'}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#2271b1]"
            >
              <option value="all">All Tests under Series ({testsList.length})</option>
              {testsList.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title} ({t.total_questions || 0} Qs)
                </option>
              ))}
            </select>
          </div>

          {/* 3. Section Filter */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Filter by Section</label>
            <select
              value={selectedSection}
              onChange={(e) => {
                setSelectedSection(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#2271b1]"
            >
              <option value="all">All Sections ({availableSections.length})</option>
              {availableSections.map((sec, idx) => (
                <option key={idx} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Sort Options */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sort Order</label>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#2271b1]"
            >
              <option value="newest">Newest Added First</option>
              <option value="number">By Section &amp; Question Number</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Search Bar & Reset Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search question text (EN / HI), section or options..."
                className="w-full pl-8 pr-8 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2271b1]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveSearch('');
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-lg text-xs font-bold transition-all shadow-2xs shrink-0 cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
            <span className="text-xs text-slate-500 font-medium">
              Showing <strong>{questions.length}</strong> of <strong>{totalCount}</strong> questions
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area (Full Height & Width Expansion) */}
      <div className="flex-1 w-full min-h-[460px] flex flex-col">
        {loading ? (
          <div className="flex-1 w-full min-h-[420px] bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center p-8 shadow-xs">
            <Loader2 size={32} className="animate-spin text-[#2271b1] mb-2" />
            <p className="text-xs font-bold text-slate-700">Loading Mock Test Question Bank...</p>
          </div>
        ) : questions.length === 0 ? (
          <div className="flex-1 w-full min-h-[420px] bg-white border border-slate-200 rounded-2xl flex flex-col items-center justify-center text-center p-8 sm:p-12 space-y-4 shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs">
              <Layers size={36} />
            </div>
            <div className="space-y-1.5 max-w-md">
              <h3 className="text-lg font-bold text-slate-800">No Mock Test Questions Found</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {activeSearch || selectedSeries !== 'all' || selectedSection !== 'all'
                  ? 'No questions matched your filter query. Try selecting a different series or clearing filters.'
                  : 'You have not imported any questions into the dedicated Mock Test Bank yet. Upload an Excel file to get started.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleOpenImport}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet size={15} />
                <span>Import Sectional Excel Now</span>
              </button>
              {(activeSearch || selectedSeries !== 'all' || selectedSection !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Clear All Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-2 w-full">
            {questions.map((q) => (
              <div
                key={q._id}
                className="w-full bg-white hover:bg-slate-50/90 border border-slate-200 hover:border-blue-300 rounded-xl px-3.5 py-2.5 shadow-2xs hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-2.5 group"
              >
                {/* Left: Q Number + Section + Preview text + Badges */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="w-7 h-7 rounded-lg bg-blue-100 text-[#2271b1] font-black text-xs flex items-center justify-center shrink-0 border border-blue-200">
                    Q{q.question_number}
                  </span>

                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                    {q.section_name || 'General'}
                  </span>

                  {/* Question Text preview (clickable to view modal) */}
                  <div
                    onClick={() => setViewingQuestion(q)}
                    className="min-w-0 flex-1 cursor-pointer flex items-center gap-2"
                    title="Click to view question details & solution"
                  >
                    <p className="truncate text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-[#2271b1] transition-colors">
                      {q.question_text?.en || q.question_text?.hi || 'Untitled Question'}
                    </p>

                    {/* {q.question_text?.hi && q.question_text?.en && (
                      <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1 py-0.2 rounded font-bold shrink-0">
                        HI
                      </span>
                    )} */}

                    {(q.instruction?.en || q.instruction?.hi) && (
                      <span className="hidden sm:inline-block text-[10px] bg-amber-100/70 text-amber-900 border border-amber-200 px-1.5 py-0.2 rounded font-semibold shrink-0">
                        Passage
                      </span>
                    )}
                  </div>

                  {/* Series and Test Badges (compact) */}
                  {q.series && (
                    <span
                      className="hidden xl:inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 truncate max-w-[130px] shrink-0"
                      title={`Series: ${q.series.title}`}
                    >
                      {q.series.title}
                    </span>
                  )}
                  {q.test && (
                    <Link
                      href={`/edu-admin/mock-tests/${q.series?._id || q.series}/tests/${q.test._id}/edit?tab=mock_questions`}
                      className="hidden 2xl:inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors truncate max-w-[130px] shrink-0"
                      title={`Test: ${q.test.title}`}
                    >
                      {q.test.title}
                    </Link>
                  )}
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
                        setIsEditModalOpen(true);
                      }}
                      className="p-1.5 text-slate-500 hover:text-[#2271b1] hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                      title="Edit Question"
                    >
                      <Edit2 size={14} />
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === q._id}
                      onClick={() => handleDeleteQuestion(q._id)}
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
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs text-xs w-full">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Rows per page:</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="p-1 bg-white border border-slate-300 rounded font-semibold text-slate-700"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(1)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              title="First Page"
            >
              <ChevronsLeft size={15} />
            </button>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              title="Previous Page"
            >
              <ChevronLeft size={15} />
            </button>

            <span className="px-3 py-1 font-bold text-slate-700">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              title="Next Page"
            >
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(totalPages)}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              title="Last Page"
            >
              <ChevronsRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {isImportModalOpen && (
        <ExcelImportLauncherModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          seriesList={seriesList}
          initialSeriesId={selectedSeries !== 'all' ? selectedSeries : ''}
          initialTest={importTargetTest}
          onSuccess={() => {
            setIsImportModalOpen(false);
            fetchQuestions();
          }}
        />
      )}

      {/* View Single Question Modal */}
      {viewingQuestion && (
        <MockTestQuestionViewModal
          isOpen={!!viewingQuestion}
          question={viewingQuestion}
          onClose={() => setViewingQuestion(null)}
          onEdit={(q) => {
            setViewingQuestion(null);
            setEditingQuestion(q);
            setIsEditModalOpen(true);
          }}
        />
      )}

      {/* Edit Single Question Modal */}
      {isEditModalOpen && editingQuestion && (
        <MockTestQuestionFormModal
          isOpen={isEditModalOpen}
          existingQuestion={editingQuestion}
          availableSections={availableSections}
          existingQuestions={questions}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingQuestion(null);
          }}
          onSuccess={() => {
            setIsEditModalOpen(false);
            setEditingQuestion(null);
            fetchQuestions();
          }}
        />
      )}

      {/* Section Timings & Exam Rules Modal */}
      {isTimingsModalOpen && activeSelectedTestObj && (
        <MockTestSectionTimingsModal
          isOpen={isTimingsModalOpen}
          onClose={() => setIsTimingsModalOpen(false)}
          testId={activeSelectedTestObj._id}
          testTitle={activeSelectedTestObj.title}
          initialSections={activeSelectedTestObj.sections || []}
          initialHasSectionalTiming={Boolean(activeSelectedTestObj.has_sectional_timing)}
          initialTotalDuration={activeSelectedTestObj.duration_minutes || 60}
          onSuccess={() => {
            fetchQuestions();
          }}
        />
      )}
    </div>
  );
}

// Helper Modal to Select Series & Test before launching Excel Import
function ExcelImportLauncherModal({
  isOpen,
  onClose,
  seriesList = [],
  initialSeriesId = '',
  initialTest = null,
  onSuccess,
}) {
  const { data: session } = useSession();
  const [selectedSeriesId, setSelectedSeriesId] = useState(initialSeriesId || '');
  const [tests, setTests] = useState(initialTest ? [initialTest] : []);
  const [selectedTestId, setSelectedTestId] = useState(initialTest?._id || '');
  const [loadingTests, setLoadingTests] = useState(false);
  const [showUploader, setShowUploader] = useState(Boolean(initialTest?._id));

  useEffect(() => {
    if (!selectedSeriesId) {
      setTests([]);
      setSelectedTestId('');
      return;
    }

    const fetchTests = async () => {
      try {
        setLoadingTests(true);
        const token = getAuthToken(session);
        const res = await fetch(`${BACKEND_URL}/apis/v1/mock-test-series/${selectedSeriesId}`, {
          cache: 'no-store',
          headers: {
            'x-bypass-cache': '1',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();
        if (data.success && data.data) {
          const tList = data.data.tests || [];
          setTests(tList);
          if (tList.length > 0 && !selectedTestId) {
            setSelectedTestId(tList[0]._id);
          }
        }
      } catch (err) {
        console.error('Fetch tests error:', err);
      } finally {
        setLoadingTests(false);
      }
    };

    fetchTests();
  }, [selectedSeriesId, session]);

  const activeTestObj = tests.find((t) => t._id === selectedTestId);

  if (showUploader && activeTestObj) {
    return (
      <MockTestExcelImportModal
        isOpen={true}
        onClose={onClose}
        testId={activeTestObj._id}
        testTitle={activeTestObj.title}
        onSuccess={onSuccess}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden text-xs">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Import Sectional Excel</h3>
              <p className="text-[11px] text-slate-500">Select target series and mock test to import questions into.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
            <X size={16} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Target Mock Test Series *</label>
            <select
              value={selectedSeriesId}
              onChange={(e) => setSelectedSeriesId(e.target.value)}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800"
            >
              <option value="">-- Select Series --</option>
              {seriesList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Target Mock Test *</label>
            <select
              value={selectedTestId}
              onChange={(e) => setSelectedTestId(e.target.value)}
              disabled={!selectedSeriesId || loadingTests}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">-- Select Test --</option>
              {tests.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title} ({t.total_questions || 0} Qs)
                </option>
              ))}
            </select>
            {loadingTests && <p className="text-[10px] text-slate-500 pt-1">Loading tests in this series...</p>}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedTestId}
            onClick={() => setShowUploader(true)}
            className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-2xs"
          >
            <span>Proceed to Upload Excel</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}


