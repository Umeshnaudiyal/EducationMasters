'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Search,
  Edit2,
  Trash2,
  Image as ImageIcon,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  BookOpen,
  Layers,
  X,
} from 'lucide-react';
import MediaLibraryModal from '@/components/admin/MediaLibraryModal';
import DeleteConfirmModal from '@/components/admin/DeleteConfirmModal';
import { getImageUrl } from '@/utils/image';
import { getAuthToken } from '@/utils/auth';
import { API_BASE } from '@/utils/api';
import { toast } from '@/context/ToastContext';

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

const extractIds = (list) => {
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(
      list
        .map((item) => (item && typeof item === 'object' ? String(item._id || item.id || '') : String(item || '')))
        .filter(Boolean)
    )
  );
};

function ClassThumbnail({ src, alt }) {
  const [hasError, setHasError] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setHasError(false);
  }
  const resolved = src ? getImageUrl(src, null) : null;

  return (
    <div className="w-14 h-10 mx-auto rounded border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
      {resolved && !hasError ? (
        <img
          src={resolved}
          alt={alt || 'Class thumbnail'}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setHasError(true)}
        />
      ) : (
        <ImageIcon size={15} className="text-slate-300" />
      )}
    </div>
  );
}

export default function ClassesAdminPage() {
  const { data: session } = useSession();

  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);

  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [limit] = useState(15);

  const [searchTerm, setSearchTerm] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    image: '',
    description: '',
    order: 0,
    subjects: [],
    topics: [],
  });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [subjectQuery, setSubjectQuery] = useState('');
  const [topicQuery, setTopicQuery] = useState('');
  const [filterTopicsBySubject, setFilterTopicsBySubject] = useState(true);

  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const getToken = useCallback(() => getAuthToken(session), [session]);

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      if (activeSearch) query.set('search', activeSearch);
      if (subjectFilter && subjectFilter !== 'all') query.set('subject', subjectFilter);

      const token = getToken();
      const res = await fetch(`${API_BASE}/classes?${query.toString()}`, {
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'x-bypass-cache': '1',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json();
      if (json.success) {
        setClasses(json.data || []);
        setTotal(json.total || 0);
        setPages(json.pages || 1);
      } else {
        toast.error(json.message || 'Failed to load classes');
      }
    } catch (err) {
      console.error('Failed to fetch classes:', err);
      toast.error('Error connecting to server while loading classes');
    } finally {
      setLoading(false);
    }
  }, [page, limit, activeSearch, subjectFilter, getToken]);

  const fetchTaxonomies = useCallback(async () => {
    try {
      const [subRes, topRes] = await Promise.all([
        fetch(`${API_BASE}/subjects?limit=300`, { cache: 'no-store' }),
        fetch(`${API_BASE}/topics?limit=1000`, { cache: 'no-store' }),
      ]);
      const [subJson, topJson] = await Promise.all([subRes.json(), topRes.json()]);
      if (subJson.success) setSubjects(subJson.data || []);
      if (topJson.success) setTopics(topJson.data || []);
    } catch (err) {
      console.error('Failed to fetch subjects/topics for classes:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchClasses();
    });
    return () => {
      active = false;
    };
  }, [fetchClasses]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchTaxonomies();
    });
    return () => {
      active = false;
    };
  }, [fetchTaxonomies]);

  const resetForm = () => {
    setEditingId(null);
    setSlugTouched(false);
    setFormData({
      title: '',
      slug: '',
      image: '',
      description: '',
      order: 0,
      subjects: [],
      topics: [],
    });
    setFormErrors({});
    setSubjectQuery('');
    setTopicQuery('');
  };

  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'title' && !editingId && !slugTouched) {
        next.slug = slugify(value);
      }
      return next;
    });
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const toggleIdInList = (field, id) => {
    const strId = String(id);
    setFormData((prev) => {
      const list = Array.isArray(prev[field]) ? prev[field] : [];
      const exists = list.includes(strId);
      return {
        ...prev,
        [field]: exists ? list.filter((item) => item !== strId) : [...list, strId],
      };
    });
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setSlugTouched(true);
    setFormData({
      title: item.title || '',
      slug: item.slug || '',
      image: item.image || '',
      description: item.description || '',
      order: Number(item.order) || 0,
      subjects: extractIds(item.subjects),
      topics: extractIds(item.topics),
    });
    setFormErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMediaSelect = (media) => {
    if (!media) return;
    const selectedUrl =
      media.url ||
      (media.path && media.name ? `${media.path.replace(/\/$/, '')}/${media.name}` : '') ||
      media.file ||
      getImageUrl(media, '');
    if (selectedUrl) {
      handleFieldChange('image', selectedUrl);
    }
    setMediaModalOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.title.trim()) errors.title = 'Class title is required';
    if (!formData.slug.trim()) {
      errors.slug = 'Slug is required';
    } else if (!/^[a-z0-9-]+$/.test(formData.slug.trim())) {
      errors.slug = 'Slug can only contain lowercase letters, numbers, and hyphens';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error('Please fix the highlighted errors');
      return;
    }

    try {
      setSaving(true);
      const token = getToken();
      const url = editingId ? `${API_BASE}/classes/${editingId}` : `${API_BASE}/classes`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          slug: formData.slug.trim(),
          image: formData.image || '',
          description: formData.description.trim(),
          order: Number(formData.order) || 0,
          subjects: formData.subjects,
          topics: formData.topics,
        }),
      });
      const json = await res.json();

      if (res.ok && json.success) {
        toast.success(editingId ? 'Class updated successfully.' : 'Class created successfully.');
        resetForm();
        fetchClasses();
        fetchTaxonomies();
      } else {
        if (json.errors) setFormErrors(json.errors);
        toast.error(json.message || 'Failed to save class');
      }
    } catch (err) {
      console.error('Save class error:', err);
      toast.error('Network error while saving class');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!itemToDelete) return;
    try {
      setDeleting(true);
      const token = getToken();
      const res = await fetch(`${API_BASE}/classes/${itemToDelete._id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success('Class deleted successfully.');
        setDeleteModalOpen(false);
        setItemToDelete(null);
        if (editingId === itemToDelete._id) resetForm();
        fetchClasses();
      } else {
        toast.error(json.message || 'Failed to delete class');
      }
    } catch (err) {
      console.error('Delete class error:', err);
      toast.error('Server error while deleting class');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkAction = async () => {
    if (bulkAction !== 'delete' || selectedIds.length === 0) return;
    try {
      setBulkLoading(true);
      const token = getToken();
      const res = await fetch(`${API_BASE}/classes/bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ action: 'delete', ids: selectedIds }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(json.message || 'Selected classes deleted.');
        setSelectedIds([]);
        setBulkAction('');
        fetchClasses();
      } else {
        toast.error(json.message || 'Bulk delete failed');
      }
    } catch (err) {
      console.error('Bulk action error:', err);
      toast.error('Server error during bulk action');
    } finally {
      setBulkLoading(false);
    }
  };

  const filteredSubjects = useMemo(() => {
    const q = subjectQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter((s) => String(s.name || '').toLowerCase().includes(q));
  }, [subjects, subjectQuery]);

  const filteredTopics = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    const selectedSubjectSet = new Set(formData.subjects);
    return topics.filter((t) => {
      if (filterTopicsBySubject && selectedSubjectSet.size > 0) {
        const subId = t.subject?._id ? String(t.subject._id) : String(t.subject || '');
        if (subId && !selectedSubjectSet.has(subId)) return false;
      }
      if (q && !String(t.name || '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [topics, topicQuery, filterTopicsBySubject, formData.subjects]);

  const subjectMap = useMemo(() => {
    const map = new Map();
    for (const s of subjects) map.set(String(s._id), s);
    return map;
  }, [subjects]);

  const topicMap = useMemo(() => {
    const map = new Map();
    for (const t of topics) map.set(String(t._id), t);
    return map;
  }, [topics]);

  return (
    <div className="space-y-4 w-full font-sans text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
            <Layers size={19} className="text-[#2271b1]" />
            <span>Classes Directory</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create Class cards with image, title, optional description, and link them to Subjects &amp; Topics.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveSearch(searchTerm.trim());
            setPage(1);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-700 focus:outline-none focus:border-[#2271b1]"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search classes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-7 pr-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800 focus:outline-none focus:border-[#2271b1] w-44 sm:w-52"
            />
          </div>

          <button
            type="submit"
            className="px-3 py-1.5 bg-[#f6f7f7] hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-xs font-medium transition-colors cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      {/* 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Form (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-300 rounded-lg p-4 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? 'Edit Class Card' : 'Add New Class'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-semibold text-[#2271b1] hover:underline cursor-pointer"
              >
                + Add New Instead
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Image */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Card Image</label>
              <div className="flex items-center gap-3">
                <div className="w-24 h-14 rounded border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                  {formData.image ? (
                    <img
                      src={getImageUrl(formData.image, null)}
                      alt={formData.title || 'Preview'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon size={20} className="text-slate-300" />
                  )}
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setMediaModalOpen(true)}
                    className="px-3 py-1.5 bg-[#f6f7f7] hover:bg-slate-100 text-[#2271b1] border border-[#2271b1] rounded text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <ImageIcon size={12} />
                    <span>{formData.image ? 'Change Image' : 'Choose Image'}</span>
                  </button>
                  {formData.image && (
                    <button
                      type="button"
                      onClick={() => handleFieldChange('image', '')}
                      className="block text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove image
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                placeholder="e.g. Class 10, Hindi Vyakaran, SSC Level"
                className={`w-full px-3 py-1.5 text-xs bg-white border rounded text-slate-800 focus:outline-none ${
                  formErrors.title
                    ? 'border-rose-500 ring-1 ring-rose-400'
                    : 'border-slate-300 focus:border-[#2271b1]'
                }`}
              />
              {formErrors.title && (
                <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  <span>{formErrors.title}</span>
                </p>
              )}
            </div>

            {/* Slug + Order */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Slug <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    handleFieldChange('slug', slugify(e.target.value));
                  }}
                  placeholder="class-10"
                  className={`w-full px-2.5 py-1.5 text-xs font-mono bg-white border rounded text-slate-800 focus:outline-none ${
                    formErrors.slug
                      ? 'border-rose-500 ring-1 ring-rose-400'
                      : 'border-slate-300 focus:border-[#2271b1]'
                  }`}
                />
                {formErrors.slug && (
                  <p className="text-[11px] text-rose-600 mt-1">{formErrors.slug}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Order</label>
                <input
                  type="number"
                  value={formData.order}
                  onChange={(e) => handleFieldChange('order', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#2271b1]"
                />
              </div>
            </div>

            {/* Optional Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Description <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => handleFieldChange('description', e.target.value)}
                placeholder="Short optional card description..."
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-800 focus:outline-none focus:border-[#2271b1] resize-y"
              />
            </div>

            {/* Reference Subjects */}
            <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800">
                  Reference Subjects ({formData.subjects.length})
                </label>
                {formData.subjects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleFieldChange('subjects', [])}
                    className="text-[10px] text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {formData.subjects.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {formData.subjects.map((id) => {
                    const sub = subjectMap.get(id);
                    if (!sub) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-medium"
                      >
                        <span>{sub.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleIdInList('subjects', id)}
                          className="hover:text-rose-600 cursor-pointer"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <input
                type="text"
                value={subjectQuery}
                onChange={(e) => setSubjectQuery(e.target.value)}
                placeholder="Search subjects to link..."
                className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#2271b1]"
              />

              <div className="max-h-36 overflow-y-auto bg-white border border-slate-200 rounded divide-y divide-slate-100">
                {filteredSubjects.length === 0 ? (
                  <div className="p-2 text-[11px] text-slate-400 text-center">No subjects match</div>
                ) : (
                  filteredSubjects.map((s) => {
                    const checked = formData.subjects.includes(String(s._id));
                    return (
                      <label
                        key={s._id}
                        className="flex items-center gap-2 px-2.5 py-1.5 text-xs hover:bg-blue-50/50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleIdInList('subjects', s._id)}
                          className="rounded border-slate-300 text-[#2271b1]"
                        />
                        <span className="truncate text-slate-700">{s.name}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Reference Topics */}
            <div className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800">
                  Reference Topics ({formData.topics.length})
                </label>
                {formData.subjects.length > 0 && (
                  <label className="flex items-center gap-1 text-[10px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterTopicsBySubject}
                      onChange={(e) => setFilterTopicsBySubject(e.target.checked)}
                      className="rounded border-slate-300 text-[#2271b1]"
                    />
                    <span>Selected subjects only</span>
                  </label>
                )}
              </div>

              {formData.topics.length > 0 && (
                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                  {formData.topics.map((id) => {
                    const top = topicMap.get(id);
                    if (!top) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium"
                      >
                        <span className="truncate max-w-[140px]">{top.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleIdInList('topics', id)}
                          className="hover:text-rose-600 cursor-pointer"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <input
                type="text"
                value={topicQuery}
                onChange={(e) => setTopicQuery(e.target.value)}
                placeholder="Search topics to link..."
                className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-[#2271b1]"
              />

              <div className="max-h-40 overflow-y-auto bg-white border border-slate-200 rounded divide-y divide-slate-100">
                {filteredTopics.length === 0 ? (
                  <div className="p-2 text-[11px] text-slate-400 text-center">
                    No topics found{filterTopicsBySubject && formData.subjects.length > 0 ? ' for selected subjects' : ''}
                  </div>
                ) : (
                  filteredTopics.map((t) => {
                    const checked = formData.topics.includes(String(t._id));
                    return (
                      <label
                        key={t._id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs hover:bg-emerald-50/40 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleIdInList('topics', t._id)}
                            className="rounded border-slate-300 text-emerald-600 shrink-0"
                          />
                          <span className="truncate text-slate-700">{t.name}</span>
                        </span>
                        {(t.subject?.name || t.subject_name) && (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {t.subject?.name || t.subject_name}
                          </span>
                        )}
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2 bg-[#2271b1] hover:bg-[#135e96] disabled:opacity-50 text-white rounded text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
              >
                {saving && <Loader2 size={13} className="animate-spin" />}
                <span>{editingId ? 'Update Class' : 'Add New Class'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Right: Table (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-slate-300 rounded-lg shadow-2xs overflow-hidden">
          <div className="p-2.5 bg-[#f6f7f7] border-b border-slate-300 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                className="px-2 py-1 text-xs bg-white border border-slate-300 rounded text-slate-700"
              >
                <option value="">Bulk Actions</option>
                <option value="delete">Delete</option>
              </select>
              <button
                type="button"
                onClick={handleBulkAction}
                disabled={bulkLoading || selectedIds.length === 0}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 border border-slate-300 rounded text-xs cursor-pointer"
              >
                {bulkLoading && <Loader2 size={11} className="animate-spin mr-1 inline" />}
                Apply
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={fetchClasses}
                title="Refresh Classes"
                className="p-1 text-slate-500 hover:text-slate-800 rounded hover:bg-slate-200 cursor-pointer"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              </button>
              <span>
                {total} total {total === 1 ? 'class' : 'classes'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead className="bg-[#f6f7f7] border-b border-slate-300 font-semibold text-slate-800">
                <tr>
                  <th className="py-2.5 px-3 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={classes.length > 0 && selectedIds.length === classes.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? classes.map((c) => c._id) : [])
                      }
                      className="rounded border-slate-300 text-[#2271b1]"
                    />
                  </th>
                  <th className="py-2.5 px-3 w-16 text-center">Image</th>
                  <th className="py-2.5 px-3">Class Title &amp; Slug</th>
                  <th className="py-2.5 px-3">Subjects</th>
                  <th className="py-2.5 px-3 text-center">Topics</th>
                  <th className="py-2.5 px-3 text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      <div className="inline-flex items-center gap-2">
                        <Loader2 size={15} className="animate-spin text-[#2271b1]" />
                        <span>Loading classes...</span>
                      </div>
                    </td>
                  </tr>
                ) : classes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No classes found. Create your first class card using the form on the left.
                    </td>
                  </tr>
                ) : (
                  classes.map((cls) => {
                    const primarySubject = Array.isArray(cls.subjects) && cls.subjects[0];
                    const liveHref =
                      primarySubject?.slug && cls.slug ? `/${primarySubject.slug}/${cls.slug}` : null;
                    const topicCount = cls.topicCount ?? (cls.topics?.length || 0);

                    return (
                      <tr
                        key={cls._id}
                        className={`hover:bg-slate-50 transition-colors ${
                          editingId === cls._id ? 'bg-blue-50/50' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(cls._id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked
                                  ? [...prev, cls._id]
                                  : prev.filter((id) => id !== cls._id)
                              )
                            }
                            className="rounded border-slate-300 text-[#2271b1]"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <ClassThumbnail src={cls.image} alt={cls.title} />
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => handleEdit(cls)}
                            className="font-bold text-slate-900 hover:text-[#2271b1] text-left cursor-pointer block"
                          >
                            {cls.title}
                          </button>
                          <div className="text-[11px] font-mono text-slate-400">{cls.slug}</div>
                          {cls.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-1 max-w-xs mt-0.5">
                              {cls.description}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {Array.isArray(cls.subjects) && cls.subjects.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {cls.subjects.map((sub) => (
                                <span
                                  key={sub._id || sub}
                                  className="px-1.5 py-0.5 rounded bg-blue-50 text-[#2271b1] border border-blue-200 text-[10.5px] font-medium"
                                >
                                  {sub.name || sub}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                            <BookOpen size={11} />
                            <span>{topicCount}</span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right pr-4">
                          <div className="inline-flex items-center gap-1.5">
                            {liveHref && (
                              <Link
                                href={liveHref}
                                target="_blank"
                                title="View public class page"
                                className="p-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 rounded transition-colors"
                              >
                                <ExternalLink size={12} />
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => handleEdit(cls)}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-[#2271b1] hover:bg-[#135e96] text-white rounded text-[11px] font-medium cursor-pointer"
                            >
                              <Edit2 size={11} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setItemToDelete(cls);
                                setDeleteModalOpen(true);
                              }}
                              className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded cursor-pointer"
                              title="Delete Class"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-2.5 bg-[#f6f7f7] border-t border-slate-300 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page <strong>{page}</strong> of <strong>{pages}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 cursor-pointer"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                className="p-1 bg-white hover:bg-slate-100 disabled:opacity-40 rounded border border-slate-300 cursor-pointer"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        onSelect={handleMediaSelect}
      />

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete Class?"
        itemName={itemToDelete?.title}
        description="Are you sure you want to delete this class card? Topics will remain intact but unlinked from this class."
        confirmText="Yes, Delete"
      />
    </div>
  );
}

