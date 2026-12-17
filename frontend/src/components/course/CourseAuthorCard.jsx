'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
} from 'lucide-react';
import { resolveCourseAuthorProfile } from '@/utils/courseGuideConfig';

const SOCIAL_ICON_PATHS = {
  linkedin:
    'M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.262-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z',
  facebook:
    'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  instagram:
    'M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z',
  youtube:
    'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
};

function AuthorAvatar({ author, sizeClass = 'w-14 h-14 sm:w-[76px] sm:h-[76px]' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(author.avatarUrl && !imgFailed);

  const frame = (
    <div className="relative shrink-0 group/avatar">
      <div
        className={`${sizeClass} rounded-2xl bg-gradient-to-tr from-[#0b63b6] via-sky-500 to-emerald-500 p-[2.5px] shadow-sm transition-transform duration-300 group-hover/avatar:scale-[1.03]`}
      >
        <div className="w-full h-full rounded-[13.5px] bg-white overflow-hidden flex items-center justify-center">
          {showImage ? (
            <img
              src={author.avatarUrl}
              alt={author.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0b63b6] via-blue-700 to-indigo-800 text-white font-black text-lg sm:text-2xl tracking-tight flex items-center justify-center select-none">
              {author.initials}
            </div>
          )}
        </div>
      </div>

      <span
        className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-600 text-white border-2 border-white shadow-xs flex items-center justify-center"
        title={author.roleBadgeLabel}
      >
        <CheckCircle2 size={12} strokeWidth={2.5} />
      </span>
    </div>
  );

  if (!author.profileHref) return frame;

  return (
    <Link href={author.profileHref} title={`View ${author.name}'s profile`} className="inline-block">
      {frame}
    </Link>
  );
}

/**
 * Rich, responsive Editorial Author Profile card shown on public Course Hub pages.
 */
export default function CourseAuthorCard({ page, courseName = '', updatedLabel = '' }) {
  const [bioExpanded, setBioExpanded] = useState(false);
  const author = resolveCourseAuthorProfile(page, courseName);
  const visibleSocials = author.socials.filter((soc) => Boolean(SOCIAL_ICON_PATHS[soc.key]));
  const isLongBio = author.bio.length > 210;

  return (
    <section aria-label="Editorial Author Profile" className="pt-3 border-t border-slate-200">
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-white to-slate-50/70 shadow-xs overflow-hidden transition-shadow hover:shadow-sm">
        {/* Profile Body */}
        <div className="p-3.5 sm:p-5 grid grid-cols-[auto_1fr] gap-x-3.5 sm:gap-x-5 gap-y-2.5 items-start">
          <div className="sm:row-span-2">
            <AuthorAvatar key={author.avatarUrl || author.name} author={author} />
          </div>

          {/* Author Identity */}
          <div className="self-center sm:self-start min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {author.profileHref ? (
                <Link
                  href={author.profileHref}
                  className="text-base sm:text-lg font-extrabold text-slate-900 hover:text-[#0b63b6] transition-colors tracking-tight leading-snug"
                >
                  {author.name}
                </Link>
              ) : (
                <span className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight leading-snug">
                  {author.name}
                </span>
              )}

              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/90 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 size={11} />
                <span>{author.roleBadgeLabel}</span>
              </span>

              {author.nicename && (
                <span className="text-xs font-medium text-slate-400">
                  @{author.nicename}
                </span>
              )}
            </div>
          </div>

          {/* Bio, Credentials & Actions */}
          <div className="col-span-2 sm:col-span-1 min-w-0 space-y-3.5">
            <div>
              <p
                className={`text-[13.5px] sm:text-sm text-slate-600 leading-relaxed ${
                  !bioExpanded && isLongBio ? 'line-clamp-3' : ''
                }`}
              >
                {author.bio}
              </p>
              {isLongBio && (
                <button
                  type="button"
                  onClick={() => setBioExpanded((prev) => !prev)}
                  className="mt-1 text-xs font-bold text-[#0b63b6] hover:underline cursor-pointer"
                >
                  {bioExpanded ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>

            {Boolean(updatedLabel || visibleSocials.length > 0) && (
              <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                {/* Updated Date & Social Links */}
                <div className="flex flex-wrap items-center gap-2">
                  {updatedLabel && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100/90 border border-slate-200/80 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      <Calendar size={11} className="text-slate-500 shrink-0" />
                      <span>Updated {updatedLabel}</span>
                    </span>
                  )}

                  {visibleSocials.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 pl-0.5">
                      {visibleSocials.map((soc) => {
                        const path = SOCIAL_ICON_PATHS[soc.key];
                        return (
                          <a
                            key={soc.key}
                            href={soc.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={soc.label}
                            aria-label={soc.label}
                            className="w-7 h-7 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-500 hover:text-[#0b63b6] border border-slate-200/90 flex items-center justify-center transition-colors"
                          >
                            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                              <path d={path} />
                            </svg>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
