'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BACKEND_URL } from '@/utils/api';
import { getAuthToken } from '@/utils/auth';
import { getImageUrl } from '@/utils/image';

const PAGE_LIMIT = 15;

/**
 * Searchable multi-select dropdown for picking curated Institutes inside the Course Guide Admin workspace.
 */
export default function CourseInstituteSelector({
  selectedInstitutes = [],
  onChange = () => {},
  courseName = '',
  compactSidebar = false,
}) {
  const { data: session } = useSession();
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [options, setOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const selectedIds = new Set(
    (Array.isArray(selectedInstitutes) ? selectedInstitutes : []).map((inst) =>
      String(inst?._id || inst || '')
    )
  );

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  // Auto-focus search input when opening
  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => searchInputRef.current?.focus?.(), 60);
    }
  }, [isOpen]);

  // Debounce search text
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const fetchInstitutes = useCallback(
    async ({ targetPage = 1, append = false, queryStr = '' } = {}) => {
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);

        const params = new URLSearchParams({
          status: 'publish',
          page: String(targetPage),
          limit: String(PAGE_LIMIT),
          sortBy: 'latest',
        });
        if (queryStr) params.set('search', queryStr);

        const token = getAuthToken(session);
        const res = await fetch(`${BACKEND_URL}/apis/v1/institutes?${params.toString()}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        });
        const json = await res.json();
        if (json?.success && Array.isArray(json.data)) {
          setOptions((prev) => {
            if (!append) return json.data;
            const seen = new Set(prev.map((p) => String(p._id)));
            return [...prev, ...json.data.filter((d) => !seen.has(String(d._id)))];
          });
          setPage(targetPage);
          const total = Number(json.total ?? json.count ?? json.data.length);
          const pages = Number(json.pages || Math.ceil(total / PAGE_LIMIT) || 1);
          setTotalCount(total);
          setTotalPages(pages);
        } else if (!append) {
          setOptions([]);
        }
      } catch (err) {
        console.error('Failed to search institutes:', err);
        if (!append) setOptions([]);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [session]
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = window.setTimeout(() => {
      fetchInstitutes({ targetPage: 1, append: false, queryStr: debouncedSearch });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOpen, debouncedSearch, fetchInstitutes]);

  const toggleInstitute = (inst) => {
    if (!inst?._id) return;
    const idStr = String(inst._id);
    const list = Array.isArray(selectedInstitutes) ? selectedInstitutes : [];
    if (selectedIds.has(idStr)) {
      onChange(list.filter((item) => String(item?._id || item) !== idStr));
    } else {
      onChange([...list, inst]);
    }
  };

  const removeInstitute = (idStr) => {
    const list = Array.isArray(selectedInstitutes) ? selectedInstitutes : [];
    onChange(list.filter((item) => String(item?._id || item) !== String(idStr)));
  };

  const moveInstitute = (idx, dir) => {
    const list = [...(Array.isArray(selectedInstitutes) ? selectedInstitutes : [])];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    onChange(list);
  };

  return (
    <div className="rounded-xl border border-blue-200/80 bg-blue-50/35 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <Building2 size={15} className="text-[#0b63b6]" />
            <span>
              Curated {courseName || 'Course'} Institutes ({selectedInstitutes.length} selected)
            </span>
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Search &amp; pick coaching institutes to feature on this Institutes tab (leave empty to auto-match by course name).
          </p>
        </div>

        {selectedInstitutes.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Dropdown Trigger & Searchable Panel */}
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          className={`w-full rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition ${
            isOpen
              ? 'border-[#0b63b6] bg-white ring-2 ring-[#0b63b6]/15'
              : 'border-slate-300 bg-white hover:border-blue-300'
          }`}
        >
          <span className="inline-flex items-center gap-2 text-slate-700">
            <Search size={14} className="text-[#0b63b6]" />
            <span>
              {selectedInstitutes.length > 0
                ? `${selectedInstitutes.length} institute(s) selected — click to search or add more`
                : 'Search and select institutes to display on this tab...'}
            </span>
          </span>
          <ChevronDown
            size={15}
            className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-[#0b63b6]' : ''}`}
          />
        </button>

        {isOpen && (
          <div className="absolute left-0 right-0 z-40 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            {/* Search Input Inside Dropdown */}
            <div className="p-2.5 border-b border-slate-100 bg-slate-50/80 flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Type institute name, city, locality, or phone..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-8 text-xs font-medium text-slate-900 outline-none focus:border-[#0b63b6]"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Clear institute search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg bg-[#0b63b6] hover:bg-[#095195] px-3 py-2 text-xs font-bold text-white cursor-pointer transition shrink-0"
              >
                Done
              </button>
            </div>

            {/* Results List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
                  <Loader2 size={15} className="animate-spin text-[#0b63b6]" />
                  <span>Searching institutes...</span>
                </div>
              ) : options.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No published institutes matched &ldquo;{searchInput}&rdquo;.
                </div>
              ) : (
                options.map((inst) => {
                  const idStr = String(inst._id);
                  const checked = selectedIds.has(idStr);
                  const thumb = getImageUrl(inst.cover || inst.logo, '/university-building.png');
                  const loc = [inst.locality, inst.city, inst.state?.name].filter(Boolean).join(', ');

                  return (
                    <button
                      key={idStr}
                      type="button"
                      onClick={() => toggleInstitute(inst)}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center gap-3 transition cursor-pointer ${
                        checked ? 'bg-blue-50/75' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                          checked
                            ? 'bg-[#0b63b6] border-[#0b63b6] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check size={11} strokeWidth={3} />}
                      </span>

                      <img
                        src={thumb}
                        alt={inst.name}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fb) {
                            e.currentTarget.dataset.fb = '1';
                            e.currentTarget.src = '/university-building.png';
                          }
                        }}
                      />

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{inst.name}</div>
                        <div className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                          <MapPin size={10} className="shrink-0 text-slate-400" />
                          <span>{loc || 'Verified Coaching Institute'}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer / Load More */}
            <div className="px-3.5 py-2 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-500">
              <span>
                Showing {options.length} of {totalCount} published institutes
              </span>
              {page < totalPages && (
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() =>
                    fetchInstitutes({
                      targetPage: page + 1,
                      append: true,
                      queryStr: debouncedSearch,
                    })
                  }
                  className="font-bold text-[#0b63b6] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {loadingMore ? 'Loading...' : 'Load More'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selected Institutes List */}
      {selectedInstitutes.length > 0 && (
        <div
          className={
            compactSidebar
              ? 'space-y-2 max-h-[340px] overflow-y-auto pr-0.5'
              : 'grid gap-2 sm:grid-cols-2'
          }
        >
          {selectedInstitutes.map((inst, idx) => {
            const idStr = String(inst?._id || inst || idx);
            const name = inst?.name || `Institute (${idStr.slice(-6)})`;
            const loc = [inst?.city || inst?.locality, inst?.state?.name].filter(Boolean).join(', ');
            const thumb = getImageUrl(inst?.cover || inst?.logo, '/university-building.png');

            return (
              <div
                key={idStr}
                className="rounded-xl border border-blue-200/80 bg-white px-3 py-2 shadow-2xs flex items-center gap-2.5"
              >
                <span className="w-5 h-5 rounded-md bg-blue-50 text-[#0b63b6] text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                  {idx + 1}
                </span>
                <img
                  src={thumb}
                  alt={name}
                  className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fb) {
                      e.currentTarget.dataset.fb = '1';
                      e.currentTarget.src = '/university-building.png';
                    }
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{name}</div>
                  {loc && <div className="text-[10.5px] text-slate-500 truncate">{loc}</div>}
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveInstitute(idx, -1)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === selectedInstitutes.length - 1}
                    onClick={() => moveInstitute(idx, 1)}
                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeInstitute(idStr)}
                    className="p-1 text-rose-400 hover:text-rose-600 cursor-pointer"
                    title="Remove Institute"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
