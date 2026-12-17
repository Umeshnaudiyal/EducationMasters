/**
 * Smart Mock Test Question Parser & Word (.docx) Extractor
 * Handles:
 * - Reading Comprehension Passages & Direction blocks shared across multiple questions
 * - Mathematical LaTeX ($...$, \frac{}{}, \sqrt{}, ^{}, _{}) and Word OMML equations
 * - Embedded tables (Data Interpretation / Reasoning puzzles) & Word (.docx) images via JSZip
 * - Bilingual EN / HI questions, options, sections, and sub-sections
 */

const SECTION_RE = /^(?:#{1,3}\s*)?(?:section|subject|part)\s*(?:name)?\s*[:\-–]\s*(.+)$/i;
const SUB_SECTION_RE = /^(?:#{1,3}\s*)?(?:sub[\s_-]*section|topic|chapter)\s*(?:name)?\s*[:\-–]\s*(.+)$/i;
const PASSAGE_EN_RE = /^(?:#{1,3}\s*)?(?:passage|directions?|comprehension|instruction)(?:\s*\((?:q[\d\s\-–to]+|en|english)\))?\s*[:\-–]\s*(.*)$/i;
const PASSAGE_HI_RE = /^(?:#{1,3}\s*)?(?:passage\s*\((?:hi|hindi)\)|directions?\s*\((?:hi|hindi)\)|instruction\s*\((?:hi|hindi)\)|निर्देश|गद्यांश)\s*[:\-–]?\s*(.*)$/i;
const PASSAGE_END_RE = /^(?:---+|===+|\[\/?\s*end\s*(?:passage|direction)\s*\]|\[?\s*(?:clear|reset|end)\s*(?:passage|direction)\s*\]?|individual\s+questions?\s*[:]?)$/i;

const Q_START_RE = /^(?:Q\.?\s*(\d+)\s*[\.\):\-–]?|Question\s*(\d+)\s*[\.\):\-–]?|(\d+)\s*[\.\)])\s*(.*)$/i;
const Q_HI_RE = /^(?:Question\s*\((?:HI|Hindi)\)|Q\s*\((?:HI|Hindi)\)|HI|Hindi|प्रश्न)\s*[:\-–]\s*(.*)$/i;
const OPT_START_RE = /^(?:\(([A-Ea-e])\)|([A-Ea-e])[\.\)])\s*(.*)$/;
const ANS_RE = /^(?:Correct\s*(?:Answer|Option)|Answer|Ans\.?|Key|उत्तर)\s*[:\-–]\s*(.+)$/i;
const EXP_EN_RE = /^(?:Explanation|Solution|Sol\.?|Exp\.?)(?:\s*\((?:EN|English)\))?\s*[:\-–]\s*(.*)$/i;
const EXP_HI_RE = /^(?:Explanation\s*\((?:HI|Hindi)\)|Solution\s*\((?:HI|Hindi)\)|व्याख्या|हल)\s*[:\-–]\s*(.*)$/i;
const Q_IMG_RE = /^(?:Image|Question\s*Image|Figure|Diagram)\s*[:\-–]\s*(.+)$/i;
const EXP_IMG_RE = /^(?:Explanation\s*Image|Solution\s*Image)\s*[:\-–]\s*(.+)$/i;
const MARKS_RE = /^(?:Marks|Positive\s*Marks)\s*[:\-–]\s*([\d.]+)$/i;
const NEG_RE = /^(?:Negative(?:\s*Marks|\s*Marking)?)\s*[:\-–]\s*([\d.]+)$/i;

const OMML_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const DEVANAGARI_RE = /[\u0900-\u097F]/;

function firstLocalChild(el, localName) {
  if (!el || !el.childNodes) return null;
  for (let i = 0; i < el.childNodes.length; i++) {
    const child = el.childNodes[i];
    if (child.nodeType === 1 && (child.localName === localName || child.nodeName.endsWith(`:${localName}`))) {
      return child;
    }
  }
  return null;
}

function getAllLocalChildrenText(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.nodeValue || '';
  if (node.nodeType !== 1) return '';
  let text = '';
  for (let i = 0; i < node.childNodes.length; i++) {
    text += convertOmmlNodeToLatex(node.childNodes[i]);
  }
  return text;
}

/**
 * Converts a Microsoft Word OMML (<m:oMath>) XML subtree into LaTeX syntax
 */
export function convertOmmlNodeToLatex(node) {
  if (!node) return '';
  if (node.nodeType === 3) return node.nodeValue || '';
  if (node.nodeType !== 1) return '';

  const ln = node.localName || node.nodeName.split(':').pop();

  if (ln === 't') {
    return (node.textContent || '').replace(/−/g, '-');
  }
  if (ln === 'f') {
    const num = firstLocalChild(node, 'num');
    const den = firstLocalChild(node, 'den');
    return `\\frac{${getAllLocalChildrenText(num).trim()}}{${getAllLocalChildrenText(den).trim()}}`;
  }
  if (ln === 'rad') {
    const deg = firstLocalChild(node, 'deg');
    const base = firstLocalChild(node, 'e');
    const degTxt = getAllLocalChildrenText(deg).trim();
    const baseTxt = getAllLocalChildrenText(base).trim();
    return degTxt ? `\\sqrt[${degTxt}]{${baseTxt}}` : `\\sqrt{${baseTxt}}`;
  }
  if (ln === 'sSup') {
    const base = firstLocalChild(node, 'e');
    const sup = firstLocalChild(node, 'sup');
    return `{${getAllLocalChildrenText(base).trim()}}^{${getAllLocalChildrenText(sup).trim()}}`;
  }
  if (ln === 'sSub') {
    const base = firstLocalChild(node, 'e');
    const sub = firstLocalChild(node, 'sub');
    return `{${getAllLocalChildrenText(base).trim()}}_{${getAllLocalChildrenText(sub).trim()}}`;
  }
  if (ln === 'sSubSup') {
    const base = firstLocalChild(node, 'e');
    const sub = firstLocalChild(node, 'sub');
    const sup = firstLocalChild(node, 'sup');
    return `{${getAllLocalChildrenText(base).trim()}}_{${getAllLocalChildrenText(sub).trim()}}^{${getAllLocalChildrenText(sup).trim()}}`;
  }
  if (ln === 'd') {
    const dPr = firstLocalChild(node, 'dPr');
    let begChr = '(';
    let endChr = ')';
    if (dPr) {
      const begEl = firstLocalChild(dPr, 'begChr');
      const endEl = firstLocalChild(dPr, 'endChr');
      if (begEl?.getAttribute('m:val') || begEl?.getAttribute('val')) {
        begChr = begEl.getAttribute('m:val') || begEl.getAttribute('val');
      }
      if (endEl?.getAttribute('m:val') || endEl?.getAttribute('val')) {
        endChr = endEl.getAttribute('m:val') || endEl.getAttribute('val');
      }
    }
    const parts = [];
    for (let i = 0; i < node.childNodes.length; i++) {
      const ch = node.childNodes[i];
      if (ch.nodeType === 1 && (ch.localName === 'e' || ch.nodeName.endsWith(':e'))) {
        parts.push(getAllLocalChildrenText(ch).trim());
      }
    }
    return `\\left${begChr || '('}${parts.join(', ')}\\right${endChr || ')'}`;
  }
  if (ln === 'func') {
    const fName = firstLocalChild(node, 'fName');
    const base = firstLocalChild(node, 'e');
    const fnStr = getAllLocalChildrenText(fName).trim();
    const baseStr = getAllLocalChildrenText(base).trim();
    return `${fnStr} ${baseStr}`;
  }
  if (ln === 'nary') {
    const nPr = firstLocalChild(node, 'naryPr');
    let opSym = '\\sum';
    if (nPr) {
      const chrEl = firstLocalChild(nPr, 'chr');
      const val = chrEl?.getAttribute('m:val') || chrEl?.getAttribute('val');
      if (val === '∫') opSym = '\\int';
      else if (val === '∏') opSym = '\\prod';
    }
    const sub = getAllLocalChildrenText(firstLocalChild(node, 'sub')).trim();
    const sup = getAllLocalChildrenText(firstLocalChild(node, 'sup')).trim();
    const base = getAllLocalChildrenText(firstLocalChild(node, 'e')).trim();
    return `${opSym}${sub ? `_{${sub}}` : ''}${sup ? `^{${sup}}` : ''} ${base}`;
  }
  if (ln === 'bar') {
    const base = getAllLocalChildrenText(firstLocalChild(node, 'e')).trim();
    return `\\overline{${base}}`;
  }
  if (ln === 'acc') {
    const base = getAllLocalChildrenText(firstLocalChild(node, 'e')).trim();
    return `\\hat{${base}}`;
  }
  if (ln === 'm') {
    const rowStrings = [];
    for (let i = 0; i < node.childNodes.length; i++) {
      const ch = node.childNodes[i];
      if (ch.nodeType === 1 && (ch.localName === 'mr' || ch.nodeName.endsWith(':mr'))) {
        const cols = [];
        for (let c = 0; c < ch.childNodes.length; c++) {
          const cell = ch.childNodes[c];
          if (cell.nodeType === 1 && (cell.localName === 'e' || cell.nodeName.endsWith(':e'))) {
            cols.push(getAllLocalChildrenText(cell).trim());
          }
        }
        rowStrings.push(cols.join(' & '));
      }
    }
    return `\\begin{pmatrix}${rowStrings.join(' \\\\ ')}\\end{pmatrix}`;
  }

  return getAllLocalChildrenText(node);
}

function getMimeFromFilename(filename) {
  const lower = (filename || '').toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/jpeg';
}

function extractParagraphContent(pNode, relMap) {
  if (!pNode) return '';
  let buffer = '';

  const walk = (node) => {
    if (!node) return;
    if (node.nodeType === 3) {
      buffer += node.nodeValue || '';
      return;
    }
    if (node.nodeType !== 1) return;

    const ln = node.localName || node.nodeName.split(':').pop();

    // Word Equation
    if (ln === 'oMath' || node.namespaceURI === OMML_NS) {
      const tex = convertOmmlNodeToLatex(node).trim();
      if (tex) {
        buffer += `$${tex}$`;
      }
      return;
    }

    if (ln === 'oMathPara') {
      for (let i = 0; i < node.childNodes.length; i++) {
        walk(node.childNodes[i]);
      }
      return;
    }

    if (ln === 't' && node.namespaceURI === WORD_NS) {
      buffer += node.textContent || '';
      return;
    }
    if (ln === 'tab') {
      buffer += ' ';
      return;
    }
    if (ln === 'br' || ln === 'cr') {
      buffer += '\n';
      return;
    }

    // Embedded image reference (blip or imagedata)
    if (ln === 'blip' || ln === 'imagedata') {
      const rId =
        node.getAttribute('r:embed') ||
        node.getAttributeNS(REL_NS, 'embed') ||
        node.getAttribute('r:id') ||
        node.getAttributeNS(REL_NS, 'id');
      if (rId && relMap[rId]) {
        buffer += ` [[DOCX_IMG:${relMap[rId]}]] `;
      }
      return;
    }

    // Superscript / subscript in normal Word runs
    if (ln === 'r') {
      const rPr = firstLocalChild(node, 'rPr');
      const vertAlign = rPr ? firstLocalChild(rPr, 'vertAlign') : null;
      const alignVal = vertAlign?.getAttribute('w:val') || vertAlign?.getAttribute('val');
      const prevLen = buffer.length;
      for (let i = 0; i < node.childNodes.length; i++) {
        walk(node.childNodes[i]);
      }
      if (alignVal === 'superscript' || alignVal === 'subscript') {
        const inner = buffer.slice(prevLen);
        buffer = buffer.slice(0, prevLen);
        if (inner.trim()) {
          buffer += alignVal === 'superscript' ? `<sup>${inner}</sup>` : `<sub>${inner}</sub>`;
        }
      }
      return;
    }

    for (let i = 0; i < node.childNodes.length; i++) {
      walk(node.childNodes[i]);
    }
  };

  walk(pNode);
  return buffer.replace(/[ \t]+/g, ' ').trim();
}

function extractTableHtml(tblNode, relMap) {
  if (!tblNode) return '';
  const rows = [];
  for (let r = 0; r < tblNode.childNodes.length; r++) {
    const tr = tblNode.childNodes[r];
    if (tr.nodeType !== 1 || tr.localName !== 'tr') continue;
    const cells = [];
    for (let c = 0; c < tr.childNodes.length; c++) {
      const tc = tr.childNodes[c];
      if (tc.nodeType !== 1 || tc.localName !== 'tc') continue;
      const cellParagraphs = [];
      for (let p = 0; p < tc.childNodes.length; p++) {
        const child = tc.childNodes[p];
        if (child.nodeType === 1 && child.localName === 'p') {
          const line = extractParagraphContent(child, relMap);
          if (line) cellParagraphs.push(line);
        }
      }
      const tag = rows.length === 0 ? 'th' : 'td';
      cells.push(`<${tag}>${cellParagraphs.join('<br/>')}</${tag}>`);
    }
    if (cells.length > 0) {
      rows.push(`<tr>${cells.join('')}</tr>`);
    }
  }
  return rows.length > 0 ? `<table><tbody>${rows.join('')}</tbody></table>` : '';
}

/**
 * Extracts structured text (with LaTeX equations + HTML tables + embedded image tags)
 * and raw image files from a Word (.docx) ArrayBuffer.
 */
export async function parseDocxArrayBuffer(arrayBuffer) {
  const JSZip = (await import('jszip')).default;
  const zip = await JSZip.loadAsync(arrayBuffer);

  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid .docx file: missing word/document.xml');
  }

  const docXmlText = await docXmlFile.async('string');
  const parser = new window.DOMParser();
  const docXml = parser.parseFromString(docXmlText, 'application/xml');

  // Parse relationship targets so rIds map to word/media/* paths
  const relMap = {};
  const relsFile = zip.file('word/_rels/document.xml.rels');
  if (relsFile) {
    const relsText = await relsFile.async('string');
    const relsXml = parser.parseFromString(relsText, 'application/xml');
    const relNodes = relsXml.getElementsByTagName('Relationship');
    for (let i = 0; i < relNodes.length; i++) {
      const rel = relNodes[i];
      const id = rel.getAttribute('Id');
      let target = (rel.getAttribute('Target') || '').replace(/^\/+/, '');
      if (target && !target.startsWith('word/') && !target.startsWith('http')) {
        target = `word/${target}`;
      }
      if (id && target) relMap[id] = target;
    }
  }

  // Extract media assets inside word/media/
  const images = {};
  const mediaFiles = Object.keys(zip.files).filter(
    (name) => name.startsWith('word/media/') && !zip.files[name].dir
  );
  for (const mediaPath of mediaFiles) {
    const fileObj = zip.file(mediaPath);
    const uint8 = await fileObj.async('uint8array');
    const mimeType = getMimeFromFilename(mediaPath);
    const filename = mediaPath.split('/').pop() || 'diagram.png';
    const blob = new Blob([uint8], { type: mimeType });
    const dataUrl = await new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve(typeof fr.result === 'string' ? fr.result : '');
      fr.readAsDataURL(blob);
    });
    images[mediaPath] = {
      key: mediaPath,
      filename,
      mimeType,
      sizeBytes: uint8.byteLength,
      blob,
      dataUrl,
    };
  }

  // Walk w:body children in document order (paragraphs and tables)
  const body = docXml.getElementsByTagNameNS(WORD_NS, 'body')[0] || docXml.documentElement;
  const outputLines = [];

  for (let i = 0; i < body.childNodes.length; i++) {
    const child = body.childNodes[i];
    if (child.nodeType !== 1) continue;
    const ln = child.localName || child.nodeName.split(':').pop();
    if (ln === 'p') {
      const line = extractParagraphContent(child, relMap);
      outputLines.push(line);
    } else if (ln === 'tbl') {
      const htmlTable = extractTableHtml(child, relMap);
      if (htmlTable) outputLines.push(htmlTable);
    }
  }

  return {
    text: outputLines.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    images,
  };
}

/**
 * Splits inline single-line options like "(A) opt1 (B) opt2 (C) opt3 (D) opt4"
 */
function trySplitInlineOptions(line) {
  const inlineMatches = [...line.matchAll(/(?:^|\s)\(([A-Ea-e])\)\s+/g)];
  if (inlineMatches.length < 2) {
    const dotMatches = [...line.matchAll(/(?:^|\s)([A-Ea-e])[\.\)]\s+/g)];
    if (dotMatches.length < 2) return null;
    const items = [];
    for (let idx = 0; idx < dotMatches.length; idx++) {
      const start = dotMatches[idx].index + dotMatches[idx][0].length;
      const end = idx + 1 < dotMatches.length ? dotMatches[idx + 1].index : line.length;
      items.push({ key: dotMatches[idx][1].toUpperCase(), val: line.slice(start, end).trim() });
    }
    return items;
  }

  const items = [];
  for (let idx = 0; idx < inlineMatches.length; idx++) {
    const start = inlineMatches[idx].index + inlineMatches[idx][0].length;
    const end = idx + 1 < inlineMatches.length ? inlineMatches[idx + 1].index : line.length;
    items.push({ key: inlineMatches[idx][1].toUpperCase(), val: line.slice(start, end).trim() });
  }
  return items;
}

function parseAnswerKey(rawAns) {
  const upper = String(rawAns || '')
    .trim()
    .toUpperCase()
    .replace(/[\(\)\[\]\.]/g, ' ')
    .trim();
  const token = upper.match(/\b([A-E])\b/) || upper.match(/OPTION\s*([A-E])/) || upper.match(/^([1-5])$/);
  if (!token) return '';
  const ch = token[1];
  if (ch >= '1' && ch <= '5') {
    return String.fromCharCode(64 + Number(ch));
  }
  return ch;
}

function extractInlineImageMarker(str, imageUrlMap = {}) {
  let imgPath = '';
  const cleaned = String(str || '').replace(/\[\[DOCX_IMG:([^\]]+)\]\]/g, (_, ref) => {
    const trimmedRef = ref.trim();
    if (!imgPath) {
      imgPath = imageUrlMap[trimmedRef] || `[[DOCX_IMG:${trimmedRef}]]`;
    }
    return '';
  });
  return { text: cleaned.replace(/\s{2,}/g, ' ').trim(), image: imgPath };
}

/**
 * Parses pasted text (or Word-extracted text) containing sections, sub-sections,
 * shared reading passages / directions, LaTeX math, options, answers, explanations, and image markers.
 */
export function parseSmartQuestionText(rawText, defaults = {}, imageUrlMap = {}) {
  const {
    defaultSection = 'General',
    defaultSubSection = '',
    defaultMarks = 1,
    defaultNegative = 0.25,
  } = defaults;

  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');

  let currentSection = String(defaultSection || 'General').trim();
  let currentSubSection = String(defaultSubSection || '').trim();
  let stickyPassageEn = '';
  let stickyPassageHi = '';

  const questions = [];
  let currentQ = null;
  let activeField = null; // 'passageEn' | 'passageHi' | 'qEn' | 'qHi' | 'opt:A'..'opt:E' | 'expEn' | 'expHi'

  const sectionOrderMap = new Map();
  const subSectionOrderMaps = new Map();

  const getSectionOrder = (sec) => {
    const key = sec.toLowerCase();
    if (!sectionOrderMap.has(key)) {
      sectionOrderMap.set(key, sectionOrderMap.size + 1);
    }
    return sectionOrderMap.get(key);
  };

  const getSubSectionOrder = (sec, sub) => {
    if (!sub) return 1;
    const sKey = sec.toLowerCase();
    if (!subSectionOrderMaps.has(sKey)) subSectionOrderMaps.set(sKey, new Map());
    const subMap = subSectionOrderMaps.get(sKey);
    const key = sub.toLowerCase();
    if (!subMap.has(key)) subMap.set(key, subMap.size + 1);
    return subMap.get(key);
  };

  const finalizeQuestion = () => {
    if (!currentQ) return;
    if (!currentQ.question_text.en && !currentQ.question_text.hi) {
      currentQ = null;
      return;
    }

    const keys = ['A', 'B', 'C', 'D', ...(currentQ.optionsMap.E ? ['E'] : [])];
    const options = keys.map((k) => {
      const item = currentQ.optionsMap[k] || { en: '', hi: '', image: '' };
      return {
        key: k,
        en: item.en.trim() || item.hi.trim(),
        hi: item.hi.trim() || item.en.trim(),
        image: item.image || '',
      };
    });

    questions.push({
      section_name: currentQ.section_name,
      section_order: getSectionOrder(currentQ.section_name),
      sub_section_name: currentQ.sub_section_name,
      sub_section_order: getSubSectionOrder(currentQ.section_name, currentQ.sub_section_name),
      question_type: 'single_choice',
      positive_marks: currentQ.positive_marks,
      negative_marks: currentQ.negative_marks,
      instruction: {
        en: currentQ.instruction.en.trim(),
        hi: currentQ.instruction.hi.trim(),
      },
      question_text: {
        en: currentQ.question_text.en.trim() || currentQ.question_text.hi.trim(),
        hi: currentQ.question_text.hi.trim() || currentQ.question_text.en.trim(),
      },
      question_image: currentQ.question_image || '',
      options,
      correct_option: currentQ.correct_option || 'A',
      explanation: {
        en: currentQ.explanation.en.trim() || currentQ.explanation.hi.trim(),
        hi: currentQ.explanation.hi.trim() || currentQ.explanation.en.trim(),
        image: currentQ.explanation.image || '',
      },
    });
    currentQ = null;
  };

  const startNewQuestion = (initialEn = '') => {
    finalizeQuestion();
    const { text: cleanEn, image: inlineImg } = extractInlineImageMarker(initialEn, imageUrlMap);
    currentQ = {
      section_name: currentSection,
      sub_section_name: currentSubSection,
      positive_marks: Number(defaultMarks) || 1,
      negative_marks: Number(defaultNegative) >= 0 ? Number(defaultNegative) : 0.25,
      instruction: {
        en: stickyPassageEn,
        hi: stickyPassageHi,
      },
      question_text: {
        en: cleanEn,
        hi: '',
      },
      question_image: inlineImg,
      optionsMap: {
        A: { en: '', hi: '', image: '' },
        B: { en: '', hi: '', image: '' },
        C: { en: '', hi: '', image: '' },
        D: { en: '', hi: '', image: '' },
      },
      correct_option: 'A',
      explanation: {
        en: '',
        hi: '',
        image: '',
      },
    };
    activeField = 'qEn';
  };

  let wasPrevBlank = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      wasPrevBlank = true;
      // Blank line inside passage preserves paragraph break; also marks possible passage-to-question transition
      if (activeField === 'passageEn' && stickyPassageEn) stickyPassageEn += '\n';
      if (activeField === 'passageHi' && stickyPassageHi) stickyPassageHi += '\n';
      continue;
    }

    // Passage divider / clear marker
    if (PASSAGE_END_RE.test(line)) {
      finalizeQuestion();
      stickyPassageEn = '';
      stickyPassageHi = '';
      activeField = null;
      continue;
    }

    // Section directive
    const secMatch = line.match(SECTION_RE);
    if (secMatch) {
      finalizeQuestion();
      const rawSec = secMatch[1].trim();
      if (rawSec.includes('>')) {
        const [sPart, subPart] = rawSec.split('>').map((v) => v.trim());
        currentSection = sPart || currentSection;
        currentSubSection = subPart || '';
      } else {
        currentSection = rawSec || currentSection;
        currentSubSection = '';
      }
      stickyPassageEn = '';
      stickyPassageHi = '';
      activeField = null;
      continue;
    }

    // Sub-section directive
    const subMatch = line.match(SUB_SECTION_RE);
    if (subMatch) {
      finalizeQuestion();
      currentSubSection = subMatch[1].trim();
      activeField = null;
      continue;
    }

    // Hindi Passage directive
    const pHiMatch = line.match(PASSAGE_HI_RE);
    if (pHiMatch) {
      finalizeQuestion();
      stickyPassageHi = pHiMatch[1].trim();
      activeField = 'passageHi';
      continue;
    }

    // English / Generic Passage or Direction directive
    const pEnMatch = line.match(PASSAGE_EN_RE);
    if (pEnMatch) {
      finalizeQuestion();
      const rest = pEnMatch[1].trim();
      if (/^(?:none|clear|off)$/i.test(rest)) {
        stickyPassageEn = '';
        stickyPassageHi = '';
        activeField = null;
      } else {
        stickyPassageEn = rest;
        stickyPassageHi = '';
        activeField = 'passageEn';
      }
      continue;
    }

    // Per-question Marks / Negative
    const marksMatch = line.match(MARKS_RE);
    if (marksMatch && currentQ) {
      currentQ.positive_marks = Number(marksMatch[1]) || currentQ.positive_marks;
      continue;
    }
    const negMatch = line.match(NEG_RE);
    if (negMatch && currentQ) {
      currentQ.negative_marks = Number(negMatch[1]) || 0;
      continue;
    }

    // Explanation Image
    const expImgMatch = line.match(EXP_IMG_RE);
    if (expImgMatch && currentQ) {
      const { image, text } = extractInlineImageMarker(expImgMatch[1], imageUrlMap);
      currentQ.explanation.image = image || text;
      continue;
    }

    // Question Image
    const qImgMatch = line.match(Q_IMG_RE);
    if (qImgMatch && currentQ) {
      const { image, text } = extractInlineImageMarker(qImgMatch[1], imageUrlMap);
      currentQ.question_image = image || text;
      continue;
    }

    // Answer line
    const ansMatch = line.match(ANS_RE);
    if (ansMatch && currentQ) {
      const parsed = parseAnswerKey(ansMatch[1]);
      if (parsed) currentQ.correct_option = parsed;
      activeField = null;
      continue;
    }

    // Hindi Explanation
    const expHiMatch = line.match(EXP_HI_RE);
    if (expHiMatch && currentQ) {
      currentQ.explanation.hi = expHiMatch[1].trim();
      activeField = 'expHi';
      continue;
    }

    // English Explanation
    const expEnMatch = line.match(EXP_EN_RE);
    if (expEnMatch && currentQ) {
      currentQ.explanation.en = expEnMatch[1].trim();
      activeField = 'expEn';
      continue;
    }

    // Question Start line (Q1., Q.1, 1., Question 1:)
    const qMatch = line.match(Q_START_RE);
    if (qMatch) {
      const qNumVal = Number(qMatch[1] || qMatch[2] || qMatch[3]);
      const isExplicitQ = Boolean(qMatch[1] || qMatch[2]);
      const inPassageBody = activeField === 'passageEn' || activeField === 'passageHi';
      // Explicit "Q1." / "Question 1:" always starts a question; bare "1." only starts outside continuous passage clues (or after a blank line)
      if ((isExplicitQ || !inPassageBody || wasPrevBlank) && (isExplicitQ || qNumVal <= 300)) {
        wasPrevBlank = false;
        startNewQuestion(qMatch[4] || '');
        continue;
      }
    }

    wasPrevBlank = false;

    // Hindi translation of Question
    const qHiMatch = line.match(Q_HI_RE);
    if (qHiMatch && currentQ) {
      currentQ.question_text.hi = qHiMatch[1].trim();
      activeField = 'qHi';
      continue;
    }

    // Inline multi-options on a single line: "(A) foo  (B) bar  (C) baz  (D) qux"
    if (currentQ) {
      const inlineOpts = trySplitInlineOptions(line);
      if (inlineOpts) {
        inlineOpts.forEach(({ key, val }) => {
          const { text, image } = extractInlineImageMarker(val, imageUrlMap);
          if (!currentQ.optionsMap[key]) currentQ.optionsMap[key] = { en: '', hi: '', image: '' };
          currentQ.optionsMap[key].en = text;
          if (image) currentQ.optionsMap[key].image = image;
        });
        activeField = `opt:${inlineOpts[inlineOpts.length - 1].key}`;
        continue;
      }
    }

    // Single Option line
    const optMatch = line.match(OPT_START_RE);
    if (optMatch && currentQ) {
      const optKey = (optMatch[1] || optMatch[2]).toUpperCase();
      const rawOptVal = optMatch[3] || '';
      const { text, image } = extractInlineImageMarker(rawOptVal, imageUrlMap);
      if (!currentQ.optionsMap[optKey]) currentQ.optionsMap[optKey] = { en: '', hi: '', image: '' };

      // Check bilingual delimiter `/` inside option or Devanagari Hindi line
      if (DEVANAGARI_RE.test(text) && currentQ.optionsMap[optKey].en && !DEVANAGARI_RE.test(currentQ.optionsMap[optKey].en)) {
        currentQ.optionsMap[optKey].hi = text;
      } else {
        currentQ.optionsMap[optKey].en = text;
      }
      if (image) currentQ.optionsMap[optKey].image = image;
      activeField = `opt:${optKey}`;
      continue;
    }

    // Continuation lines
    if (activeField === 'passageEn') {
      const { text } = extractInlineImageMarker(line, imageUrlMap);
      stickyPassageEn = stickyPassageEn ? `${stickyPassageEn}\n${text}` : text;
      continue;
    }
    if (activeField === 'passageHi') {
      const { text } = extractInlineImageMarker(line, imageUrlMap);
      stickyPassageHi = stickyPassageHi ? `${stickyPassageHi}\n${text}` : text;
      continue;
    }

    if (currentQ) {
      const { text, image } = extractInlineImageMarker(line, imageUrlMap);
      if (image && !currentQ.question_image) {
        currentQ.question_image = image;
      }
      if (!text) continue;

      if (activeField === 'qEn') {
        if (DEVANAGARI_RE.test(text) && !DEVANAGARI_RE.test(currentQ.question_text.en)) {
          currentQ.question_text.hi = currentQ.question_text.hi
            ? `${currentQ.question_text.hi}\n${text}`
            : text;
          activeField = 'qHi';
        } else {
          currentQ.question_text.en = currentQ.question_text.en
            ? `${currentQ.question_text.en}\n${text}`
            : text;
        }
      } else if (activeField === 'qHi') {
        currentQ.question_text.hi = currentQ.question_text.hi
          ? `${currentQ.question_text.hi}\n${text}`
          : text;
      } else if (activeField && activeField.startsWith('opt:')) {
        const key = activeField.split(':')[1];
        if (DEVANAGARI_RE.test(text) && !DEVANAGARI_RE.test(currentQ.optionsMap[key].en)) {
          currentQ.optionsMap[key].hi = currentQ.optionsMap[key].hi
            ? `${currentQ.optionsMap[key].hi} ${text}`
            : text;
        } else {
          currentQ.optionsMap[key].en = currentQ.optionsMap[key].en
            ? `${currentQ.optionsMap[key].en} ${text}`
            : text;
        }
        if (image && !currentQ.optionsMap[key].image) {
          currentQ.optionsMap[key].image = image;
        }
      } else if (activeField === 'expEn') {
        currentQ.explanation.en = currentQ.explanation.en
          ? `${currentQ.explanation.en}\n${text}`
          : text;
      } else if (activeField === 'expHi') {
        currentQ.explanation.hi = currentQ.explanation.hi
          ? `${currentQ.explanation.hi}\n${text}`
          : text;
      }
    }
  }

  finalizeQuestion();

  // Summarize detected sections & sub-sections
  const secSummary = new Map();
  questions.forEach((q) => {
    const s = q.section_name || 'General';
    if (!secSummary.has(s)) {
      secSummary.set(s, { name: s, count: 0, subSections: new Set() });
    }
    const entry = secSummary.get(s);
    entry.count += 1;
    if (q.sub_section_name) entry.subSections.add(q.sub_section_name);
  });

  const detectedSections = Array.from(secSummary.values()).map((s) => ({
    name: s.name,
    count: s.count,
    subSections: Array.from(s.subSections),
  }));

  return {
    questions,
    detectedSections,
  };
}

export const SMART_PASTE_SAMPLE = `Section: Quantitative Aptitude
Sub-Section: Trigonometry

Q1. Simplify: $\\frac{(\\sin x - \\cos x)^2}{1 - \\sin x \\cos x}$
(A) $\\frac{1 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$
(B) $\\frac{1 + 2\\sin x\\cos x}{1 - \\sin x\\cos x}$
(C) $\\frac{2 - \\sin x\\cos x}{1 - \\sin x\\cos x}$
(D) $\\frac{3 - 2\\sin x\\cos x}{1 - \\sin x\\cos x}$
Answer: A
Explanation: $(\\sin x - \\cos x)^2 = \\sin^2 x + \\cos^2 x - 2\\sin x\\cos x = 1 - 2\\sin x\\cos x$.

Section: General Intelligence & Reasoning
Sub-Section: Direction Sense

Direction: Study the following information carefully and answer the questions given below:
Point P is 8m north of Point Q. Point R is 6m east of Point Q. Point S is 4m south of Point R.

Q2. What is the shortest distance between Point P and Point R?
(A) 10 m
(B) 12 m
(C) 14 m
(D) 8 m
Answer: A
Explanation: Shortest distance = $\\sqrt{8^2 + 6^2} = \\sqrt{64 + 36} = \\sqrt{100} = 10$ m.

Q3. In which direction is Point S with respect to Point P?
(A) South-West
(B) South-East
(C) North-East
(D) North-West
Answer: B
Explanation: Point R is East and South of P, and S is further South of R, hence South-East.
---`;

export const AI_PROMPT_TEMPLATE = `Convert these exam questions into clean plain text format with:
- "Section: <Section Name>" and "Sub-Section: <Sub-Section Name>" headers
- Shared "Direction:" or "Passage:" block BEFORE its group of questions, ending with "---" after the last question of that passage
- Wrap ALL mathematical formulas and fractions in $...$ LaTeX (e.g. $\\frac{a}{b}$, $\\sqrt{x}$, $x^2$)
- Number questions as Q1., Q2., ... and options as (A), (B), (C), (D)
- Include "Answer: A" and "Explanation: ..." after each question.`;
