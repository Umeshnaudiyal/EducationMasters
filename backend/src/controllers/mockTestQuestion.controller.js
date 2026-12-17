import MockTestQuestion from '../models/mockTestQuestion.model.js';
import MockTest from '../models/mockTest.model.js';
import MockTestSeries from '../models/mockTestSeries.model.js';
import ApiError from '../utils/apiError.js';
import ApiResponse from '../utils/apiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Get all mock test questions globally, optionally filtered by series, test, section, search with pagination
 */
export const getAllMockTestQuestions = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 50,
    series,
    test,
    section,
    sub_section,
    search,
    sort = 'newest',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};

  if (series && series !== 'all') {
    filter.series = series;
  }
  if (test && test !== 'all') {
    filter.test = test;
  }
  if (section && section !== 'all') {
    filter.section_name = new RegExp(`^${section.trim()}$`, 'i');
  }
  if (sub_section && sub_section !== 'all') {
    filter.sub_section_name = new RegExp(`^${sub_section.trim()}$`, 'i');
  }

  if (search && search.trim()) {
    const qRegex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { 'question_text.en': qRegex },
      { 'question_text.hi': qRegex },
      { 'section_name': qRegex },
      { 'sub_section_name': qRegex },
      { 'explanation.en': qRegex },
      { 'explanation.hi': qRegex },
      { 'options.en': qRegex },
      { 'options.hi': qRegex },
    ];
  }

  const sortOption =
    sort === 'oldest'
      ? { created_at: 1 }
      : sort === 'number'
      ? { section_order: 1, question_number: 1 }
      : { created_at: -1 };

  const [questions, totalCount] = await Promise.all([
    MockTestQuestion.find(filter)
      .populate('test', 'title slug test_type duration_minutes total_marks')
      .populate('series', 'title slug category')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    MockTestQuestion.countDocuments(filter),
  ]);

  // Aggregate unique sections across all mock test questions (or within current series/test)
  const distinctSections = await MockTestQuestion.distinct('section_name', filter.series ? { series: filter.series } : {});

  res.status(200).json(
    new ApiResponse(
      200,
      {
        questions,
        total: totalCount,
        page: pageNum,
        totalPages: Math.ceil(totalCount / limitNum),
        limit: limitNum,
        sections: distinctSections.filter(Boolean),
      },
      'Mock test questions retrieved successfully'
    )
  );
});

function normalizeOptionList(rawOptions = []) {
  if (!Array.isArray(rawOptions)) return [];
  return rawOptions
    .map((opt, idx) => {
      const key = String(opt?.key || String.fromCharCode(65 + idx)).trim().toUpperCase();
      const en = String(opt?.en ?? opt?.text ?? '').trim();
      const hi = String(opt?.hi ?? '').trim();
      const image = String(opt?.image || '').trim();
      return {
        key,
        en: en || hi,
        hi: hi || en,
        image,
      };
    })
    .filter((opt) => opt.en || opt.hi || opt.image);
}

/**
 * Shared live-section summary builder keeping section order, durations, and ordered sub-sections
 */
function buildLiveSectionSummary(questions = [], existingSections = [], defaultMarks = 1, includeOrder = false) {
  const existingSectionMap = new Map();
  if (Array.isArray(existingSections)) {
    existingSections.forEach((s) => {
      if (s?.name) {
        existingSectionMap.set(s.name.trim().toLowerCase(), {
          duration_minutes: s.duration_minutes || 0,
          sub_sections: Array.isArray(s.sub_sections) ? s.sub_sections.filter(Boolean) : [],
        });
      }
    });
  }

  const sectionMap = new Map();
  let totalMarks = 0;

  questions.forEach((q) => {
    const secName = String(q.section_name || 'General').trim() || 'General';
    const key = secName.toLowerCase();
    const prevMeta = existingSectionMap.get(key);

    if (!sectionMap.has(key)) {
      const entry = {
        name: secName,
        question_count: 0,
        marks: 0,
        duration_minutes: prevMeta?.duration_minutes || 0,
        sub_sections: new Set(),
      };
      if (includeOrder) {
        entry.order = q.section_order || sectionMap.size + 1;
        entry.total_marks = 0;
      }
      sectionMap.set(key, entry);
    }

    const sec = sectionMap.get(key);
    const qMarks = Number(q.positive_marks) > 0 ? Number(q.positive_marks) : defaultMarks;
    sec.question_count += 1;
    sec.marks += qMarks;
    if (includeOrder) sec.total_marks += qMarks;
    totalMarks += qMarks;

    if (q.sub_section_name && q.sub_section_name.trim()) {
      sec.sub_sections.add(q.sub_section_name.trim());
    }
  });

  const sections = Array.from(sectionMap.values()).map((s) => ({
    ...s,
    sub_sections: Array.from(s.sub_sections || []),
  }));

  if (includeOrder) {
    sections.sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  return { sections, totalMarks };
}

/**
 * Get all questions for a specific mock test, optionally grouped by section
 */
export const getMockTestQuestions = asyncHandler(async (req, res) => {
  const { testId } = req.params;

  const test = await MockTest.findById(testId)
    .select(
      'title slug total_questions sections duration_minutes total_marks negative_marking marks_per_question has_sectional_timing'
    )
    .lean();
  if (!test) {
    throw new ApiError(404, 'Mock test not found');
  }

  const questions = await MockTestQuestion.find({ test: testId })
    .sort({ section_order: 1, question_number: 1 })
    .lean();

  const { sections: liveSections } = buildLiveSectionSummary(
    questions,
    test.sections,
    test.marks_per_question || 1,
    true
  );

  res.status(200).json(
    new ApiResponse(
      200,
      {
        test,
        total_questions: questions.length,
        sections: liveSections.length > 0 ? liveSections : test.sections || [],
        questions,
      },
      'Mock test questions retrieved successfully'
    )
  );
});

/**
 * Create a single question in the mock test bank
 */
export const createMockTestQuestion = asyncHandler(async (req, res) => {
  const { testId } = req.params;
  const test = await MockTest.findById(testId);
  if (!test) {
    throw new ApiError(404, 'Mock test not found');
  }

  const {
    section_name = 'General',
    section_order,
    sub_section_name = '',
    sub_section_order,
    question_type = 'single_choice',
    positive_marks,
    negative_marks,
    instruction = { en: '', hi: '' },
    question_text,
    question_image = '',
    options,
    correct_option,
    explanation = { en: '', hi: '', image: '' },
  } = req.body;

  if (!question_text || (!question_text.en && !question_text.hi)) {
    throw new ApiError(400, 'Question text (English or Hindi) is required');
  }

  const normalizedOptions = normalizeOptionList(options);
  if (normalizedOptions.length < 2) {
    throw new ApiError(400, 'At least 2 options are required');
  }

  if (!correct_option) {
    throw new ApiError(400, 'Correct option key (A, B, C, D) is required');
  }

  const cleanSectionName = String(section_name || 'General').trim() || 'General';
  const cleanSubSectionName = String(sub_section_name || '').trim();

  // Reuse existing section_order if section already exists in this test
  let resolvedSectionOrder = Number(section_order);
  if (!resolvedSectionOrder) {
    const existingInSec = await MockTestQuestion.findOne({
      test: testId,
      section_name: new RegExp(`^${cleanSectionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    })
      .select('section_order')
      .lean();
    if (existingInSec?.section_order) {
      resolvedSectionOrder = existingInSec.section_order;
    } else {
      const distinctSecs = await MockTestQuestion.distinct('section_name', { test: testId });
      resolvedSectionOrder = distinctSecs.length + 1;
    }
  }

  let resolvedSubSectionOrder = Number(sub_section_order) || 1;
  if (cleanSubSectionName && !sub_section_order) {
    const existingSubs = await MockTestQuestion.distinct('sub_section_name', {
      test: testId,
      section_name: new RegExp(`^${cleanSectionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    });
    const idx = existingSubs.findIndex((s) => s.toLowerCase() === cleanSubSectionName.toLowerCase());
    resolvedSubSectionOrder = idx >= 0 ? idx + 1 : existingSubs.filter(Boolean).length + 1;
  }

  // Calculate next question number
  const lastQ = await MockTestQuestion.findOne({ test: testId }).sort({ question_number: -1 }).select('question_number').lean();
  const nextQNum = (lastQ?.question_number || 0) + 1;

  const newQuestion = await MockTestQuestion.create({
    test: testId,
    series: test.series,
    section_name: cleanSectionName,
    section_order: resolvedSectionOrder,
    sub_section_name: cleanSubSectionName,
    sub_section_order: resolvedSubSectionOrder,
    question_number: nextQNum,
    question_type,
    positive_marks: typeof positive_marks === 'number' ? positive_marks : (test.marks_per_question || 1),
    negative_marks: typeof negative_marks === 'number' ? negative_marks : (test.negative_marking || 0.25),
    instruction: {
      en: String(instruction?.en || '').trim(),
      hi: String(instruction?.hi || '').trim(),
    },
    question_text: {
      en: String(question_text?.en || question_text?.hi || '').trim(),
      hi: String(question_text?.hi || question_text?.en || '').trim(),
    },
    question_image: String(question_image || '').trim(),
    options: normalizedOptions,
    correct_option: String(correct_option).trim().toUpperCase(),
    explanation: {
      en: String(explanation?.en || '').trim(),
      hi: String(explanation?.hi || '').trim(),
      image: String(explanation?.image || '').trim(),
    },
  });

  // Sync test counters
  await syncTestQuestionCounters(testId);

  res.status(201).json(
    new ApiResponse(201, newQuestion, 'Question added to mock test successfully')
  );
});

/**
 * Update an existing mock test question
 */
export const updateMockTestQuestion = asyncHandler(async (req, res) => {
  const { questionId } = req.params;

  const question = await MockTestQuestion.findById(questionId);
  if (!question) {
    throw new ApiError(404, 'Question not found in mock test bank');
  }

  const allowedUpdates = [
    'section_name',
    'section_order',
    'sub_section_name',
    'sub_section_order',
    'question_number',
    'question_type',
    'positive_marks',
    'negative_marks',
    'instruction',
    'question_text',
    'question_image',
    'options',
    'correct_option',
    'explanation',
    'status',
  ];

  allowedUpdates.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === 'correct_option') {
        question[field] = String(req.body[field]).trim().toUpperCase();
      } else if (field === 'options') {
        question[field] = normalizeOptionList(req.body[field]);
      } else if (field === 'instruction') {
        question[field] = {
          en: String(req.body[field]?.en || '').trim(),
          hi: String(req.body[field]?.hi || '').trim(),
        };
      } else if (field === 'explanation') {
        question[field] = {
          en: String(req.body[field]?.en || '').trim(),
          hi: String(req.body[field]?.hi || '').trim(),
          image: String(req.body[field]?.image || '').trim(),
        };
      } else if (field === 'question_image') {
        question[field] = String(req.body[field] || '').trim();
      } else {
        question[field] = req.body[field];
      }
    }
  });

  await question.save();
  await syncTestQuestionCounters(question.test);

  res.status(200).json(
    new ApiResponse(200, question, 'Question updated successfully')
  );
});

/**
 * Delete a question from the mock test bank
 */
export const deleteMockTestQuestion = asyncHandler(async (req, res) => {
  const { questionId } = req.params;

  const question = await MockTestQuestion.findById(questionId);
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  const testId = question.test;
  await question.deleteOne();

  // Renumber remaining questions sequentially
  const remaining = await MockTestQuestion.find({ test: testId }).sort({ section_order: 1, question_number: 1 });
  for (let i = 0; i < remaining.length; i++) {
    if (remaining[i].question_number !== i + 1) {
      remaining[i].question_number = i + 1;
      await remaining[i].save();
    }
  }

  await syncTestQuestionCounters(testId);

  res.status(200).json(
    new ApiResponse(200, { deleted_id: questionId }, 'Question deleted and test renumbered successfully')
  );
});

/**
 * Professional Excel Import for Mock Tests:
 * - 100% Dedicated to Mock Tests (No public MCQ collision)
 * - Zero fuzzy duplicate rejection (Every row belongs to this test)
 * - Bilingual single-row support (EN + HI in one row)
 * - Automatic Section assignment and numbering
 */
export const importExcelToMockTest = asyncHandler(async (req, res) => {
  const { testId } = req.params;
  const { rows, replace_all = false, default_section = 'General' } = req.body;

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, 'No rows provided in Excel payload');
  }

  const test = await MockTest.findById(testId);
  if (!test) {
    throw new ApiError(404, 'Mock test not found');
  }

  if (replace_all) {
    await MockTestQuestion.deleteMany({ test: testId });
  }

  // Build existing section & sub-section ordering maps when appending
  const existingQuestions = replace_all
    ? []
    : await MockTestQuestion.find({ test: testId })
        .sort({ section_order: 1, question_number: 1 })
        .select('section_name section_order sub_section_name sub_section_order question_number')
        .lean();

  const currentCount = existingQuestions.reduce((max, q) => Math.max(max, q.question_number || 0), 0);
  const docsToInsert = [];
  const sectionTracker = new Map();
  const subSectionTrackers = new Map();

  existingQuestions.forEach((q) => {
    const sKey = (q.section_name || 'General').trim();
    if (!sectionTracker.has(sKey.toLowerCase())) {
      sectionTracker.set(sKey.toLowerCase(), q.section_order || sectionTracker.size + 1);
    }
    if (q.sub_section_name && q.sub_section_name.trim()) {
      if (!subSectionTrackers.has(sKey.toLowerCase())) {
        subSectionTrackers.set(sKey.toLowerCase(), new Map());
      }
      const subMap = subSectionTrackers.get(sKey.toLowerCase());
      const subKey = q.sub_section_name.trim().toLowerCase();
      if (!subMap.has(subKey)) {
        subMap.set(subKey, q.sub_section_order || subMap.size + 1);
      }
    }
  });

  const getSubOrder = (secName, subSecName) => {
    if (!subSecName) return 1;
    const sKey = secName.toLowerCase();
    if (!subSectionTrackers.has(sKey)) subSectionTrackers.set(sKey, new Map());
    const subMap = subSectionTrackers.get(sKey);
    const subKey = subSecName.toLowerCase();
    if (!subMap.has(subKey)) subMap.set(subKey, subMap.size + 1);
    return subMap.get(subKey);
  };

  let qNumber = currentCount;
  let lastPassageEn = '';
  let lastPassageHi = '';

  // Process rows
  for (let idx = 0; idx < rows.length; idx++) {
    const r = rows[idx];
    if (!r) continue;

    // Helper to find case-insensitive keys in row
    const getVal = (...keys) => {
      for (const k of keys) {
        if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== '') {
          return String(r[k]).trim();
        }
        // Case-insensitive fallback
        const lowerKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        for (const rowKey of Object.keys(r)) {
          const cleanRowKey = rowKey.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (cleanRowKey === lowerKey && r[rowKey] !== undefined && r[rowKey] !== null) {
            const v = String(r[rowKey]).trim();
            if (v !== '') return v;
          }
        }
      }
      return '';
    };

    // Extract Section Name
    const sectionName =
      getVal('Section', 'Section Name', 'Subject', 'Category', 'SectionName') ||
      default_section ||
      'General';

    if (!sectionTracker.has(sectionName.toLowerCase())) {
      sectionTracker.set(sectionName.toLowerCase(), sectionTracker.size + 1);
    }
    const sectionOrder = sectionTracker.get(sectionName.toLowerCase());

    // Extract Sub-Section Name (Optional - e.g. Reasoning or Maths under General Aptitude)
    const subSectionName = getVal(
      'Sub-Section',
      'Sub Section',
      'SubSection',
      'Sub_Section',
      'Sub-section',
      'SubSectionName',
      'Sub-Section Name',
      'Sub Section Name'
    );

    // Extract Question Content (Bilingual or Single)
    const qEn = getVal('Question (English)', 'Question EN', 'Question_EN', 'English Question', 'Question');
    const qHi = getVal('Question (Hindi)', 'Question HI', 'Question_HI', 'Hindi Question', 'Hindi');

    // If both are empty, skip empty row
    if (!qEn && !qHi) continue;

    qNumber += 1;

    // Extract Options (text + optional image per option)
    const optA_En = getVal('Option A (EN)', 'Option A', 'OptionA', 'A');
    const optA_Hi = getVal('Option A (HI)', 'Option A (Hindi)', 'OptionA_HI', 'A_HI');
    const optA_Img = getVal('Option A Image', 'OptionAImage', 'Option A Img');

    const optB_En = getVal('Option B (EN)', 'Option B', 'OptionB', 'B');
    const optB_Hi = getVal('Option B (HI)', 'Option B (Hindi)', 'OptionB_HI', 'B_HI');
    const optB_Img = getVal('Option B Image', 'OptionBImage', 'Option B Img');

    const optC_En = getVal('Option C (EN)', 'Option C', 'OptionC', 'C');
    const optC_Hi = getVal('Option C (HI)', 'Option C (Hindi)', 'OptionC_HI', 'C_HI');
    const optC_Img = getVal('Option C Image', 'OptionCImage', 'Option C Img');

    const optD_En = getVal('Option D (EN)', 'Option D', 'OptionD', 'D');
    const optD_Hi = getVal('Option D (HI)', 'Option D (Hindi)', 'OptionD_HI', 'D_HI');
    const optD_Img = getVal('Option D Image', 'OptionDImage', 'Option D Img');

    const optE_En = getVal('Option E (EN)', 'Option E', 'OptionE', 'E');
    const optE_Hi = getVal('Option E (HI)', 'Option E (Hindi)', 'OptionE_HI', 'E_HI');
    const optE_Img = getVal('Option E Image', 'OptionEImage', 'Option E Img');

    const options = [
      { key: 'A', en: optA_En || optA_Hi, hi: optA_Hi || optA_En, image: optA_Img },
      { key: 'B', en: optB_En || optB_Hi, hi: optB_Hi || optB_En, image: optB_Img },
      { key: 'C', en: optC_En || optC_Hi, hi: optC_Hi || optC_En, image: optC_Img },
      { key: 'D', en: optD_En || optD_Hi, hi: optD_Hi || optD_En, image: optD_Img },
    ];

    if (optE_En || optE_Hi || optE_Img) {
      options.push({ key: 'E', en: optE_En || optE_Hi, hi: optE_Hi || optE_En, image: optE_Img });
    }

    // Extract Correct Answer
    const rawAns = getVal('Correct Option', 'Correct Answer', 'Answer', 'Ans', 'CorrectOption');
    let correctKey = 'A';
    if (rawAns) {
      const cleanAns = rawAns.trim().toUpperCase();
      if (['A', 'B', 'C', 'D', 'E'].includes(cleanAns)) {
        correctKey = cleanAns;
      } else if (['1', 'OPTION 1', 'OPTION A'].includes(cleanAns)) {
        correctKey = 'A';
      } else if (['2', 'OPTION 2', 'OPTION B'].includes(cleanAns)) {
        correctKey = 'B';
      } else if (['3', 'OPTION 3', 'OPTION C'].includes(cleanAns)) {
        correctKey = 'C';
      } else if (['4', 'OPTION 4', 'OPTION D'].includes(cleanAns)) {
        correctKey = 'D';
      } else if (['5', 'OPTION 5', 'OPTION E'].includes(cleanAns)) {
        correctKey = 'E';
      }
    }

    // Extract Marks & Negative
    const rawMarks = Number(getVal('Marks', 'Positive Marks', 'Mark'));
    const rawNegative = Number(getVal('Negative', 'Negative Marks', 'Negative Marking'));

    const positiveMarks = !isNaN(rawMarks) && rawMarks > 0 ? rawMarks : (test.marks_per_question || 1);
    const negativeMarks = !isNaN(rawNegative) && rawNegative >= 0 ? rawNegative : (test.negative_marking || 0.25);

    // Extract Explanation (+ optional diagram image)
    const expEn = getVal('Explanation (English)', 'Explanation EN', 'Explanation', 'Solution');
    const expHi = getVal('Explanation (Hindi)', 'Explanation HI', 'Solution HI');
    const expImg = getVal('Explanation Image', 'Solution Image', 'ExplanationImage');

    // Extract Instruction / Reading Passage (supports SAME / ^ / AS ABOVE repeat shorthand)
    let instEn = getVal('Instruction (English)', 'Instruction EN', 'Instruction', 'Passage', 'Direction');
    let instHi = getVal('Instruction (Hindi)', 'Instruction HI', 'Passage HI', 'Direction HI');
    if (/^(?:same|\^|as\s*above|ditto|")$/i.test(instEn)) {
      instEn = lastPassageEn;
    } else if (instEn) {
      lastPassageEn = instEn;
    } else {
      lastPassageEn = '';
    }
    if (/^(?:same|\^|as\s*above|ditto|")$/i.test(instHi)) {
      instHi = lastPassageHi;
    } else if (instHi) {
      lastPassageHi = instHi;
    } else {
      lastPassageHi = '';
    }

    docsToInsert.push({
      test: testId,
      series: test.series,
      section_name: sectionName,
      section_order: sectionOrder,
      sub_section_name: subSectionName || '',
      sub_section_order: getSubOrder(sectionName, subSectionName),
      question_number: qNumber,
      question_type: 'single_choice',
      positive_marks: positiveMarks,
      negative_marks: negativeMarks,
      instruction: {
        en: instEn || '',
        hi: instHi || '',
      },
      question_text: {
        en: qEn || qHi,
        hi: qHi || qEn,
      },
      question_image: getVal('Image', 'Question Image', 'QuestionImage') || '',
      options,
      correct_option: correctKey,
      explanation: {
        en: expEn || expHi,
        hi: expHi || expEn,
        image: expImg || '',
      },
      status: 'active',
    });
  }

  if (docsToInsert.length === 0) {
    throw new ApiError(400, 'Could not parse any valid questions from the provided rows');
  }

  // Insert into dedicated mock test question bank
  await MockTestQuestion.insertMany(docsToInsert);

  // Sync test sections and counters
  const syncResult = await syncTestQuestionCounters(testId);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        imported_count: docsToInsert.length,
        total_questions: syncResult.total_questions,
        sections: syncResult.sections,
      },
      `Successfully imported ${docsToInsert.length} questions into ${syncResult.sections.length} sections`
    )
  );
});

/**
 * Bulk import pre-structured questions (from Smart Paste, Word .docx, or Passage Batch Builder)
 */
export const importBulkStructuredQuestions = asyncHandler(async (req, res) => {
  const { testId } = req.params;
  const { questions = [], replace_all = false, default_section = 'General' } = req.body;

  if (!Array.isArray(questions) || questions.length === 0) {
    throw new ApiError(400, 'No questions provided in bulk payload');
  }

  const test = await MockTest.findById(testId);
  if (!test) {
    throw new ApiError(404, 'Mock test not found');
  }

  if (replace_all) {
    await MockTestQuestion.deleteMany({ test: testId });
  }

  const existingQuestions = replace_all
    ? []
    : await MockTestQuestion.find({ test: testId })
        .sort({ section_order: 1, question_number: 1 })
        .select('section_name section_order sub_section_name sub_section_order question_number')
        .lean();

  let qNumber = existingQuestions.reduce((max, q) => Math.max(max, q.question_number || 0), 0);
  const sectionTracker = new Map();
  const subSectionTrackers = new Map();

  existingQuestions.forEach((q) => {
    const sKey = (q.section_name || 'General').trim().toLowerCase();
    if (!sectionTracker.has(sKey)) {
      sectionTracker.set(sKey, q.section_order || sectionTracker.size + 1);
    }
    if (q.sub_section_name && q.sub_section_name.trim()) {
      if (!subSectionTrackers.has(sKey)) subSectionTrackers.set(sKey, new Map());
      const subMap = subSectionTrackers.get(sKey);
      const subKey = q.sub_section_name.trim().toLowerCase();
      if (!subMap.has(subKey)) subMap.set(subKey, q.sub_section_order || subMap.size + 1);
    }
  });

  const docsToInsert = [];

  for (const item of questions) {
    if (!item) continue;
    const qEn = String(item.question_text?.en || '').trim();
    const qHi = String(item.question_text?.hi || '').trim();
    if (!qEn && !qHi && !item.question_image) continue;

    const normalizedOpts = normalizeOptionList(item.options);
    if (normalizedOpts.length < 2) continue;

    qNumber += 1;
    const secName = String(item.section_name || default_section || 'General').trim() || 'General';
    const secKey = secName.toLowerCase();
    if (!sectionTracker.has(secKey)) {
      sectionTracker.set(secKey, item.section_order || sectionTracker.size + 1);
    }
    const secOrder = sectionTracker.get(secKey);

    const subSecName = String(item.sub_section_name || '').trim();
    let subSecOrder = 1;
    if (subSecName) {
      if (!subSectionTrackers.has(secKey)) subSectionTrackers.set(secKey, new Map());
      const subMap = subSectionTrackers.get(secKey);
      const subKey = subSecName.toLowerCase();
      if (!subMap.has(subKey)) subMap.set(subKey, item.sub_section_order || subMap.size + 1);
      subSecOrder = subMap.get(subKey);
    }

    const rawPosMarks = Number(item.positive_marks);
    const rawNegMarks = Number(item.negative_marks);

    docsToInsert.push({
      test: testId,
      series: test.series,
      section_name: secName,
      section_order: secOrder,
      sub_section_name: subSecName,
      sub_section_order: subSecOrder,
      question_number: qNumber,
      question_type: item.question_type || 'single_choice',
      positive_marks: !isNaN(rawPosMarks) && rawPosMarks > 0 ? rawPosMarks : (test.marks_per_question || 1),
      negative_marks: !isNaN(rawNegMarks) && rawNegMarks >= 0 ? rawNegMarks : (test.negative_marking || 0.25),
      instruction: {
        en: String(item.instruction?.en || '').trim(),
        hi: String(item.instruction?.hi || '').trim(),
      },
      question_text: {
        en: qEn || qHi,
        hi: qHi || qEn,
      },
      question_image: String(item.question_image || '').trim(),
      options: normalizedOpts,
      correct_option: String(item.correct_option || 'A').trim().toUpperCase(),
      explanation: {
        en: String(item.explanation?.en || item.explanation?.hi || '').trim(),
        hi: String(item.explanation?.hi || item.explanation?.en || '').trim(),
        image: String(item.explanation?.image || '').trim(),
      },
      status: 'active',
    });
  }

  if (docsToInsert.length === 0) {
    throw new ApiError(400, 'No valid questions found (each question requires text/diagram and at least 2 options).');
  }

  await MockTestQuestion.insertMany(docsToInsert);
  const syncResult = await syncTestQuestionCounters(testId);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        imported_count: docsToInsert.length,
        total_questions: syncResult.total_questions,
        sections: syncResult.sections,
      },
      `Successfully imported ${docsToInsert.length} questions across ${syncResult.sections.length} section(s)`
    )
  );
});

/**
 * Helper to synchronize MockTest counters and sections with actual MockTestQuestion collection
 */
async function syncTestQuestionCounters(testId) {
  const allQs = await MockTestQuestion.find({ test: testId }).sort({ section_order: 1, question_number: 1 }).lean();

  const test = await MockTest.findById(testId);
  const { sections: liveSections, totalMarks } = buildLiveSectionSummary(
    allQs,
    test?.sections,
    test?.marks_per_question || 1,
    false
  );

  if (test) {
    test.total_questions = allQs.length;
    test.total_marks = totalMarks > 0 ? totalMarks : test.total_marks;
    if (liveSections.length > 0) {
      test.sections = liveSections;
    }
    await test.save();

    // Also sync parent series question counters
    if (test.series) {
      const allSeriesTests = await MockTest.find({ series: test.series }).select('_id total_questions questions').lean();
      const testIds = allSeriesTests.map((t) => t._id);
      const agg = await MockTestQuestion.aggregate([
        { $match: { test: { $in: testIds } } },
        { $group: { _id: null, count: { $sum: 1 } } },
      ]);
      const seriesQCount = agg[0]?.count || allSeriesTests.reduce((acc, t) => acc + (t.total_questions || t.questions?.length || 0), 0);
      await MockTestSeries.findByIdAndUpdate(test.series, { total_questions: seriesQCount }).catch(() => {});
    }
  }

  return {
    total_questions: allQs.length,
    total_marks: totalMarks,
    sections: liveSections,
  };
}

/**
 * Update section durations, ordering, and sectional timing toggle for a mock test
 */
export const updateMockTestSections = asyncHandler(async (req, res) => {
  const { testId } = req.params;
  const { sections, has_sectional_timing, duration_minutes } = req.body;

  const test = await MockTest.findById(testId);
  if (!test) {
    throw new ApiError(404, 'Mock test not found');
  }

  if (typeof has_sectional_timing === 'boolean') {
    test.has_sectional_timing = has_sectional_timing;
  }

  if (duration_minutes !== undefined && !isNaN(Number(duration_minutes))) {
    test.duration_minutes = Math.max(1, Number(duration_minutes));
  }

  if (Array.isArray(sections)) {
    const existingSubMap = new Map();
    (test.sections || []).forEach((s) => {
      if (s?.name && Array.isArray(s.sub_sections)) {
        existingSubMap.set(s.name.trim().toLowerCase(), s.sub_sections);
      }
    });

    test.sections = sections.map((sec) => {
      const name = (sec.name || 'General').trim();
      const subSections = Array.isArray(sec.sub_sections) && sec.sub_sections.length > 0
        ? sec.sub_sections
        : (existingSubMap.get(name.toLowerCase()) || []);
      return {
        name,
        duration_minutes: Math.max(0, parseInt(sec.duration_minutes, 10) || 0),
        marks: Number(sec.marks || sec.total_marks) || 0,
        question_count: Number(sec.question_count) || 0,
        sub_sections: subSections,
      };
    });
  }

  await test.save();

  res.status(200).json(
    new ApiResponse(
      200,
      {
        test_id: test._id,
        duration_minutes: test.duration_minutes,
        has_sectional_timing: test.has_sectional_timing,
        sections: test.sections,
      },
      'Section timings and rules updated successfully'
    )
  );
});

