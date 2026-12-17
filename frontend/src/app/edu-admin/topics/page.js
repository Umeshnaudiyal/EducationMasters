'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ExternalLink, Lock, Unlock, Sparkles } from 'lucide-react';
import TaxonomyManager from '@/components/admin/TaxonomyManager';
import TopicPlansManagerModal from '@/components/admin/TopicPlansManagerModal';
import { BACKEND_URL } from '@/utils/api';

const extractClassIds = (formData) => {
  const seen = new Set();
  const out = [];
  const rawList = Array.isArray(formData.study_classes) ? formData.study_classes : [];
  for (const item of rawList) {
    const id = item && typeof item === 'object' ? String(item._id || item.id || '') : String(item || '');
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  const primaryId =
    formData.study_class && typeof formData.study_class === 'object'
      ? String(formData.study_class._id || formData.study_class.id || '')
      : String(formData.study_class || '');
  if (primaryId && !seen.has(primaryId)) {
    seen.add(primaryId);
    out.unshift(primaryId);
  }
  return out;
};

export default function TopicsAdminPage() {
  const [subjects, setSubjects] = useState([]);
  const [classesList, setClassesList] = useState([]);
  const [topicPlans, setTopicPlans] = useState([]);
  const [plansModalOpen, setPlansModalOpen] = useState(false);

  useEffect(() => {
    const fetchTaxonomies = async () => {
      try {
        const [subRes, clsRes, planRes] = await Promise.all([
          fetch(`${BACKEND_URL}/apis/v1/subjects?limit=200`),
          fetch(`${BACKEND_URL}/apis/v1/classes?limit=500`),
          fetch(`${BACKEND_URL}/apis/v1/topics/plans`),
        ]);
        const [subData, clsData, planData] = await Promise.all([
          subRes.json(),
          clsRes.json(),
          planRes.json(),
        ]);
        if (subData.success) setSubjects(subData.data || []);
        if (clsData.success) setClassesList(clsData.data || []);
        if (planData.success) setTopicPlans(planData.data || []);
      } catch (err) {
        console.error('Failed to load subjects/classes/plans for topics:', err);
      }
    };
    fetchTaxonomies();
  }, []);

  const defaultPlan = topicPlans.find((p) => p.isDefault) || topicPlans[0] || null;

  return (
    <>
    <TaxonomyManager
      title="Topics"
      singularTitle="Topic"
      apiEndpoint="/apis/v1/topics"
      headerActions={
        <button
          type="button"
          onClick={() => setPlansModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold transition-colors cursor-pointer"
        >
          <Sparkles size={13} className="text-amber-600" />
          <span>
            Topic Plans ({defaultPlan ? `₹${defaultPlan.price} Default` : '₹99 Lifetime'})
          </span>
        </button>
      }
      initialFormData={{
        subject: '',
        study_class: '',
        study_classes: [],
        order: 0,
        is_locked: false,
        topic_plan: '',
      }}
      columns={[
        {
          header: 'Order',
          render: (item) => (
            <span className="inline-flex items-center justify-center min-w-[28px] px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 tabular-nums">
              #{Number(item.order) || 0}
            </span>
          ),
        },
        {
          header: 'Access',
          render: (item) =>
            item.is_locked ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <Lock size={11} />
                ₹{item.topic_plan?.price ?? defaultPlan?.price ?? 99}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Unlock size={11} />
                Free
              </span>
            ),
        },
        {
          header: 'Subject',
          render: (item) => (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-[#2271b1] border border-blue-200">
              {item.subject?.name || item.subject_name || '—'}
            </span>
          ),
        },
        {
          header: 'Classes',
          render: (item) => {
            const list = Array.isArray(item.study_classes) && item.study_classes.length > 0
              ? item.study_classes
              : item.study_class
                ? [item.study_class]
                : [];
            if (list.length === 0) {
              return <span className="text-slate-400">—</span>;
            }
            return (
              <div className="flex flex-wrap gap-1 max-w-[180px]">
                {list.map((c) => (
                  <span
                    key={c._id || c}
                    className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"
                  >
                    {c.title || item.study_class_name || 'Class'}
                  </span>
                ))}
              </div>
            );
          },
        },
      ]}
      customFields={({ formData, setFormData, handleChange }) => {
        const selectedSubjectId =
          formData.subject && typeof formData.subject === 'object'
            ? String(formData.subject._id || '')
            : String(formData.subject || '');

        const selectedClassIds = extractClassIds(formData);
        const matchingClasses = selectedSubjectId
          ? classesList.filter((cls) =>
              Array.isArray(cls.subjects) &&
              cls.subjects.some((s) => String(s._id || s) === selectedSubjectId)
            )
          : classesList;
        const visibleClasses = matchingClasses.length > 0 ? matchingClasses : classesList;

        const selectedSubjectObj = subjects.find((s) => String(s._id) === selectedSubjectId);
        const primaryClassObj = classesList.find((c) => String(c._id) === selectedClassIds[0]);
        const previewUrl =
          selectedSubjectObj?.slug && formData.slug
            ? primaryClassObj?.slug
              ? `/${selectedSubjectObj.slug}/${primaryClassObj.slug}/topic/${formData.slug}`
              : `/${selectedSubjectObj.slug}/topic/${formData.slug}`
            : null;

        const toggleClassId = (cid) => {
          const idStr = String(cid);
          const next = selectedClassIds.includes(idStr)
            ? selectedClassIds.filter((x) => x !== idStr)
            : [...selectedClassIds, idStr];
          setFormData((prev) => ({
            ...prev,
            study_classes: next,
            study_class: next[0] || '',
          }));
        };

        return (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
              <select
                value={selectedSubjectId}
                onChange={(e) => handleChange('subject', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1] outline-hidden text-slate-800"
              >
                <option value="">Select Subject</option>
                {subjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Classes ({selectedClassIds.length} selected)
                </label>
                {selectedClassIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, study_classes: [], study_class: '' }))
                    }
                    className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="max-h-36 overflow-y-auto bg-white border border-slate-300 rounded p-1.5 space-y-1">
                {visibleClasses.length === 0 ? (
                  <p className="text-[11px] text-slate-400 p-1.5 text-center">
                    No classes created yet. Add one in MCQ&apos;s Taxonomy &rarr; Classes.
                  </p>
                ) : (
                  visibleClasses.map((cls) => {
                    const checked = selectedClassIds.includes(String(cls._id));
                    return (
                      <label
                        key={cls._id}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded hover:bg-emerald-50/60 text-xs cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleClassId(cls._id)}
                            className="rounded border-slate-300 text-emerald-600 shrink-0"
                          />
                          <span className="truncate font-medium text-slate-700">{cls.title}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">{cls.slug}</span>
                      </label>
                    );
                  })
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Assign this topic to one or more Classes under the selected subject.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Topic Display Order
              </label>
              <input
                type="number"
                value={formData.order ?? 0}
                onChange={(e) => handleChange('order', Number(e.target.value) || 0)}
                className="w-32 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Lower numbers appear first in the subject sidebar (e.g. 1, 2, 3...).
              </p>
            </div>

            {/* Section Lock & Plan Assignment */}
            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 space-y-2.5">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <div>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Lock size={13} className="text-amber-600" />
                    Lock This Topic Section
                  </span>
                  <span className="text-[11px] text-slate-500 block mt-0.5">
                    Require students to unlock via plan payment (default ₹99 Lifetime) before viewing notes &amp; MCQs.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(formData.is_locked)}
                  onChange={(e) => handleChange('is_locked', e.target.checked)}
                  className="h-4 w-4 accent-amber-600 shrink-0"
                />
              </label>

              {formData.is_locked ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Assigned Unlock Plan
                  </label>
                  <select
                    value={
                      formData.topic_plan && typeof formData.topic_plan === 'object'
                        ? String(formData.topic_plan._id || '')
                        : String(formData.topic_plan || '')
                    }
                    onChange={(e) => handleChange('topic_plan', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:border-[#2271b1] outline-hidden text-slate-800"
                  >
                    <option value="">
                      Use Default Plan ({defaultPlan ? `${defaultPlan.name} — ₹${defaultPlan.price}` : '₹99 Lifetime Access'})
                    </option>
                    {topicPlans.map((pl) => (
                      <option key={pl._id} value={pl._id}>
                        {pl.name} — ₹{pl.price} ({pl.validityLabel || pl.durationType})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>

            {previewUrl && (
              <div className="p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase font-bold text-blue-700 block">
                    Live Topic Study URL
                  </span>
                  <code className="text-[11px] font-mono text-slate-700 truncate block">
                    {previewUrl}
                  </code>
                </div>
                <Link
                  href={previewUrl}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 rounded text-[11px] font-semibold shrink-0"
                >
                  <ExternalLink size={11} />
                  <span>Open</span>
                </Link>
              </div>
            )}
          </div>
        );
      }}
    />

    <TopicPlansManagerModal
      isOpen={plansModalOpen}
      onClose={() => setPlansModalOpen(false)}
      onPlansUpdated={(nextPlans) => setTopicPlans(nextPlans.filter((p) => p.isActive !== false))}
    />
    </>
  );
}

