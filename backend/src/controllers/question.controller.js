import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/apiError.js';
import ApiResponse from '../utils/apiResponse.js';
import { Question, Subject, State, Exam, District, Topic, MockTest, MockTestSeries } from '../models/index.js';
import { applyListStatusFilter, canViewDoc } from '../utils/publishFilter.js';
import {
  QuestionDuplicateIndex,
  diceSimilarity,
  findDuplicateQuestionInDb,
  DEFAULT_DUPLICATE_THRESHOLD,
} from '../utils/questionSimilarity.js';

// Helper to update total_tests and free_tests on MockTestSeries
async function updateSeriesCounters(seriesId) {
  try {
    const [totalTests, freeTests, allTests] = await Promise.all([
      MockTest.countDocuments({ series: seriesId, status: { $in: ['publish', 'published', 'Published'] } }),
      MockTest.countDocuments({
        series: seriesId,
        $or: [{ is_paid: false }, { is_free: true }],
        status: { $in: ['publish', 'published', 'Published'] },
      }),
      MockTest.find({ series: seriesId }).select('questions').lean(),
    ]);

    const totalQuestions = allTests.reduce((acc, t) => acc + (t.questions?.length || 0), 0);

    await MockTestSeries.findByIdAndUpdate(seriesId, {
      total_tests: totalTests,
      free_tests_count: freeTests,
      total_questions: totalQuestions,
    });
  } catch (err) {
    console.error('Error updating series counters:', err);
  }
}

const validateQuestionData = (data, { isNew = false } = {}) => {
  const errors = {};

  if (isNew || data.content !== undefined) {
    const content = String(data.content || '').trim();
    if (!content) {
      errors.content = 'Question content is required';
    } else if (content.length < 3) {
      errors.content = 'Question content must be at least 3 characters long';
    }
  }

  if (isNew || data.options !== undefined) {
    if (!Array.isArray(data.options) || data.options.length < 2) {
      errors.options = 'At least 2 options are required (e.g. Option 1 and Option 2)';
    } else {
      const validOptions = data.options.filter((opt) => opt && String(opt.text || '').trim().length > 0);
      if (validOptions.length < 2) {
        errors.options = 'Please fill in at least 2 option descriptions';
      }
    }
  }

  if (isNew || data.correct_answer !== undefined || data.options !== undefined) {
    const hasCorrect =
      Boolean(data.correct_answer) ||
      (Array.isArray(data.options) && data.options.some((opt) => opt && opt.is_correct));
    if (!hasCorrect) {
      errors.correct_answer = 'Please select the correct answer option';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

// Normalize incoming options array and synchronize is_correct flag with correct_answer
const formatQuestionOptions = (options = [], correctAnswer = '') => {
  const formattedOptions = (options || []).map((opt, idx) => {
    const optText = typeof opt === 'string' ? opt : (opt?.text || '');
    const isCorrect = typeof opt === 'object' ? Boolean(opt?.is_correct) : false;
    return {
      index: idx + 1,
      text: optText.trim(),
      is_correct: isCorrect,
    };
  });

  let resolvedCorrect = correctAnswer || '';
  if (!resolvedCorrect) {
    const correctOpt = formattedOptions.find((o) => o.is_correct);
    if (correctOpt) {
      resolvedCorrect = String.fromCharCode(65 + (correctOpt.index - 1));
    }
  } else {
    const letterIdx =
      resolvedCorrect.length === 1 && /[A-Fa-f]/.test(resolvedCorrect)
        ? resolvedCorrect.toUpperCase().charCodeAt(0) - 65
        : -1;
    formattedOptions.forEach((opt, idx) => {
      if (idx === letterIdx || opt.text.trim() === String(resolvedCorrect).trim()) {
        opt.is_correct = true;
      }
    });
  }

  return { formattedOptions, resolvedCorrect };
};

// Build non-destructive MongoDB update ops to merge additional fields onto an existing Question
const buildDuplicateMergeUpdate = ({
  examIds = [],
  examNames = [],
  mockSeriesIds = [],
  mockTestIds = [],
  years = [],
  appearances = [],
  subject = null,
  fallbackSubjectName = '',
  topic = null,
  fallbackTopicName = '',
  state = null,
  fallbackStateName = '',
  district = null,
  fallbackDistrictName = '',
  city = '',
  instruction = '',
  ansInfo = '',
  ansInfoImage = '',
  questionImage = '',
} = {}) => {
  const addToSet = {};
  const setFields = {};

  if (examIds.length > 0) {
    addToSet.examinations = { $each: examIds };
    if (examNames.length > 0) {
      addToSet.examination_names = { $each: examNames };
    }
  }
  if (mockSeriesIds.length > 0) {
    addToSet.mock_test_series = { $each: mockSeriesIds };
  }
  if (mockTestIds.length > 0) {
    addToSet.mock_tests = { $each: mockTestIds };
  }
  if (years.length > 0) {
    addToSet.years = { $each: years };
  }
  if (appearances.length > 0) {
    addToSet.appearances = { $each: appearances };
  }

  if (subject?._id) {
    setFields.subject = subject._id;
    setFields.subject_name = subject.name;
    if (subject.sql_id) setFields.subject_id = subject.sql_id;
  } else if (fallbackSubjectName) {
    setFields.subject_name = fallbackSubjectName;
  }

  if (topic?._id) {
    setFields.topic = topic._id;
    setFields.topic_name = topic.name;
  } else if (fallbackTopicName) {
    setFields.topic_name = fallbackTopicName;
  }

  if (state?._id) {
    setFields.state = state._id;
    setFields.state_name = state.name;
    if (state.sql_id) setFields.state_id = state.sql_id;
  } else if (fallbackStateName) {
    setFields.state_name = fallbackStateName;
  }

  if (district?._id) {
    setFields.district = district._id;
    setFields.district_name = district.name;
    if (district.sql_id) setFields.district_id = district.sql_id;
  } else if (fallbackDistrictName) {
    setFields.district_name = fallbackDistrictName;
  }

  if (city) setFields.city = city;
  if (instruction) setFields.instruction = instruction;
  if (ansInfo) setFields.ans_info = ansInfo;
  if (ansInfoImage) setFields.ans_info_image = ansInfoImage;
  if (questionImage) setFields.question_image = questionImage;

  const updateOps = {};
  if (Object.keys(addToSet).length > 0) updateOps.$addToSet = addToSet;
  if (Object.keys(setFields).length > 0) updateOps.$set = setFields;
  return updateOps;
};

export const getQuestions = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const requestedLimit = parseInt(req.query.limit, 10) || 20;
  const limit = Math.min(Math.max(requestedLimit, 1), 1000);
  const skip = (page - 1) * limit;

  const search = (req.query.search || req.query.q || '').trim();
  const subjectFilter = req.query.subject || '';
  const stateFilter = req.query.state || '';
  const examFilter = req.query.exam || '';
  const levelFilter = req.query.level || '';
  const dateFilter = req.query.date || '';

  // Base query
  const query = {};
  const andClauses = [];

  // Status filtering (Public callers strictly receive published MCQs)
  applyListStatusFilter(req, query);

  // Search filter
  if (search) {
    if (!isNaN(search)) {
      andClauses.push({
        $or: [
          { sql_id: Number(search) },
          { content: { $regex: search, $options: 'i' } },
          { 'options.text': { $regex: search, $options: 'i' } },
          { subject_name: { $regex: search, $options: 'i' } },
          { state_name: { $regex: search, $options: 'i' } },
          { author_name: { $regex: search, $options: 'i' } },
        ],
      });
    } else {
      andClauses.push({
        $or: [
          { content: { $regex: search, $options: 'i' } },
          { 'options.text': { $regex: search, $options: 'i' } },
          { subject_name: { $regex: search, $options: 'i' } },
          { state_name: { $regex: search, $options: 'i' } },
          { author_name: { $regex: search, $options: 'i' } },
        ],
      });
    }
  }

  if (subjectFilter && subjectFilter !== 'all') {
    if (/^[0-9a-fA-F]{24}$/.test(subjectFilter)) {
      query.subject = subjectFilter;
    } else {
      const cleanSub = subjectFilter.replace(/-/g, ' ');
      const subRegex = new RegExp(`^${cleanSub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      const subjectDoc = await Subject.findOne({
        $or: [
          { slug: subjectFilter.toLowerCase() },
          { name: subRegex },
        ],
      });
      if (subjectDoc) {
        andClauses.push({
          $or: [
            { subject: subjectDoc._id },
            { subject_name: { $regex: subjectDoc.name, $options: 'i' } },
            { subject_name: { $regex: cleanSub, $options: 'i' } },
          ],
        });
      } else {
        query.subject_name = { $regex: cleanSub, $options: 'i' };
      }
    }
  }

  if (stateFilter && stateFilter !== 'all') {
    if (/^[0-9a-fA-F]{24}$/.test(stateFilter)) {
      query.state = stateFilter;
    } else {
      const cleanState = stateFilter.replace(/-/g, ' ');
      const stateRegex = new RegExp(`^${cleanState.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      const stateDoc = await State.findOne({
        $or: [
          { slug: stateFilter.toLowerCase() },
          { name: stateRegex },
        ],
      });
      if (stateDoc) {
        andClauses.push({
          $or: [
            { state: stateDoc._id },
            { state_name: { $regex: stateDoc.name, $options: 'i' } },
            { state_name: { $regex: cleanState, $options: 'i' } },
          ],
        });
      } else {
        query.state_name = { $regex: cleanState, $options: 'i' };
      }
    }
  }

  if (examFilter && examFilter !== 'all') {
    if (/^[0-9a-fA-F]{24}$/.test(examFilter)) {
      query.examinations = examFilter;
    } else {
      const cleanExam = examFilter.replace(/-/g, ' ');
      query.examination_names = { $in: [new RegExp(cleanExam, 'i'), new RegExp(examFilter, 'i')] };
    }
  }

  const languageFilter = req.query.language || req.query.lang || req.query.medium || '';
  if (languageFilter && languageFilter !== 'all') {
    query.language = { $regex: languageFilter, $options: 'i' };
  }

  const topicFilter = req.query.topic || '';
  if (topicFilter && topicFilter !== 'all') {
    if (/^[0-9a-fA-F]{24}$/.test(topicFilter)) {
      query.topic = topicFilter;
    } else {
      const cleanTopic = topicFilter.replace(/-/g, ' ').trim();
      const topicDoc = await Topic.findOne({
        $or: [
          { slug: topicFilter.toLowerCase() },
          { name: new RegExp(`^${cleanTopic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        ],
      }).select('_id name slug');

      const topicOr = [
        { topic_name: { $regex: cleanTopic, $options: 'i' } },
        { content: { $regex: `\\b${cleanTopic}\\b`, $options: 'i' } },
      ];
      if (topicDoc) {
        topicOr.unshift({ topic: topicDoc._id });
      }
      if (cleanTopic.endsWith('s')) {
        topicOr.push({ topic_name: { $regex: cleanTopic.slice(0, -1), $options: 'i' } });
      } else {
        topicOr.push({ topic_name: { $regex: `${cleanTopic}s`, $options: 'i' } });
      }
      andClauses.push({ $or: topicOr });
    }
  }

  const mockTestSeriesFilter = req.query.mock_test_series || '';
  if (mockTestSeriesFilter) {
    query.mock_test_series = mockTestSeriesFilter;
  }

  const mockTestFilter = req.query.mock_test || '';
  if (mockTestFilter) {
    query.mock_tests = mockTestFilter;
  }

  if (levelFilter && levelFilter !== 'all') {
    andClauses.push({
      $or: [
        { 'level.slug': levelFilter },
        { 'level.name': { $regex: levelFilter, $options: 'i' } },
        { level: { $regex: levelFilter, $options: 'i' } },
      ],
    });
  }

  if (andClauses.length > 0) {
    if (query.$and) {
      query.$and.push(...andClauses);
    } else {
      query.$and = andClauses;
    }
  }

  if (dateFilter) {
    // E.g. YYYY-MM
    query.createdAt = {
      $gte: new Date(`${dateFilter}-01T00:00:00.000Z`),
      $lt: new Date(`${dateFilter}-31T23:59:59.999Z`),
    };
  }

  // Year & Previous Year filters (e.g. "questions asked in last 10 years", repeat questions)
  const yearFilter = req.query.year || '';
  const yearsFilter = req.query.years || '';
  const lastYearsFilter = req.query.last_years || req.query.lastYears || '';
  const repeatOnlyFilter = req.query.repeat_only === 'true' || req.query.repeatOnly === 'true';

  if (yearFilter && yearFilter !== 'all') {
    query.years = Number(yearFilter);
  } else if (yearsFilter) {
    const yList = String(yearsFilter).split(',').map(Number).filter((y) => !isNaN(y));
    if (yList.length > 0) {
      query.years = { $in: yList };
    }
  } else if (lastYearsFilter) {
    const numYears = parseInt(lastYearsFilter, 10) || 10;
    const currentYear = new Date().getFullYear();
    const minYear = currentYear - numYears;
    query.years = { $gte: minYear };
  }

  if (repeatOnlyFilter) {
    query.repeat_count = { $gte: 2 };
  }

  // Author-specific scoping: If user is an author or writer, only show their own questions
  const userRole = (req.user?.role || '').toLowerCase();
  const userId = req.user?._id || req.user?.id;
  const userSqlId = req.user?.sql_id;
  const authorParam = req.query.author || '';

  const isAuthor = userRole === 'author' || userRole === 'writer' || userRole === 'contributor';

  let authorCondition = null;
  if (isAuthor && userId) {
    const orConds = [{ author: userId }];
    if (userSqlId) orConds.push({ user_id: userSqlId });
    if (req.user?.name) orConds.push({ author_name: req.user.name });
    authorCondition = { $or: orConds };
  } else if (authorParam) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(authorParam).trim());
    const numId = Number(authorParam);
    const orConds = [];
    if (isObjectId) orConds.push({ author: authorParam });
    if (!isNaN(numId) && numId > 0) orConds.push({ user_id: numId });
    if (orConds.length > 0) authorCondition = { $or: orConds };
  }

  if (authorCondition) {
    if (query.$or) {
      query.$and = [{ $or: query.$or }, authorCondition];
      delete query.$or;
    } else {
      query.$and = [authorCondition];
    }
  }

  const countAuthorFilter = authorCondition ? { ...authorCondition } : {};

  const sortParam = (req.query.sort || req.query.sortBy || '').toLowerCase();
  const isRandomSort = sortParam === 'random';
  const seed = Math.max(1, parseInt(req.query.seed, 10) || 12345);

  let sortOption = { sql_id: -1, createdAt: -1 };
  if (sortParam === 'most_repeated' || sortParam === 'repeat_desc') {
    sortOption = { repeat_count: -1, sql_id: -1 };
  } else if (sortParam === 'oldest') {
    sortOption = { sql_id: 1, createdAt: 1 };
  } else if (sortParam === 'year_desc') {
    sortOption = { years: -1, sql_id: -1 };
  }

  const isCompact = req.query.compact === '1' || req.query.compact === 'true';

  // Build questions query / pipeline (support deterministic seeded random sort for state MCQ pages)
  let questionsPromise;
  if (isRandomSort) {
    questionsPromise = Question.aggregate([
      { $match: query },
      {
        $addFields: {
          __rand: {
            $sin: {
              $multiply: [
                { $ifNull: ['$sql_id', 1] },
                seed,
              ],
            },
          },
        },
      },
      { $sort: { __rand: 1, _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: 'users',
          localField: 'author',
          foreignField: '_id',
          as: 'author',
          pipeline: [{ $project: { name: 1, email: 1 } }],
        },
      },
      { $unwind: { path: '$author', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'subjects',
          localField: 'subject',
          foreignField: '_id',
          as: 'subject',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
        },
      },
      { $unwind: { path: '$subject', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'states',
          localField: 'state',
          foreignField: '_id',
          as: 'state',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
        },
      },
      { $unwind: { path: '$state', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'districts',
          localField: 'district',
          foreignField: '_id',
          as: 'district',
          pipeline: [{ $project: { name: 1, slug: 1 } }],
        },
      },
      { $unwind: { path: '$district', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'examinations',
          localField: 'examinations',
          foreignField: '_id',
          as: 'examinations',
          pipeline: [{ $project: { name: 1, slug: 1, exam_code: 1 } }],
        },
      },
    ]).allowDiskUse(true);
  } else {
    let findQuery = Question.find(query);
    if (isCompact) {
      findQuery = findQuery.select(
        '_id sql_id content ans_info ans_info_image options correct_answer subject subject_name state state_name author author_name status createdAt'
      );
    }
    findQuery = findQuery
      .populate('author', 'name email')
      .populate('subject', 'name slug')
      .populate('state', 'name slug');
    if (!isCompact) {
      findQuery = findQuery
        .populate('district', 'name slug')
        .populate('examinations', 'name slug exam_code');
    }
    questionsPromise = findQuery
      .sort(sortOption)
      .allowDiskUse(true)
      .skip(skip)
      .limit(limit)
      .lean();
  }

  const skipCounts = req.query.skip_counts === '1' || req.query.skip_counts === 'true';
  const statusAggPromise = skipCounts
    ? Promise.resolve(null)
    : Question.aggregate([
        ...(Object.keys(countAuthorFilter).length > 0 ? [{ $match: countAuthorFilter }] : []),
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]);

  const [statusBuckets, questions, totalFiltered] = await Promise.all([
    statusAggPromise,
    questionsPromise,
    Question.countDocuments(query),
  ]);

  let counts;
  if (Array.isArray(statusBuckets)) {
    let allCount = 0;
    let publishedCount = 0;
    let draftCount = 0;
    let pendingCount = 0;
    let trashCount = 0;

    for (const bucket of statusBuckets) {
      const countVal = bucket?.count || 0;
      const st = bucket?._id;
      if (st === 'trash' || st === 'trashed' || st === 'Trashed') {
        trashCount += countVal;
      } else {
        allCount += countVal;
        if (st === 'publish' || st === 'published' || st === 'Published') {
          publishedCount += countVal;
        } else if (st === 'draft' || st === 'Draft') {
          draftCount += countVal;
        } else if (st === 'pending' || st === 'Pending') {
          pendingCount += countVal;
        }
      }
    }

    counts = {
      all: allCount,
      published: publishedCount,
      draft: draftCount,
      pending: pendingCount,
      trash: trashCount,
    };
  }

  res.status(200).json({
    success: true,
    data: questions,
    ...(counts ? { counts } : {}),
    pagination: {
      page,
      limit,
      total: totalFiltered,
      pages: Math.ceil(totalFiltered / limit) || 1,
    },
  });
});

export const getQuestionById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  const query = isObjectId ? { _id: id } : { sql_id: Number(id) };

  const question = await Question.findOne(query)
    .populate('author', 'name email')
    .populate('subject', 'name slug')
    .populate('topic', 'name slug')
    .populate('state', 'name slug')
    .populate('district', 'name slug')
    .populate('examinations', 'name slug')
    .populate('mock_test_series', 'title slug image')
    .populate('mock_tests', 'title slug test_type is_paid is_free')
    .lean();

  if (!question || !canViewDoc(req, question)) {
    throw new ApiError(404, 'Question not found');
  }

  res.status(200).json(new ApiResponse(200, question, 'Question retrieved successfully'));
});

// Helper to verify if user has authority to modify question
const checkQuestionOwnership = (question, user) => {
  if (!user) return false;
  const userRole = (user.role || '').toLowerCase();
  if (userRole === 'admin' || userRole === 'superadmin' || userRole === 'editor') {
    return true;
  }
  const userId = user._id || user.id;
  if (question.author && String(question.author) === String(userId)) return true;
  if (user.sql_id && question.user_id === user.sql_id) return true;
  if (user.name && question.author_name === user.name) return true;
  return false;
};

export const createQuestion = asyncHandler(async (req, res) => {
  const validation = validateQuestionData(req.body, { isNew: true });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const {
    content,
    instruction,
    ans_info,
    ans_info_image,
    explanation_image,
    question_image,
    marks,
    negative,
    type,
    language,
    level,
    subject,
    subject_name,
    topic,
    topic_name,
    mock_test_series,
    mock_tests,
    state,
    state_name,
    district,
    district_name,
    city,
    examinations,
    examination_names,
    options,
    correct_answer,
    status,
  } = req.body;

  // Resolve subject name if ID is provided
  let resolvedSubjectName = subject_name || '';
  let resolvedSubjectId = subject || null;
  if (subject && /^[0-9a-fA-F]{24}$/.test(subject)) {
    const sDoc = await Subject.findById(subject).lean();
    if (sDoc) resolvedSubjectName = sDoc.name;
  }

  // Resolve topic name if ID is provided
  let resolvedTopicName = topic_name || '';
  let resolvedTopicId = topic || null;
  if (topic && /^[0-9a-fA-F]{24}$/.test(topic)) {
    const tDoc = await Topic.findById(topic).lean();
    if (tDoc) resolvedTopicName = tDoc.name;
  }

  // Resolve state name if ID is provided
  let resolvedStateName = state_name || '';
  let resolvedStateId = state || null;
  if (state && /^[0-9a-fA-F]{24}$/.test(state)) {
    const stDoc = await State.findById(state).lean();
    if (stDoc) resolvedStateName = stDoc.name;
  }

  // Resolve examinations
  let resolvedExamNames = Array.isArray(examination_names) ? [...examination_names] : [];
  let resolvedExamIds = Array.isArray(examinations) ? examinations.filter((e) => /^[0-9a-fA-F]{24}$/.test(e)) : [];
  if (resolvedExamIds.length > 0 && resolvedExamNames.length === 0) {
    const examDocs = await Exam.find({ _id: { $in: resolvedExamIds } }).select('name').lean();
    resolvedExamNames = examDocs.map((e) => e.name);
  }

  // Resolve mock_test_series & mock_tests
  let resolvedMockTestSeries = Array.isArray(mock_test_series)
    ? mock_test_series.filter((s) => /^[0-9a-fA-F]{24}$/.test(s))
    : (mock_test_series && /^[0-9a-fA-F]{24}$/.test(mock_test_series) ? [mock_test_series] : []);

  let resolvedMockTests = Array.isArray(mock_tests)
    ? mock_tests.filter((t) => /^[0-9a-fA-F]{24}$/.test(t))
    : (mock_tests && /^[0-9a-fA-F]{24}$/.test(mock_tests) ? [mock_tests] : []);

  // Formatted options
  const { formattedOptions, resolvedCorrect } = formatQuestionOptions(options, correct_answer);

  // Resolve years & appearances before duplicate check so merge_duplicate can enrich existing records
  const resolvedYears = Array.isArray(req.body.years)
    ? req.body.years.map(Number).filter((y) => !isNaN(y) && y > 1950)
    : [];
  const resolvedAppearances = Array.isArray(req.body.appearances)
    ? req.body.appearances.filter((a) => a && (a.exam || a.year))
    : [];
  const calculatedRepeatCount = Math.max(
    resolvedYears.length,
    resolvedAppearances.length,
    resolvedExamIds.length,
    Number(req.body.repeat_count) || 1
  );

  // Duplicate question validator (active by default unless explicitly overridden or merged)
  const allowDuplicate = Boolean(req.body.allow_duplicate === true || req.body.force_insert === true);
  const mergeDuplicate = Boolean(req.body.merge_duplicate === true);
  if (!allowDuplicate) {
    const dupMatch = await findDuplicateQuestionInDb(Question, content.trim(), formattedOptions, {
      threshold: DEFAULT_DUPLICATE_THRESHOLD,
    });
    if (dupMatch) {
      if (mergeDuplicate) {
        let districtObj = null;
        if (district && /^[0-9a-fA-F]{24}$/.test(district)) {
          districtObj = await District.findById(district).select('_id name sql_id').lean();
        }
        const mergeOps = buildDuplicateMergeUpdate({
          examIds: resolvedExamIds,
          examNames: resolvedExamNames,
          mockSeriesIds: resolvedMockTestSeries,
          mockTestIds: resolvedMockTests,
          years: resolvedYears,
          appearances: resolvedAppearances,
          subject: resolvedSubjectId && /^[0-9a-fA-F]{24}$/.test(String(resolvedSubjectId))
            ? { _id: resolvedSubjectId, name: resolvedSubjectName }
            : null,
          fallbackSubjectName: !resolvedSubjectId ? resolvedSubjectName : '',
          topic: resolvedTopicId && /^[0-9a-fA-F]{24}$/.test(String(resolvedTopicId))
            ? { _id: resolvedTopicId, name: resolvedTopicName }
            : null,
          fallbackTopicName: !resolvedTopicId ? resolvedTopicName : '',
          state: resolvedStateId && /^[0-9a-fA-F]{24}$/.test(String(resolvedStateId))
            ? { _id: resolvedStateId, name: resolvedStateName }
            : null,
          fallbackStateName: !resolvedStateId ? resolvedStateName : '',
          district: districtObj,
          fallbackDistrictName: !districtObj ? (district_name || '') : '',
          city: String(city || '').trim(),
          instruction: String(instruction || '').trim(),
          ansInfo: String(ans_info || '').trim(),
          ansInfoImage: String(ans_info_image || explanation_image || '').trim(),
          questionImage: String(question_image || '').trim(),
        });

        let updatedQuestion = null;
        if (Object.keys(mergeOps).length > 0) {
          updatedQuestion = await Question.findByIdAndUpdate(dupMatch.targetId, mergeOps, { new: true });
        } else {
          updatedQuestion = await Question.findById(dupMatch.targetId);
        }

        if (updatedQuestion) {
          const nextRepeat = Math.max(
            (updatedQuestion.years || []).length,
            (updatedQuestion.appearances || []).length,
            (updatedQuestion.examinations || []).length,
            updatedQuestion.repeat_count || 1
          );
          if (nextRepeat !== updatedQuestion.repeat_count) {
            updatedQuestion.repeat_count = nextRepeat;
            await updatedQuestion.save();
          }
        }

        if (resolvedMockTests.length > 0) {
          for (const testId of resolvedMockTests) {
            await MockTest.findByIdAndUpdate(testId, {
              $addToSet: { questions: dupMatch.targetId },
            });
            const tDoc = await MockTest.findById(testId).select('questions series').lean();
            if (tDoc) {
              await MockTest.findByIdAndUpdate(testId, { total_questions: tDoc.questions?.length || 0 });
              if (tDoc.series) await updateSeriesCounters(tDoc.series);
            }
          }
        }

        return res.status(200).json({
          success: true,
          merged: true,
          duplicate: dupMatch,
          data: updatedQuestion,
          message: `Existing Question #${dupMatch.targetSqlId || dupMatch.targetId} updated with additional fields.`,
        });
      }

      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_QUESTION',
        message: `Duplicate question detected (${dupMatch.similarity}% match with Question #${dupMatch.targetSqlId || dupMatch.targetId}).`,
        duplicate: dupMatch,
        errors: {
          content: `Similar question already exists (#${dupMatch.targetSqlId || dupMatch.targetId}, ${dupMatch.similarity}% match).`,
        },
      });
    }
  }

  const highest = await Question.findOne({ sql_id: { $ne: null } }).sort({ sql_id: -1 }).select('sql_id').lean();
  const nextSqlId = (highest?.sql_id || 0) + 1;

  const authorId = req.user?._id || req.user?.id || null;
  const authorName = req.user?.name || req.user?.nicename || 'Author';
  const authorSqlId = req.user?.sql_id || null;

  const newQuestion = await Question.create({
    sql_id: nextSqlId,
    content: content.trim(),
    instruction: instruction || '',
    ans_info: ans_info || '',
    ans_info_image: String(ans_info_image || explanation_image || '').trim(),
    question_image: String(question_image || '').trim(),
    marks: Number(marks) || 1,
    negative: Number(negative) || 0,
    type: type || { name: 'Objective', slug: 'objective' },
    language: language || 'Hindi',
    level: level || { name: 'Medium', slug: 'medium' },
    subject: resolvedSubjectId,
    subject_name: resolvedSubjectName,
    topic: resolvedTopicId,
    topic_name: resolvedTopicName,
    mock_test_series: resolvedMockTestSeries,
    mock_tests: resolvedMockTests,
    state: resolvedStateId,
    state_name: resolvedStateName,
    district: district || null,
    district_name: district_name || '',
    city: city || '',
    examinations: resolvedExamIds,
    examination_names: resolvedExamNames,
    years: resolvedYears,
    appearances: resolvedAppearances,
    repeat_count: calculatedRepeatCount,
    options: formattedOptions,
    correct_answer: resolvedCorrect,
    author: authorId,
    author_name: authorName,
    user_id: authorSqlId,
    status: status || 'Published',
  });

  // If allocated to mock tests, add question ID to those tests and update counters
  if (resolvedMockTests.length > 0) {
    for (const testId of resolvedMockTests) {
      await MockTest.findByIdAndUpdate(testId, {
        $addToSet: { questions: newQuestion._id },
      });
      const tDoc = await MockTest.findById(testId).select('questions series').lean();
      if (tDoc) {
        await MockTest.findByIdAndUpdate(testId, { total_questions: tDoc.questions?.length || 0 });
        if (tDoc.series) await updateSeriesCounters(tDoc.series);
      }
    }
  }

  res.status(201).json(new ApiResponse(201, newQuestion, 'Question created successfully'));
});

export const updateQuestion = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const question = await Question.findById(id);
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  if (!checkQuestionOwnership(question, req.user)) {
    throw new ApiError(403, 'Permission denied: You can only edit your own MCQs.');
  }

  const validation = validateQuestionData(req.body, { isNew: false });
  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: Object.values(validation.errors)[0] || 'Validation failed. Please fix the highlighted fields.',
      errors: validation.errors,
    });
  }

  const {
    content,
    instruction,
    ans_info,
    ans_info_image,
    explanation_image,
    question_image,
    marks,
    negative,
    type,
    language,
    level,
    subject,
    topic,
    topic_name,
    mock_test_series,
    mock_tests,
    state,
    district,
    city,
    examinations,
    options,
    correct_answer,
    status,
  } = req.body;

  // Prepare candidate options once for duplicate check and saving
  let formattedOptionsUpdate = null;
  let resolvedCorrectUpdate = null;
  if (options !== undefined) {
    const formatted = formatQuestionOptions(
      options,
      correct_answer !== undefined ? correct_answer : question.correct_answer
    );
    formattedOptionsUpdate = formatted.formattedOptions;
    resolvedCorrectUpdate = formatted.resolvedCorrect;
  }

  // Prevent editing a question into an existing duplicate unless explicitly allowed
  const allowDuplicate = Boolean(req.body.allow_duplicate === true || req.body.force_insert === true);
  if (!allowDuplicate && (content !== undefined || options !== undefined)) {
    const nextContent = content !== undefined ? content.trim() : question.content;
    const nextOptions = formattedOptionsUpdate || question.options || [];
    const dupMatch = await findDuplicateQuestionInDb(Question, nextContent, nextOptions, {
      threshold: DEFAULT_DUPLICATE_THRESHOLD,
      excludeId: id,
    });
    if (dupMatch) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_QUESTION',
        message: `Duplicate question detected (${dupMatch.similarity}% match with Question #${dupMatch.targetSqlId || dupMatch.targetId}).`,
        duplicate: dupMatch,
        errors: {
          content: `Similar question already exists (#${dupMatch.targetSqlId || dupMatch.targetId}, ${dupMatch.similarity}% match).`,
        },
      });
    }
  }

  if (content !== undefined) question.content = content.trim();
  if (instruction !== undefined) question.instruction = instruction;
  if (ans_info !== undefined) question.ans_info = ans_info;
  if (ans_info_image !== undefined || explanation_image !== undefined) {
    question.ans_info_image = String(ans_info_image !== undefined ? ans_info_image : explanation_image).trim();
  }
  if (question_image !== undefined) {
    question.question_image = String(question_image).trim();
  }
  if (marks !== undefined) question.marks = Number(marks) || 1;
  if (negative !== undefined) question.negative = Number(negative) || 0;
  if (type !== undefined) question.type = type;
  if (language !== undefined) question.language = language;
  if (level !== undefined) question.level = level;
  if (city !== undefined) question.city = city;
  if (status !== undefined) question.status = status;

  if (subject !== undefined) {
    if (subject && /^[0-9a-fA-F]{24}$/.test(subject)) {
      const sDoc = await Subject.findById(subject).lean();
      question.subject = sDoc ? sDoc._id : null;
      question.subject_name = sDoc ? sDoc.name : '';
    } else {
      question.subject = null;
      question.subject_name = '';
    }
  }

  if (topic !== undefined) {
    if (topic && /^[0-9a-fA-F]{24}$/.test(topic)) {
      const tDoc = await Topic.findById(topic).lean();
      question.topic = tDoc ? tDoc._id : null;
      question.topic_name = tDoc ? tDoc.name : '';
    } else {
      question.topic = null;
      question.topic_name = topic_name || '';
    }
  }

  if (mock_test_series !== undefined) {
    const validSeries = Array.isArray(mock_test_series)
      ? mock_test_series.filter((s) => /^[0-9a-fA-F]{24}$/.test(s))
      : (mock_test_series && /^[0-9a-fA-F]{24}$/.test(mock_test_series) ? [mock_test_series] : []);
    question.mock_test_series = validSeries;
  }

  if (mock_tests !== undefined) {
    const prevTests = (question.mock_tests || []).map(String);
    const newTests = Array.isArray(mock_tests)
      ? mock_tests.filter((t) => /^[0-9a-fA-F]{24}$/.test(t)).map(String)
      : (mock_tests && /^[0-9a-fA-F]{24}$/.test(mock_tests) ? [String(mock_tests)] : []);

    question.mock_tests = newTests;

    // Tests to remove question from
    const removedTests = prevTests.filter((tId) => !newTests.includes(tId));
    for (const testId of removedTests) {
      await MockTest.findByIdAndUpdate(testId, {
        $pull: { questions: question._id },
      });
      const tDoc = await MockTest.findById(testId).select('questions series').lean();
      if (tDoc) {
        await MockTest.findByIdAndUpdate(testId, { total_questions: tDoc.questions?.length || 0 });
        if (tDoc.series) await updateSeriesCounters(tDoc.series);
      }
    }

    // Tests to add question to
    const addedTests = newTests.filter((tId) => !prevTests.includes(tId));
    for (const testId of addedTests) {
      await MockTest.findByIdAndUpdate(testId, {
        $addToSet: { questions: question._id },
      });
      const tDoc = await MockTest.findById(testId).select('questions series').lean();
      if (tDoc) {
        await MockTest.findByIdAndUpdate(testId, { total_questions: tDoc.questions?.length || 0 });
        if (tDoc.series) await updateSeriesCounters(tDoc.series);
      }
    }
  }

  if (state !== undefined) {
    if (state && /^[0-9a-fA-F]{24}$/.test(state)) {
      const stDoc = await State.findById(state).lean();
      question.state = stDoc ? stDoc._id : null;
      question.state_name = stDoc ? stDoc.name : '';
    } else {
      question.state = null;
      question.state_name = '';
    }
  }

  if (district !== undefined) {
    question.district = district || null;
  }

  if (examinations !== undefined) {
    const validIds = Array.isArray(examinations) ? examinations.filter((e) => /^[0-9a-fA-F]{24}$/.test(e)) : [];
    question.examinations = validIds;
    if (validIds.length > 0) {
      const examDocs = await Exam.find({ _id: { $in: validIds } }).select('name').lean();
      question.examination_names = examDocs.map((e) => e.name);
    } else {
      question.examination_names = [];
    }
  }

  if (formattedOptionsUpdate) {
    question.options = formattedOptionsUpdate;
    question.correct_answer = resolvedCorrectUpdate;
  }

  if (req.body.years !== undefined) {
    question.years = Array.isArray(req.body.years)
      ? req.body.years.map(Number).filter((y) => !isNaN(y) && y > 1950)
      : [];
  }
  if (req.body.appearances !== undefined) {
    question.appearances = Array.isArray(req.body.appearances)
      ? req.body.appearances.filter((a) => a && (a.exam || a.year))
      : [];
  }
  question.repeat_count = Math.max(
    (question.years || []).length,
    (question.appearances || []).length,
    (question.examinations || []).length,
    Number(req.body.repeat_count) || question.repeat_count || 1
  );

  question.editor = req.user?._id || req.user?.id || null;
  await question.save();

  res.status(200).json(new ApiResponse(200, question, 'Question updated successfully'));
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const force = req.query.force === 'true' || req.query.force === true;

  const question = await Question.findById(id);
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  if (!checkQuestionOwnership(question, req.user)) {
    throw new ApiError(403, 'Permission denied: You can only delete your own MCQs.');
  }

  if (force || question.status === 'trashed' || question.status === 'trash' || question.status === 'Trashed') {
    await Question.findByIdAndDelete(id);
    return res.status(200).json(new ApiResponse(200, null, 'Question permanently deleted'));
  }

  question.status = 'trashed';
  question.deleted_at = new Date();
  await question.save();

  res.status(200).json(new ApiResponse(200, question, 'Question moved to trash'));
});

export const restoreQuestion = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const question = await Question.findById(id);
  if (!question) {
    throw new ApiError(404, 'Question not found');
  }

  if (!checkQuestionOwnership(question, req.user)) {
    throw new ApiError(403, 'Permission denied: You can only restore your own MCQs.');
  }

  question.status = 'Published';
  question.deleted_at = null;
  await question.save();

  res.status(200).json(new ApiResponse(200, question, 'Question restored successfully'));
});

export const bulkActionQuestions = asyncHandler(async (req, res) => {
  const { action, ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new ApiError(400, 'No questions selected');
  }

  const userRole = (req.user?.role || '').toLowerCase();
  const userId = req.user?._id || req.user?.id;
  const isAuthor = userRole === 'author' || userRole === 'writer' || userRole === 'contributor';

  let targetQuery = { _id: { $in: ids } };
  if (isAuthor && userId) {
    const orConds = [{ author: userId }];
    if (req.user?.sql_id) orConds.push({ user_id: req.user.sql_id });
    if (req.user?.name) orConds.push({ author_name: req.user.name });
    targetQuery = { _id: { $in: ids }, $or: orConds };
  }

  if (action === 'publish' || action === 'Published') {
    await Question.updateMany(targetQuery, { $set: { status: 'Published', deleted_at: null } });
    return res.status(200).json(new ApiResponse(200, null, `Published questions`));
  }

  if (action === 'draft' || action === 'Draft') {
    await Question.updateMany(targetQuery, { $set: { status: 'Draft', deleted_at: null } });
    return res.status(200).json(new ApiResponse(200, null, `Moved questions to Draft`));
  }

  if (action === 'trash' || action === 'trashed') {
    await Question.updateMany(targetQuery, { $set: { status: 'trashed', deleted_at: new Date() } });
    return res.status(200).json(new ApiResponse(200, null, `Moved questions to Trash`));
  }

  if (action === 'restore') {
    await Question.updateMany(targetQuery, { $set: { status: 'Published', deleted_at: null } });
    return res.status(200).json(new ApiResponse(200, null, `Restored questions`));
  }

  if (action === 'delete' || action === 'force_delete') {
    await Question.deleteMany(targetQuery);
    return res.status(200).json(new ApiResponse(200, null, `Permanently deleted questions`));
  }

  throw new ApiError(400, 'Invalid bulk action');
});

// Dictionary of academic & competitive exam subject aliases, abbreviations & synonyms
const SUBJECT_SYNONYMS = {
  // General Knowledge & Studies
  gk: ['general knowledge', 'samanya gyan', 'general studies', 'general awareness'],
  'g k': ['general knowledge', 'samanya gyan'],
  gs: ['general studies', 'general knowledge', 'general science'],
  'g s': ['general studies', 'general knowledge'],
  'general knowledge': ['gk', 'samanya gyan', 'general awareness', 'general studies'],
  'general studies': ['gs', 'general knowledge'],
  'general awareness': ['general knowledge', 'gk', 'ga'],
  ga: ['general awareness', 'general knowledge', 'gk'],
  'samanya gyan': ['general knowledge', 'gk'],

  // Mathematics & Quantitative Aptitude
  math: ['mathematics', 'quantitative aptitude', 'quant', 'ganit'],
  maths: ['mathematics', 'quantitative aptitude', 'quant', 'ganit'],
  mathematics: ['math', 'maths', 'quantitative aptitude', 'quant'],
  quant: ['mathematics', 'maths', 'quantitative aptitude'],
  'quantitative aptitude': ['mathematics', 'maths', 'quant'],
  ganit: ['mathematics', 'maths'],
  arithmetic: ['mathematics', 'maths'],

  // History
  hist: ['history', 'indian history'],
  history: ['indian history', 'world history', 'itihas'],
  'indian history': ['history', 'itihas'],
  'world history': ['history'],
  'ancient history': ['history', 'indian history'],
  'medieval history': ['history', 'indian history'],
  'modern history': ['history', 'indian history'],
  itihas: ['history', 'indian history'],

  // Geography
  geo: ['geography', 'indian geography'],
  geog: ['geography', 'indian geography'],
  geography: ['indian geography', 'world geography', 'bhugol'],
  'indian geography': ['geography', 'bhugol'],
  'world geography': ['geography'],
  'physical geography': ['geography'],
  bhugol: ['geography'],

  // Science / Biology / Chemistry / Physics
  sci: ['science', 'general science'],
  science: ['general science', 'sci', 'vigyan'],
  'general science': ['science', 'sci', 'vigyan'],
  vigyan: ['science', 'general science'],
  bio: ['biology', 'life science', 'jeev vigyan'],
  biology: ['bio', 'life science', 'jeev vigyan'],
  'life science': ['biology', 'science'],
  'jeev vigyan': ['biology'],
  chem: ['chemistry', 'rasayan vigyan'],
  chemistry: ['chem', 'rasayan vigyan'],
  'rasayan vigyan': ['chemistry'],
  phy: ['physics', 'bhautik vigyan'],
  physics: ['phy', 'bhautik vigyan'],
  'bhautik vigyan': ['physics'],

  // Polity, Constitution & Governance
  polity: ['indian polity', 'constitution', 'civics', 'political science', 'rajvyavastha'],
  'indian polity': ['polity', 'constitution', 'rajvyavastha'],
  constitution: ['polity', 'indian polity'],
  'indian constitution': ['polity', 'indian polity'],
  civics: ['polity', 'indian polity'],
  'political science': ['polity', 'indian polity'],
  rajvyavastha: ['polity', 'indian polity'],

  // Economy
  eco: ['economics', 'economy', 'indian economy', 'arthshastra'],
  econ: ['economics', 'economy', 'indian economy'],
  economy: ['economics', 'indian economy', 'arthshastra'],
  economics: ['economy', 'indian economy', 'arthshastra'],
  'indian economy': ['economy', 'economics', 'arthshastra'],
  arthshastra: ['economics', 'economy'],

  // Languages
  eng: ['english', 'english language', 'general english'],
  english: ['english language', 'general english'],
  'english language': ['english', 'general english'],
  'general english': ['english'],
  hindi: ['hindi language', 'samanya hindi'],
  'hindi language': ['hindi', 'samanya hindi'],
  'samanya hindi': ['hindi'],
  sanskrit: ['sanskrit language'],

  // Reasoning & Aptitude
  reasoning: ['logical reasoning', 'mental ability', 'general intelligence'],
  'logical reasoning': ['reasoning', 'mental ability'],
  'mental ability': ['reasoning', 'logical reasoning'],
  'general intelligence': ['reasoning', 'logical reasoning'],
  tarkshakti: ['reasoning'],

  // Computers & IT
  comp: ['computer', 'computer awareness', 'computer science', 'it'],
  computer: ['computer awareness', 'computer knowledge', 'computer science', 'it'],
  'computer awareness': ['computer', 'it'],
  'computer knowledge': ['computer', 'it'],
  'computer science': ['computer', 'it'],
  it: ['computer', 'computer awareness'],

  // State GK specifics
  uk: ['uttarakhand gk', 'uttarakhand', 'uttarakhand history'],
  'uk gk': ['uttarakhand gk', 'uttarakhand'],
  uttarakhand: ['uttarakhand gk'],
  'uttarakhand gk': ['uttarakhand'],
  up: ['uttar pradesh gk', 'uttar pradesh'],
  'up gk': ['uttar pradesh gk', 'uttar pradesh'],
  'uttar pradesh': ['uttar pradesh gk'],
  'uttar pradesh gk': ['uttar pradesh'],
  mp: ['madhya pradesh gk', 'madhya pradesh'],
  'mp gk': ['madhya pradesh gk', 'madhya pradesh'],
  'madhya pradesh': ['madhya pradesh gk'],
  'madhya pradesh gk': ['madhya pradesh'],
  bihar: ['bihar gk'],
  'bihar gk': ['bihar'],
  rajasthan: ['rajasthan gk'],
  'rajasthan gk': ['rajasthan'],
  haryana: ['haryana gk'],
  'haryana gk': ['haryana'],
  himachal: ['himachal pradesh gk', 'himachal pradesh'],
  'himachal pradesh': ['himachal pradesh gk'],

  // Current Affairs & Others
  ca: ['current affairs'],
  'current affairs': ['ca', 'samayiki'],
  env: ['environment', 'evs', 'environmental studies'],
  evs: ['environment', 'environmental studies'],
  environment: ['evs', 'environmental studies'],
  'environmental studies': ['environment', 'evs'],
  pedagogy: ['child development', 'teaching aptitude', 'cdp'],
  cdp: ['child development and pedagogy', 'pedagogy'],
  'child development': ['cdp', 'pedagogy'],
};

/**
 * Intelligent Subject Closer-Comparison Matcher
 * Resolves by:
 * 1. Integer Code (subject_code, sql_id)
 * 2. Exact match (case-insensitive name or slug)
 * 3. Normalized alphanumeric match (ignoring dots, hyphens, extra whitespace)
 * 4. Competitive exam synonyms / aliases (e.g. GK -> General Knowledge, Math -> Mathematics)
 * 5. Word containment & token boundary overlap (e.g. "Indian History" -> "History")
 * 6. Fuzzy Dice Coefficient similarity (>= 60% threshold for minor typos like "Geograpy")
 */
export function matchSubjectCloser(rawInput, subjectsList = []) {
  if (!rawInput) return null;
  const rawStr = String(rawInput).trim();
  if (!rawStr) return null;

  // 1. Integer Subject Code / sql_id Match
  if (!isNaN(rawStr)) {
    const num = parseInt(rawStr, 10);
    const codeMatch = subjectsList.find(
      (s) => s.subject_code === num || s.sql_id === num || String(s._id) === rawStr
    );
    if (codeMatch) return codeMatch;
  }

  // 2. Direct ObjectId Match
  if (/^[0-9a-fA-F]{24}$/.test(rawStr)) {
    const idMatch = subjectsList.find((s) => String(s._id) === rawStr);
    if (idMatch) return idMatch;
  }

  const cleanRaw = rawStr.toLowerCase();
  const normRaw = cleanRaw.replace(/[^a-z0-9\u0900-\u097F]/g, ' ').replace(/\s+/g, ' ').trim();

  // 3. Exact match on name or slug
  for (const s of subjectsList) {
    const nameLower = (s.name || '').toLowerCase();
    const slugLower = (s.slug || '').toLowerCase();
    if (nameLower === cleanRaw || slugLower === cleanRaw) return s;

    const normName = nameLower.replace(/[^a-z0-9\u0900-\u097F]/g, ' ').replace(/\s+/g, ' ').trim();
    const normSlug = slugLower.replace(/[^a-z0-9\u0900-\u097F]/g, ' ').replace(/\s+/g, ' ').trim();
    if (normName === normRaw || normSlug === normRaw) return s;
  }

  // 4. Synonym / Alias Dictionary lookup
  const synonyms = SUBJECT_SYNONYMS[normRaw] || SUBJECT_SYNONYMS[cleanRaw];
  if (synonyms && synonyms.length > 0) {
    for (const syn of synonyms) {
      const synClean = syn.toLowerCase();
      for (const s of subjectsList) {
        const nameLower = (s.name || '').toLowerCase();
        const slugLower = (s.slug || '').toLowerCase();
        if (nameLower === synClean || slugLower === synClean) return s;
        if (nameLower.includes(synClean) || synClean.includes(nameLower)) return s;
      }
    }
  }

  // 5. Token & Word Containment Matching (Closer Comparison)
  const rawWords = normRaw.split(' ').filter((w) => w.length >= 2);
  let bestCandidate = null;
  let bestCandidateScore = 0;

  for (const s of subjectsList) {
    const nameLower = (s.name || '').toLowerCase();
    const slugLower = (s.slug || '').toLowerCase();
    const normName = nameLower.replace(/[^a-z0-9\u0900-\u097F]/g, ' ').replace(/\s+/g, ' ').trim();
    const sWords = normName.split(' ').filter((w) => w.length >= 2);

    // If subject words completely contained in raw input (e.g. "Ancient History of India" contains "History")
    if (sWords.length > 0 && sWords.every((sw) => rawWords.includes(sw))) {
      const containmentScore = 0.75 + (sWords.length / Math.max(rawWords.length, sWords.length)) * 0.2;
      if (containmentScore > bestCandidateScore) {
        bestCandidateScore = containmentScore;
        bestCandidate = s;
      }
    }

    // If raw words completely contained in subject name (e.g. "Uttarakhand" contained in "Uttarakhand GK")
    if (rawWords.length > 0 && rawWords.every((rw) => sWords.includes(rw))) {
      const containmentScore = 0.7 + (rawWords.length / Math.max(rawWords.length, sWords.length)) * 0.2;
      if (containmentScore > bestCandidateScore) {
        bestCandidateScore = containmentScore;
        bestCandidate = s;
      }
    }

    // Direct substring containment with length ratio
    if (normName.includes(normRaw) || normRaw.includes(normName)) {
      const overlapLen = Math.min(normName.length, normRaw.length) / Math.max(normName.length, normRaw.length);
      if (overlapLen > bestCandidateScore) {
        bestCandidateScore = overlapLen;
        bestCandidate = s;
      }
    }

    // Partial word intersection score
    if (rawWords.length > 0 && sWords.length > 0) {
      const matchedCount = rawWords.filter((w) =>
        sWords.some((sw) => sw === w || sw.includes(w) || w.includes(sw))
      ).length;
      const ratio = (matchedCount * 2) / (rawWords.length + sWords.length);
      if (ratio > 0.6 && ratio > bestCandidateScore) {
        bestCandidateScore = ratio;
        bestCandidate = s;
      }
    }
  }

  if (bestCandidate && bestCandidateScore >= 0.5) {
    return bestCandidate;
  }

  // 6. Fuzzy Dice Similarity (Threshold >= 0.60) for typos (e.g. "Mathemetics", "Geograpy")
  let bestDiceScore = 0;
  let bestDiceSubject = null;

  for (const s of subjectsList) {
    const score1 = diceSimilarity(normRaw, s.name || '');
    const score2 = diceSimilarity(normRaw, s.slug || '');
    const maxScore = Math.max(score1, score2);

    if (maxScore > bestDiceScore) {
      bestDiceScore = maxScore;
      bestDiceSubject = s;
    }
  }

  if (bestDiceSubject && bestDiceScore >= 0.60) {
    return bestDiceSubject;
  }

  return null;
}

export const importExcelQuestions = asyncHandler(async (req, res) => {
  const { questions: items, batchDefaults = {} } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'No questions provided for import');
  }

  const [subjects, states, districts, exams, topics, existingQuestions] = await Promise.all([
    Subject.find({}).lean(),
    State.find({}).lean(),
    District.find({}).lean(),
    Exam.find({}).lean(),
    Topic.find({}).lean(),
    Question.find({ deleted_at: null, status: { $nin: ['trash', 'trashed', 'Trashed'] } })
      .select('_id sql_id content options')
      .lean(),
  ]);

  // Ensure all subjects have an assigned integer subject_code
  const subjectsWithCodes = (subjects || []).map((s, idx) => ({
    ...s,
    subject_code: s.subject_code || s.sql_id || idx + 1,
  }));

  // Background self-healing backfill for existing subjects missing subject_code
  const unassignedSubjects = (subjects || []).filter((s) => !s.subject_code);
  if (unassignedSubjects.length > 0) {
    Promise.all(
      unassignedSubjects.map((s, idx) => {
        const code = s.sql_id || idx + 1;
        return Subject.updateOne({ _id: s._id }, { $set: { subject_code: code } });
      })
    ).catch(() => {});
  }

  // Build ultra-fast in-memory index for duplicate & redundancy detection (80% similarity threshold)
  const duplicateIndex = new QuestionDuplicateIndex();
  duplicateIndex.buildIndex(existingQuestions || []);

  const highest = await Question.findOne({ sql_id: { $ne: null } }).sort({ sql_id: -1 }).select('sql_id').lean();
  let nextSqlId = (highest?.sql_id || 0) + 1;

  const authorId = req.user?._id || req.user?.id || null;
  const authorName = req.user?.name || req.user?.nicename || 'Excel Importer';
  const authorSqlId = req.user?.sql_id || null;

  // Resolve Batch Defaults if provided
  let batchDefaultState = null;
  if (batchDefaults.state) {
    batchDefaultState = states.find(
      (s) => String(s._id) === String(batchDefaults.state) || s.name.toLowerCase() === String(batchDefaults.state).toLowerCase()
    );
  }

  let batchDefaultDistrict = null;
  if (batchDefaults.district) {
    batchDefaultDistrict = districts.find(
      (d) => String(d._id) === String(batchDefaults.district) || d.name.toLowerCase() === String(batchDefaults.district).toLowerCase()
    );
  }

  let batchDefaultSubject = null;
  if (batchDefaults.subject) {
    batchDefaultSubject = matchSubjectCloser(batchDefaults.subject, subjectsWithCodes);
  }

  let batchDefaultTopic = null;
  if (batchDefaults.topic) {
    batchDefaultTopic = topics.find(
      (t) => String(t._id) === String(batchDefaults.topic) || t.name.toLowerCase() === String(batchDefaults.topic).toLowerCase()
    );
  }

  let batchDefaultExamIds = [];
  let batchDefaultExamNames = [];
  if (Array.isArray(batchDefaults.examinations) && batchDefaults.examinations.length > 0) {
    batchDefaults.examinations.forEach((ex) => {
      const match = exams.find((e) => String(e._id) === String(ex) || e.name.toLowerCase() === String(ex).toLowerCase());
      if (match && !batchDefaultExamIds.some((id) => String(id) === String(match._id))) {
        batchDefaultExamIds.push(match._id);
        batchDefaultExamNames.push(match.name);
      }
    });
  } else if (batchDefaults.examination || batchDefaults.exam) {
    const raw = String(batchDefaults.examination || batchDefaults.exam);
    const match = exams.find((e) => String(e._id) === raw || e.name.toLowerCase() === raw.toLowerCase());
    if (match) {
      batchDefaultExamIds.push(match._id);
      batchDefaultExamNames.push(match.name);
    }
  }

  // Resolve Batch Defaults for Mock Tests
  let batchDefaultMockTestSeriesIds = [];
  if (Array.isArray(batchDefaults.mock_test_series)) {
    batchDefaultMockTestSeriesIds = batchDefaults.mock_test_series.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
  } else if (batchDefaults.mock_test_series && /^[0-9a-fA-F]{24}$/.test(batchDefaults.mock_test_series)) {
    batchDefaultMockTestSeriesIds = [batchDefaults.mock_test_series];
  }

  let batchDefaultMockTestIds = [];
  if (Array.isArray(batchDefaults.mock_tests)) {
    batchDefaultMockTestIds = batchDefaults.mock_tests.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
  } else if (batchDefaults.mock_tests && /^[0-9a-fA-F]{24}$/.test(batchDefaults.mock_tests)) {
    batchDefaultMockTestIds = [batchDefaults.mock_tests];
  } else if (batchDefaults.mock_test && /^[0-9a-fA-F]{24}$/.test(batchDefaults.mock_test)) {
    batchDefaultMockTestIds = [batchDefaults.mock_test];
  }

  // Multi-Test Sequential Distribution Setup
  const isSequential = batchDefaults.sequential_distribution !== false && batchDefaultMockTestIds.length > 0;
  const isBilingualPairs = Boolean(
    batchDefaults.bilingual_pairs ??
    (batchDefaults.language === 'Bilingual' || batchDefaults.medium === 'Bilingual' || true)
  );
  const fallbackQuestionsPerTest = Number(batchDefaults.questions_per_test) || 100;
  // Duplicate validator runs by default (including mock test imports); only bypass when explicitly requested
  const forceInsert = Boolean(
    batchDefaults.force_insert === true ||
    batchDefaults.allow_duplicates === true ||
    batchDefaults.skip_duplicate_check === true
  );
  const resetTestQuestions = Boolean(batchDefaults.reset_test_questions);

  // If resetTestQuestions is true, clear existing questions from selected mock tests
  if (resetTestQuestions && batchDefaultMockTestIds.length > 0) {
    try {
      await MockTest.updateMany(
        { _id: { $in: batchDefaultMockTestIds } },
        { $set: { questions: [], total_questions: 0 } }
      );
    } catch (resetErr) {
      console.error('Error resetting test questions:', resetErr);
    }
  }

  // Retrieve mock tests to check existing question counts and target capacities
  let testStates = [];
  if (batchDefaultMockTestIds.length > 0) {
    const foundTests = await MockTest.find({ _id: { $in: batchDefaultMockTestIds } })
      .select('_id title medium questions total_questions target_questions series')
      .lean();

    testStates = batchDefaultMockTestIds
      .map((tId) => foundTests.find((t) => String(t._id) === String(tId)))
      .filter(Boolean)
      .map((t) => {
        const isBilingual = isBilingualPairs || (t.medium || 'Bilingual') === 'Bilingual';
        const logicalTarget = Number(t.target_questions) || fallbackQuestionsPerTest; // e.g. 100
        const currentCount = resetTestQuestions ? 0 : (Array.isArray(t.questions) ? t.questions.length : 0);

        return {
          id: String(t._id),
          title: t.title,
          isBilingual,
          logicalTarget,
          targetEnglish: logicalTarget, // 100
          targetHindi: logicalTarget,   // 100
          maxCapacity: isBilingual ? logicalTarget * 2 : logicalTarget, // 200
          currentCount,
          allocatedEnglish: 0,
          allocatedHindi: 0,
          allocatedTotal: 0,
        };
      });
  }

  // Language-aware sequential distributor: guarantees exactly 100 English & 100 Hindi per test
  function getNextSequentialTest(questionLang = 'English') {
    if (!isSequential || testStates.length === 0) return null;
    const isHi = (questionLang || '').toLowerCase() === 'hindi';

    if (isBilingualPairs) {
      if (isHi) {
        // Find first test that has not reached 100 Hindi questions
        const target = testStates.find((t) => t.allocatedHindi < t.targetHindi);
        if (target) {
          target.allocatedHindi++;
          target.allocatedTotal++;
          return target;
        }
        // If all tests are full on Hindi, allocate to the test with least Hindi
        const minTest = [...testStates].sort((a, b) => a.allocatedHindi - b.allocatedHindi)[0];
        minTest.allocatedHindi++;
        minTest.allocatedTotal++;
        return minTest;
      } else {
        // English: Find first test that has not reached 100 English questions
        const target = testStates.find((t) => t.allocatedEnglish < t.targetEnglish);
        if (target) {
          target.allocatedEnglish++;
          target.allocatedTotal++;
          return target;
        }
        // If all tests are full on English, allocate to the test with least English
        const minTest = [...testStates].sort((a, b) => a.allocatedEnglish - b.allocatedEnglish)[0];
        minTest.allocatedEnglish++;
        minTest.allocatedTotal++;
        return minTest;
      }
    } else {
      // Standard sequential
      const target = testStates.find((t) => t.allocatedTotal < t.logicalTarget);
      if (target) {
        target.allocatedTotal++;
        return target;
      }
      const minTest = [...testStates].sort((a, b) => a.allocatedTotal - b.allocatedTotal)[0];
      minTest.allocatedTotal++;
      return minTest;
    }
  }

  const validDocs = [];
  const errors = [];
  const duplicates = [];
  const duplicateUpdates = [];
  const testToQuestionsMap = new Map();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const rowNum = i + 2; // Excel row reference (header is row 1)

    const content = String(item.content || item.question || item.Question || item['Question Text'] || '').trim();
    if (!content) {
      errors.push({ row: rowNum, error: 'Question text is missing' });
      continue;
    }

    // Extract options
    const optA = String(item.option_a || item.option1 || item.OptionA || item.Option1 || item['Option A'] || item['Option 1'] || item.A || '').trim();
    const optB = String(item.option_b || item.option2 || item.OptionB || item.Option2 || item['Option B'] || item['Option 2'] || item.B || '').trim();
    const optC = String(item.option_c || item.option3 || item.OptionC || item.Option3 || item['Option C'] || item['Option 3'] || item.C || '').trim();
    const optD = String(item.option_d || item.option4 || item.OptionD || item.Option4 || item['Option D'] || item['Option 4'] || item.D || '').trim();
    const optE = String(item.option_e || item.option5 || item.OptionE || item.Option5 || item['Option E'] || item['Option 5'] || item.E || '').trim();
    const optF = String(item.option_f || item.option6 || item.OptionF || item.Option6 || item['Option F'] || item['Option 6'] || item.F || '').trim();

    const options = [];
    if (optA) options.push({ index: 1, text: optA, is_correct: false });
    if (optB) options.push({ index: 2, text: optB, is_correct: false });
    if (optC) options.push({ index: 3, text: optC, is_correct: false });
    if (optD) options.push({ index: 4, text: optD, is_correct: false });
    if (optE) options.push({ index: 5, text: optE, is_correct: false });
    if (optF) options.push({ index: 6, text: optF, is_correct: false });

    if (options.length < 2) {
      errors.push({ row: rowNum, error: `At least 2 options required, found ${options.length}` });
      continue;
    }

    // Determine language with high-precision script & bilingual pair detection
    const explicitLang = String(item.language || item.Language || item.lang || item.Lang || '').trim();
    let rowLanguage = '';
    if (explicitLang) {
      if (/hindi|hi|हिंदी/i.test(explicitLang)) rowLanguage = 'Hindi';
      else if (/english|en|अंग्रेजी/i.test(explicitLang)) rowLanguage = 'English';
      else rowLanguage = explicitLang;
    } else if (/[\u0900-\u097F]/.test(content)) {
      rowLanguage = 'Hindi';
    } else if (isBilingualPairs && batchDefaultMockTestIds.length > 0) {
      rowLanguage = (i % 2 === 0) ? 'English' : 'Hindi';
    } else {
      rowLanguage = batchDefaults.language || 'English';
    }

    // Resolve target mock test sequentially based on language
    const targetTest = isSequential ? getNextSequentialTest(rowLanguage) : null;

    // Duplicate detection (Bypassed only when forceInsert = true)
    let dupMatch = null;
    if (!forceInsert) {
      dupMatch = duplicateIndex.findDuplicate(content, options, DEFAULT_DUPLICATE_THRESHOLD);
      if (dupMatch && dupMatch.matchedContent) {
        const targetHasHindi = /[\u0900-\u097F]/.test(dupMatch.matchedContent);
        const currentHasHindi = /[\u0900-\u097F]/.test(content);
        if (targetHasHindi !== currentHasHindi) {
          dupMatch = null; // Cross-language cannot be duplicate
        }
      }
    }

    if (dupMatch) {
      // Resolve taxonomies & filters for this duplicate question to allocate/update the existing record
      const rawExam = String(item.exam || item.examination || item.Exam || item.Examinations || item.examinations || '').trim();
      let dupExamIds = [...batchDefaultExamIds];
      let dupExamNames = [...batchDefaultExamNames];
      if (rawExam) {
        const examParts = rawExam.split(/[,;|]/).map((p) => p.trim()).filter(Boolean);
        for (const part of examParts) {
          let foundExam = !isNaN(part) ? exams.find((e) => e.exam_code === Number(part) || e.sql_id === Number(part)) : null;
          if (!foundExam) {
            foundExam = exams.find((e) => e.name.toLowerCase() === part.toLowerCase() || e.slug.toLowerCase() === part.toLowerCase());
          }
          if (foundExam && !dupExamIds.some((id) => String(id) === String(foundExam._id))) {
            dupExamIds.push(foundExam._id);
            dupExamNames.push(foundExam.name);
          }
        }
      }

      // Resolve previous years
      const rawYearsStr = String(item.years || item.year || item.Years || item.Year || item.appearances || item['Previous Years'] || '').trim();
      const dupYears = [];
      const matchedYears = rawYearsStr.match(/\b(19\d\d|20\d\d)\b/g);
      if (matchedYears) {
        matchedYears.forEach((y) => {
          const numY = Number(y);
          if (!dupYears.includes(numY)) dupYears.push(numY);
        });
      }
      if (Array.isArray(batchDefaults.years)) {
        batchDefaults.years.forEach((y) => {
          const numY = Number(y);
          if (!isNaN(numY) && !dupYears.includes(numY)) dupYears.push(numY);
        });
      }

      // Mock test series & mock tests
      const rowMockSeries = String(item.mock_test_series || item['Mock Test Series'] || item.test_series || '').trim();
      const rowMockTest = String(item.mock_test || item['Mock Test'] || item.test || '').trim();
      let dupMockSeriesIds = [...batchDefaultMockTestSeriesIds];
      let dupMockTestIds = [];
      let allocatedTestTitle = null;

      if (targetTest) {
        dupMockTestIds = [targetTest.id];
        allocatedTestTitle = targetTest.title;
      } else if (!isSequential) {
        dupMockTestIds = [...batchDefaultMockTestIds];
      }

      if (rowMockSeries && /^[0-9a-fA-F]{24}$/.test(rowMockSeries)) {
        if (!dupMockSeriesIds.includes(rowMockSeries)) dupMockSeriesIds.push(rowMockSeries);
      }
      if (rowMockTest && /^[0-9a-fA-F]{24}$/.test(rowMockTest)) {
        if (!dupMockTestIds.includes(rowMockTest)) dupMockTestIds.push(rowMockTest);
      }

      // Resolve subject, topic, state, district, city
      const rawSubject = String(item.subject || item.Subject || '').trim();
      let dupSubject = batchDefaultSubject;
      if (rawSubject) {
        const found = matchSubjectCloser(rawSubject, subjectsWithCodes);
        if (found) dupSubject = found;
      }
      const rawTopic = String(item.topic || item.Topic || '').trim();
      let dupTopic = batchDefaultTopic;
      if (rawTopic) {
        const found = topics.find((t) => t.name.toLowerCase() === rawTopic.toLowerCase() || t.slug.toLowerCase() === rawTopic.toLowerCase());
        if (found) dupTopic = found;
      }
      const rawState = String(item.state || item.State || '').trim();
      let dupState = batchDefaultState;
      if (rawState) {
        const found = states.find((s) => s.name.toLowerCase() === rawState.toLowerCase() || s.slug.toLowerCase() === rawState.toLowerCase());
        if (found) dupState = found;
      }
      const rawDistrict = String(item.district || item.District || '').trim();
      let dupDistrict = batchDefaultDistrict;
      if (rawDistrict) {
        const found = districts.find((d) => d.name.toLowerCase() === rawDistrict.toLowerCase());
        if (found) dupDistrict = found;
      }
      const rawCity = String(item.city || item.City || item.location || item.Location || '').trim();
      const dupCity = rawCity || batchDefaults.city || '';

      // Track MockTest question linking when assigning duplicate rows to tests
      if (dupMockTestIds.length > 0) {
        for (const tId of dupMockTestIds) {
          const strId = String(tId);
          if (!testToQuestionsMap.has(strId)) testToQuestionsMap.set(strId, []);
          if (!testToQuestionsMap.get(strId).some((id) => String(id) === String(dupMatch.targetId))) {
            testToQuestionsMap.get(strId).push(dupMatch.targetId);
          }
        }
      }

      const dupInstruction = String(item.instruction || item.Instruction || '').trim();
      const dupAnsInfo = String(item.ans_info || item.explanation || item.Explanation || item.solution || item.Solution || '').trim();
      const dupAnsInfoImage = String(
        item.ans_info_image || item.explanation_image || item['Explanation Image'] || item['Solution Image'] || item['Ans Info Image'] || ''
      ).trim();
      const dupQuestionImage = String(
        item.question_image || item['Question Image'] || item.image || ''
      ).trim();

      // Merge any newly supplied filters/fields onto existing Question without overwriting unrelated fields with blanks
      const updateOps = buildDuplicateMergeUpdate({
        examIds: dupExamIds,
        examNames: dupExamNames,
        mockSeriesIds: dupMockSeriesIds,
        mockTestIds: dupMockTestIds,
        years: dupYears,
        subject: dupSubject,
        fallbackSubjectName: !dupSubject ? rawSubject : '',
        topic: dupTopic,
        fallbackTopicName: !dupTopic ? (rawTopic || batchDefaults.topic_name || '') : '',
        state: dupState,
        fallbackStateName: !dupState ? (rawState || batchDefaults.state_name || '') : '',
        district: dupDistrict,
        fallbackDistrictName: !dupDistrict ? (rawDistrict || batchDefaults.district_name || '') : '',
        city: dupCity,
        instruction: dupInstruction,
        ansInfo: dupAnsInfo,
        ansInfoImage: dupAnsInfoImage,
        questionImage: dupQuestionImage,
      });

      if (Object.keys(updateOps).length > 0) {
        duplicateUpdates.push({
          id: dupMatch.targetId,
          ops: updateOps,
        });
      }

      const mergedFieldSummary = [];
      if (dupSubject?.name || rawSubject) mergedFieldSummary.push(`Subject: ${dupSubject?.name || rawSubject}`);
      if (dupTopic?.name || rawTopic) mergedFieldSummary.push(`Topic: ${dupTopic?.name || rawTopic}`);
      if (dupState?.name || rawState) mergedFieldSummary.push(`State: ${dupState?.name || rawState}`);
      if (dupDistrict?.name || rawDistrict) mergedFieldSummary.push(`District: ${dupDistrict?.name || rawDistrict}`);
      if (dupCity) mergedFieldSummary.push(`City: ${dupCity}`);
      if (dupExamNames.length > 0) mergedFieldSummary.push(`Exams: ${dupExamNames.join(', ')}`);
      if (dupYears.length > 0) mergedFieldSummary.push(`Years: ${dupYears.join(', ')}`);
      if (dupMockTestIds.length > 0) mergedFieldSummary.push(`Mock Tests: +${dupMockTestIds.length}`);
      if (dupMockSeriesIds.length > 0) mergedFieldSummary.push(`Series: +${dupMockSeriesIds.length}`);
      if (dupAnsInfo) mergedFieldSummary.push('Explanation');
      if (dupAnsInfoImage) mergedFieldSummary.push('Explanation Image');
      if (dupQuestionImage) mergedFieldSummary.push('Question Image');
      if (dupInstruction) mergedFieldSummary.push('Instruction');

      duplicates.push({
        row: rowNum,
        content: content.slice(0, 100),
        matched_id: dupMatch.targetId,
        matched_sql_id: dupMatch.targetSqlId,
        matched_content: dupMatch.matchedContent.slice(0, 100),
        similarity: dupMatch.similarity,
        allocated_to_test: allocatedTestTitle,
        allocated_filters: {
          exams: dupExamNames,
          years: dupYears,
          mock_tests: dupMockTestIds.length,
          mock_test_series: dupMockSeriesIds.length,
          subject: dupSubject?.name || rawSubject || null,
          topic: dupTopic?.name || rawTopic || null,
          state: dupState?.name || rawState || null,
          district: dupDistrict?.name || rawDistrict || null,
          city: dupCity || null,
        },
        updated_fields: mergedFieldSummary,
        reason: `${dupMatch.similarity}% match with Question #${dupMatch.targetSqlId || dupMatch.targetId}${
          allocatedTestTitle
            ? ` (allocated to ${allocatedTestTitle})`
            : mergedFieldSummary.length > 0
              ? ` (updated: ${mergedFieldSummary.join(', ')})`
              : ' (already up to date)'
        }`,
      });
      continue; // Skip inserting a duplicate doc, while successfully updating the existing question
    }

    // Resolve correct answer
    const rawAnswer = String(item.answer || item.correct_answer || item.Answer || item.CorrectAnswer || item['Correct Answer'] || '').trim();
    let isCorrectMatched = false;

    if (rawAnswer) {
      const upperAns = rawAnswer.toUpperCase();
      if (['A', 'B', 'C', 'D', 'E', 'F'].includes(upperAns)) {
        const targetIdx = upperAns.charCodeAt(0) - 65;
        if (options[targetIdx]) {
          options[targetIdx].is_correct = true;
          isCorrectMatched = true;
        }
      } else if (['1', '2', '3', '4', '5', '6'].includes(rawAnswer)) {
        const targetIdx = Number(rawAnswer) - 1;
        if (options[targetIdx]) {
          options[targetIdx].is_correct = true;
          isCorrectMatched = true;
        }
      } else {
        // Search matching option text
        const matched = options.find((o) => o.text.toLowerCase() === rawAnswer.toLowerCase());
        if (matched) {
          matched.is_correct = true;
          isCorrectMatched = true;
        }
      }
    }

    if (!isCorrectMatched && options.length > 0) {
      options[0].is_correct = true; // Fallback to Option A
    }

    // Resolve subject with Closer Comparison & Code matching
    const rawSubject = String(item.subject || item.Subject || '').trim();
    let matchedSubject = batchDefaultSubject;
    if (rawSubject) {
      const found = matchSubjectCloser(rawSubject, subjectsWithCodes);
      if (found) matchedSubject = found;
    }

    // Resolve topic
    const rawTopic = String(item.topic || item.Topic || '').trim();
    let matchedTopic = batchDefaultTopic;
    if (rawTopic) {
      const found = topics.find(
        (t) => t.name.toLowerCase() === rawTopic.toLowerCase() || t.slug.toLowerCase() === rawTopic.toLowerCase()
      );
      if (found) matchedTopic = found;
    }

    // Resolve state
    const rawState = String(item.state || item.State || '').trim();
    let matchedState = batchDefaultState;
    if (rawState) {
      const found = states.find(
        (s) => s.name.toLowerCase() === rawState.toLowerCase() || s.slug.toLowerCase() === rawState.toLowerCase()
      );
      if (found) matchedState = found;
    }

    // Resolve district
    const rawDistrict = String(item.district || item.District || '').trim();
    let matchedDistrict = batchDefaultDistrict;
    if (rawDistrict) {
      const found = districts.find(
        (d) => d.name.toLowerCase() === rawDistrict.toLowerCase()
      );
      if (found) matchedDistrict = found;
    }

    // Resolve city
    const rawCity = String(item.city || item.City || item.location || item.Location || '').trim();
    const finalCity = rawCity || batchDefaults.city || '';

    // Resolve exam
    const rawExam = String(item.exam || item.examination || item.Exam || item.Examinations || item.examinations || '').trim();
    let matchedExamIds = [...batchDefaultExamIds];
    let matchedExamNames = [...batchDefaultExamNames];

    if (rawExam) {
      const examParts = rawExam.split(/[,;|]/).map((p) => p.trim()).filter(Boolean);
      for (const part of examParts) {
        let foundExam = null;
        if (!isNaN(part)) {
          const numCode = Number(part);
          foundExam = exams.find((e) => e.exam_code === numCode || e.sql_id === numCode);
        }
        if (!foundExam) {
          foundExam = exams.find(
            (e) => e.name.toLowerCase() === part.toLowerCase() || e.slug.toLowerCase() === part.toLowerCase()
          );
        }
        if (foundExam && !matchedExamIds.some((id) => String(id) === String(foundExam._id))) {
          matchedExamIds.push(foundExam._id);
          matchedExamNames.push(foundExam.name);
        }
      }
    }

    // Resolve years and appearances (e.g. 2018, 2021, 2023)
    const rawYearsStr = String(item.years || item.year || item.Years || item.Year || item.appearances || item['Previous Years'] || '').trim();
    const extractedYears = [];
    const matchedYears = rawYearsStr.match(/\b(19\d\d|20\d\d)\b/g);
    if (matchedYears) {
      matchedYears.forEach((y) => {
        const numY = Number(y);
        if (!extractedYears.includes(numY)) extractedYears.push(numY);
      });
    }
    if (Array.isArray(batchDefaults.years)) {
      batchDefaults.years.forEach((y) => {
        const numY = Number(y);
        if (!isNaN(numY) && !extractedYears.includes(numY)) extractedYears.push(numY);
      });
    }

    // Mock test series and mock tests
    const rowMockSeries = String(item.mock_test_series || item['Mock Test Series'] || item.test_series || '').trim();
    const rowMockTest = String(item.mock_test || item['Mock Test'] || item.test || '').trim();

    let matchedMockSeriesIds = [...batchDefaultMockTestSeriesIds];
    let matchedMockTestIds = [];

    if (targetTest) {
      matchedMockTestIds = [targetTest.id];
    } else if (!isSequential) {
      matchedMockTestIds = [...batchDefaultMockTestIds];
    }

    if (rowMockSeries && /^[0-9a-fA-F]{24}$/.test(rowMockSeries)) {
      if (!matchedMockSeriesIds.includes(rowMockSeries)) matchedMockSeriesIds.push(rowMockSeries);
    }
    if (rowMockTest && /^[0-9a-fA-F]{24}$/.test(rowMockTest)) {
      if (!matchedMockTestIds.includes(rowMockTest)) matchedMockTestIds.push(rowMockTest);
    }

    // Level
    const rawLevel = String(item.level || item.Level || item.difficulty || item.Difficulty || batchDefaults.level || 'Medium').trim();

    // Status
    const rawStatus = String(item.status || item.Status || batchDefaults.status || 'Published').trim();
    const rowAnsInfoImage = String(
      item.ans_info_image ||
      item.explanation_image ||
      item['Explanation Image'] ||
      item['Solution Image'] ||
      item['Ans Info Image'] ||
      ''
    ).trim();
    const rowQuestionImage = String(
      item.question_image ||
      item['Question Image'] ||
      item.image ||
      ''
    ).trim();

    const doc = {
      _id: new mongoose.Types.ObjectId(),
      sql_id: nextSqlId++,
      content,
      instruction: String(item.instruction || item.Instruction || '').trim(),
      ans_info: String(item.ans_info || item.explanation || item.Explanation || item.solution || item.Solution || '').trim(),
      ans_info_image: rowAnsInfoImage,
      question_image: rowQuestionImage,
      marks: Number(item.marks || item.Marks) || Number(batchDefaults.marks) || 1,
      negative: Number(item.negative || item.Negative || item['Negative Marks']) || Number(batchDefaults.negative) || 0,
      type: { name: 'Objective', slug: 'objective' },
      language: rowLanguage,
      level: {
        name: rawLevel,
        slug: rawLevel.toLowerCase(),
      },
      subject: matchedSubject ? matchedSubject._id : null,
      subject_name: matchedSubject ? matchedSubject.name : (rawSubject || batchDefaults.subject_name || ''),
      topic: matchedTopic ? matchedTopic._id : null,
      topic_name: matchedTopic ? matchedTopic.name : (rawTopic || batchDefaults.topic_name || ''),
      mock_test_series: matchedMockSeriesIds,
      mock_tests: matchedMockTestIds,
      state: matchedState ? matchedState._id : null,
      state_name: matchedState ? matchedState.name : (rawState || batchDefaults.state_name || ''),
      district: matchedDistrict ? matchedDistrict._id : null,
      district_name: matchedDistrict ? matchedDistrict.name : (rawDistrict || batchDefaults.district_name || ''),
      city: finalCity,
      examinations: matchedExamIds,
      examination_names: matchedExamNames,
      years: extractedYears,
      repeat_count: Math.max(extractedYears.length, matchedExamIds.length, 1),
      options,
      correct_answer: rawAnswer || 'A',
      author: authorId,
      author_name: authorName,
      user_id: authorSqlId,
      status: rawStatus,
    };

    validDocs.push(doc);
    // Index doc (with its pre-assigned _id) so duplicates within the same Excel sheet are caught & safely updatable
    duplicateIndex.addQuestion(doc);
  }

  let insertedCount = 0;
  if (validDocs.length > 0) {
    let inserted;
    try {
      inserted = await Question.insertMany(validDocs, { ordered: false });
    } catch (insertErr) {
      if (insertErr.message && insertErr.message.includes('parallel arrays')) {
        try {
          const indexes = await Question.collection.indexes();
          const invalidIdx = indexes.find(
            (idx) => idx.name === 'examinations_1_years_1' || (idx.key && idx.key.examinations && idx.key.years)
          );
          if (invalidIdx) {
            await Question.collection.dropIndex(invalidIdx.name);
          }
        } catch (_) {}
        inserted = await Question.insertMany(validDocs, { ordered: false });
      } else {
        throw insertErr;
      }
    }
    insertedCount = inserted.length;

    // Allocate newly inserted questions to tests
    for (const doc of inserted) {
      if (Array.isArray(doc.mock_tests) && doc.mock_tests.length > 0) {
        for (const tId of doc.mock_tests) {
          const strId = String(tId);
          if (!testToQuestionsMap.has(strId)) {
            testToQuestionsMap.set(strId, []);
          }
          if (!testToQuestionsMap.get(strId).some((id) => String(id) === String(doc._id))) {
            testToQuestionsMap.get(strId).push(doc._id);
          }
        }
      }
    }
  }

  // Apply updates to duplicate questions (allocating new examinations, mock tests, subject, topic, state, etc.)
  let updatedDuplicateCount = 0;
  if (duplicateUpdates.length > 0) {
    const bulkOps = duplicateUpdates.map((u) => ({
      updateOne: {
        filter: { _id: u.id },
        update: u.ops,
      },
    }));
    try {
      const resBulk = await Question.bulkWrite(bulkOps, { ordered: false });
      updatedDuplicateCount = resBulk.matchedCount || 0;

      // Sync repeat_count for updated existing questions whose years or examinations changed
      const updatedIds = Array.from(
        new Set(
          duplicateUpdates
            .filter((u) => u.ops?.$addToSet?.examinations || u.ops?.$addToSet?.years)
            .map((u) => u.id)
        )
      );
      if (updatedIds.length > 0) {
        const refreshed = await Question.find({ _id: { $in: updatedIds } })
          .select('_id years appearances examinations repeat_count')
          .lean();
        const repeatOps = refreshed
          .map((q) => {
            const nextRepeat = Math.max(
              (q.years || []).length,
              (q.appearances || []).length,
              (q.examinations || []).length,
              q.repeat_count || 1
            );
            return nextRepeat !== q.repeat_count
              ? { updateOne: { filter: { _id: q._id }, update: { $set: { repeat_count: nextRepeat } } } }
              : null;
          })
          .filter(Boolean);
        if (repeatOps.length > 0) {
          await Question.bulkWrite(repeatOps, { ordered: false });
        }
      }
    } catch (bulkErr) {
      console.error('Error applying duplicate updates:', bulkErr.message);
    }
  }

  // Update each MockTest with newly added questions and duplicate allocations
  if (testToQuestionsMap.size > 0) {
    for (const [tId, qIds] of testToQuestionsMap.entries()) {
      await MockTest.findByIdAndUpdate(tId, {
        $addToSet: { questions: { $each: qIds } },
      });
      const tDoc = await MockTest.findById(tId).select('questions series').lean();
      if (tDoc) {
        await MockTest.findByIdAndUpdate(tId, { total_questions: tDoc.questions?.length || 0 });
        if (tDoc.series) await updateSeriesCounters(tDoc.series);
      }
    }
  }

  res.status(200).json({
    success: true,
    message: isSequential
      ? `Sequential import complete: ${insertedCount} imported, ${duplicates.length} duplicate questions updated/linked across ${testStates.length} mock tests.`
      : `Import processed: ${insertedCount} imported, ${duplicates.length} duplicate questions updated with filters, ${errors.length} errors.`,
    imported: insertedCount,
    duplicates_count: duplicates.length,
    updated_duplicates_count: updatedDuplicateCount,
    duplicates,
    skipped: errors.length,
    errors,
    sequential_summary: isSequential ? testStates.map((ts) => ({
      id: ts.id,
      title: ts.title,
      target_capacity: ts.maxCapacity,
      logical_target: ts.logicalTarget,
      allocated_this_import: ts.allocatedTotal,
      total_questions: ts.currentCount + ts.allocatedTotal,
      is_bilingual: ts.isBilingual,
    })) : null,
  });
});

// Check a single question for duplicates without inserting
export const checkDuplicateQuestion = asyncHandler(async (req, res) => {
  const { content, options = [], exclude_id: excludeId = null } = req.body;
  const trimmed = String(content || '').trim();
  if (!trimmed) {
    throw new ApiError(400, 'Question content is required to check duplicates');
  }

  const { formattedOptions } = formatQuestionOptions(options, '');
  const dupMatch = await findDuplicateQuestionInDb(Question, trimmed, formattedOptions, {
    threshold: DEFAULT_DUPLICATE_THRESHOLD,
    excludeId: excludeId && /^[0-9a-fA-F]{24}$/.test(String(excludeId)) ? excludeId : null,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        is_duplicate: Boolean(dupMatch),
        duplicate: dupMatch || null,
      },
      dupMatch ? 'Duplicate question match found' : 'No duplicate question found'
    )
  );
});
