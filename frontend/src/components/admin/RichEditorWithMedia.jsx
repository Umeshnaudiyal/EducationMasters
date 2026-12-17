'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import JoditEditorWrapper from '@/components/admin/JoditEditorWrapper';

/**
 * Reusable TinyMCE rich editor with an integrated WordPress-style "Add Media" bar
 * AND TinyMCE toolbar file-picker integration bound strictly to this editor instance.
 */
export default function RichEditorWithMedia({
  label = '',
  placementBadge = '',
  hint = '',
  value = '',
  onChange,
  height = 320,
  placeholder = 'Start typing...',
  accentClass = 'text-[#2271b1]',
  badgeClass = 'bg-blue-50 text-blue-700 border-blue-200',
  onRequestMedia,
}) {
  const editorInstanceRef = useRef(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const onRequestMediaRef = useRef(onRequestMedia);

  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
    onRequestMediaRef.current = onRequestMedia;
  }, [value, onChange, onRequestMedia]);

  const editorConfig = useMemo(
    () => ({
      setup: (editor) => {
        editorInstanceRef.current = editor;
      },
    }),
    []
  );

  const handleOpenMediaBar = () => {
    if (!onRequestMediaRef.current) return;
    onRequestMediaRef.current({
      mode: 'insert_html',
      insertHtml: (imgHtml) => {
        const ed = editorInstanceRef.current;
        if (ed && !ed.isDestroyed) {
          ed.focus();
          ed.insertContent(imgHtml);
          const nextHtml = ed.getContent();
          onChangeRef.current?.(nextHtml);
        } else {
          const prev = valueRef.current || '';
          onChangeRef.current?.(prev ? `${prev}${imgHtml}` : imgHtml);
        }
      },
    });
  };

  const hasRequestMedia = Boolean(onRequestMedia);
  const handleMediaPick = useMemo(
    () =>
      hasRequestMedia
        ? (callback) => {
            onRequestMediaRef.current?.({
              mode: 'picker_callback',
              pickerCallback: callback,
            });
          }
        : null,
    [hasRequestMedia]
  );

  return (
    <div className="space-y-1.5">
      {(label || placementBadge || hint) && (
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {label && <label className="text-xs font-bold text-slate-800">{label}</label>}
            {placementBadge && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeClass}`}
              >
                {placementBadge}
              </span>
            )}
          </div>
          {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
        </div>
      )}

      <div className="w-full border border-slate-300 rounded-lg overflow-hidden shadow-2xs">
        <div className="bg-[#f6f7f7] border-b border-slate-300 px-3 py-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleOpenMediaBar}
            className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded text-xs font-medium shadow-2xs transition-colors cursor-pointer"
          >
            <ImageIcon size={13} className={accentClass} />
            <span>Add Media</span>
          </button>
          <span className="text-[11px] text-slate-500 font-normal hidden sm:inline">
            Add Media or use the editor Image button to insert from Media Library
          </span>
        </div>

        <div className="p-0.5 bg-white">
          <JoditEditorWrapper
            value={value}
            onChange={onChange}
            height={height}
            config={editorConfig}
            onMediaPick={handleMediaPick}
            placeholder={placeholder}
          />
        </div>
      </div>
    </div>
  );
}
