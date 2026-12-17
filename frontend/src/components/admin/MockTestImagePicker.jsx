'use client';

import React, { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import {
  Image as ImageIcon,
  Upload,
  FolderOpen,
  X,
  Loader2,
  ClipboardPaste,
} from 'lucide-react';
import { getAuthToken } from '@/utils/auth';
import { getImageUrl } from '@/utils/image';
import { validateImageFile, MAX_IMAGE_SIZE_KB, IMAGE_ACCEPT_ATTRIBUTE } from '@/utils/imageValidation';
import { resolveMediaItemUrl } from '@/utils/tinymceMedia';
import { BACKEND_URL } from '@/utils/api';
import { toast } from '@/context/ToastContext';
import MediaLibraryModal from './MediaLibraryModal';

/**
 * Reusable Question / Option / Explanation Image Picker for Mock Tests.
 * Supports:
 * 1) Selecting or uploading via MediaLibraryModal
 * 2) Direct file upload or Ctrl+V screenshot paste straight to /apis/v1/media/upload
 * 3) Direct image URL entry with live thumbnail preview
 */
export default function MockTestImagePicker({
  value = '',
  onChange,
  label = 'Image (Optional)',
  compact = false,
  placeholder = 'Paste image URL or upload / Ctrl+V screenshot...',
}) {
  const { data: session } = useSession();
  const fileInputRef = useRef(null);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const uploadSingleFile = async (file) => {
    if (!file) return;
    const validation = validateImageFile(file, { maxSizeKB: MAX_IMAGE_SIZE_KB });
    if (!validation.isValid) {
      toast.error(validation.error || `Image must be <= ${MAX_IMAGE_SIZE_KB} KB.`);
      return;
    }

    try {
      setUploading(true);
      const token = getAuthToken(session);
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch(`${BACKEND_URL}/apis/v1/media/upload`, {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.data) {
        const uploadedUrl = resolveMediaItemUrl(data.data) || data.data.file || '';
        onChange(uploadedUrl);
        toast.success('Image uploaded successfully!');
      } else {
        toast.error(data.message || 'Image upload failed.');
      }
    } catch (err) {
      console.error('Direct image upload error:', err);
      toast.error('Network error uploading image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePaste = async (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type && item.type.startsWith('image/')) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          const ext = (blob.type.split('/')[1] || 'png').replace('svg+xml', 'svg');
          const namedFile = new File([blob], `mock-q-${Date.now()}.${ext}`, { type: blob.type });
          await uploadSingleFile(namedFile);
        }
        return;
      }
    }
  };

  const resolvedPreview = value ? getImageUrl(value) : '';

  if (compact) {
    return (
      <div className="space-y-1.5" onPaste={handlePaste}>
        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_ACCEPT_ATTRIBUTE}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadSingleFile(f);
          }}
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-[10.5px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
            title="Upload diagram image (max 200 KB) or paste screenshot"
          >
            {uploading ? <Loader2 size={11} className="animate-spin" /> : <Upload size={11} />}
            <span>{value ? 'Replace Img' : '+ Image'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMediaModalOpen(true)}
            className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-[10.5px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            title="Choose from Media Library"
          >
            <FolderOpen size={11} />
            <span>Library</span>
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="p-1 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
              title="Remove image"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {value && (
          <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-lg">
            <img
              src={resolvedPreview}
              alt="Option preview"
              className="h-12 w-16 object-contain rounded border border-slate-100 bg-slate-50 shrink-0"
            />
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="flex-1 min-w-0 text-[10.5px] text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200"
              placeholder="Image URL"
            />
          </div>
        )}

        <MediaLibraryModal
          isOpen={mediaModalOpen}
          onClose={() => setMediaModalOpen(false)}
          targetType="featured"
          onSelect={(mediaItem) => {
            const url = resolveMediaItemUrl(mediaItem);
            if (url) onChange(url);
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="p-3 bg-slate-50/80 border border-slate-200 rounded-xl space-y-2"
      onPaste={handlePaste}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="font-bold text-slate-700 text-xs flex items-center gap-1.5">
          <ImageIcon size={13} className="text-[#2271b1]" />
          <span>{label}</span>
        </label>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept={IMAGE_ACCEPT_ATTRIBUTE}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadSingleFile(f);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 bg-[#2271b1] hover:bg-[#135e96] text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMediaModalOpen(true)}
            className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <FolderOpen size={12} />
            <span>Media Library</span>
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <X size={12} />
              <span>Remove</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <ClipboardPaste
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2271b1]"
          />
        </div>
      </div>

      {value && (
        <div className="pt-1 flex items-center gap-3">
          <img
            src={resolvedPreview}
            alt={label}
            className="max-h-32 w-auto max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1"
          />
          <p className="text-[10.5px] text-slate-500">
            Tip: Focus this box and press <kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Ctrl+V</kbd> anytime to upload a copied screenshot (max {MAX_IMAGE_SIZE_KB} KB).
          </p>
        </div>
      )}

      <MediaLibraryModal
        isOpen={mediaModalOpen}
        onClose={() => setMediaModalOpen(false)}
        targetType="featured"
        onSelect={(mediaItem) => {
          const url = resolveMediaItemUrl(mediaItem);
          if (url) onChange(url);
        }}
      />
    </div>
  );
}

