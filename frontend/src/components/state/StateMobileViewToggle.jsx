'use client';

import React from 'react';
import { LayoutList, LayoutGrid } from 'lucide-react';

/**
 * Mobile-only List / Grid view toggle pill bar (hidden on sm+ desktop).
 */
export default function StateMobileViewToggle({ view = 'list', onChange }) {
  return (
    <div
      className="inline-flex sm:hidden items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200/80 gap-0.5 shrink-0"
      role="group"
      aria-label="Mobile view switcher"
    >
      <button
        type="button"
        onClick={() => onChange?.('list')}
        aria-pressed={view === 'list'}
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
          view === 'list'
            ? 'bg-white text-[#0b63b6] shadow-2xs'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <LayoutList size={12} />
        <span>List</span>
      </button>
      <button
        type="button"
        onClick={() => onChange?.('grid')}
        aria-pressed={view === 'grid'}
        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold transition-all cursor-pointer ${
          view === 'grid'
            ? 'bg-white text-[#0b63b6] shadow-2xs'
            : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <LayoutGrid size={12} />
        <span>Grid</span>
      </button>
    </div>
  );
}

