'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { BACKEND_URL } from '@/utils/api';
import { getAuthToken } from '@/utils/auth';
import { toast } from '@/context/ToastContext';

const EMPTY_PLAN = {
  name: '',
  price: 99,
  originalPrice: 299,
  durationType: 'lifetime',
  durationValue: 0,
  validityLabel: 'Lifetime Access',
  badge: 'LIFETIME PASS',
  description: '',
  featuresText:
    'Unlock all locked study topics & notes\nLifetime access with zero renewal fees\nInstant activation via Razorpay',
  isDefault: false,
  isActive: true,
  displayOrder: 1,
};

export default function TopicPlansManagerModal({
  isOpen,
  onClose,
  onPlansUpdated,
}) {
  const { data: session } = useSession();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_PLAN);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/topics/plans/admin`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setPlans(json.data);
        if (onPlansUpdated) onPlansUpdated(json.data);
      }
    } catch {
      toast.error('Failed to load topic plans');
    } finally {
      setLoading(false);
    }
  }, [session, onPlansUpdated]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const t = window.setTimeout(() => {
      loadPlans();
    }, 0);
    return () => window.clearTimeout(t);
  }, [isOpen, loadPlans]);

  if (!isOpen) return null;

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PLAN);
    setShowForm(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      name: p.name || '',
      price: Number(p.price ?? 99),
      originalPrice: Number(p.originalPrice ?? 0),
      durationType: p.durationType || 'lifetime',
      durationValue: Number(p.durationValue ?? 0),
      validityLabel: p.validityLabel || '',
      badge: p.badge || '',
      description: p.description || '',
      featuresText: Array.isArray(p.features) ? p.features.join('\n') : '',
      isDefault: Boolean(p.isDefault),
      isActive: p.isActive !== false,
      displayOrder: Number(p.displayOrder ?? 0),
    });
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Plan name is required');
      return;
    }
    setSaving(true);
    try {
      const token = getAuthToken(session);
      const payload = {
        name: form.name.trim(),
        price: Number(form.price) || 0,
        originalPrice: Number(form.originalPrice) || 0,
        durationType: form.durationType,
        durationValue:
          form.durationType === 'lifetime' ? 0 : Math.max(1, Number(form.durationValue) || 1),
        validityLabel: form.validityLabel.trim(),
        badge: form.badge.trim(),
        description: form.description.trim(),
        features: form.featuresText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        isDefault: Boolean(form.isDefault),
        isActive: Boolean(form.isActive),
        displayOrder: Number(form.displayOrder) || 0,
      };

      const url = editingId
        ? `${BACKEND_URL}/apis/v1/topics/plans/admin/${editingId}`
        : `${BACKEND_URL}/apis/v1/topics/plans/admin`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Failed to save topic plan');
      }
      toast.success(editingId ? 'Topic plan updated' : 'Topic plan created');
      setShowForm(false);
      await loadPlans();
    } catch (err) {
      toast.error(err?.message || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this topic plan?')) return;
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/topics/plans/admin/${id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error(json?.message || 'Delete failed');
      toast.success('Topic plan deleted');
      await loadPlans();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete plan');
    }
  };

  const handleSetDefault = async (plan) => {
    try {
      const token = getAuthToken(session);
      const res = await fetch(`${BACKEND_URL}/apis/v1/topics/plans/admin/${plan._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ isDefault: true, isActive: true }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) throw new Error('Update failed');
      toast.success(`"${plan.name}" set as default plan`);
      await loadPlans();
    } catch (err) {
      toast.error(err?.message || 'Failed to update default plan');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-3">
      <div className="w-full max-w-3xl max-h-[90vh] bg-white rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles size={16} className="text-amber-500" />
              Topic Unlock Plans &amp; Pricing
            </h2>
            <p className="text-xs text-slate-500">
              Manage pricing &amp; validity for locked topic sections (Default: ₹99 Lifetime Access).
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!showForm ? (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold cursor-pointer"
              >
                <Plus size={14} /> Add Plan
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {showForm ? (
            <form onSubmit={handleSave} className="space-y-3.5 border border-slate-200 rounded-xl p-4 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingId ? 'Edit Topic Plan' : 'Create New Topic Plan'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Plan Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Lifetime Topic Notes Pass"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Badge Tag</label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                    placeholder="e.g. LIFETIME PASS"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Price (INR ₹) *</label>
                  <input
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Original MRP (INR ₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.originalPrice}
                    onChange={(e) => setForm((p) => ({ ...p, originalPrice: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Validity Type</label>
                  <select
                    value={form.durationType}
                    onChange={(e) => {
                      const dt = e.target.value;
                      setForm((p) => ({
                        ...p,
                        durationType: dt,
                        durationValue: dt === 'lifetime' ? 0 : Math.max(1, p.durationValue || 1),
                        validityLabel:
                          dt === 'lifetime'
                            ? 'Lifetime Access'
                            : `${Math.max(1, p.durationValue || 1)} ${dt}`,
                      }));
                    }}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                  >
                    <option value="lifetime">Lifetime</option>
                    <option value="days">Days</option>
                    <option value="months">Months</option>
                    <option value="years">Years</option>
                  </select>
                </div>
                {form.durationType !== 'lifetime' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Duration ({form.durationType})
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.durationValue}
                      onChange={(e) => setForm((p) => ({ ...p, durationValue: Number(e.target.value) }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Validity Label</label>
                    <input
                      type="text"
                      value={form.validityLabel}
                      onChange={(e) => setForm((p) => ({ ...p, validityLabel: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Features (One per line)
                </label>
                <textarea
                  rows={3}
                  value={form.featuresText}
                  onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2271b1]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
                  />
                  Set as Default Plan
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                  />
                  Active
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2271b1] hover:bg-[#135e96] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? <Loader2 size={13} className="animate-spin" /> : null}
                  {editingId ? 'Save Changes' : 'Create Plan'}
                </button>
              </div>
            </form>
          ) : loading ? (
            <div className="py-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin text-[#2271b1]" />
              Loading plans...
            </div>
          ) : (
            <div className="space-y-3">
              {plans.map((p) => (
                <div
                  key={p._id}
                  className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    p.isDefault ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{p.name}</span>
                      {p.badge ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                          {p.badge}
                        </span>
                      ) : null}
                      {p.isDefault ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          <CheckCircle2 size={10} /> Default
                        </span>
                      ) : null}
                      {!p.isActive ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">
                          Inactive
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-extrabold text-[#00896b]">₹{p.price}</span>
                      {p.originalPrice > p.price ? (
                        <span className="text-xs text-slate-400 line-through">₹{p.originalPrice}</span>
                      ) : null}
                      <span className="text-xs font-semibold text-slate-600">
                        • {p.validityLabel || p.durationType}
                      </span>
                    </div>
                    {p.description ? (
                      <p className="text-xs text-slate-600">{p.description}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!p.isDefault ? (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(p)}
                        className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-[11px] font-bold text-amber-800 cursor-pointer"
                      >
                        Set Default
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                      title="Edit plan"
                    >
                      <Edit3 size={14} />
                    </button>
                    {!p.isDefault ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(p._id)}
                        className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                        title="Delete plan"
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

