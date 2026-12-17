'use client';

import React, { useMemo } from 'react';
import { formatRichMathContent } from '@/utils/mathContent';

/**
 * Renders question text, comprehension passages, options, and solutions with
 * full support for LaTeX math ($...$, $$...$$, \frac, \sqrt, superscripts)
 * and safe HTML tables/formatting.
 */
export default function MathRichContent({
  content,
  className = '',
  inline = false,
}) {
  const html = useMemo(() => formatRichMathContent(content), [content]);

  if (!html) return null;

  const Component = inline ? 'span' : 'div';

  return (
    <Component
      className={`mock-rich-content ${inline ? 'inline' : 'block'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

