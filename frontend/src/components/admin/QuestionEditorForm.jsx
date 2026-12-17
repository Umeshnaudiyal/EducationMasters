'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  Trash2,
  ArrowLeft,
  Search,
  CheckSquare,
  Landmark,
  BookOpen,
  Plus,
  Minus,
  Layers,
  Sparkles,
  Image as ImageIcon,
} from 'lucide-react';
import DeleteConfirmModal from './DeleteConfirmModal';
import MediaLibraryModal from './MediaLibraryModal';
import { getImageUrl } from '@/utils/image';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';

// Helper to parse the correct option index (0-indexed) from various data formats
const parseCorrectOptionIndex = (data) => {
  if (!data) return 0;

  // 1. If options array explicitly has is_correct === true on one of the items
  if (Array.isArray(data.options)) {
    const explicitIdx = data.options.findIndex(
      (o) => o && (o.is_correct === true || o.is_correct === 1 || o.is_correct === 'true')
    );
    if (explicitIdx !== -1) return explicitIdx;
  }

  // 2. Parse from correct_answer string (e.g. "Option 1", "Option 1 (A)", "Option A", "A", "1", "Option 2")
  const rawAnswer = String(data.correct_answer || '').trim();
  if (rawAnswer) {
    // Check if there is a number 1-6
    const numMatch = rawAnswer.match(/[1-6]/);
    if (numMatch) {
      return parseInt(numMatch[0], 10) - 1;
    }

    // Check if there is a letter A-F (e.g. "A", "Option A", "Option A (1)")
    const letterMatch = rawAnswer.match(/[A-Fa-f]/);
    if (letterMatch) {
      const idx = letterMatch[0].toUpperCase().charCodeAt(0) - 65;
      if (idx >= 0 && idx < 6) return idx;
    }
  }

  // 3. Fallback: Option 1 (index 0)
  return 0;
};

// Helper to construct a complete 6-option array with the correct option checked
const buildOptionsArray = (data) => {
  const correctIdx = parseCorrectOptionIndex(data);
  const existingOptions = data?.options || [];
  return [1, 2, 3, 4, 5, 6].map((idx) => {
    const found = existingOptions.find((o) => o && o.index === idx) || existingOptions[idx - 1];
    return {
      index: idx,
      text: found ? (found.text || '') : '',
      is_correct: idx - 1 === correctIdx,
    };
  });
};

export default function QuestionEditorForm({ initialData = null, isEdit = false }) {
  const router = useRouter();
  const { data: session } = useSession();

  const initialOptions = buildOptionsArray(initialData);
  const initialCorrectIdx = parseCorrectOptionIndex(initialData);

  // Form State
  const [formData, setFormData] = useState({
    type: { name: 'Objective', slug: 'objective' },
    language: 'Hindi',
    level: { name: 'Medium', slug: 'medium' },
    subject: '',
    subject_name: '',
    instruction: '',
    content: '',
    options: initialOptions,
    correct_answer: `Option ${initialCorrectIdx + 1}`,
    ans_info: '',
    ans_info_image: initialData?.ans_info_image || initialData?.explanation_image || '',
    question_image: initialData?.question_image || '',
    marks: 1,
    negative: 0,
    state: '',
    state_name: '',
    district: '',
    district_name: '',
    city: '',
    examinations: [],
    examination_names: [],
    years: initialData?.years || [],
    yearsInput: Array.isArray(initialData?.years) ? initialData.years.join(', ') : '',
    status: 'Published',
    ...initialData,
    options: initialOptions,
    correct_answer: `Option ${initialCorrectIdx + 1}`,
  });

  // Number of active visible options (4 by default, expandable to 5 or 6)
  const [visibleOptionsCount, setVisibleOptionsCount] = useState(4);

  // Dropdown list data
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [exams, setExams] = useState([]);
  const [examSearch, setExamSearch] = useState('');

  // Mock Test Series & Tests state
  const [mockSeriesList, setMockSeriesList] = useState([]);
  const [mockTestsList, setMockTestsList] = useState([]);
  const [selectedSeriesForTest, setSelectedSeriesForTest] = useState('');
  const [loadingTests, setLoadingTests] = useState(false);

  // UI state
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverMessage, setServerMessage] = useState(null);
  const [duplicateMatch, setDuplicateMatch] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // WordPress Media Library modal state
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaModalField, setMediaModalField] = useState('ans_info_image'); // 'ans_info_image' | 'question_image'

  const handleMediaSelect = (mediaItem) => {
    if (!mediaItem) return;
    const url =
      mediaItem.url ||
      (mediaItem.path && mediaItem.name ? `${mediaItem.path.replace(/\/$/, '')}/${mediaItem.name}` : '') ||
      mediaItem.file ||
      getImageUrl(mediaItem);

    if (url) {
      if (mediaModalField === 'question_image') {
        setFormData((prev) => ({ ...prev, question_image: url }));
      } else {
        setFormData((prev) => ({ ...prev, ans_info_image: url }));
      }
    }
    setMediaModalOpen(false);
  };

  // Load initial dropdown data
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [subRes, stRes, exRes, topRes, msRes] = await Promise.all([
          fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/subjects?limit=200`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/states?all=true`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/exams?limit=200`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/topics?limit=300`),
          fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/mock-test-series?limit=200&status=all`),
        ]);

        const [subData, stData, exData, topData, msData] = await Promise.all([
          subRes.json(),
          stRes.json(),
          exRes.json(),
          topRes.json(),
          msRes.json(),
        ]);

        if (subData.success) setSubjects(subData.data || []);
        if (stData.success) setStates(stData.data || []);
        if (exData.success) setExams(exData.data || []);
        if (topData.success) setTopics(topData.data || []);
        if (msData.success) setMockSeriesList(msData.data || []);
      } catch (err) {
        console.error('Error loading dropdown data:', err);
      }
    };
    loadDropdowns();
  }, []);

  // Fetch tests for a series
  const fetchTestsForSeries = async (seriesId) => {
    if (!seriesId) {
      setMockTestsList([]);
      return;
    }
    try {
      setLoadingTests(true);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/mock-tests?series=${seriesId}&status=all&limit=100`
      );
      const data = await res.json();
      if (data.success) {
        setMockTestsList(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching mock tests for series:', err);
    } finally {
      setLoadingTests(false);
    }
  };

  // Fetch districts when state changes
  const fetchDistrictsForState = async (stateId, keepDistrictId = null) => {
    if (!stateId) {
      setDistricts([]);
      return;
    }
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/states/districts?stateId=${stateId}`
      );
      const data = await res.json();
      if (data.success) {
        const loadedDistricts = data.data || [];
        setDistricts(loadedDistricts);
        if (keepDistrictId) {
          const found = loadedDistricts.find((d) => String(d._id) === String(keepDistrictId));
          if (found) {
            setFormData((prev) => ({
              ...prev,
              district: String(found._id),
              district_name: found.name,
            }));
          }
        }
      }
    } catch (err) {
      console.error('Error fetching districts:', err);
    }
  };

  // Sync initialData if provided (e.g. edit mode)
  useEffect(() => {
    if (initialData) {
      const correctIdx = parseCorrectOptionIndex(initialData);
      const completeOptions = buildOptionsArray(initialData);

      // Check if Option 5 or 6 has text
      if (completeOptions[5].text) {
        setVisibleOptionsCount(6);
      } else if (completeOptions[4].text) {
        setVisibleOptionsCount(5);
      } else {
        setVisibleOptionsCount(4);
      }

      const stateId = initialData.state?._id
        ? String(initialData.state._id)
        : initialData.state
          ? String(initialData.state)
          : '';

      const districtId = initialData.district?._id
        ? String(initialData.district._id)
        : initialData.district
          ? String(initialData.district)
          : '';

      const rawExams = Array.isArray(initialData.examinations)
        ? initialData.examinations.map((e) =>
          typeof e === 'object' && e?._id ? String(e._id) : String(e)
        )
        : [];

      const rawMockSeries = Array.isArray(initialData.mock_test_series)
        ? initialData.mock_test_series.map((s) => (typeof s === 'object' && s?._id ? String(s._id) : String(s)))
        : (initialData.mock_test_series ? [String(initialData.mock_test_series)] : []);

      const rawMockTests = Array.isArray(initialData.mock_tests)
        ? initialData.mock_tests.map((t) => (typeof t === 'object' && t?._id ? String(t._id) : String(t)))
        : (initialData.mock_tests ? [String(initialData.mock_tests)] : []);

      const activeSeriesId = rawMockSeries[0] || '';
      if (activeSeriesId) {
        setSelectedSeriesForTest(activeSeriesId);
        fetchTestsForSeries(activeSeriesId);
      }

      setFormData((prev) => ({
        ...prev,
        ...initialData,
        ans_info_image: initialData.ans_info_image || initialData.explanation_image || '',
        question_image: initialData.question_image || '',
        options: completeOptions,
        correct_answer: `Option ${correctIdx + 1}`,
        subject: initialData.subject?._id ? String(initialData.subject._id) : (initialData.subject || ''),
        topic: initialData.topic?._id ? String(initialData.topic._id) : (initialData.topic || ''),
        topic_name: initialData.topic_name || '',
        mock_test_series: rawMockSeries,
        mock_tests: rawMockTests,
        state: stateId,
        district: districtId,
        examinations: rawExams,
      }));

      if (stateId) {
        fetchDistrictsForState(stateId, districtId);
      }
    }
  }, [initialData]);

  const handleSeriesSelectChange = (seriesId) => {
    setSelectedSeriesForTest(seriesId);
    if (seriesId) {
      // Add series to formData.mock_test_series if not present
      setFormData((prev) => {
        const curSeries = prev.mock_test_series || [];
        const nextSeries = curSeries.includes(seriesId) ? curSeries : [...curSeries, seriesId];
        return { ...prev, mock_test_series: nextSeries };
      });
      fetchTestsForSeries(seriesId);
    } else {
      setMockTestsList([]);
    }
  };

  const toggleMockTest = (testId) => {
    setFormData((prev) => {
      const cur = prev.mock_tests || [];
      const isSelected = cur.includes(testId);
      const nextTests = isSelected ? cur.filter((id) => id !== testId) : [...cur, testId];
      return { ...prev, mock_tests: nextTests };
    });
  };

  const handleStateChange = (stId) => {
    const selectedStateDoc = states.find((s) => String(s._id) === String(stId));
    setFormData((prev) => ({
      ...prev,
      state: stId,
      state_name: selectedStateDoc ? selectedStateDoc.name : '',
      district: '',
      district_name: '',
    }));
    fetchDistrictsForState(stId);
  };

  // Option text change
  const handleOptionChange = (idx, text) => {
    setFormData((prev) => {
      const nextOptions = [...prev.options];
      nextOptions[idx] = {
        ...nextOptions[idx],
        text,
      };
      return { ...prev, options: nextOptions };
    });

    if (errors.options) {
      setErrors((prev) => ({ ...prev, options: null }));
    }
  };

  // Set correct answer radio/dropdown
  const handleSetCorrectAnswer = (optionIndex) => {
    setFormData((prev) => {
      const nextOptions = prev.options.map((opt, i) => ({
        ...opt,
        is_correct: i === optionIndex,
      }));
      return {
        ...prev,
        options: nextOptions,
        correct_answer: `Option ${optionIndex + 1}`,
      };
    });

    if (errors.correct_answer) {
      setErrors((prev) => ({ ...prev, correct_answer: null }));
    }
  };

  // Toggle Exam checkbox
  const toggleExam = (examId) => {
    setFormData((prev) => {
      const examIdStr = String(examId);
      const exists = prev.examinations.some((id) => String(id) === examIdStr);
      const nextExams = exists
        ? prev.examinations.filter((id) => String(id) !== examIdStr)
        : [...prev.examinations, examIdStr];

      return {
        ...prev,
        examinations: nextExams,
      };
    });
  };

  // Form submit validation & handler (shared for default submit, duplicate merge, and explicit copy override)
  const submitQuestionForm = async ({ allowDuplicate = false, mergeDuplicate = false } = {}) => {
    if (saving) return;
    setServerMessage(null);
    setDuplicateMatch(null);

    // Client-side validations
    const formErrors = {};
    if (!formData.content?.trim()) {
      formErrors.content = 'Question content is required';
    }

    const validOptions = formData.options
      .slice(0, visibleOptionsCount)
      .filter((opt) => opt.text && opt.text.trim().length > 0);

    if (validOptions.length < 2) {
      formErrors.options = 'Please provide at least 2 non-empty options (e.g. Option 1 and Option 2)';
    }

    const hasCorrect = formData.options
      .slice(0, visibleOptionsCount)
      .some((opt) => opt.is_correct && opt.text && opt.text.trim().length > 0);

    if (!hasCorrect) {
      formErrors.correct_answer = 'Please select a valid option marked as the correct answer';
    }

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      setServerMessage({
        type: 'error',
        text: 'Please review and fix the highlighted fields.',
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    let redirectScheduled = false;
    try {
      setSaving(true);
      const token = getAuthToken(session);

      const url = isEdit && initialData?._id
        ? `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/questions/${initialData._id}`
        : `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/questions`;

      const method = isEdit ? 'PUT' : 'POST';

      // Trim options to visible count and parse years
      const parsedYears = String(formData.yearsInput || '')
        .split(/[,;\s]+/)
        .map(Number)
        .filter((y) => !isNaN(y) && y > 1950);

      const payload = {
        ...formData,
        options: formData.options.slice(0, visibleOptionsCount),
        years: parsedYears,
        repeat_count: Math.max(parsedYears.length, (formData.examinations || []).length, 1),
        ...(allowDuplicate ? { allow_duplicate: true } : {}),
        ...(mergeDuplicate ? { merge_duplicate: true } : {}),
      };

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        redirectScheduled = true;
        const msg = data.merged
          ? data.message || 'Existing question updated with additional fields!'
          : isEdit
            ? 'Question updated successfully!'
            : 'Question published successfully!';
        setServerMessage({
          type: 'success',
          text: msg,
        });
        toast.success(msg);
        setTimeout(() => {
          router.push('/edu-admin/questions');
        }, 800);
      } else {
        if (data.errors) setErrors(data.errors);
        if (res.status === 409 && data.duplicate) {
          setDuplicateMatch(data.duplicate);
        }
        const errMsg = data.message || 'Failed to save question. Please check form errors.';
        setServerMessage({
          type: 'error',
          text: errMsg,
        });
        toast.error(errMsg);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      console.error('Question save error:', err);
      const errMsg = 'Network error communicating with server.';
      setServerMessage({
        type: 'error',
        text: errMsg,
      });
      toast.error(errMsg);
    } finally {
      if (!redirectScheduled) {
        setSaving(false);
      }
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitQuestionForm({ allowDuplicate: false });
  };

  // Delete handler for edit page
  const handleDelete = async () => {
    if (!initialData?._id) return;
    try {
      setIsDeleting(true);
      const token = getAuthToken(session);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ''}/apis/v1/questions/${initialData._id}`,
        {
          method: 'DELETE',
          headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        }
      );
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Question deleted successfully');
        router.push('/edu-admin/questions');
      } else {
        const errMsg = data.message || 'Failed to delete question';
        setServerMessage({ type: 'error', text: errMsg });
        toast.error(errMsg);
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error('Failed to delete question');
    } finally {
      setIsDeleting(false);
      setDeleteModalOpen(false);
    }
  };

  const filteredExams = exams.filter((ex) =>
    ex.name.toLowerCase().includes(examSearch.toLowerCase())
  );

  return (
    <div className="space-y-3 w-full select-none font-sans text-slate-800">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Link
            href="/edu-admin/questions"
            className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
            title="Back to Questions"
          >
            <ArrowLeft size={16} />
          </Link>
          <h1 className="text-xl font-normal text-slate-900 tracking-tight">
            {isEdit ? 'Edit Question' : 'Add New Question'}
          </h1>
        </div>

        <Link
          href="/edu-admin/questions"
          className="text-xs text-[#0073aa] hover:underline font-normal"
        >
          View all questions →
        </Link>
      </div>

      {/* Global Alert Notification Banner */}
      {serverMessage && (
        <div
          className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 animate-in fade-in duration-200 ${serverMessage.type === 'error'
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
            }`}
        >
          {serverMessage.type === 'error' ? (
            <AlertCircle size={16} className="shrink-0 text-rose-600 mt-0.5" />
          ) : (
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600 mt-0.5" />
          )}
          <div className="flex-1 space-y-1.5">
            <div className="font-medium">{serverMessage.text}</div>
            {duplicateMatch && (
              <div className="bg-white/80 border border-rose-200 rounded p-2 text-[11px] text-slate-700 space-y-2">
                <div className="italic text-slate-600 line-clamp-2">
                  Existing Question #{duplicateMatch.targetSqlId || duplicateMatch.targetId}: &ldquo;{duplicateMatch.matchedContent}&rdquo;
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!isEdit && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => submitQuestionForm({ mergeDuplicate: true })}
                      className="px-2.5 py-1 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded text-[11px] font-semibold cursor-pointer"
                    >
                      Update Existing Question #{duplicateMatch.targetSqlId || duplicateMatch.targetId} With Additional Fields
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => submitQuestionForm({ allowDuplicate: true })}
                    className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded text-[11px] font-semibold cursor-pointer"
                  >
                    Save as Separate Copy Anyway
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main 2-Column Split Form Layout (Matching Screenshot 7) */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Question Details & Options (8 Cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xs p-5 space-y-5">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Question Details
            </h2>

            {/* Row 1: Type, Language, Difficulty, Subject */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {/* Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Type <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.type?.slug || 'objective'}
                  onChange={(e) => {
                    const slug = e.target.value;
                    const name = slug === 'objective' ? 'Objective' : 'Single Choice';
                    setFormData({ ...formData, type: { name, slug } });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                >
                  <option value="objective">Objective</option>
                  <option value="single-choice">Single Choice</option>
                </select>
              </div>

              {/* Language */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Language <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.language || 'Hindi'}
                  onChange={(e) => setFormData({ ...formData, language: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                >
                  <option value="Hindi">Hindi</option>
                  <option value="English">English</option>
                  <option value="Bilingual">Bilingual</option>
                  <option value="Sanskrit">Sanskrit</option>
                </select>
              </div>

              {/* Difficulty Level */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Difficulty Level <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.level?.slug || 'medium'}
                  onChange={(e) => {
                    const slug = e.target.value;
                    const name = slug.charAt(0).toUpperCase() + slug.slice(1);
                    setFormData({ ...formData, level: { name, slug } });
                  }}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              {/* Subject & Topic Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Subject */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subject <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.subject || ''}
                    onChange={(e) => {
                      const sId = e.target.value;
                      const found = subjects.find((s) => s._id === sId);
                      setFormData({
                        ...formData,
                        subject: sId,
                        subject_name: found ? found.name : '',
                        topic: '',
                        topic_name: '',
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                  >
                    <option value="">Select Subject</option>
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Topic (Filtered by Subject) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Topic (Optional)
                  </label>
                  <select
                    value={formData.topic || ''}
                    onChange={(e) => {
                      const tId = e.target.value;
                      const found = topics.find((t) => t._id === tId);
                      setFormData({
                        ...formData,
                        topic: tId,
                        topic_name: found ? found.name : '',
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                  >
                    <option value="">Select Topic</option>
                    {topics
                      .filter((t) => {
                        if (!formData.subject) return true;
                        const sId = t.subject?._id ? String(t.subject._id) : String(t.subject || '');
                        return sId === String(formData.subject);
                      })
                      .map((t) => (
                        <option key={t._id} value={t._id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Directions / Instructions */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Directions
              </label>
              <textarea
                rows={2}
                value={formData.instruction || ''}
                onChange={(e) => setFormData({ ...formData, instruction: e.target.value })}
                placeholder="Optional instructions, reading comprehension passage, or note..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 resize-y"
              />
            </div>

            {/* Question Content */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Question <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={formData.content || ''}
                onChange={(e) => {
                  setFormData({ ...formData, content: e.target.value });
                  if (errors.content) setErrors((prev) => ({ ...prev, content: null }));
                }}
                placeholder="Type your question content here..."
                className={`w-full px-3 py-2.5 text-xs bg-white border rounded transition-colors outline-hidden resize-y font-medium leading-relaxed ${errors.content
                    ? 'border-rose-500 ring-1 ring-rose-500/50 bg-rose-50/20 text-rose-900'
                    : 'border-slate-300 focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]'
                  }`}
              />
              {errors.content && (
                <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  <span>{errors.content}</span>
                </p>
              )}
            </div>

            {/* Answer Options Section */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Answer Options
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Fill in the option descriptions and choose the correct answer.
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  {visibleOptionsCount < 6 && (
                    <button
                      type="button"
                      onClick={() => setVisibleOptionsCount((c) => Math.min(6, c + 1))}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus size={12} />
                      <span>Add Option {visibleOptionsCount + 1}</span>
                    </button>
                  )}
                  {visibleOptionsCount > 4 && (
                    <button
                      type="button"
                      onClick={() => setVisibleOptionsCount((c) => Math.max(4, c - 1))}
                      className="px-2 py-1 bg-slate-100 hover:bg-rose-50 text-rose-600 rounded text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Minus size={12} />
                      <span>Remove Option {visibleOptionsCount}</span>
                    </button>
                  )}
                </div>
              </div>

              {errors.options && (
                <div className="p-2.5 bg-rose-50 border border-rose-300 rounded text-[11px] text-rose-700 flex items-center gap-1.5 font-medium">
                  <AlertCircle size={13} className="shrink-0" />
                  <span>{errors.options}</span>
                </div>
              )}

              {/* Options 1 to N */}
              <div className="space-y-3">
                {formData.options.slice(0, visibleOptionsCount).map((opt, idx) => {
                  const isCorrect = opt.is_correct;
                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg border transition-all ${isCorrect
                          ? 'bg-emerald-50/40 border-emerald-300 ring-1 ring-emerald-400/40'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-2">
                          <span
                            className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold ${isCorrect
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-100 text-slate-700'
                              }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>Option {idx + 1}</span>
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
                          <input
                            type="radio"
                            name="correctAnswerOption"
                            checked={isCorrect}
                            onChange={() => handleSetCorrectAnswer(idx)}
                            className="text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600 w-3.5 h-3.5"
                          />
                          <span className={isCorrect ? 'text-emerald-700 font-bold' : 'text-slate-600'}>
                            {isCorrect ? '✓ Correct Answer' : 'Mark as Correct'}
                          </span>
                        </label>
                      </div>

                      <textarea
                        rows={2}
                        value={opt.text || ''}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`Enter Option ${idx + 1} text...`}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded focus:border-[#2271b1] outline-hidden text-slate-800 resize-y"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Correct Answer Dropdown (Matching Screenshot 7) */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Correct Answer <span className="text-rose-500">*</span>
              </label>
              <select
                value={`Option ${(formData.options.findIndex((o) => o.is_correct) >= 0 ? formData.options.findIndex((o) => o.is_correct) : 0) + 1}`}
                onChange={(e) => {
                  const match = e.target.value.match(/\d+/);
                  if (match) {
                    handleSetCorrectAnswer(parseInt(match[0], 10) - 1);
                  }
                }}
                className={`w-full px-3 py-2 text-xs bg-white border rounded font-semibold text-emerald-800 transition-colors outline-hidden ${errors.correct_answer
                    ? 'border-rose-500 ring-1 ring-rose-500/50 bg-rose-50/20'
                    : 'border-slate-300 focus:border-[#2271b1]'
                  }`}
              >
                {formData.options.slice(0, visibleOptionsCount).map((opt, idx) => (
                  <option key={idx} value={`Option ${idx + 1}`}>
                    Option {idx + 1} ({String.fromCharCode(65 + idx)})
                  </option>
                ))}
              </select>
              {errors.correct_answer && (
                <p className="text-[11px] font-medium text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  <span>{errors.correct_answer}</span>
                </p>
              )}
            </div>

            {/* Explanation / Solution Notes & Diagram */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-700">
                  Answer Explanation / Solution Notes
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMediaModalField('ans_info_image');
                    setMediaModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#2271b1] hover:text-white bg-blue-50 hover:bg-[#2271b1] border border-blue-200 hover:border-[#2271b1] rounded transition cursor-pointer shadow-2xs"
                >
                  <ImageIcon size={13} />
                  <span>Upload / Choose Image (Media)</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={formData.ans_info || ''}
                onChange={(e) => setFormData({ ...formData, ans_info: e.target.value })}
                placeholder="Detailed rationale, formulas, and explanations shown to students..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 resize-y"
              />

              {/* Attached Explanation Image Preview Card */}
              {formData.ans_info_image ? (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span className="flex items-center gap-1.5 text-emerald-800 font-bold">
                      <CheckCircle2 size={14} className="text-emerald-600" />
                      Solution Diagram / Image Attached
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMediaModalField('ans_info_image');
                          setMediaModalOpen(true);
                        }}
                        className="text-[11px] font-semibold text-[#2271b1] hover:underline cursor-pointer"
                      >
                        Replace Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, ans_info_image: '' })}
                        className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <Trash2 size={11} />
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <div className="relative group shrink-0 bg-white border border-slate-200 rounded-lg p-1.5 overflow-hidden shadow-2xs">
                      <img
                        src={getImageUrl(formData.ans_info_image)}
                        alt="Solution Explanation Diagram"
                        className="h-28 sm:h-32 w-auto max-w-[220px] object-contain rounded"
                      />
                    </div>
                    <div className="flex-1 w-full space-y-1.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={formData.ans_info_image}
                          onChange={(e) => setFormData({ ...formData, ans_info_image: e.target.value })}
                          placeholder="Image URL or Media path..."
                          className="w-full px-2.5 py-1.5 text-[11px] font-mono bg-white border border-slate-200 rounded text-slate-700 focus:border-[#2271b1] outline-hidden truncate"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 leading-normal">
                        💡 This diagram or illustration will be displayed cleanly under the answer explanation to give students a comprehensive visual breakdown.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-slate-50/80 border border-dashed border-slate-300 rounded-lg">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <ImageIcon size={14} className="text-slate-400 shrink-0" />
                    <span>No image attached to explanation. You can add diagrams, charts, geometry figures, or maps.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaModalField('ans_info_image');
                      setMediaModalOpen(true);
                    }}
                    className="shrink-0 px-2.5 py-1 text-[11px] font-semibold text-[#2271b1] hover:text-white bg-white hover:bg-[#2271b1] border border-[#2271b1] rounded transition cursor-pointer shadow-2xs flex items-center justify-center gap-1"
                  >
                    <Plus size={12} />
                    <span>Add Diagram</span>
                  </button>
                </div>
              )}
            </div>

            {/* Marks & Negative Marks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Marks (+ Positive)
                </label>
                <input
                  type="number"
                  step="0.25"
                  value={formData.marks}
                  onChange={(e) => setFormData({ ...formData, marks: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Negative Marks (- Penalty)
                </label>
                <input
                  type="number"
                  step="0.25"
                  value={formData.negative}
                  onChange={(e) => setFormData({ ...formData, negative: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sidebar Widgets (Publish, State, Examinations) (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Publish Widget Box */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Publish
              </h3>
            </div>

            <div className="p-4 space-y-3.5 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Status
                </label>
                <select
                  value={formData.status || 'Published'}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800 font-medium"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Pending">Pending Review</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                {isEdit && (
                  <button
                    type="button"
                    onClick={() => setDeleteModalOpen(true)}
                    className="text-rose-600 hover:text-rose-800 text-xs font-semibold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 size={13} />
                    <span>Move to Trash</span>
                  </button>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="ml-auto px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  <Save size={13} />
                  <span>{isEdit ? 'Update Question' : 'Save & Publish'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* State & Location Widget Box */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5">
              <Landmark size={14} className="text-[#2271b1]" />
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                State & Location
              </h3>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Select State
                </label>
                <select
                  value={formData.state || ''}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                >
                  <option value="">National / All India (None)</option>
                  {states.map((st) => (
                    <option key={st._id} value={st._id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              {formData.state && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Select District
                  </label>
                  <select
                    value={formData.district || ''}
                    onChange={(e) => {
                      const dId = e.target.value;
                      const found = districts.find((d) => d._id === dId);
                      setFormData({
                        ...formData,
                        district: dId,
                        district_name: found ? found.name : '',
                      });
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                  >
                    <option value="">All Districts</option>
                    {districts.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  City / Location Tag
                </label>
                <input
                  type="text"
                  value={formData.city || ''}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g. Dehradun, Lucknow"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Select Examinations Widget Box (Matching Screenshot 7) */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Select Examinations
              </h3>
              <span className="text-[10px] text-slate-500 font-bold">
                {formData.examinations.length} selected
              </span>
            </div>

            <div className="p-3 space-y-2 text-xs">
              {/* Exam search */}
              <div className="relative">
                <input
                  type="text"
                  value={examSearch}
                  onChange={(e) => setExamSearch(e.target.value)}
                  placeholder="Search exams..."
                  className="w-full pl-7 pr-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded focus:border-[#2271b1] outline-hidden"
                />
                <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>

              {/* Scrollable Checkbox List */}
              <div className="max-h-48 overflow-y-auto custom-scrollbar border border-slate-200 rounded-lg p-2 space-y-1.5 bg-slate-50/50">
                {filteredExams.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-2">
                    No examinations found
                  </p>
                ) : (
                  filteredExams.map((ex) => {
                    const isChecked = formData.examinations.some(
                      (id) => String(id) === String(ex._id)
                    );
                    return (
                      <label
                        key={ex._id}
                        className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors ${isChecked ? 'bg-blue-50/80 font-bold text-[#2271b1]' : 'hover:bg-white text-slate-700'
                          }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleExam(ex._id)}
                            className="rounded border-slate-300 text-[#2271b1] focus:ring-[#2271b1]"
                          />
                          <span className="text-[11px] truncate">{ex.name}</span>
                        </div>
                        <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 shrink-0">
                          #{ex.exam_code || ex.sql_id || '—'}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Previous Years & Repeat Frequency Tracking Box */}
          <div className="bg-white border border-amber-200 rounded-xl shadow-2xs overflow-hidden">
            <div className="px-4 py-3 bg-amber-50/80 border-b border-amber-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">🔥</span>
                <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                  Previous Years &amp; Repeat Tracker
                </h3>
              </div>
              <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                Repeat: {Math.max((formData.yearsInput ? formData.yearsInput.split(',').filter(Boolean).length : 0), formData.examinations.length, 1)}x
              </span>
            </div>

            <div className="p-3 space-y-2 text-xs">
              <label className="block text-[11px] font-bold text-slate-700">
                Years Question Appeared <span className="font-normal text-slate-500">(comma-separated)</span>
              </label>
              <input
                type="text"
                value={formData.yearsInput || ''}
                onChange={(e) => setFormData({ ...formData, yearsInput: e.target.value })}
                placeholder="e.g. 2018, 2021, 2023, 2024"
                className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
              />
              <p className="text-[10.5px] text-slate-500 leading-tight">
                💡 Used to auto-curate high-traffic SEO pages like &quot;100+ questions asked in last 10 years&quot; and badge repeat frequency.
              </p>
            </div>
          </div>

          {/* Mock Test Allocation Widget Box (Testbook-style Linkage) */}
          <div className="bg-white border border-indigo-200 rounded-xl shadow-2xs overflow-hidden">
            <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Layers size={14} className="text-indigo-600" />
                <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                  Mock Test Allocation
                </h3>
              </div>
              <span className="text-[10px] text-indigo-600 font-bold bg-indigo-100/80 px-2 py-0.5 rounded-full">
                {(formData.mock_tests || []).length} assigned
              </span>
            </div>

            <div className="p-3.5 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  1. Select Mock Test Series
                </label>
                <select
                  value={selectedSeriesForTest}
                  onChange={(e) => handleSeriesSelectChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-indigo-500 outline-hidden text-slate-800 font-medium"
                >
                  <option value="">-- Choose Series (e.g. SSC CGL 2024) --</option>
                  {mockSeriesList.map((series) => (
                    <option key={series._id} value={series._id}>
                      {series.title} {series.examination_name ? `(${series.examination_name})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {selectedSeriesForTest && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    2. Allocate to Specific Test(s)
                  </label>

                  {loadingTests ? (
                    <div className="py-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                      <Loader2 size={13} className="animate-spin text-indigo-500" />
                      <span>Loading child tests...</span>
                    </div>
                  ) : mockTestsList.length === 0 ? (
                    <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-800 text-center">
                      No tests created yet under this series.
                    </div>
                  ) : (
                    <div className="max-h-48 overflow-y-auto custom-scrollbar border border-slate-200 rounded-lg p-2 space-y-1 bg-slate-50/50">
                      {mockTestsList.map((t) => {
                        const isChecked = (formData.mock_tests || []).includes(t._id);
                        return (
                          <label
                            key={t._id}
                            className={`flex items-start gap-2 p-2 rounded cursor-pointer transition-colors ${isChecked ? 'bg-indigo-50/80 border border-indigo-200 font-semibold text-indigo-900' : 'hover:bg-white border border-transparent text-slate-700'
                              }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleMockTest(t._id)}
                              className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[11px] font-bold truncate">{t.title}</div>
                              <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                                <span className="capitalize">{t.test_type?.replace('_', ' ')}</span>
                                <span>•</span>
                                <span className={t.is_paid ? 'text-amber-600 font-bold' : 'text-emerald-600 font-bold'}>
                                  {t.is_paid ? 'PAID' : 'FREE'}
                                </span>
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Delete Confirmation Modal for Edit Mode */}
      {isEdit && (
        <DeleteConfirmModal
          isOpen={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={handleDelete}
          isLoading={isDeleting}
          title="Move Question to Trash?"
          itemName={formData.content}
          description="Are you sure you want to move this question to trash? You can restore it later from the Trashed tab."
          confirmText="Move to Trash"
        />
      )}

      {/* WordPress Media Library Modal for Explanation & Question Images */}
      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        onSelect={handleMediaSelect}
        targetType="featured"
      />
    </div>
  );
}
