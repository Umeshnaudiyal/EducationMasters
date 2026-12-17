/**
 * Safe Math (LaTeX/TeX) & Rich HTML Renderer for Mock Tests
 * - Renders $...$, $$...$$, \(...\), \[...\], and common bare TeX formulas (\frac, \sqrt, ^{}, _{})
 *   into crisp typographic HTML without external runtime/CDN failure points.
 * - Preserves safe HTML formatting & Data Interpretation tables while stripping XSS vectors.
 */

const TEX_SYMBOLS = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  vartheta: 'ϑ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  varpi: 'ϖ',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  varphi: 'ϕ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Upsilon: 'Υ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
  times: '×',
  div: '÷',
  cdot: '·',
  pm: '±',
  mp: '∓',
  ast: '∗',
  star: '⋆',
  circ: '°',
  degree: '°',
  bullet: '•',
  leq: '≤',
  le: '≤',
  geq: '≥',
  ge: '≥',
  neq: '≠',
  ne: '≠',
  approx: '≈',
  equiv: '≡',
  cong: '≅',
  sim: '∼',
  propto: '∝',
  infty: '∞',
  partial: '∂',
  nabla: '∇',
  sum: '∑',
  prod: '∏',
  int: '∫',
  iint: '∬',
  oint: '∮',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  leftrightarrow: '↔',
  Rightarrow: '⇒',
  Leftarrow: '⇐',
  Leftrightarrow: '⇔',
  mapsto: '↦',
  uparrow: '↑',
  downarrow: '↓',
  in: '∈',
  notin: '∉',
  ni: '∋',
  subset: '⊂',
  subseteq: '⊆',
  supset: '⊃',
  supseteq: '⊇',
  cup: '∪',
  cap: '∩',
  emptyset: '∅',
  varnothing: '∅',
  forall: '∀',
  exists: '∃',
  nexists: '∄',
  neg: '¬',
  land: '∧',
  lor: '∨',
  therefore: '∴',
  because: '∵',
  angle: '∠',
  measuredangle: '∡',
  triangle: '△',
  square: '□',
  perp: '⊥',
  parallel: '∥',
  prime: '′',
  ldots: '…',
  cdots: '⋯',
  vdots: '⋮',
  ddots: '⋱',
  quad: ' ',
  qquad: '  ',
  rupee: '₹',
  percent: '%',
  lt: '<',
  gt: '>',
};

const TEX_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'log',
  'ln',
  'lg',
  'exp',
  'lim',
  'sup',
  'inf',
  'max',
  'min',
  'arg',
  'det',
  'gcd',
  'lcm',
  'mod',
  'bmod',
  'pmod',
  'deg',
  'dim',
  'ker',
  'Pr',
]);

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Read a brace-enclosed group { ... } or single token starting at pos.
 * Returns { content, nextPos }
 */
function readTexArg(src, startPos) {
  let i = startPos;
  while (i < src.length && /\s/.test(src[i])) i++;
  if (i >= src.length) return { content: '', nextPos: i };

  if (src[i] === '{') {
    let depth = 1;
    i++;
    const contentStart = i;
    while (i < src.length && depth > 0) {
      if (src[i] === '\\' && i + 1 < src.length) {
        i += 2;
        continue;
      }
      if (src[i] === '{') depth++;
      else if (src[i] === '}') depth--;
      i++;
    }
    const contentEnd = depth === 0 ? i - 1 : i;
    return { content: src.slice(contentStart, contentEnd), nextPos: i };
  }

  // Command as single arg e.g. \frac \pi 2
  if (src[i] === '\\') {
    let j = i + 1;
    while (j < src.length && /[a-zA-Z]/.test(src[j])) j++;
    if (j === i + 1 && j < src.length) j++;
    return { content: src.slice(i, j), nextPos: j };
  }

  return { content: src[i], nextPos: i + 1 };
}

/**
 * Compiles a TeX math expression (without outer $...$) into crisp HTML
 */
export function renderLatexToHtml(texInput) {
  const src = String(texInput || '').trim();
  if (!src) return '';

  let i = 0;
  let out = '';

  const parseSegment = (str) => renderLatexToHtml(str);

  while (i < src.length) {
    const ch = src[i];

    // Escaped command / symbol
    if (ch === '\\') {
      i++;
      if (i >= src.length) break;

      // Single non-letter escapes like \{ \} \, \; \: \! \% \\
      if (!/[a-zA-Z]/.test(src[i])) {
        const esc = src[i];
        i++;
        if (esc === '\\') {
          out += '<br/>';
        } else if (esc === ',' || esc === ':' || esc === ';') {
          out += '&thinsp;';
        } else if (esc === '!') {
          // negative thin space ignored in HTML
        } else if (esc === ' ') {
          out += '&nbsp;';
        } else {
          out += escapeHtmlText(esc);
        }
        continue;
      }

      let cmdEnd = i;
      while (cmdEnd < src.length && /[a-zA-Z]/.test(src[cmdEnd])) cmdEnd++;
      const cmd = src.slice(i, cmdEnd);
      i = cmdEnd;

      // Skip optional \left / \right delimiter keywords while keeping following bracket
      if (cmd === 'left' || cmd === 'right' || cmd === 'big' || cmd === 'Big' || cmd === 'bigg' || cmd === 'Bigg') {
        while (i < src.length && /\s/.test(src[i])) i++;
        if (src[i] === '.') {
          i++;
        }
        continue;
      }

      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac' || cmd === 'cfrac') {
        const numArg = readTexArg(src, i);
        const denArg = readTexArg(src, numArg.nextPos);
        i = denArg.nextPos;
        out += `<span class="math-frac"><span class="math-num">${parseSegment(numArg.content)}</span><span class="math-den">${parseSegment(denArg.content)}</span></span>`;
        continue;
      }

      if (cmd === 'binom') {
        const topArg = readTexArg(src, i);
        const botArg = readTexArg(src, topArg.nextPos);
        i = botArg.nextPos;
        out += `<span class="math-paren">(</span><span class="math-frac math-binom"><span class="math-num">${parseSegment(topArg.content)}</span><span class="math-den">${parseSegment(botArg.content)}</span></span><span class="math-paren">)</span>`;
        continue;
      }

      if (cmd === 'sqrt') {
        // Check optional [n] root index
        let rootIdxHtml = '';
        let peek = i;
        while (peek < src.length && /\s/.test(src[peek])) peek++;
        if (src[peek] === '[') {
          const closeIdx = src.indexOf(']', peek + 1);
          if (closeIdx > peek) {
            rootIdxHtml = `<sup class="math-root-idx">${parseSegment(src.slice(peek + 1, closeIdx))}</sup>`;
            i = closeIdx + 1;
          }
        }
        const bodyArg = readTexArg(src, i);
        i = bodyArg.nextPos;
        out += `<span class="math-sqrt">${rootIdxHtml}<span class="math-sqrt-sign">&radic;</span><span class="math-sqrt-body">${parseSegment(bodyArg.content)}</span></span>`;
        continue;
      }

      if (cmd === 'overline' || cmd === 'bar' || cmd === 'hat' || cmd === 'vec') {
        const innerArg = readTexArg(src, i);
        i = innerArg.nextPos;
        if (cmd === 'overline' || cmd === 'bar') {
          out += `<span class="math-overline">${parseSegment(innerArg.content)}</span>`;
        } else if (cmd === 'vec') {
          out += `<span class="math-accent"><span class="math-accent-mark">&rarr;</span><span>${parseSegment(innerArg.content)}</span></span>`;
        } else {
          out += `<span class="math-accent"><span class="math-accent-mark">&circ;</span><span>${parseSegment(innerArg.content)}</span></span>`;
        }
        continue;
      }

      if (cmd === 'text' || cmd === 'textrm' || cmd === 'mathrm' || cmd === 'operatorname') {
        const innerArg = readTexArg(src, i);
        i = innerArg.nextPos;
        out += `<span class="math-rm">${escapeHtmlText(innerArg.content)}</span>`;
        continue;
      }

      if (cmd === 'mathbf' || cmd === 'textbf' || cmd === 'boldsymbol') {
        const innerArg = readTexArg(src, i);
        i = innerArg.nextPos;
        out += `<strong class="math-bf">${parseSegment(innerArg.content)}</strong>`;
        continue;
      }

      if (cmd === 'mathbb') {
        const innerArg = readTexArg(src, i);
        i = innerArg.nextPos;
        out += `<span class="math-bb">${escapeHtmlText(innerArg.content)}</span>`;
        continue;
      }

      if (cmd === 'begin') {
        const envArg = readTexArg(src, i);
        i = envArg.nextPos;
        const envName = envArg.content.trim();
        const endMarker = `\\end{${envName}}`;
        const endPos = src.indexOf(endMarker, i);
        if (endPos >= 0) {
          const innerMatrix = src.slice(i, endPos);
          i = endPos + endMarker.length;
          const rows = innerMatrix.split(/\\\\/).map((row) =>
            row
              .split('&')
              .map((cell) => `<td>${parseSegment(cell)}</td>`)
              .join('')
          );
          const wrapClass = envName.includes('pmatrix')
            ? 'math-matrix math-pmatrix'
            : envName.includes('bmatrix')
              ? 'math-matrix math-bmatrix'
              : envName.includes('vmatrix')
                ? 'math-matrix math-vmatrix'
                : 'math-matrix';
          out += `<span class="${wrapClass}"><table><tbody>${rows.map((r) => `<tr>${r}</tr>`).join('')}</tbody></table></span>`;
          continue;
        }
      }

      if (TEX_FUNCTIONS.has(cmd)) {
        out += `<span class="math-fn">${cmd}</span>`;
        // Insert narrow space if next char is letter/digit
        if (i < src.length && /[a-zA-Z0-9\\]/.test(src[i])) {
          out += ' ';
        }
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(TEX_SYMBOLS, cmd)) {
        out += `<span class="math-sym">${TEX_SYMBOLS[cmd]}</span>`;
        continue;
      }

      // Unknown command fallback: render readable identifier
      out += `<span class="math-rm">${escapeHtmlText(cmd)}</span>`;
      continue;
    }

    // Superscript ^
    if (ch === '^') {
      const supArg = readTexArg(src, i + 1);
      i = supArg.nextPos;
      if (supArg.content.trim() === '\\circ') {
        out += '&deg;';
      } else {
        out += `<sup class="math-sup">${parseSegment(supArg.content)}</sup>`;
      }
      continue;
    }

    // Subscript _
    if (ch === '_') {
      const subArg = readTexArg(src, i + 1);
      i = subArg.nextPos;
      out += `<sub class="math-sub">${parseSegment(subArg.content)}</sub>`;
      continue;
    }

    // Standalone brace group { ... }
    if (ch === '{') {
      const grp = readTexArg(src, i);
      i = grp.nextPos;
      out += parseSegment(grp.content);
      continue;
    }

    // Operators and punctuation spacing
    if (ch === '+' || ch === '=' || ch === '<' || ch === '>' || ch === '-') {
      out += `<span class="math-op">${ch === '-' ? '−' : escapeHtmlText(ch)}</span>`;
      i++;
      continue;
    }

    if (ch === '*') {
      out += '<span class="math-op">×</span>';
      i++;
      continue;
    }

    // Variables (Latin letters italicized in math mode unless inside digits)
    if (/[a-zA-Z]/.test(ch)) {
      let j = i;
      while (j < src.length && /[a-zA-Z]/.test(src[j])) j++;
      const word = src.slice(i, j);
      i = j;
      if (TEX_FUNCTIONS.has(word)) {
        out += `<span class="math-fn">${word}</span> `;
      } else {
        out += `<var class="math-var">${word}</var>`;
      }
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      out += `<span class="math-num-lit">${src.slice(i, j)}</span>`;
      i = j;
      continue;
    }

    out += escapeHtmlText(ch);
    i++;
  }

  return out;
}

/**
 * Checks whether an inline $...$ segment is genuine math vs currency (e.g. "$49 and $99")
 */
function isLikelyInlineMath(segment) {
  const s = segment.trim();
  if (!s) return false;
  // Purely numeric + currency prose like "49 and it costs " is NOT math
  if (/^\d[\d,.]*\s+[a-zA-Z]{2,}/.test(s)) return false;
  // Trailing comma/period before closing quote/prose
  if (/^\d[\d,.]*$/.test(s)) return false;
  return true;
}

/**
 * Converts text containing $...$, $$...$$, \(...\), \[...\], or bare \frac/\sqrt commands into HTML
 */
function transformPlainSegmentWithMath(segment, preserveNewlines = true) {
  if (!segment) return '';

  // Tokenize explicit math delimiters first: $$...$$, \[...\], \(...\), $...$
  const tokenRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)[^\n$]+?(?<!\s)\$)/g;
  let result = '';
  let lastIdx = 0;

  const processBareText = (plain) => {
    if (!plain) return '';
    // Also auto-detect un-delimited LaTeX commands like \frac{...}{...} or \sqrt{...}
    const bareTexRegex = /\\(?:d?frac|tfrac|cfrac|sqrt|binom|overline)(?:\s*\[[^\]]*\])?(?:\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\})+/g;
    let bareOut = '';
    let bareLast = 0;
    let m;
    while ((m = bareTexRegex.exec(plain)) !== null) {
      if (m.index > bareLast) {
        let before = escapeHtmlText(plain.slice(bareLast, m.index));
        if (preserveNewlines) before = before.replace(/\r?\n/g, '<br/>');
        bareOut += before;
      }
      bareOut += `<span class="math-inline math-expr">${renderLatexToHtml(m[0])}</span>`;
      bareLast = m.index + m[0].length;
    }
    if (bareLast < plain.length) {
      let rest = escapeHtmlText(plain.slice(bareLast));
      if (preserveNewlines) rest = rest.replace(/\r?\n/g, '<br/>');
      bareOut += rest;
    }
    return bareOut;
  };

  let match;
  while ((match = tokenRegex.exec(segment)) !== null) {
    if (match.index > lastIdx) {
      result += processBareText(segment.slice(lastIdx, match.index));
    }

    const token = match[0];
    if (token.startsWith('$$') && token.endsWith('$$')) {
      const inner = token.slice(2, -2);
      result += `<div class="math-block math-expr">${renderLatexToHtml(inner)}</div>`;
    } else if (token.startsWith('\\[') && token.endsWith('\\]')) {
      const inner = token.slice(2, -2);
      result += `<div class="math-block math-expr">${renderLatexToHtml(inner)}</div>`;
    } else if (token.startsWith('\\(') && token.endsWith('\\)')) {
      const inner = token.slice(2, -2);
      result += `<span class="math-inline math-expr">${renderLatexToHtml(inner)}</span>`;
    } else if (token.startsWith('$') && token.endsWith('$')) {
      const inner = token.slice(1, -1);
      if (isLikelyInlineMath(inner)) {
        result += `<span class="math-inline math-expr">${renderLatexToHtml(inner)}</span>`;
      } else {
        result += escapeHtmlText(token);
      }
    }

    lastIdx = match.index + token.length;
  }

  if (lastIdx < segment.length) {
    result += processBareText(segment.slice(lastIdx));
  }

  return result;
}

const ALLOWED_HTML_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'sub',
  'sup',
  'span',
  'div',
  'blockquote',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'img',
  'h3',
  'h4',
  'h5',
  'hr',
  'math',
  'mrow',
  'mfrac',
  'msup',
  'msub',
  'msqrt',
  'mroot',
  'mi',
  'mn',
  'mo',
  'mtext',
]);

function sanitizeTagAttributes(tagName, attrStr) {
  if (!attrStr) return '';
  if (tagName === 'img') {
    const srcMatch = attrStr.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const altMatch = attrStr.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const rawSrc = (srcMatch?.[1] || srcMatch?.[2] || srcMatch?.[3] || '').trim();
    if (!rawSrc || /^javascript:/i.test(rawSrc) || /^data:text\/html/i.test(rawSrc)) {
      return '';
    }
    const safeAlt = escapeHtmlAttr(altMatch?.[1] || altMatch?.[2] || 'Question figure');
    return ` src="${escapeHtmlAttr(rawSrc)}" alt="${safeAlt}" class="max-h-64 max-w-full rounded border border-slate-200 my-1.5 object-contain"`;
  }
  if (tagName === 'td' || tagName === 'th') {
    const attrs = [];
    const colspan = attrStr.match(/\bcolspan\s*=\s*["']?(\d+)/i);
    const rowspan = attrStr.match(/\browspan\s*=\s*["']?(\d+)/i);
    if (colspan) attrs.push(`colspan="${colspan[1]}"`);
    if (rowspan) attrs.push(`rowspan="${rowspan[1]}"`);
    return attrs.length > 0 ? ` ${attrs.join(' ')}` : '';
  }
  return '';
}

/**
 * Formats any MockTest question / passage / option / explanation string into safe HTML
 * supporting both LaTeX formulas and safe HTML tags (tables, sub/sup, bold, lists, images).
 */
export function formatRichMathContent(input) {
  if (input === null || input === undefined) return '';
  const str = String(input).trim();
  if (!str) return '';

  // Remove dangerous blocks if present
  const withoutScripts = str
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '');

  // Check if string contains recognized HTML markup tags (distinguishes HTML `<p>`, `<sup>`, `<table>` from math `<` comparisons like `x < 5`)
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let hasRealHtmlTags = false;
  let testMatch;
  while ((testMatch = tagRegex.exec(withoutScripts)) !== null) {
    if (ALLOWED_HTML_TAGS.has(testMatch[1].toLowerCase())) {
      hasRealHtmlTags = true;
      break;
    }
  }

  if (!hasRealHtmlTags) {
    return transformPlainSegmentWithMath(withoutScripts, true);
  }

  // Split around recognized HTML tags while transforming text runs with math renderer
  tagRegex.lastIndex = 0;
  let result = '';
  let lastIdx = 0;
  let m;
  let insideBlockHtml = false;

  while ((m = tagRegex.exec(withoutScripts)) !== null) {
    const rawTag = m[0];
    const tagName = m[1].toLowerCase();
    const attrs = m[2] || '';
    const isClosing = rawTag.startsWith('</');

    if (!ALLOWED_HTML_TAGS.has(tagName)) {
      // Treat unknown tag sequence literally (or as math `<`)
      continue;
    }

    if (m.index > lastIdx) {
      result += transformPlainSegmentWithMath(withoutScripts.slice(lastIdx, m.index), !insideBlockHtml);
    }

    if (tagName === 'table' || tagName === 'ul' || tagName === 'ol') {
      insideBlockHtml = !isClosing;
    }

    if (isClosing) {
      result += `</${tagName}>`;
    } else {
      const selfClosing = rawTag.endsWith('/>') || tagName === 'br' || tagName === 'hr' || tagName === 'img';
      const safeAttrs = sanitizeTagAttributes(tagName, attrs);
      if (tagName === 'img' && !safeAttrs) {
        // drop unsafe img
      } else {
        result += `<${tagName}${safeAttrs}${selfClosing ? ' /' : ''}>`;
      }
    }

    lastIdx = m.index + rawTag.length;
  }

  if (lastIdx < withoutScripts.length) {
    result += transformPlainSegmentWithMath(withoutScripts.slice(lastIdx), !insideBlockHtml);
  }

  return result;
}

/**
 * Helper for plain text summary snippets (admin question list, search previews)
 */
export function summarizeMathText(input) {
  if (!input) return '';
  return String(input)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\$\$?/g, '')
    .replace(/\\\(|\\\)|\\\[|\\\]/g, '')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^{}]+)\}/g, '√($1)')
    .replace(/\s+/g, ' ')
    .trim();
}

