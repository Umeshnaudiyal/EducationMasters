/**
 * High-Performance Question Redundancy & Duplicate Detection Algorithm
 *
 * Features:
 * 1. Pre-filtering via Exact Normalized Hash Map + In-Memory Inverted Token Index.
 * 2. 92% combined similarity threshold: 70% weight on Question Content + 30% weight on Options.
 * 3. Options are normalized and sorted so rearranging choices (A <-> B) does not bypass detection.
 * 4. Catches both DB duplicates and intra-batch duplicates within the same Excel sheet.
 */

export const DEFAULT_DUPLICATE_THRESHOLD = 0.92;

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'in', 'of', 'to', 'for', 'with', 'by', 'as',
  'what', 'when', 'where', 'who', 'how', 'why', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
  'too', 'very', 'can', 'will', 'just', 'should', 'now', 'निम्नलिखित', 'में', 'से', 'कौन', 'का',
  'की', 'के', 'है', 'हैं', 'था', 'थे', 'थी', 'को', 'पर', 'और', 'या', 'एक', 'यह', 'वह', 'किया',
]);

const HTML_ENTITY_MAP = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: '-',
  mdash: '-',
};

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&([a-z]+);/gi, (full, name) => HTML_ENTITY_MAP[name.toLowerCase()] ?? ' ')
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ' ';
    });
}

function escapeRegex(str = '') {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Clean & normalize text: decode HTML entities, strip HTML tags, normalize Unicode, strip punctuation
 */
export function normalizeText(str = '') {
  if (!str) return '';
  return decodeHtmlEntities(String(str))
    .normalize('NFC')
    .replace(/<[^>]*>/g, ' ') // Strip HTML tags
    .replace(/[^\w\s\u0900-\u097F]/gi, ' ') // Keep alphanumeric and Devanagari Unicode characters
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract meaningful word tokens (length >= 2, excluding stop words)
 */
export function extractTokens(str = '') {
  const normalized = normalizeText(str);
  if (!normalized) return [];
  const words = normalized.split(' ');
  const tokens = [];
  for (const w of words) {
    if (w.length >= 2 && !STOP_WORDS.has(w)) {
      tokens.push(w);
    }
  }
  return tokens;
}

/**
 * Generate character bigrams for Dice's similarity coefficient
 */
function getBigrams(str) {
  const bigrams = new Map();
  for (let i = 0; i < str.length - 1; i++) {
    const bigram = str.substring(i, i + 2);
    bigrams.set(bigram, (bigrams.get(bigram) || 0) + 1);
  }
  return bigrams;
}

/**
 * Dice's Bigram Coefficient similarity (0.0 to 1.0)
 * Fast O(N) calculation, resilient to word ordering and minor typos
 */
export function diceSimilarity(str1 = '', str2 = '') {
  const s1 = normalizeText(str1);
  const s2 = normalizeText(str2);

  if (s1 === s2) return s1 ? 1.0 : 0.0;
  if (!s1 || !s2) return 0.0;
  if (s1.length < 2 || s2.length < 2) return s1 === s2 ? 1.0 : 0.0;

  const bg1 = getBigrams(s1);
  const bg2 = getBigrams(s2);

  let intersection = 0;
  for (const [bigram, count1] of bg1.entries()) {
    if (bg2.has(bigram)) {
      intersection += Math.min(count1, bg2.get(bigram));
    }
  }

  const total = (s1.length - 1) + (s2.length - 1);
  return total > 0 ? (2.0 * intersection) / total : 0.0;
}

/**
 * Options similarity: sorts normalized options and compares them
 */
export function optionsSimilarity(opts1 = [], opts2 = []) {
  if (!opts1.length || !opts2.length) return 0.5; // neutral if missing

  const cleanOpts1 = opts1.map((o) => normalizeText(typeof o === 'string' ? o : o.text || '')).filter(Boolean).sort();
  const cleanOpts2 = opts2.map((o) => normalizeText(typeof o === 'string' ? o : o.text || '')).filter(Boolean).sort();

  const joined1 = cleanOpts1.join(' | ');
  const joined2 = cleanOpts2.join(' | ');

  return diceSimilarity(joined1, joined2);
}

/**
 * In-Memory Inverted Index for fast duplicate detection across existing & batch questions
 */
export class QuestionDuplicateIndex {
  constructor() {
    this.questions = []; // { id, sqlId, content, normalized, tokens, tokenSet, options }
    this.invertedIndex = new Map(); // token -> Set of question indices
    this.normalizedMap = new Map(); // normalizedContent -> Set of question indices
  }

  /**
   * Bulk index existing database questions
   */
  buildIndex(rawQuestions = []) {
    this.questions = [];
    this.invertedIndex.clear();
    this.normalizedMap.clear();

    for (let i = 0; i < rawQuestions.length; i++) {
      this.addQuestion(rawQuestions[i]);
    }
  }

  /**
   * Add a single question to index (used for existing DB + newly imported in batch)
   */
  addQuestion(q) {
    const idx = this.questions.length;
    const content = q.content || '';
    const normalized = normalizeText(content);
    const tokens = extractTokens(content);
    const tokenSet = new Set(tokens);

    const doc = {
      id: q._id || q.id,
      sqlId: q.sql_id || null,
      content,
      normalized,
      tokens,
      tokenSet,
      options: q.options || [],
    };

    this.questions.push(doc);

    if (normalized) {
      if (!this.normalizedMap.has(normalized)) {
        this.normalizedMap.set(normalized, new Set());
      }
      this.normalizedMap.get(normalized).add(idx);
    }

    for (const t of tokenSet) {
      if (!this.invertedIndex.has(t)) {
        this.invertedIndex.set(t, new Set());
      }
      this.invertedIndex.get(t).add(idx);
    }

    return doc;
  }

  /**
   * Check incoming question for duplicates against all indexed questions
   * @param {string} content - Question text
   * @param {Array} options - Options list [{ text: '...' }]
   * @param {number} threshold - Similarity threshold (default: 0.92 = 92% to prevent false positives)
   * @returns {Object|null} duplicate report or null
   */
  findDuplicate(content = '', options = [], threshold = DEFAULT_DUPLICATE_THRESHOLD) {
    const normalizedInput = normalizeText(content);
    if (!normalizedInput) return null;

    const uniqueTokens = Array.from(new Set(extractTokens(content)));
    const exactIndices = this.normalizedMap.get(normalizedInput);

    // Collect candidate indices: exact normalized matches first, then inverted token index
    const candidateIndexSet = new Set();
    if (exactIndices) {
      for (const idx of exactIndices) {
        candidateIndexSet.add(idx);
      }
    }

    if (uniqueTokens.length > 0) {
      const candidateScoreMap = new Map();
      for (const t of uniqueTokens) {
        const matchedIndices = this.invertedIndex.get(t);
        if (matchedIndices) {
          for (const idx of matchedIndices) {
            candidateScoreMap.set(idx, (candidateScoreMap.get(idx) || 0) + 1);
          }
        }
      }

      const minSharedTokens = Math.max(1, Math.floor(uniqueTokens.length * 0.45));
      const tokenCandidates = [];
      for (const [idx, sharedCount] of candidateScoreMap.entries()) {
        if (sharedCount >= minSharedTokens && !candidateIndexSet.has(idx)) {
          tokenCandidates.push({ idx, sharedCount });
        }
      }

      tokenCandidates.sort((a, b) => b.sharedCount - a.sharedCount);
      for (const { idx } of tokenCandidates.slice(0, 25)) {
        candidateIndexSet.add(idx);
      }
    }

    if (!candidateIndexSet.size) return null;

    const hasHindi1 = /[\u0900-\u097F]/.test(content);
    let bestMatch = null;
    let highestScore = 0;

    for (const idx of candidateIndexSet) {
      const target = this.questions[idx];

      // Cross-language questions can NEVER be duplicates
      const hasHindi2 = /[\u0900-\u097F]/.test(target.content);
      if (hasHindi1 !== hasHindi2) continue;

      // For short questions (< 4 unique tokens), require exact normalized stem match
      if (uniqueTokens.length < 4 && normalizedInput !== target.normalized) {
        continue;
      }

      // Detailed similarity: 70% Question stem + 30% Options
      const qSim = diceSimilarity(content, target.content);
      if (qSim < 0.85) continue;

      const optSim = optionsSimilarity(options, target.options);
      const combinedScore = (0.70 * qSim) + (0.30 * optSim);

      if (combinedScore >= threshold && combinedScore > highestScore) {
        highestScore = combinedScore;
        bestMatch = {
          targetId: target.id,
          targetSqlId: target.sqlId,
          matchedContent: target.content,
          similarity: Math.round(combinedScore * 1000) / 10,
          questionSimilarity: Math.round(qSim * 1000) / 10,
          optionsSimilarity: Math.round(optSim * 1000) / 10,
        };
      }
    }

    return bestMatch;
  }
}

/**
 * Targeted MongoDB candidate query + QuestionDuplicateIndex verification for single-question flows
 */
export async function findDuplicateQuestionInDb(
  QuestionModel,
  content = '',
  options = [],
  { threshold = DEFAULT_DUPLICATE_THRESHOLD, excludeId = null } = {}
) {
  const normalizedInput = normalizeText(content);
  if (!normalizedInput) return null;

  const baseFilter = {
    deleted_at: null,
    status: { $nin: ['trash', 'trashed', 'Trashed'] },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  };

  const uniqueTokens = Array.from(new Set(extractTokens(content)));
  // Prioritize longest/most distinctive tokens so common domain words don't starve rare keywords
  const searchTokens = [...uniqueTokens].sort((a, b) => b.length - a.length).slice(0, 4);

  const plainTrimmed = String(content).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const candidateQueries = [];

  if (plainTrimmed && plainTrimmed.length <= 400) {
    candidateQueries.push(
      QuestionModel.find({
        ...baseFilter,
        content: { $regex: `^\\s*${escapeRegex(plainTrimmed)}\\s*$`, $options: 'i' },
      })
        .select('_id sql_id content options')
        .limit(20)
        .lean()
    );
  }

  for (const token of searchTokens) {
    candidateQueries.push(
      QuestionModel.find({
        ...baseFilter,
        content: { $regex: escapeRegex(token), $options: 'i' },
      })
        .select('_id sql_id content options')
        .limit(150)
        .lean()
    );
  }

  if (searchTokens.length === 0) {
    candidateQueries.push(
      QuestionModel.find(baseFilter)
        .sort({ createdAt: -1 })
        .select('_id sql_id content options')
        .limit(250)
        .lean()
    );
  }

  const candidateBatches = await Promise.all(candidateQueries);
  const deduped = new Map();
  for (const batch of candidateBatches) {
    for (const doc of batch) {
      deduped.set(String(doc._id), doc);
    }
  }

  if (!deduped.size) return null;

  const index = new QuestionDuplicateIndex();
  index.buildIndex(Array.from(deduped.values()));
  return index.findDuplicate(content, options, threshold);
}
